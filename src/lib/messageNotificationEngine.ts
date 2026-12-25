import {
  SupportChatState,
  SupportChatThread,
  SupportNotificationItem,
  SupportNotificationType,
  UserProfile,
} from "@/types";
import { SupportChatManager } from "@/lib/supportChatManager";
import { UserManager } from "@/lib/userManager";

export type AlertSoundVariant = "MESSAGE" | "PING" | "URGENT" | "TEST";
export type DeviceNotificationPermission = "granted" | "denied" | "default" | "unsupported";

export interface IncomingMessageAlert {
  id: string;
  type: SupportNotificationType;
  badgeLabel: string;
  title: string;
  senderName: string;
  senderMeta?: string;
  body: string;
  createdAt: string;
  chatId?: string;
  issueId?: string;
  targetUrl: string;
  openWidget: boolean;
  soundVariant: AlertSoundVariant;
  accent: "cyan" | "rose" | "amber" | "purple" | "emerald";
  isTest?: boolean;
  alreadyAlerted?: boolean;
}

export interface ActiveChatContext {
  isWidgetOpen: boolean;
  activeAdminChatId: string | null;
}

const SOUND_PREF_KEY = "rotorcraft_msg_sound_enabled_v1";
const PERMISSION_PROMPT_DISMISSED_KEY = "rotorcraft_device_notif_prompt_dismissed_v1";
const ALERTED_IDS_PREFIX = "rotorcraft_alerted_msg_ids_v1_";
const MAX_STORED_ALERT_IDS = 300;

export const OPEN_MESSAGE_ALERT_EVENT = "rotorcraft_open_message_alert";
export const OPEN_SUPPORT_WIDGET_EVENT = "rotorcraft_open_support_widget";
export const TRIGGER_TEST_ALERT_EVENT = "rotorcraft_trigger_test_message_alert";
export const NOTIFICATION_PREFS_UPDATED_EVENT = "rotorcraft_notification_prefs_updated";

function getBadgeAndMetaForType(
  type: SupportNotificationType
): Pick<IncomingMessageAlert, "badgeLabel" | "soundVariant" | "accent"> {
  switch (type) {
    case "ADMIN_PING":
      return { badgeLabel: "TAGGED IN SUPPORT CHAT", soundVariant: "PING", accent: "purple" };
    case "UNOPENED_24H_REMINDER":
      return { badgeLabel: "24H UNOPENED REMINDER", soundVariant: "URGENT", accent: "amber" };
    case "SYSTEM_ISSUE_CREATED":
      return { badgeLabel: "NEW SYSTEM ISSUE", soundVariant: "URGENT", accent: "rose" };
    case "SYSTEM_ISSUE_DAILY_REMINDER":
      return { badgeLabel: "DAILY ISSUE REMINDER", soundVariant: "URGENT", accent: "rose" };
    case "USER_TICKET_CREATED":
      return { badgeLabel: "SUPPORT TICKET CREATED", soundVariant: "MESSAGE", accent: "amber" };
    case "USER_TICKET_RESOLVED":
      return { badgeLabel: "SUPPORT TICKET RESOLVED", soundVariant: "MESSAGE", accent: "emerald" };
    case "ADMIN_REPLY":
      return { badgeLabel: "CUSTOMER SUPPORT REPLY", soundVariant: "MESSAGE", accent: "cyan" };
    case "NEW_USER_MESSAGE":
    default:
      return { badgeLabel: "NEW SUPPORT MESSAGE", soundVariant: "MESSAGE", accent: "cyan" };
  }
}

/**
 * Pure helper that inspects the live support chat state for a given actor and returns
 * all currently unread incoming message/support/ticket alerts that should notify the user.
 */
