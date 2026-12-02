"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  UserProfile,
  SupportChatState,
  SupportChatThread,
  SupportMessage,
} from "@/types";
import {
  SupportChatManager,
  SUPPORT_CHAT_USER_CACHE_KEY,
} from "@/lib/supportChatManager";
import { UserManager } from "@/lib/userManager";
import { ProfileManager } from "@/lib/profileManager";
import {
  MessageNotificationEngine,
  DeviceNotificationPermission,
  OPEN_SUPPORT_WIDGET_EVENT,
  NOTIFICATION_PREFS_UPDATED_EVENT,
} from "@/lib/messageNotificationEngine";
import {
  Headphones,
  Send,
  BellRing,
  BellOff,
  Clock,
  CheckCircle2,
  MessageSquare,
  Minimize2,
  Volume2,
  VolumeX,
  Ticket,
} from "lucide-react";

interface LiveSupportChatWidgetProps {
  user?: UserProfile | null;
}

function resolveFreshUser(propUser?: UserProfile | null): UserProfile | null {
  const fromDirectory = propUser?.id
    ? UserManager.getUserById(propUser.id)
    : UserManager.getCurrentUser();
  const resolved = fromDirectory || UserManager.getCurrentUser() || propUser || ProfileManager.getProfile();
  return resolved && resolved.id && resolved.email ? { ...resolved } : null;
}

