"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { UserProfile, SupportChatState } from "@/types";
import {
  SupportChatManager,
  SUPPORT_CHAT_CACHE_KEY,
  SUPPORT_CHAT_USER_CACHE_KEY,
} from "@/lib/supportChatManager";
import { UserManager } from "@/lib/userManager";
import { ProfileManager } from "@/lib/profileManager";
import {
  MessageNotificationEngine,
  IncomingMessageAlert,
  DeviceNotificationPermission,
  extractIncomingMessageAlerts,
  OPEN_MESSAGE_ALERT_EVENT,
  OPEN_SUPPORT_WIDGET_EVENT,
  TRIGGER_TEST_ALERT_EVENT,
  NOTIFICATION_PREFS_UPDATED_EVENT,
} from "@/lib/messageNotificationEngine";
import {
  BellRing,
  X,
  Volume2,
  VolumeX,
  MessageSquare,
  ArrowRight,
  ShieldAlert,
  AtSign,
  Clock,
  Smartphone,
  Ticket,
  CheckCircle2,
} from "lucide-react";

interface ActivePopupItem {
  alert: IncomingMessageAlert;
  createdLocalMs: number;
  paused: boolean;
}

const POPUP_AUTO_DISMISS_MS = 20000;
const MAX_VISIBLE_POPUPS = 3;