export function extractIncomingMessageAlerts(
  state: SupportChatState,
  actor?: UserProfile | null
): IncomingMessageAlert[] {
  if (!actor || !actor.id || !actor.email) return [];

  const isChatAdmin = SupportChatManager.canAccessLiveChat(actor);
  const canUseWidget = !isChatAdmin && UserManager.canUseLiveSupportChat(actor);

  const threadsById = new Map<string, SupportChatThread>();
  for (const t of state.threads || []) {
    if (t?.id) threadsById.set(t.id, t);
  }

  const alerts: IncomingMessageAlert[] = [];
  const coveredChatIds = new Set<string>();
  const seenIds = new Set<string>();

  const relevantNotifs: SupportNotificationItem[] = SupportChatManager.getNotificationsForActor(
    state,
    actor
  );

  for (const notif of relevantNotifs) {
    if (!notif || !notif.id) continue;

    // Track chatIds that already have a real notification (even if read or previously alerted)
    // so dismissing a notification never causes the fallback thread loop to re-fire a duplicate pop-up.
    if (
      notif.chatId &&
      (notif.type === "ADMIN_REPLY" ||
        notif.type === "NEW_USER_MESSAGE" ||
        notif.type === "UNOPENED_24H_REMINDER")
    ) {
      coveredChatIds.add(notif.chatId);
    }

    const isUnread = !SupportChatManager.isNotificationReadByActor(notif, actor);
    if (!isUnread) continue;

    const isUserTicketNotif =
      notif.type === "USER_TICKET_CREATED" || notif.type === "USER_TICKET_RESOLVED";

    // Users without live chat widget permission still receive ticket creation & resolution notifications
    // addressed directly to them, while regular chat notifications remain restricted to eligible users.
    if (!isChatAdmin && !canUseWidget && !isUserTicketNotif) {
      continue;
    }

    if (seenIds.has(notif.id)) continue;
    seenIds.add(notif.id);

    const thread = notif.chatId ? threadsById.get(notif.chatId) : undefined;
    if (notif.chatId) coveredChatIds.add(notif.chatId);

    const isIssue =
      notif.type === "SYSTEM_ISSUE_CREATED" || notif.type === "SYSTEM_ISSUE_DAILY_REMINDER";
    const meta = getBadgeAndMetaForType(notif.type);

    const openWidget = isChatAdmin ? false : canUseWidget;
    const targetUrl = isChatAdmin
      ? isIssue
        ? "/admin/tickets"
        : notif.chatId
        ? `/admin/support-chat?chatId=${encodeURIComponent(notif.chatId)}`
        : "/admin/support-chat"
      : canUseWidget
      ? "#support-chat"
      : "#ticket-update";

    // Users must NEVER see support team member names; always present as Customer Support.
    const senderName = isUserTicketNotif
      ? "Customer Support"
      : openWidget || notif.type === "ADMIN_REPLY"
      ? "Customer Support"
      : thread?.userName ||
        (isIssue ? "Support Team Escalation" : "Live Support Alert");

    const senderMeta = isUserTicketNotif
      ? `${notif.issueId ? `Ticket ${notif.issueId} • ` : ""}Rotorcraft Academy Support Team`
      : openWidget || notif.type === "ADMIN_REPLY"
      ? "Rotorcraft Academy Support Team"
      : thread
      ? `${thread.userEmail}${thread.flightSchool ? ` • ${thread.flightSchool}` : ""}`
      : undefined;

    alerts.push({
      id: notif.id,
      type: notif.type,
      badgeLabel: meta.badgeLabel,
      title: notif.title || (openWidget ? "New Reply from Customer Support" : `New Message from ${senderName}`),
      senderName,
      senderMeta,
      body: notif.message || thread?.lastMessagePreview || "You have a new message.",
      createdAt: notif.createdAt || thread?.lastMessageAt || new Date().toISOString(),
      chatId: notif.chatId,
      issueId: notif.issueId,
      targetUrl,
      openWidget,
      soundVariant: meta.soundVariant,
      accent: meta.accent,
      alreadyAlerted: SupportChatManager.isNotificationAlertedForActor(notif, actor),
    });
  }

  // Fallback safety net: if an unread thread has no corresponding unread notification item
  // (e.g. legacy/merged thread state), still surface an alert for its newest incoming message.
  for (const thread of state.threads || []) {
    if (!thread || !thread.id || coveredChatIds.has(thread.id)) continue;

    if (isChatAdmin && thread.unreadForAdmin && thread.lastMessageBy === "USER") {
      const latestUserMsg = [...(thread.messages || [])]
        .reverse()
        .find((m) => m.senderRole === "USER");
      const fallbackId = `thread_admin_${thread.id}_${latestUserMsg?.id || thread.lastMessageAt}`;
      if (seenIds.has(fallbackId)) continue;
      seenIds.add(fallbackId);

      const meta = getBadgeAndMetaForType("NEW_USER_MESSAGE");
      alerts.push({
        id: fallbackId,
        type: "NEW_USER_MESSAGE",
        badgeLabel: meta.badgeLabel,
        title: `New Live Support Message from ${thread.userName}`,
        senderName: thread.userName,
        senderMeta: `${thread.userEmail}${thread.flightSchool ? ` • ${thread.flightSchool}` : ""}`,
        body: latestUserMsg?.body || thread.lastMessagePreview || "Sent a new support message.",
        createdAt: latestUserMsg?.createdAt || thread.lastMessageAt,
        chatId: thread.id,
        targetUrl: `/admin/support-chat?chatId=${encodeURIComponent(thread.id)}`,
        openWidget: false,
        soundVariant: meta.soundVariant,
        accent: meta.accent,
      });
    } else if (
      canUseWidget &&
      thread.unreadForUser &&
      (thread.userId === actor.id ||
        thread.userEmail.toLowerCase() === actor.email.toLowerCase())
    ) {
      const latestAdminMsg = [...(thread.messages || [])]
        .reverse()
        .find((m) => m.senderRole === "ADMIN" && !m.internalOnly);
      const fallbackId = `thread_user_${thread.id}_${latestAdminMsg?.id || thread.lastMessageAt}`;
      if (seenIds.has(fallbackId)) continue;
      seenIds.add(fallbackId);

      const meta = getBadgeAndMetaForType("ADMIN_REPLY");
      alerts.push({
        id: fallbackId,
        type: "ADMIN_REPLY",
        badgeLabel: meta.badgeLabel,
        title: "Customer Support Replied",
        senderName: "Customer Support",
        senderMeta: "Rotorcraft Academy Support Team",
        body: latestAdminMsg?.body || thread.lastMessagePreview || "Customer Support sent you a reply.",
        createdAt: latestAdminMsg?.createdAt || thread.lastMessageAt,
        chatId: thread.id,
        targetUrl: "#support-chat",
        openWidget: true,
        soundVariant: meta.soundVariant,
        accent: meta.accent,
      });
    }
  }

  return alerts.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export class MessageNotificationEngine {
  private static audioCtx: AudioContext | null = null;
  private static audioUnlocked = false;
  private static unlockListenersInstalled = false;
  private static swRegistrationPromise: Promise<ServiceWorkerRegistration | null> | null = null;
  private static activeContext: ActiveChatContext = {
    isWidgetOpen: false,
    activeAdminChatId: null,
  };

  private static isBrowser(): boolean {
    return typeof window !== "undefined";
  }

  public static setActiveChatContext(patch: Partial<ActiveChatContext>): void {
    this.activeContext = {
      ...this.activeContext,
      ...patch,
    };
  }

  public static getActiveChatContext(): ActiveChatContext {
    return { ...this.activeContext };
  }

  /**
   * Returns true ONLY when the user has the app tab actively focused AND is already
   * viewing the exact conversation referenced by this alert.
   */
  public static isUserActivelyViewingAlert(alert: IncomingMessageAlert): boolean {
    if (!this.isBrowser()) return false;
    const tabFocused =
      typeof document !== "undefined" &&
      document.visibilityState === "visible" &&
      (typeof document.hasFocus !== "function" || document.hasFocus());
    if (!tabFocused) return false;

    if (alert.openWidget) {
      return this.activeContext.isWidgetOpen;
    }
    if (alert.chatId && this.activeContext.activeAdminChatId) {
      return this.activeContext.activeAdminChatId === alert.chatId;
    }
    return false;
  }

  public static isSoundEnabled(): boolean {
    if (!this.isBrowser()) return true;
    try {
      const raw = localStorage.getItem(SOUND_PREF_KEY);
      if (raw === null) return true; // ON by default so notifications are never silent
      return raw !== "false";
    } catch {
      return true;
    }
  }

  public static setSoundEnabled(enabled: boolean): void {
    if (!this.isBrowser()) return;
    try {
      localStorage.setItem(SOUND_PREF_KEY, enabled ? "true" : "false");
      window.dispatchEvent(new Event(NOTIFICATION_PREFS_UPDATED_EVENT));
    } catch {}
  }

  public static isPermissionPromptDismissed(): boolean {
    if (!this.isBrowser()) return false;
    try {
      const raw = localStorage.getItem(PERMISSION_PROMPT_DISMISSED_KEY);
      return Boolean(raw);
    } catch {
      return false;
    }
  }

  public static dismissPermissionPrompt(): void {
    if (!this.isBrowser()) return;
    try {
      localStorage.setItem(PERMISSION_PROMPT_DISMISSED_KEY, String(Date.now()));
      window.dispatchEvent(new Event(NOTIFICATION_PREFS_UPDATED_EVENT));
    } catch {}
  }

  public static getDevicePermission(): DeviceNotificationPermission {
    if (!this.isBrowser() || typeof Notification === "undefined") {
      return "unsupported";
    }
    return Notification.permission as DeviceNotificationPermission;
  }

  public static async ensureServiceWorker(): Promise<ServiceWorkerRegistration | null> {
    if (!this.isBrowser() || !("serviceWorker" in navigator)) return null;
    if (!this.swRegistrationPromise) {
      this.swRegistrationPromise = navigator.serviceWorker
        .register("/notification-sw.js", { scope: "/" })
        .catch(() => null);
    }
    return this.swRegistrationPromise;
  }

  public static async requestDevicePermission(): Promise<DeviceNotificationPermission> {
    if (!this.isBrowser() || typeof Notification === "undefined") {
      return "unsupported";
    }
    this.unlockAudio();
    this.ensureServiceWorker().catch(() => {});

    if (Notification.permission === "granted" || Notification.permission === "denied") {
      window.dispatchEvent(new Event(NOTIFICATION_PREFS_UPDATED_EVENT));
      return Notification.permission as DeviceNotificationPermission;
    }

    try {
      const result = await new Promise<NotificationPermission>((resolve) => {
        const maybePromise = Notification.requestPermission((perm) => resolve(perm));
        if (maybePromise && typeof maybePromise.then === "function") {
          maybePromise.then(resolve).catch(() => resolve(Notification.permission));
        }
      });
      if (result === "granted") {
        await this.ensureServiceWorker();
      }
      window.dispatchEvent(new Event(NOTIFICATION_PREFS_UPDATED_EVENT));
      return result as DeviceNotificationPermission;
    } catch {
      return Notification.permission as DeviceNotificationPermission;
    }
  }

  private static getOrCreateAudioContext(): AudioContext | null {
    if (!this.isBrowser()) return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.audioCtx || this.audioCtx.state === "closed") {
      try {
        this.audioCtx = new AudioCtx();
      } catch {
        return null;
      }
    }
    return this.audioCtx;
  }

  public static unlockAudio(): void {
    const ctx = this.getOrCreateAudioContext();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      ctx
        .resume()
        .then(() => {
          this.audioUnlocked = true;
        })
        .catch(() => {});
    } else if (ctx.state === "running") {
      this.audioUnlocked = true;
    }
    // Prime iOS/Safari audio pipeline silently on user gesture
    try {
      const buffer = ctx.createBuffer(1, 1, 22050);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0);
    } catch {}
  }

  public static installAudioUnlockListeners(): void {
    if (!this.isBrowser() || this.unlockListenersInstalled) return;
    this.unlockListenersInstalled = true;

    const handleGesture = () => {
      this.unlockAudio();
      if (this.audioUnlocked && this.audioCtx?.state === "running") {
        window.removeEventListener("pointerdown", handleGesture, true);
        window.removeEventListener("click", handleGesture, true);
        window.removeEventListener("keydown", handleGesture, true);
        window.removeEventListener("touchstart", handleGesture, true);
      }
    };

    window.addEventListener("pointerdown", handleGesture, { capture: true, passive: true });
    window.addEventListener("click", handleGesture, { capture: true, passive: true });
    window.addEventListener("keydown", handleGesture, { capture: true, passive: true });
    window.addEventListener("touchstart", handleGesture, { capture: true, passive: true });
  }

  /**
   * Plays a crisp, clearly audible multi-harmonic notification chime using Web Audio API
   * and triggers vibration on supported mobile devices.
   */
  public static playAlertSound(
    variant: AlertSoundVariant = "MESSAGE",
    options?: { force?: boolean }
  ): boolean {
    if (!this.isBrowser()) return false;
    if (!options?.force && !this.isSoundEnabled()) return false;

    // Vibrate on supported mobile devices (Android)
    try {
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        navigator.vibrate(variant === "URGENT" ? [220, 100, 220, 100, 220] : [180, 90, 180]);
      }
    } catch {}

    const ctx = this.getOrCreateAudioContext();
    if (!ctx) return false;

    const triggerTones = () => {
      try {
        const now = ctx.currentTime + 0.015;
        const master = ctx.createGain();
        master.gain.setValueAtTime(0.42, now);
        master.connect(ctx.destination);

        const playNote = (
          freq: number,
          startOffset: number,
          duration: number,
          peakGain = 0.72
        ) => {
          const t0 = now + startOffset;
          const tEnd = t0 + duration;

          // Primary bell tone
          const osc1 = ctx.createOscillator();
          const gain1 = ctx.createGain();
          osc1.type = "triangle";
          osc1.frequency.setValueAtTime(freq, t0);

          gain1.gain.setValueAtTime(0.0001, t0);
          gain1.gain.linearRampToValueAtTime(peakGain, t0 + 0.014);
          gain1.gain.exponentialRampToValueAtTime(0.0008, tEnd);

          osc1.connect(gain1);
          gain1.connect(master);
          osc1.start(t0);
          osc1.stop(tEnd + 0.02);

          // Bright harmonic shimmer (2x octave overtone for clarity on laptop/phone speakers)
          const osc2 = ctx.createOscillator();
          const gain2 = ctx.createGain();
          osc2.type = "sine";
          osc2.frequency.setValueAtTime(freq * 2, t0);

          gain2.gain.setValueAtTime(0.0001, t0);
          gain2.gain.linearRampToValueAtTime(peakGain * 0.32, t0 + 0.01);
          gain2.gain.exponentialRampToValueAtTime(0.0008, t0 + duration * 0.65);

          osc2.connect(gain2);
          gain2.connect(master);
          osc2.start(t0);
          osc2.stop(t0 + duration * 0.7);
        };

        if (variant === "PING") {
          // 3-note priority cockpit chime: E5 -> A5 -> E6
          playNote(659.25, 0.0, 0.22, 0.75);
          playNote(880.0, 0.12, 0.24, 0.8);
          playNote(1318.51, 0.24, 0.42, 0.85);
        } else if (variant === "URGENT") {
          // Double attention alert chime: A5 -> D6, repeated
          playNote(880.0, 0.0, 0.2, 0.82);
          playNote(1174.66, 0.11, 0.24, 0.85);
          playNote(880.0, 0.34, 0.2, 0.82);
          playNote(1174.66, 0.45, 0.36, 0.88);
        } else {
          // MESSAGE / TEST: Crisp ascending 3-note bell chime (G5 -> C6 -> E6)
          playNote(783.99, 0.0, 0.22, 0.76);
          playNote(1046.5, 0.11, 0.28, 0.85);
          playNote(1318.51, 0.23, 0.4, 0.75);
        }
      } catch {}
    };

    if (ctx.state === "suspended") {
      ctx
        .resume()
        .then(() => {
          this.audioUnlocked = true;
          triggerTones();
        })
        .catch(() => {});
      return false;
    }

    triggerTones();
    return true;
  }

  /**
   * Fires an actual OS / Device Notification (via ServiceWorkerRegistration.showNotification
   * on desktop/mobile where available, with fallback to window.Notification).
   */
  public static async showDeviceNotification(alert: IncomingMessageAlert): Promise<boolean> {
    if (!this.isBrowser() || typeof Notification === "undefined") return false;
    if (Notification.permission !== "granted") return false;

    const title = alert.title || "New Message — Rotorcraft Academy";
    const bodyText =
      alert.senderName && !title.toLowerCase().includes(alert.senderName.toLowerCase())
        ? `${alert.senderName}: ${alert.body}`
        : alert.body;

    const swOptions: NotificationOptions & {
      renotify?: boolean;
      vibrate?: number[];
    } = {
      body: bodyText.slice(0, 220),
      icon: "/notification-icon.png",
      badge: "/notification-badge.png",
      tag: `rotorcraft-msg-${alert.id}`,
      renotify: true,
      requireInteraction: true,
      silent: !this.isSoundEnabled(),
      vibrate: alert.soundVariant === "URGENT" ? [220, 100, 220, 100, 220] : [200, 100, 200],
      data: {
        alertId: alert.id,
        chatId: alert.chatId,
        issueId: alert.issueId,
        targetUrl: alert.targetUrl,
        openWidget: alert.openWidget,
      },
    };

    // Prefer ServiceWorkerRegistration.showNotification (required on Android Chrome & works great on desktop)
    try {
      if ("serviceWorker" in navigator) {
        const reg =
          (await navigator.serviceWorker.getRegistration("/")) ||
          (await this.ensureServiceWorker());
        if (reg && typeof reg.showNotification === "function") {
          await reg.showNotification(title, swOptions);
          return true;
        }
      }
    } catch {
      // Fall through to direct Notification constructor
    }

    try {
      const n = new Notification(title, {
        body: swOptions.body,
        icon: swOptions.icon,
        tag: swOptions.tag,
        requireInteraction: true,
        silent: swOptions.silent,
      });
      n.onclick = () => {
        try {
          window.focus();
        } catch {}
        n.close();
        window.dispatchEvent(
          new CustomEvent(OPEN_MESSAGE_ALERT_EVENT, {
            detail: {
              alertId: alert.id,
              chatId: alert.chatId,
              issueId: alert.issueId,
              targetUrl: alert.targetUrl,
              openWidget: alert.openWidget,
            },
          })
        );
      };
      return true;
    } catch {
      return false;
    }
  }

  public static getAlertedIds(userId: string): Set<string> {
    if (!this.isBrowser() || !userId) return new Set();
    try {
      const raw = localStorage.getItem(`${ALERTED_IDS_PREFIX}${userId}`);
      if (!raw) return new Set();
      const parsed = JSON.parse(raw);
      return new Set(Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : []);
    } catch {
      return new Set();
    }
  }

  public static markAlertedIds(userId: string, ids: string[]): void {
    if (!this.isBrowser() || !userId || ids.length === 0) return;
    try {
      const existing = Array.from(this.getAlertedIds(userId));
      const set = new Set(existing);
      for (const id of ids) {
        if (id) set.add(id);
      }
      const trimmed = Array.from(set).slice(-MAX_STORED_ALERT_IDS);
      localStorage.setItem(`${ALERTED_IDS_PREFIX}${userId}`, JSON.stringify(trimmed));
    } catch {}
  }

  public static triggerTestAlert(actor?: UserProfile | null): void {
    if (!this.isBrowser()) return;
    this.unlockAudio();
    const isAdmin = actor ? SupportChatManager.canAccessLiveChat(actor) : false;
    const testAlert: IncomingMessageAlert = {
      id: `test_${Date.now()}`,
      type: isAdmin ? "NEW_USER_MESSAGE" : "ADMIN_REPLY",
      badgeLabel: "TEST DEVICE ALERT",
      title: isAdmin
        ? "New Live Support Message (Test)"
        : "Customer Support Replied (Test)",
      senderName: isAdmin ? "Rotorcraft Academy Test" : "Customer Support",
      senderMeta: "Sound + On-Screen Pop-Up + Device Notification Active",
      body: "Message notifications are active with audible chime, on-screen pop-up, and device notifications.",
      createdAt: new Date().toISOString(),
      targetUrl: isAdmin ? "/admin/support-chat" : "#support-chat",
      openWidget: !isAdmin,
      soundVariant: "TEST",
      accent: "cyan",
      isTest: true,
    };
    window.dispatchEvent(
      new CustomEvent(TRIGGER_TEST_ALERT_EVENT, { detail: testAlert })
    );
  }
}
