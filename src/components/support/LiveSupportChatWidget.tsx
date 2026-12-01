"use client";

import React, { useState, useEffect, useRef } from "react";
import { UserProfile, SupportChatState, SupportChatThread, SupportMessage } from "@/types";
import { SupportChatManager, SUPPORT_CHAT_CACHE_KEY } from "@/lib/supportChatManager";
import { UserManager } from "@/lib/userManager";
import { ProfileManager } from "@/lib/profileManager";
import {
  Headphones,
  X,
  Send,
  Bell,
  Clock,
  CheckCircle2,
  MessageSquare,
  Minimize2,
} from "lucide-react";

interface LiveSupportChatWidgetProps {
  user?: UserProfile | null;
}

export function LiveSupportChatWidget({ user: propUser }: LiveSupportChatWidgetProps) {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(
    () => propUser || UserManager.getCurrentUser() || ProfileManager.getProfile()
  );
  const [isOpen, setIsOpen] = useState(false);
  const [chatState, setChatState] = useState<SupportChatState>(() =>
    SupportChatManager.getCachedState()
  );
  const [messageInput, setMessageInput] = useState("");
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [liveToast, setLiveToast] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const lastUnreadCountRef = useRef<number>(0);
  const lastUserMarkKeyRef = useRef<string>("");

  useEffect(() => {
    const syncUser = () => {
      const resolved = propUser || UserManager.getCurrentUser() || ProfileManager.getProfile();
      setCurrentUser(resolved && resolved.id && resolved.email ? resolved : null);
    };
    syncUser();
    window.addEventListener("rotorcraft_profile_updated", syncUser);
    window.addEventListener("rotorcraft_users_updated", syncUser);
    return () => {
      window.removeEventListener("rotorcraft_profile_updated", syncUser);
      window.removeEventListener("rotorcraft_users_updated", syncUser);
    };
  }, [propUser]);

  // Do NOT show the customer-facing widget to admins who have live chat agent access
  // (they use the Support Chat Console in /admin/support-chat), or to users without
  // live chat support permission (including all users added by an ATO).
  const isChatAgent = currentUser ? SupportChatManager.canAccessLiveChat(currentUser) : false;
  const hasLiveSupportPermission = currentUser
    ? UserManager.canUseLiveSupportChat(currentUser)
    : false;
  const shouldRender = Boolean(
    currentUser &&
      currentUser.id &&
      currentUser.email &&
      !isChatAgent &&
      hasLiveSupportPermission
  );

  // Live polling for messages & 24h reminders
  useEffect(() => {
    if (!shouldRender) return;
    let active = true;

    const refresh = async (force = false) => {
      const next = await SupportChatManager.fetchState({ force });
      if (!active) return;
      setChatState(next);
    };

    refresh(true);
    const interval = setInterval(() => refresh(true), isOpen ? 3500 : 8000);
    const onUpdate = () => setChatState(SupportChatManager.getCachedState());
    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key === SUPPORT_CHAT_CACHE_KEY) {
        setChatState(SupportChatManager.getCachedState());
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
  }, [shouldRender, isOpen]);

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

  const unreadUserNotifs = currentUser
    ? SupportChatManager.getUnreadNotificationCount(chatState, currentUser)
    : 0;
  const unreadBadgeCount = Math.max(userThread?.unreadUserCount || 0, unreadUserNotifs);
  const isOverdue24h = userThread
    ? SupportChatManager.isThreadOverdue24h(userThread, "USER")
    : false;

  // Show live notification toast if a new reply or 24h reminder arrives while closed
  useEffect(() => {
    if (!shouldRender || isOpen) {
      lastUnreadCountRef.current = unreadBadgeCount;
      return;
    }
    if (unreadBadgeCount > lastUnreadCountRef.current && userThread?.lastMessagePreview) {
      setLiveToast(
        isOverdue24h
          ? `24h Reminder: Unread reply from Customer Support`
          : `Customer Support: "${userThread.lastMessagePreview.slice(0, 80)}"`
      );
      const t = setTimeout(() => setLiveToast(null), 7000);
      lastUnreadCountRef.current = unreadBadgeCount;
      return () => clearTimeout(t);
    }
    lastUnreadCountRef.current = unreadBadgeCount;
  }, [unreadBadgeCount, isOpen, shouldRender, userThread?.lastMessagePreview, isOverdue24h]);

  // Mark opened by user whenever chat drawer opens and has unread replies
  useEffect(() => {
    if (!isOpen || !currentUser || !userThread) return;
    if (!userThread.unreadForUser && unreadUserNotifs === 0) return;
    const markKey = `${userThread.id}|${userThread.lastMessageAt}|${unreadUserNotifs}`;
    if (lastUserMarkKeyRef.current === markKey) return;
    lastUserMarkKeyRef.current = markKey;
    SupportChatManager.markOpenedByUser(userThread.id, currentUser.id).catch(() => {
      if (lastUserMarkKeyRef.current === markKey) {
        lastUserMarkKeyRef.current = "";
      }
    });
  }, [isOpen, currentUser, userThread?.id, userThread?.unreadForUser, userThread?.lastMessageAt, unreadUserNotifs]);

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
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-2.5">
      {/* Live Notification Toast above Button */}
      {!isOpen && liveToast && (
        <div
          onClick={() => {
            setLiveToast(null);
            setIsOpen(true);
          }}
          className="max-w-xs bg-indigo-950 text-white border border-cyan-500/50 rounded-2xl px-4 py-3 shadow-2xl cursor-pointer animate-fadeIn flex items-start gap-2.5"
        >
          <Bell className="w-4 h-4 text-cyan-400 flex-shrink-0 mt-0.5 animate-pulse" />
          <div className="text-xs leading-snug flex-1">
            <div className="font-bold text-cyan-300 text-[10px] uppercase tracking-wider mb-0.5">
              Live Support Notification
            </div>
            <p className="text-slate-200">{liveToast}</p>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLiveToast(null);
            }}
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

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
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-indigo-900 transition-colors cursor-pointer"
              title="Minimize Support Chat"
            >
              <Minimize2 className="w-4 h-4" />
            </button>
          </div>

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
          setLiveToast(null);
          setIsOpen((prev) => !prev);
        }}
        className="relative inline-flex items-center gap-2.5 px-4 py-3 rounded-full bg-indigo-900 hover:bg-indigo-800 text-white border border-cyan-400/40 shadow-xl transition-all hover:scale-105 cursor-pointer"
        aria-label="Open Live Customer Support Chat"
      >
        <span className="relative flex items-center justify-center">
          <Headphones className="w-5 h-5 text-cyan-400" />
          <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-indigo-900" />
        </span>
        <span className="text-xs font-bold tracking-tight">Support Chat</span>

        {unreadBadgeCount > 0 && (
          <span className="flex h-5 min-w-[20px] px-1.5 items-center justify-center rounded-full bg-rose-600 text-[10px] font-mono font-bold text-white shadow-sm animate-pulse">
            {unreadBadgeCount}
          </span>
        )}
      </button>
    </div>
  );
}