export function LiveSupportChatWidget({ user: propUser }: LiveSupportChatWidgetProps) {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() =>
    resolveFreshUser(propUser)
  );
  const [isOpen, setIsOpen] = useState(false);
  const [chatState, setChatState] = useState<SupportChatState>(() =>
    SupportChatManager.getCachedState({ userScoped: true })
  );
  const [messageInput, setMessageInput] = useState("");
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [devicePermission, setDevicePermission] = useState<DeviceNotificationPermission>("default");

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const lastUserMarkKeyRef = useRef<string>("");

  useEffect(() => {
    const syncPrefs = () => {
      setSoundEnabled(MessageNotificationEngine.isSoundEnabled());
      setDevicePermission(MessageNotificationEngine.getDevicePermission());
    };
    syncPrefs();
    window.addEventListener(NOTIFICATION_PREFS_UPDATED_EVENT, syncPrefs);
    return () => {
      window.removeEventListener(NOTIFICATION_PREFS_UPDATED_EVENT, syncPrefs);
    };
  }, []);

  useEffect(() => {
    const syncUser = () => {
      setCurrentUser(resolveFreshUser(propUser));
    };
    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key === "rotorcraft_user_profile" || e.key === "rotorcraft_all_users") {
        syncUser();
      }
    };
    syncUser();
    window.addEventListener("rotorcraft_profile_updated", syncUser);
    window.addEventListener("rotorcraft_users_updated", syncUser);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("rotorcraft_profile_updated", syncUser);
      window.removeEventListener("rotorcraft_users_updated", syncUser);
      window.removeEventListener("storage", onStorage);
    };
  }, [propUser]);

  // ALL Students and ATO Managers ALWAYS see the Customer Support Chat button so it can never disappear.
  // Super Admins who have Live Chat turned ON are part of the Customer Support Team and use /admin/support-chat instead.
  const isSupportTeamAgent = currentUser ? UserManager.canAccessLiveChat(currentUser) : false;
  const shouldRender = Boolean(
    currentUser &&
      currentUser.id &&
      currentUser.email &&
      !isSupportTeamAgent
  );

  // Sync open state with global notification center & allow opening from pop-ups / OS notifications
  useEffect(() => {
    MessageNotificationEngine.setActiveChatContext({ isWidgetOpen: isOpen });
    return () => {
      MessageNotificationEngine.setActiveChatContext({ isWidgetOpen: false });
    };
  }, [isOpen]);

  useEffect(() => {
    if (!shouldRender) return;
    const onOpenWidget = () => {
      MessageNotificationEngine.unlockAudio();
      setIsOpen(true);
    };
    window.addEventListener(OPEN_SUPPORT_WIDGET_EVENT, onOpenWidget);
    return () => {
      window.removeEventListener(OPEN_SUPPORT_WIDGET_EVENT, onOpenWidget);
    };
  }, [shouldRender]);

  // Live polling for messages & 24h reminders (strictly user-scoped so admin names & internal tags never reach users)
  const userIdForPoll = currentUser?.id || "";
  const userEmailForPoll = currentUser?.email || "";
  useEffect(() => {
    if (!shouldRender || !userIdForPoll || !userEmailForPoll) return;
    let active = true;

    const refresh = async (force = false) => {
      const next = await SupportChatManager.fetchState({
        force,
        userScope: { userId: userIdForPoll, userEmail: userEmailForPoll },
      });
      if (!active) return;
      setChatState(next);
    };

    refresh(true);
    const interval = setInterval(() => refresh(true), isOpen ? 3500 : 8000);
    const onUpdate = () => setChatState(SupportChatManager.getCachedState({ userScoped: true }));
    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key === SUPPORT_CHAT_USER_CACHE_KEY) {
        setChatState(SupportChatManager.getCachedState({ userScoped: true }));
      }
    };
    window.addEventListener("rotorcraft_support_chat_updated", onUpdate);
    window.addEventListener("storage", onStorage);
    return () => {
      active = false;
      clearInterval(interval);
      window.removeEventListener("rotorcraft_support_chat_updated", onUpdate);
      window.removeEventListener("storage", onStorage);
    };
  }, [shouldRender, isOpen, userIdForPoll, userEmailForPoll]);

  const userThread: SupportChatThread | undefined = currentUser
    ? chatState.threads.find(
        (t) =>
          t.userId === currentUser.id ||
          t.userEmail.toLowerCase() === currentUser.email.toLowerCase()
      )
    : undefined;

  // Strictly strip internal-only admin pings & system issue notes from the user view
  const visibleMessages: SupportMessage[] = (userThread?.messages || []).filter(
    (m) => !m.internalOnly && m.senderRole !== "INTERNAL_PING"
  );

  // Derive user-visible Support Tickets cleanly from public ticket notifications & thread updates
  // (works seamlessly under user-scoped redaction where internal Dani tickets are never exposed).
  const userTickets: Array<{
    id: string;
    title: string;
    status: "OPEN" | "RESOLVED";
    resolutionNote?: string;
  }> = (() => {
    if (!currentUser) return [];
    const map = new Map<
      string,
      { id: string; title: string; status: "OPEN" | "RESOLVED"; resolutionNote?: string }
    >();

    // First collect from public messages in the thread (chronological order)
    for (const msg of visibleMessages) {
      if (!msg.linkedIssueId) continue;
      const id = msg.linkedIssueId;
      const isResolvedMsg = msg.id.startsWith("stktres") || /resolved/i.test(msg.body);
      const titleMatch = /—\s*"([^"]+)"/.exec(msg.body);
      const title = titleMatch?.[1] || map.get(id)?.title || "Support Ticket";
      const noteMatch = /Resolution note:\s*(.+)$/i.exec(msg.body);
      map.set(id, {
        id,
        title,
        status: isResolvedMsg ? "RESOLVED" : map.get(id)?.status || "OPEN",
        resolutionNote: noteMatch?.[1] || map.get(id)?.resolutionNote,
      });
    }

    // Also include any USER_TICKET_CREATED / USER_TICKET_RESOLVED notifications targeting this user
    const actorNotifs = SupportChatManager.getNotificationsForActor(chatState, currentUser);
    for (const n of [...actorNotifs].reverse()) {
      if (
        (n.type !== "USER_TICKET_CREATED" && n.type !== "USER_TICKET_RESOLVED") ||
        !n.issueId
      ) {
        continue;
      }
      const id = n.issueId;
      const titleMatch = /:\s*(.+)$/.exec(n.title || "");
      const title = titleMatch?.[1]?.trim() || map.get(id)?.title || "Support Ticket";
      const noteMatch = /Resolution note:\s*(.+)$/i.exec(n.message || "");
      map.set(id, {
        id,
        title,
        status: n.type === "USER_TICKET_RESOLVED" ? "RESOLVED" : map.get(id)?.status || "OPEN",
        resolutionNote: noteMatch?.[1] || map.get(id)?.resolutionNote,
      });
    }

    return Array.from(map.values()).reverse();
  })();

  const unreadUserNotifs = currentUser
    ? SupportChatManager.getUnreadNotificationCount(chatState, currentUser)
    : 0;
  const unreadBadgeCount = Math.max(userThread?.unreadUserCount || 0, unreadUserNotifs);
  const isOverdue24h = userThread
    ? SupportChatManager.isThreadOverdue24h(userThread, "USER")
    : false;

  // Mark opened by user whenever chat drawer opens and has unread replies or ticket updates
  useEffect(() => {
    if (!isOpen || !currentUser) return;
    if (!userThread && unreadUserNotifs === 0) return;
    if (userThread && !userThread.unreadForUser && unreadUserNotifs === 0) return;
    const markKey = `${userThread?.id || "notifs"}|${userThread?.lastMessageAt || ""}|${unreadUserNotifs}`;
    if (lastUserMarkKeyRef.current === markKey) return;
    lastUserMarkKeyRef.current = markKey;

    if (userThread) {
      SupportChatManager.markOpenedByUser(userThread.id, currentUser.id, currentUser.email).catch(
        () => {
          if (lastUserMarkKeyRef.current === markKey) {
            lastUserMarkKeyRef.current = "";
          }
        }
      );
    } else if (unreadUserNotifs > 0) {
      const unreadIds = SupportChatManager.getNotificationsForActor(chatState, currentUser)
        .filter((n) => !n.readByIds.includes(currentUser.id))
        .map((n) => n.id);
      if (unreadIds.length > 0) {
        SupportChatManager.markNotificationsRead(currentUser.id, unreadIds, {
          userScoped: true,
          userEmail: currentUser.email,
        }).catch(() => {
          if (lastUserMarkKeyRef.current === markKey) {
            lastUserMarkKeyRef.current = "";
          }
        });
      }
    }
  }, [isOpen, currentUser, userThread?.id, userThread?.unreadForUser, userThread?.lastMessageAt, unreadUserNotifs, chatState]);

  // Auto-scroll to newest message
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [isOpen, visibleMessages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !messageInput.trim() || sending) return;
    setErrorMsg(null);
    MessageNotificationEngine.unlockAudio();
    if (MessageNotificationEngine.getDevicePermission() === "default") {
      MessageNotificationEngine.requestDevicePermission().catch(() => {});
    }
    setSending(true);
    try {
      const next = await SupportChatManager.sendUserMessage(currentUser, messageInput.trim());
      setChatState(next);
      setMessageInput("");
    } catch (err: any) {
      setErrorMsg(err?.message || "Could not send message. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const handleToggleSound = () => {
    const next = !soundEnabled;
    MessageNotificationEngine.setSoundEnabled(next);
    setSoundEnabled(next);
    if (next) {
      MessageNotificationEngine.playAlertSound("TEST", { force: true });
    }
  };

  const handleRequestDeviceAlerts = async () => {
    const perm = await MessageNotificationEngine.requestDevicePermission();
    setDevicePermission(perm);
    if (perm === "granted") {
      MessageNotificationEngine.triggerTestAlert(currentUser);
    }
  };

  const formatTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleTimeString("en-ZA", {
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "";
    }
  };

  if (!shouldRender) return null;

  return (
    <div className="fixed bottom-5 right-5 z-[60] flex flex-col items-end gap-2.5">
      {/* Open Live Chat Window */}
      {isOpen && (
        <div className="w-[360px] sm:w-[390px] max-w-[calc(100vw-2rem)] h-[520px] max-h-[calc(100vh-6rem)] bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl flex flex-col overflow-hidden animate-fadeIn">
          {/* Header */}
          <div className="bg-indigo-950 text-white px-4 py-3.5 flex items-center justify-between gap-2 flex-shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 flex items-center justify-center flex-shrink-0">
                <Headphones className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-sm truncate">Live Customer Support</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse flex-shrink-0" />
                </div>
                <p className="text-[11px] text-cyan-300/90 truncate">
                  Direct App Support • Live Team Inbox
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              <button
                type="button"
                onClick={handleToggleSound}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-indigo-900 transition-colors cursor-pointer"
                title={soundEnabled ? "Notification Sound: ON (Click to mute)" : "Notification Sound: MUTED (Click to enable)"}
              >
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-cyan-300" />
                ) : (
                  <VolumeX className="w-4 h-4 text-slate-400" />
                )}
              </button>
              {devicePermission !== "unsupported" && (
                <button
                  type="button"
                  onClick={() => {
                    if (devicePermission === "granted") {
                      MessageNotificationEngine.triggerTestAlert(currentUser);
                    } else {
                      handleRequestDeviceAlerts();
                    }
                  }}
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                    devicePermission === "granted"
                      ? "text-emerald-400 hover:bg-indigo-900"
                      : devicePermission === "denied"
                      ? "text-rose-400 hover:bg-indigo-900"
                      : "text-amber-300 hover:bg-indigo-900"
                  }`}
                  title={
                    devicePermission === "granted"
                      ? "Device Pop-Up Alerts: ACTIVE (Click to test alert)"
                      : devicePermission === "denied"
                      ? "Device notifications are blocked in your browser site settings"
                      : "Enable Device Pop-Up Notifications with Sound"
                  }
                >
                  {devicePermission === "denied" ? (
                    <BellOff className="w-4 h-4" />
                  ) : (
                    <BellRing className="w-4 h-4" />
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-indigo-900 transition-colors cursor-pointer"
                title="Minimize Support Chat"
              >
                <Minimize2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Device Notification Enable Strip (shown when OS permission not yet granted) */}
          {devicePermission === "default" && (
            <div className="bg-cyan-50 dark:bg-cyan-950/60 border-b border-cyan-200 dark:border-cyan-800 px-3.5 py-2 text-[11px] text-cyan-950 dark:text-cyan-200 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <BellRing className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 flex-shrink-0" />
                <span className="truncate font-semibold">
                  Turn on device pop-ups &amp; sound for replies
                </span>
              </div>
              <button
                type="button"
                onClick={handleRequestDeviceAlerts}
                className="px-2.5 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-black text-[10px] cursor-pointer flex-shrink-0"
              >
                Enable
              </button>
            </div>
          )}

          {/* 24h Unopened Reminder Banner */}
          {isOverdue24h && (
            <div className="bg-amber-50 dark:bg-amber-950/60 border-b border-amber-200 dark:border-amber-800 px-3.5 py-2 text-[11px] text-amber-900 dark:text-amber-200 flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
              <span>You had an unread Customer Support reply waiting for over 24 hours.</span>
            </div>
          )}

          {/* Resolved Thread Notice */}
          {userThread?.status === "RESOLVED" && (
            <div className="bg-emerald-50 dark:bg-emerald-950/50 border-b border-emerald-200 dark:border-emerald-800 px-3.5 py-2 text-[11px] text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
              <span>Marked resolved by Support. Send a new message anytime to reopen.</span>
            </div>
          )}

          {/* User's Associated Support Tickets Status Strip */}
          {userTickets.length > 0 && (
            <div className="bg-slate-100/90 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 px-3.5 py-2 space-y-1.5 max-h-28 overflow-y-auto flex-shrink-0">
              <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Ticket className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />
                <span>Your Support Tickets ({userTickets.length})</span>
              </div>
              <div className="space-y-1">
                {userTickets.slice(0, 4).map((tkt) => {
                  const isResolved = tkt.status === "RESOLVED";
                  return (
                    <div
                      key={tkt.id}
                      className={`px-2.5 py-1.5 rounded-lg border text-[11px] flex items-center justify-between gap-2 ${
                        isResolved
                          ? "bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200"
                          : "bg-amber-50/80 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-950 dark:text-amber-200"
                      }`}
                      title={
                        isResolved && tkt.resolutionNote
                          ? `Resolved: ${tkt.resolutionNote}`
                          : tkt.title
                      }
                    >
                      <div className="min-w-0 flex items-center gap-1.5">
                        <span className="font-mono font-bold text-[10px] flex-shrink-0">
                          {tkt.id}
                        </span>
                        <span className="truncate font-semibold">{tkt.title}</span>
                      </div>
                      <span
                        className={`text-[9px] font-mono font-black px-1.5 py-0.5 rounded flex-shrink-0 ${
                          isResolved
                            ? "bg-emerald-600 text-white"
                            : "bg-amber-500 text-indigo-950"
                        }`}
                      >
                        {isResolved ? "RESOLVED" : "IN PROGRESS"}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Message Feed */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/70 dark:bg-slate-950/50">
            {visibleMessages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-4 space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-200 dark:border-cyan-800 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
                  <MessageSquare className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                    Need help with Rotorcraft Academy?
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    Message our live Customer Support team about any app issue, account problem, or exam question. The next available support administrator will reply right here.
                  </p>
                </div>
              </div>
            ) : (
              visibleMessages.map((msg) => {
                const isUser = msg.senderRole === "USER";
                const isTicketUpdate = Boolean(!isUser && msg.linkedIssueId);
                const isTicketResolvedMsg =
                  isTicketUpdate &&
                  (msg.id.startsWith("stktres") || /resolved/i.test(msg.body));

                if (isTicketUpdate) {
                  return (
                    <div key={msg.id} className="flex flex-col items-stretch">
                      <div
                        className={`rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed border shadow-xs ${
                          isTicketResolvedMsg
                            ? "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700 text-emerald-950 dark:text-emerald-100"
                            : "bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-100"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-mono font-black uppercase ${
                              isTicketResolvedMsg
                                ? "text-emerald-700 dark:text-emerald-300"
                                : "text-amber-700 dark:text-amber-300"
                            }`}
                          >
                            {isTicketResolvedMsg ? (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            ) : (
                              <Ticket className="w-3.5 h-3.5" />
                            )}
                            <span>
                              {isTicketResolvedMsg ? "Ticket Resolved" : "Ticket Created"} •{" "}
                              {msg.linkedIssueId}
                            </span>
                          </span>
                          <span className="text-[10px] font-mono opacity-75">
                            {formatTime(msg.createdAt)}
                          </span>
                        </div>
                        <p className="whitespace-pre-wrap break-words font-medium">{msg.body}</p>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs ${
                        isUser
                          ? "bg-indigo-900 text-white rounded-br-sm"
                          : "bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-bl-sm"
                      }`}
                    >
                      {!isUser && (
                        <div className="text-[10px] font-bold text-cyan-700 dark:text-cyan-400 mb-1">
                          Customer Support
                        </div>
                      )}
                      <p className="whitespace-pre-wrap break-words">{msg.body}</p>
                    </div>
                    <span className="text-[10px] text-slate-400 mt-1 px-1 font-mono">
                      {isUser ? "You" : "Support"} • {formatTime(msg.createdAt)}
                    </span>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {errorMsg && (
            <div className="px-3.5 py-2 bg-red-50 dark:bg-red-950/50 border-t border-red-200 dark:border-red-800 text-[11px] text-red-700 dark:text-red-300">
              {errorMsg}
            </div>
          )}

          {/* Input Composer */}
          <form
            onSubmit={handleSend}
            className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 flex-shrink-0"
          >
            <input
              type="text"
              value={messageInput}
              onChange={(e) => setMessageInput(e.target.value)}
              placeholder="Describe your app issue..."
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500"
            />
            <button
              type="submit"
              disabled={sending || !messageInput.trim()}
              className="p-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold transition-colors disabled:opacity-40 cursor-pointer flex-shrink-0"
              title="Send message to Customer Support"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Support Chat Trigger Button */}
      <button
        type="button"
        onClick={() => {
          MessageNotificationEngine.unlockAudio();
          setIsOpen((prev) => !prev);
        }}
        className={`relative inline-flex items-center gap-2.5 px-4 py-3 rounded-full bg-indigo-900 hover:bg-indigo-800 text-white border transition-all hover:scale-105 cursor-pointer ${
          unreadBadgeCount > 0
            ? "border-cyan-400 ring-4 ring-rose-500/40 shadow-[0_0_25px_rgba(244,63,94,0.55)]"
            : "border-cyan-400/40 shadow-xl"
        }`}
        aria-label="Open Live Customer Support Chat"
      >
        <span className="relative flex items-center justify-center">
          {unreadBadgeCount > 0 ? (
            <BellRing className="w-5 h-5 text-cyan-300 animate-bellRing" />
          ) : (
            <Headphones className="w-5 h-5 text-cyan-400" />
          )}
          <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-indigo-900" />
        </span>
        <span className="text-xs font-bold tracking-tight">
          {unreadBadgeCount > 0 ? "New Support Reply" : "Support Chat"}
        </span>

        {unreadBadgeCount > 0 && (
          <span className="flex h-5 min-w-[20px] px-1.5 items-center justify-center rounded-full bg-rose-600 text-[10px] font-mono font-bold text-white shadow-sm animate-bounce">
            {unreadBadgeCount}
          </span>
        )}
      </button>
    </div>
  );
}
