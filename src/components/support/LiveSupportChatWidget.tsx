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
  ArrowLeft,
  CheckCheck,
  ChevronDown,
  ChevronUp,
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
  const [ticketsExpanded, setTicketsExpanded] = useState(false);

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
        .filter((n) => !SupportChatManager.isNotificationReadByActor(n, currentUser))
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

  const formatDayLabel = (iso: string) => {
    try {
      const d = new Date(iso);
      const now = new Date();
      if (d.toDateString() === now.toDateString()) return "Today";
      const yesterday = new Date(now);
      yesterday.setDate(now.getDate() - 1);
      if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
      return d.toLocaleDateString("en-ZA", {
        weekday: "short",
        day: "numeric",
        month: "short",
      });
    } catch {
      return "";
    }
  };

  if (!shouldRender) return null;

  return (
    <>
      {/* Open Live Chat Window: Full-screen WhatsApp/Instagram view on mobile, sleek floating card on sm+ */}
      {isOpen && (
        <div className="fixed inset-0 sm:inset-auto sm:bottom-20 sm:right-5 z-[80] w-full h-[100dvh] sm:w-[390px] sm:h-[580px] sm:max-h-[calc(100dvh-6.5rem)] bg-slate-100 dark:bg-slate-950 sm:rounded-2xl sm:border sm:border-slate-200 sm:dark:border-slate-700 sm:shadow-2xl flex flex-col overflow-hidden animate-fadeIn">
          {/* Header */}
          <div className="bg-indigo-950 text-white px-3 sm:px-4 py-3 flex items-center justify-between gap-2 flex-shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              {/* Mobile Back / Close */}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="sm:hidden p-1.5 -ml-1 rounded-full text-slate-200 hover:bg-indigo-900 cursor-pointer flex-shrink-0"
                aria-label="Close Support Chat"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>

              <div className="relative flex-shrink-0">
                <div className="w-9 h-9 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 flex items-center justify-center">
                  <Headphones className="w-4 h-4" />
                </div>
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-indigo-950" />
              </div>

              <div className="min-w-0">
                <div className="font-bold text-sm truncate leading-tight flex items-center gap-1.5">
                  <span>Customer Support</span>
                  {(() => {
                    const ctx = UserManager.getPackageContextForUser(currentUser);
                    if (ctx.entitlements.supportPriority === "DEDICATED") {
                      return (
                        <span className="text-[9px] font-mono font-black uppercase px-1.5 py-0.5 rounded bg-amber-400 text-indigo-950 flex-shrink-0">
                          Dedicated Specialist
                        </span>
                      );
                    }
                    if (ctx.entitlements.supportPriority === "PRIORITY") {
                      return (
                        <span className="text-[9px] font-mono font-black uppercase px-1.5 py-0.5 rounded bg-cyan-400 text-indigo-950 flex-shrink-0">
                          Priority SLA
                        </span>
                      );
                    }
                    return null;
                  })()}
                </div>
                <p className="text-[11px] text-emerald-300/90 truncate">
                  {(() => {
                    const ctx = UserManager.getPackageContextForUser(currentUser);
                    if (ctx.entitlements.supportPriority === "DEDICATED") {
                      return `Enterprise Priority • ${ctx.school?.accountSpecialist?.name || "Dedicated Account Specialist"}`;
                    }
                    if (ctx.entitlements.supportPriority === "PRIORITY") {
                      return "Priority Customer & Syllabus Support Active";
                    }
                    return "Online • Live Support Team";
                  })()}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 flex-shrink-0">
              <button
                type="button"
                onClick={handleToggleSound}
                className="p-2 rounded-full text-slate-300 hover:text-white hover:bg-indigo-900 transition-colors cursor-pointer"
                title={soundEnabled ? "Mute notification sound" : "Enable notification sound"}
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
                  className={`p-2 rounded-full transition-colors cursor-pointer ${
                    devicePermission === "granted"
                      ? "text-emerald-400 hover:bg-indigo-900"
                      : devicePermission === "denied"
                      ? "text-rose-400 hover:bg-indigo-900"
                      : "text-amber-300 hover:bg-indigo-900"
                  }`}
                  title={
                    devicePermission === "granted"
                      ? "Device alerts ON (click to test)"
                      : devicePermission === "denied"
                      ? "Device alerts blocked in browser settings"
                      : "Enable device pop-up notifications"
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
                className="hidden sm:flex p-2 rounded-full text-slate-300 hover:text-white hover:bg-indigo-900 transition-colors cursor-pointer"
                title="Minimize Support Chat"
              >
                <Minimize2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Device Notification Enable Strip */}
          {devicePermission === "default" && (
            <div className="bg-cyan-50 dark:bg-cyan-950/60 border-b border-cyan-200 dark:border-cyan-800 px-3.5 py-2 text-[11px] text-cyan-950 dark:text-cyan-200 flex items-center justify-between gap-2 flex-shrink-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <BellRing className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 flex-shrink-0" />
                <span className="truncate font-semibold">
                  Enable alerts for instant replies
                </span>
              </div>
              <button
                type="button"
                onClick={handleRequestDeviceAlerts}
                className="px-2.5 py-1 rounded-full bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-black text-[10px] cursor-pointer flex-shrink-0"
              >
                Enable
              </button>
            </div>
          )}

          {/* 24h Unopened Reminder Banner */}
          {isOverdue24h && (
            <div className="bg-amber-50 dark:bg-amber-950/60 border-b border-amber-200 dark:border-amber-800 px-3.5 py-1.5 text-[11px] text-amber-900 dark:text-amber-200 flex items-center gap-2 flex-shrink-0">
              <Clock className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
              <span className="truncate">Unread support reply waiting 24h+.</span>
            </div>
          )}

          {/* Resolved Thread Notice */}
          {userThread?.status === "RESOLVED" && (
            <div className="bg-emerald-50 dark:bg-emerald-950/50 border-b border-emerald-200 dark:border-emerald-800 px-3.5 py-1.5 text-[11px] text-emerald-800 dark:text-emerald-300 flex items-center gap-2 flex-shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate">Marked resolved. Send a message anytime to reopen.</span>
            </div>
          )}

          {/* Collapsible Support Tickets Strip */}
          {userTickets.length > 0 && (
            <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-3.5 py-2 flex-shrink-0">
              <button
                type="button"
                onClick={() => setTicketsExpanded((v) => !v)}
                className="w-full flex items-center justify-between gap-2 text-[11px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Ticket className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                  <span>Your Support Tickets ({userTickets.length})</span>
                </span>
                {ticketsExpanded ? (
                  <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>

              {ticketsExpanded && (
                <div className="mt-2 space-y-1 max-h-32 overflow-y-auto">
                  {userTickets.slice(0, 5).map((tkt) => {
                    const isResolved = tkt.status === "RESOLVED";
                    return (
                      <div
                        key={tkt.id}
                        className={`px-2.5 py-1.5 rounded-lg border text-[11px] flex items-center justify-between gap-2 ${
                          isResolved
                            ? "bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200"
                            : "bg-amber-50/80 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-950 dark:text-amber-200"
                        }`}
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
                          {isResolved ? "RESOLVED" : "ACTIVE"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Message Feed */}
          <div className="flex-1 overflow-y-auto px-3.5 py-4 space-y-2.5 min-h-0">
            {visibleMessages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-6 space-y-3">
                <div className="w-14 h-14 rounded-full bg-indigo-900/10 dark:bg-cyan-500/10 text-indigo-900 dark:text-cyan-400 flex items-center justify-center">
                  <MessageSquare className="w-7 h-7" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                    Need help with Rotorcraft Academy?
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    Send us a message about any app issue, account problem, or exam question. Our live support team will reply right here.
                  </p>
                </div>
              </div>
            ) : (
              visibleMessages.map((msg, idx) => {
                const prevMsg = idx > 0 ? visibleMessages[idx - 1] : null;
                const currentDay = formatDayLabel(msg.createdAt);
                const prevDay = prevMsg ? formatDayLabel(prevMsg.createdAt) : "";
                const showDayDivider = currentDay && currentDay !== prevDay;

                const isUser = msg.senderRole === "USER";
                const isTicketUpdate = Boolean(!isUser && msg.linkedIssueId);
                const isTicketResolvedMsg =
                  isTicketUpdate &&
                  (msg.id.startsWith("stktres") || /resolved/i.test(msg.body));

                return (
                  <React.Fragment key={msg.id}>
                    {showDayDivider && (
                      <div className="flex justify-center my-2">
                        <span className="px-3 py-1 rounded-full bg-white/90 dark:bg-slate-800/90 text-[10px] font-semibold text-slate-500 dark:text-slate-400 shadow-2xs border border-slate-200/70 dark:border-slate-700">
                          {currentDay}
                        </span>
                      </div>
                    )}

                    {isTicketUpdate ? (
                      <div className="flex justify-center my-1">
                        <div
                          className={`w-full rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed border shadow-2xs ${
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
                                {isTicketResolvedMsg ? "Ticket Resolved" : "Ticket Logged"} •{" "}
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
                    ) : (
                      <div
                        className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-3.5 py-2 shadow-xs ${
                            isUser
                              ? "bg-indigo-900 text-white rounded-br-sm"
                              : "bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200/80 dark:border-slate-700 rounded-bl-sm"
                          }`}
                        >
                          {!isUser && (
                            <div className="text-[10px] font-bold text-cyan-700 dark:text-cyan-400 mb-0.5">
                              Customer Support
                            </div>
                          )}
                          <p className="text-[13px] leading-relaxed whitespace-pre-wrap break-words">
                            {msg.body}
                          </p>
                          <div
                            className={`flex items-center justify-end gap-1 mt-1 text-[10px] font-mono ${
                              isUser ? "text-cyan-200/80" : "text-slate-400"
                            }`}
                          >
                            <span>{formatTime(msg.createdAt)}</span>
                            {isUser && <CheckCheck className="w-3.5 h-3.5 text-cyan-300" />}
                          </div>
                        </div>
                      </div>
                    )}
                  </React.Fragment>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {errorMsg && (
            <div className="px-3.5 py-2 bg-red-50 dark:bg-red-950/50 border-t border-red-200 dark:border-red-800 text-[11px] text-red-700 dark:text-red-300 flex-shrink-0">
              {errorMsg}
            </div>
          )}

          {/* Pinned Pill Composer */}
          <form
            onSubmit={handleSend}
            className="px-3 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 flex-shrink-0"
          >
            <input
              type="text"
              value={messageInput}
              onChange={(e) => setMessageInput(e.target.value)}
              placeholder="Message Customer Support..."
              className="flex-1 min-w-0 px-4 py-2.5 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-900 text-base sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500"
            />
            <button
              type="submit"
              disabled={sending || !messageInput.trim()}
              className="w-10 h-10 rounded-full bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold flex items-center justify-center transition-colors disabled:opacity-40 cursor-pointer flex-shrink-0 shadow-sm"
              title="Send message"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Support Chat Trigger Button (Compact circular icon on mobile to prevent overlapping page buttons) */}
      {!isOpen && (
        <div className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-[60]">
          <button
            type="button"
            onClick={() => {
              MessageNotificationEngine.unlockAudio();
              setIsOpen(true);
            }}
            className={`relative inline-flex items-center justify-center gap-2 w-12 h-12 sm:w-auto sm:h-auto sm:px-4 sm:py-3 rounded-full bg-indigo-900 hover:bg-indigo-800 text-white border transition-all hover:scale-105 cursor-pointer ${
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
            <span className="hidden sm:inline text-xs font-bold tracking-tight">
              {unreadBadgeCount > 0 ? "New Support Reply" : "Support Chat"}
            </span>

            {unreadBadgeCount > 0 && (
              <span className="absolute -top-1 -right-1 sm:static flex h-5 min-w-[20px] px-1.5 items-center justify-center rounded-full bg-rose-600 text-[10px] font-mono font-bold text-white shadow-sm animate-bounce">
                {unreadBadgeCount}
              </span>
            )}
          </button>
        </div>
      )}
    </>
  );
}