export function MessageNotificationCenter() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [activePopups, setActivePopups] = useState<ActivePopupItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [permission, setPermission] = useState<DeviceNotificationPermission>("default");
  const [promptDismissed, setPromptDismissed] = useState(false);

  const baseTitleRef = useRef<string>("");
  const currentUserRef = useRef<UserProfile | null>(null);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  useEffect(() => {
    setMounted(true);
    MessageNotificationEngine.installAudioUnlockListeners();
    MessageNotificationEngine.ensureServiceWorker().catch(() => {});
    setSoundEnabled(MessageNotificationEngine.isSoundEnabled());
    setPermission(MessageNotificationEngine.getDevicePermission());
    setPromptDismissed(MessageNotificationEngine.isPermissionPromptDismissed());

    const syncPrefs = () => {
      setSoundEnabled(MessageNotificationEngine.isSoundEnabled());
      setPermission(MessageNotificationEngine.getDevicePermission());
      setPromptDismissed(MessageNotificationEngine.isPermissionPromptDismissed());
    };
    window.addEventListener(NOTIFICATION_PREFS_UPDATED_EVENT, syncPrefs);
    return () => {
      window.removeEventListener(NOTIFICATION_PREFS_UPDATED_EVENT, syncPrefs);
    };
  }, []);

  // Resolve current authenticated user across Admin / ATO / Student portals
  useEffect(() => {
    const syncUser = () => {
      const resolved = UserManager.getCurrentUser() || ProfileManager.getProfile();
      const valid = resolved && resolved.id && resolved.email ? resolved : null;
      currentUserRef.current = valid;
      setCurrentUser(valid);
    };
    syncUser();
    window.addEventListener("rotorcraft_profile_updated", syncUser);
    window.addEventListener("rotorcraft_users_updated", syncUser);
    return () => {
      window.removeEventListener("rotorcraft_profile_updated", syncUser);
      window.removeEventListener("rotorcraft_users_updated", syncUser);
    };
  }, []);

  const isChatAdmin = currentUser ? SupportChatManager.canAccessLiveChat(currentUser) : false;
  const canUseWidget = currentUser
    ? !isChatAdmin && UserManager.canUseLiveSupportChat(currentUser)
    : false;
  const isMessagingEligible = Boolean(currentUser && (isChatAdmin || canUseWidget));

  const clearPopupTimer = useCallback((id: string) => {
    const existing = timersRef.current.get(id);
    if (existing) {
      clearTimeout(existing);
      timersRef.current.delete(id);
    }
  }, []);

  const dismissPopup = useCallback(
    (id: string) => {
      clearPopupTimer(id);
      setActivePopups((prev) => prev.filter((item) => item.alert.id !== id));
    },
    [clearPopupTimer]
  );

  const scheduleAutoDismiss = useCallback(
    (id: string, delayMs = POPUP_AUTO_DISMISS_MS, oneShotNotifId?: string) => {
      clearPopupTimer(id);
      const timer = setTimeout(() => {
        dismissPopup(id);
        const actor = currentUserRef.current;
        if (actor?.id && oneShotNotifId && !oneShotNotifId.startsWith("thread_")) {
          SupportChatManager.markNotificationsRead(actor.id, [oneShotNotifId], {
            userScoped: !SupportChatManager.canAccessLiveChat(actor),
            userEmail: actor.email,
          }).catch(() => {});
        }
      }, delayMs);
      timersRef.current.set(id, timer);
    },
    [clearPopupTimer, dismissPopup]
  );

  const openAlertDestination = useCallback(
    (detail: {
      alertId?: string;
      chatId?: string;
      issueId?: string;
      targetUrl?: string;
      openWidget?: boolean;
      isTest?: boolean;
    }) => {
      if (detail.alertId) {
        dismissPopup(detail.alertId);
      }
      if (detail.isTest) {
        return;
      }
      const actor = currentUserRef.current;
      if (actor?.id && detail.alertId) {
        if (!detail.alertId.startsWith("thread_")) {
          SupportChatManager.markNotificationsRead(actor.id, [detail.alertId], {
            userScoped: !SupportChatManager.canAccessLiveChat(actor),
            userEmail: actor.email,
          }).catch(() => {});
        } else if (detail.chatId) {
          if (SupportChatManager.canAccessLiveChat(actor)) {
            SupportChatManager.markOpenedByAdmin(detail.chatId, actor.id, actor.email).catch(() => {});
          } else {
            SupportChatManager.markOpenedByUser(detail.chatId, actor.id, actor.email).catch(() => {});
          }
        }
      }
      if (detail.openWidget) {
        window.dispatchEvent(new CustomEvent(OPEN_SUPPORT_WIDGET_EVENT));
        return;
      }
      if (detail.targetUrl === "#ticket-update") {
        return;
      }
      if (detail.targetUrl && detail.targetUrl.startsWith("/")) {
        router.push(detail.targetUrl);
      } else if (detail.chatId && actor && SupportChatManager.canAccessLiveChat(actor)) {
        router.push(`/admin/support-chat?chatId=${encodeURIComponent(detail.chatId)}`);
      } else if (actor && SupportChatManager.canAccessLiveChat(actor)) {
        router.push("/admin/support-chat");
      }
    },
    [dismissPopup, router]
  );

  // Handle clicks coming from native OS notifications (via Service Worker or window.Notification)
  useEffect(() => {
    const onOpenAlert = (e: Event) => {
      const detail = (e as CustomEvent).detail || {};
      openAlertDestination(detail);
    };
    const onSwMessage = (event: MessageEvent) => {
      if (event?.data?.type === "ROTORCRAFT_NOTIFICATION_CLICK") {
        openAlertDestination(event.data.payload || {});
      }
    };

    window.addEventListener(OPEN_MESSAGE_ALERT_EVENT, onOpenAlert);
    if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.addEventListener("message", onSwMessage);
    }
    return () => {
      window.removeEventListener(OPEN_MESSAGE_ALERT_EVENT, onOpenAlert);
      if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
        navigator.serviceWorker.removeEventListener("message", onSwMessage);
      }
    };
  }, [openAlertDestination]);

  // Present an alert via Sound + Native OS Device Notification + On-Screen Pop-Up
  const presentAlert = useCallback(
    (alert: IncomingMessageAlert, options?: { forcePopup?: boolean; forceSound?: boolean }) => {
      const activelyViewing =
        !options?.forcePopup && MessageNotificationEngine.isUserActivelyViewingAlert(alert);

      // 1. Always play audible notification chime (unless muted)
      MessageNotificationEngine.playAlertSound(alert.soundVariant, {
        force: options?.forceSound,
      });

      // 2. If user is not already looking directly at this exact active thread in a focused tab,
      //    fire BOTH a native OS/device notification AND a prominent on-screen pop-up!
      if (!activelyViewing) {
        MessageNotificationEngine.showDeviceNotification(alert).catch(() => {});

        setActivePopups((prev) => {
          const withoutDup = prev.filter((item) => item.alert.id !== alert.id);
          const next: ActivePopupItem[] = [
            { alert, createdLocalMs: Date.now(), paused: false },
            ...withoutDup,
          ].slice(0, MAX_VISIBLE_POPUPS);
          return next;
        });
        const isOneShot =
          !alert.isTest &&
          (alert.type === "USER_TICKET_CREATED" ||
            alert.type === "USER_TICKET_RESOLVED" ||
            alert.type === "UNOPENED_24H_REMINDER" ||
            alert.type === "SYSTEM_ISSUE_DAILY_REMINDER");
        scheduleAutoDismiss(alert.id, POPUP_AUTO_DISMISS_MS, isOneShot ? alert.id : undefined);
      }
    },
    [scheduleAutoDismiss]
  );

  // Listen for manual "Test Alert" triggers from Admin Console / Chat Widget / Bell
  useEffect(() => {
    const onTestAlert = (e: Event) => {
      const testAlert = (e as CustomEvent<IncomingMessageAlert>).detail;
      if (!testAlert) return;
      presentAlert(testAlert, { forcePopup: true, forceSound: true });
    };
    window.addEventListener(TRIGGER_TEST_ALERT_EVENT, onTestAlert);
    return () => {
      window.removeEventListener(TRIGGER_TEST_ALERT_EVENT, onTestAlert);
    };
  }, [presentAlert]);

  // Evaluate incoming support chat state and trigger alerts for any newly arrived unseen messages
  const processChatState = useCallback(
    (state: SupportChatState) => {
      const actor = currentUserRef.current;
      if (!actor || !actor.id || !actor.email) {
        setUnreadCount(0);
        return;
      }

      const incoming = extractIncomingMessageAlerts(state, actor);
      setUnreadCount(incoming.length);

      // Dismiss any visible pop-up whose underlying message has now been read
      const activeUnreadIds = new Set(incoming.map((a) => a.id));
      setActivePopups((prev) =>
        prev.filter((item) => item.alert.isTest || activeUnreadIds.has(item.alert.id))
      );

      if (incoming.length === 0) return;

      const alertedSet = MessageNotificationEngine.getAlertedIds(actor.id);
      const newlyArrived = incoming.filter((a) => !a.alreadyAlerted && !alertedSet.has(a.id));
      if (newlyArrived.length === 0) return;

      MessageNotificationEngine.markAlertedIds(
        actor.id,
        newlyArrived.map((a) => a.id)
      );

      // Persist alerted receipts on the server so these notifications NEVER repeat on future logins or devices
      const realNotifIds = newlyArrived
        .map((a) => a.id)
        .filter((id) => Boolean(id) && !id.startsWith("thread_"));
      if (realNotifIds.length > 0) {
        SupportChatManager.markNotificationsAlerted(actor.id, realNotifIds, {
          userScoped: !SupportChatManager.canAccessLiveChat(actor),
          userEmail: actor.email,
        }).catch(() => {});
      }

      // Present newest up to 3 alerts (play sound once for the highest-priority alert so it doesn't overlap)
      const toShow = newlyArrived.slice(0, MAX_VISIBLE_POPUPS);
      toShow.forEach((alert, idx) => {
        if (idx === 0) {
          presentAlert(alert);
        } else {
          // For additional simultaneous alerts, show popup & device notification without double-stacking audio
          if (!MessageNotificationEngine.isUserActivelyViewingAlert(alert)) {
            MessageNotificationEngine.showDeviceNotification(alert).catch(() => {});
            setActivePopups((prev) => {
              const withoutDup = prev.filter((item) => item.alert.id !== alert.id);
              return [
                ...withoutDup,
                { alert, createdLocalMs: Date.now(), paused: false },
              ].slice(0, MAX_VISIBLE_POPUPS);
            });
            const isOneShot =
              !alert.isTest &&
              (alert.type === "USER_TICKET_CREATED" ||
                alert.type === "USER_TICKET_RESOLVED" ||
                alert.type === "UNOPENED_24H_REMINDER" ||
                alert.type === "SYSTEM_ISSUE_DAILY_REMINDER");
            scheduleAutoDismiss(alert.id, POPUP_AUTO_DISMISS_MS, isOneShot ? alert.id : undefined);
          }
        }
      });
    },
    [presentAlert, scheduleAutoDismiss]
  );

  // Active live polling + cross-tab storage synchronization
  // Runs for all authenticated users (using redacted user-scoped polling for non-admins)
  // so ticket creation & resolution notifications reach every associated user.
  const pollUserId = currentUser?.id || "";
  const pollUserEmail = currentUser?.email || "";
  const hasAuthenticatedUser = Boolean(pollUserId && pollUserEmail);
  useEffect(() => {
    if (!hasAuthenticatedUser) {
      setUnreadCount(0);
      return;
    }

    let active = true;
    const userScoped = !isChatAdmin;
    const syncFromCache = () => {
      if (!active) return;
      processChatState(SupportChatManager.getCachedState({ userScoped }));
    };
    const pollServer = async () => {
      const next = await SupportChatManager.fetchState(
        userScoped
          ? { force: true, userScope: { userId: pollUserId, userEmail: pollUserEmail } }
          : { force: true }
      );
      if (!active) return;
      processChatState(next);
    };

    syncFromCache();
    pollServer();

    const interval = setInterval(pollServer, isMessagingEligible ? 4000 : 8000);
    const onStorage = (e: StorageEvent) => {
      if (
        !e.key ||
        e.key === (userScoped ? SUPPORT_CHAT_USER_CACHE_KEY : SUPPORT_CHAT_CACHE_KEY)
      ) {
        syncFromCache();
      }
    };
    const onFocusOrVisible = () => {
      if (document.visibilityState === "visible") {
        pollServer();
      }
    };

    window.addEventListener("rotorcraft_support_chat_updated", syncFromCache);
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", onFocusOrVisible);
    document.addEventListener("visibilitychange", onFocusOrVisible);

    return () => {
      active = false;
      clearInterval(interval);
      window.removeEventListener("rotorcraft_support_chat_updated", syncFromCache);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", onFocusOrVisible);
      document.removeEventListener("visibilitychange", onFocusOrVisible);
    };
  }, [hasAuthenticatedUser, isMessagingEligible, isChatAdmin, pollUserId, pollUserEmail, processChatState]);

  // Flash browser tab title when unread messages exist
  useEffect(() => {
    if (typeof document === "undefined") return;
    if (!baseTitleRef.current) {
      baseTitleRef.current = document.title.replace(/^\(\d+\)\s+New Message!?\s+•\s+/i, "");
    }
    const baseTitle = baseTitleRef.current || "Rotorcraft Academy";

    if (unreadCount <= 0) {
      document.title = baseTitle;
      return;
    }

    let toggle = false;
    const updateTitle = () => {
      toggle = !toggle;
      document.title = toggle
        ? `(${unreadCount}) New Message! • ${baseTitle}`
        : `🔔 ${unreadCount} Unread Message${unreadCount === 1 ? "" : "s"} • ${baseTitle}`;
    };
    updateTitle();
    const timer = setInterval(updateTitle, 1600);
    return () => {
      clearInterval(timer);
      document.title = baseTitle;
    };
  }, [unreadCount]);

  // Cleanup active timers on unmount
  useEffect(() => {
    const map = timersRef.current;
    return () => {
      map.forEach((t) => clearTimeout(t));
      map.clear();
    };
  }, []);

  const handleEnableDeviceNotifications = async () => {
    const result = await MessageNotificationEngine.requestDevicePermission();
    setPermission(result);
    if (result === "granted") {
      MessageNotificationEngine.setSoundEnabled(true);
      setSoundEnabled(true);
      MessageNotificationEngine.playAlertSound("TEST", { force: true });
      MessageNotificationEngine.showDeviceNotification({
        id: `welcome_${Date.now()}`,
        type: "NEW_USER_MESSAGE",
        badgeLabel: "DEVICE ALERTS ACTIVE",
        title: "Rotorcraft Academy Alerts Enabled",
        senderName: "Rotorcraft Academy",
        body: "You will now receive on-screen device pop-ups with sound whenever a new message arrives.",
        createdAt: new Date().toISOString(),
        targetUrl: isChatAdmin ? "/admin/support-chat" : "#support-chat",
        openWidget: !isChatAdmin,
        soundVariant: "TEST",
        accent: "cyan",
        isTest: true,
      }).catch(() => {});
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

  const handlePausePopup = (id: string) => {
    clearPopupTimer(id);
    setActivePopups((prev) =>
      prev.map((item) => (item.alert.id === id ? { ...item, paused: true } : item))
    );
  };

  const handleResumePopup = (id: string) => {
    setActivePopups((prev) =>
      prev.map((item) => (item.alert.id === id ? { ...item, paused: false } : item))
    );
    scheduleAutoDismiss(id, 10000);
  };

  if (!mounted || !hasAuthenticatedUser) return null;

  const showPermissionPrompt =
    isMessagingEligible &&
    permission === "default" &&
    !promptDismissed &&
    activePopups.length === 0;

  if (!showPermissionPrompt && activePopups.length === 0) return null;

  const getAccentClasses = (accent: IncomingMessageAlert["accent"]) => {
    switch (accent) {
      case "emerald":
        return {
          border: "border-emerald-400",
          glow: "shadow-[0_20px_55px_-10px_rgba(16,185,129,0.58)]",
          badge: "bg-emerald-400 text-indigo-950",
          bar: "bg-emerald-400",
          iconBg: "bg-emerald-500/20 border-emerald-400/50 text-emerald-300",
          cta: "bg-emerald-400 hover:bg-emerald-300 text-indigo-950",
        };
      case "rose":
        return {
          border: "border-rose-500",
          glow: "shadow-[0_20px_55px_-10px_rgba(244,63,94,0.6)]",
          badge: "bg-rose-500 text-white",
          bar: "bg-rose-500",
          iconBg: "bg-rose-500/20 border-rose-400/50 text-rose-300",
          cta: "bg-rose-500 hover:bg-rose-400 text-white",
        };
      case "amber":
        return {
          border: "border-amber-400",
          glow: "shadow-[0_20px_55px_-10px_rgba(245,158,11,0.55)]",
          badge: "bg-amber-400 text-indigo-950",
          bar: "bg-amber-400",
          iconBg: "bg-amber-500/20 border-amber-400/50 text-amber-300",
          cta: "bg-amber-400 hover:bg-amber-300 text-indigo-950",
        };
      case "purple":
        return {
          border: "border-purple-400",
          glow: "shadow-[0_20px_55px_-10px_rgba(168,85,247,0.55)]",
          badge: "bg-purple-400 text-indigo-950",
          bar: "bg-purple-400",
          iconBg: "bg-purple-500/20 border-purple-400/50 text-purple-300",
          cta: "bg-purple-400 hover:bg-purple-300 text-indigo-950",
        };
      case "cyan":
      default:
        return {
          border: "border-cyan-400",
          glow: "shadow-[0_20px_55px_-10px_rgba(6,182,212,0.6)]",
          badge: "bg-cyan-400 text-indigo-950",
          bar: "bg-cyan-400",
          iconBg: "bg-cyan-500/20 border-cyan-400/50 text-cyan-300",
          cta: "bg-cyan-400 hover:bg-cyan-300 text-indigo-950",
        };
    }
  };

  const renderTypeIcon = (type: IncomingMessageAlert["type"]) => {
    if (type === "USER_TICKET_RESOLVED") {
      return <CheckCircle2 className="w-5 h-5" />;
    }
    if (type === "USER_TICKET_CREATED") {
      return <Ticket className="w-5 h-5" />;
    }
    if (type === "SYSTEM_ISSUE_CREATED" || type === "SYSTEM_ISSUE_DAILY_REMINDER") {
      return <ShieldAlert className="w-5 h-5" />;
    }
    if (type === "ADMIN_PING") {
      return <AtSign className="w-5 h-5" />;
    }
    if (type === "UNOPENED_24H_REMINDER") {
      return <Clock className="w-5 h-5" />;
    }
    return <BellRing className="w-5 h-5 animate-bellRing" />;
  };

  return createPortal(
    <div
      aria-live="assertive"
      aria-atomic="true"
      className="fixed top-4 right-4 left-4 sm:left-auto sm:w-[420px] z-[99990] flex flex-col gap-3 pointer-events-none"
    >
      {/* Active High-Visibility Incoming Message Pop-Ups */}
      {activePopups.map(({ alert, paused }) => {
        const theme = getAccentClasses(alert.accent);
        const isTicketAlert =
          alert.type === "USER_TICKET_CREATED" || alert.type === "USER_TICKET_RESOLVED";
        const ctaLabel = alert.isTest
          ? "Got It"
          : isTicketAlert
          ? alert.openWidget
            ? "View Ticket"
            : "Acknowledge"
          : "Open & Reply";
        return (
          <div
            key={alert.id}
            role="alert"
            onMouseEnter={() => handlePausePopup(alert.id)}
            onMouseLeave={() => handleResumePopup(alert.id)}
            className={`pointer-events-auto relative overflow-hidden rounded-2xl bg-indigo-950 text-white border-2 ${theme.border} ${theme.glow} animate-popSlideIn`}
          >
            {/* Animated Countdown Strip */}
            <div className="h-1.5 w-full bg-white/10 overflow-hidden">
              <div
                className={`h-full ${theme.bar}`}
                style={{
                  animation: paused
                    ? "none"
                    : `shrinkProgress ${POPUP_AUTO_DISMISS_MS}ms linear forwards`,
                }}
              />
            </div>

            <div className="p-4 space-y-3">
              {/* Header Row */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`relative w-11 h-11 rounded-xl border flex items-center justify-center flex-shrink-0 ${theme.iconBg}`}
                  >
                    {renderTypeIcon(alert.type)}
                    <span className="absolute -top-1 -right-1 flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-85" />
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500 ring-2 ring-indigo-950" />
                    </span>
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`text-[10px] font-mono font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${theme.badge}`}
                      >
                        {alert.badgeLabel}
                      </span>
                      <span className="text-[10px] font-mono text-slate-300">Just now</span>
                    </div>
                    <h4 className="text-sm font-black text-white leading-snug mt-1 truncate">
                      {alert.title}
                    </h4>
                    {alert.senderMeta && (
                      <p className="text-[11px] font-mono text-cyan-300/90 truncate">
                        {alert.senderMeta}
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    dismissPopup(alert.id);
                    const actor = currentUserRef.current;
                    if (!alert.isTest && actor?.id && alert.id) {
                      if (!alert.id.startsWith("thread_")) {
                        SupportChatManager.markNotificationsRead(actor.id, [alert.id], {
                          userScoped: !SupportChatManager.canAccessLiveChat(actor),
                          userEmail: actor.email,
                        }).catch(() => {});
                      } else if (alert.chatId) {
                        if (SupportChatManager.canAccessLiveChat(actor)) {
                          SupportChatManager.markOpenedByAdmin(alert.chatId, actor.id, actor.email).catch(() => {});
                        } else {
                          SupportChatManager.markOpenedByUser(alert.chatId, actor.id, actor.email).catch(() => {});
                        }
                      }
                    }
                  }}
                  className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer flex-shrink-0"
                  aria-label="Dismiss notification"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Message Preview Box */}
              <div className="rounded-xl bg-white/10 border border-white/15 px-3.5 py-2.5 text-xs text-slate-100 leading-relaxed flex items-start gap-2">
                <MessageSquare className="w-3.5 h-3.5 text-cyan-300 flex-shrink-0 mt-0.5" />
                <p className="line-clamp-3 break-words font-medium">{alert.body}</p>
              </div>

              {/* Action Row */}
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleToggleSound}
                    className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 transition-colors cursor-pointer"
                    title={soundEnabled ? "Mute alert sound" : "Unmute alert sound"}
                  >
                    {soundEnabled ? (
                      <Volume2 className="w-4 h-4 text-cyan-300" />
                    ) : (
                      <VolumeX className="w-4 h-4 text-slate-400" />
                    )}
                  </button>
                  {permission === "default" && (
                    <button
                      type="button"
                      onClick={handleEnableDeviceNotifications}
                      className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-[11px] font-bold text-cyan-200 transition-colors cursor-pointer flex items-center gap-1"
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>Device Pop-ups</span>
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    openAlertDestination({
                      alertId: alert.id,
                      chatId: alert.chatId,
                      issueId: alert.issueId,
                      targetUrl: alert.targetUrl,
                      openWidget: alert.openWidget,
                      isTest: alert.isTest,
                    })
                  }
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl font-black text-xs shadow-lg transition-all cursor-pointer ${theme.cta}`}
                >
                  <span>{ctaLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        );
      })}

      {/* One-Click Native OS/Device Notification Permission Banner */}
      {showPermissionPrompt && (
        <div className="pointer-events-auto rounded-2xl bg-indigo-950/95 backdrop-blur-md text-white border border-cyan-400/60 shadow-2xl p-3.5 flex items-start gap-3 animate-popSlideIn">
          <div className="w-9 h-9 rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 flex items-center justify-center flex-shrink-0">
            <BellRing className="w-4 h-4" />
          </div>
          <div className="flex-1 min-w-0 space-y-2">
            <div>
              <p className="text-xs font-black text-white">
                Enable Device Pop-Up &amp; Sound Alerts
              </p>
              <p className="text-[11px] text-slate-300 leading-snug mt-0.5">
                Get instant OS pop-up notifications with sound on this device whenever a live message arrives — even if this tab is in the background.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleEnableDeviceNotifications}
                className="px-3 py-1.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-indigo-950 font-black text-[11px] transition-colors cursor-pointer"
              >
                Enable Alerts
              </button>
              <button
                type="button"
                onClick={() => {
                  MessageNotificationEngine.dismissPermissionPrompt();
                  setPromptDismissed(true);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 font-semibold text-[11px] transition-colors cursor-pointer"
              >
                Later
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              MessageNotificationEngine.dismissPermissionPrompt();
              setPromptDismissed(true);
            }}
            className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
            aria-label="Close prompt"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>,
    document.body
  );
}
