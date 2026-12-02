"use client";

const DEVICE_ID_STORAGE_KEY = "rotorcraft_device_id_v1";
const ACTIVE_SESSION_STORAGE_KEY = "rotorcraft_active_session_v1";

export interface LocalDeviceSession {
  userId: string;
  sessionId: string;
  deviceId: string;
  deviceLabel: string;
  signedInAt: string;
}

export interface ClaimSessionResult {
  ok: boolean;
  blockedByOtherDevice?: boolean;
  error?: string;
  activeDeviceLabel?: string;
  activeSignedInAt?: string;
  activeLastSeenAt?: string;
  session?: LocalDeviceSession;
}

export interface HeartbeatSessionResult {
  valid: boolean;
  reason?: "SIGNED_IN_ELSEWHERE" | "SESSION_EXPIRED" | "NO_ACTIVE_SESSION" | "NETWORK_SKIP";
  activeDeviceLabel?: string;
}

function generateClientId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, "")}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

export class SessionManager {
  public static getDeviceId(): string {
    if (typeof window === "undefined") return "server";
    try {
      const existing = localStorage.getItem(DEVICE_ID_STORAGE_KEY);
      if (existing && existing.trim().length >= 8) {
        return existing.trim();
      }
      const created = generateClientId("dev");
      localStorage.setItem(DEVICE_ID_STORAGE_KEY, created);
      return created;
    } catch {
      return generateClientId("dev");
    }
  }

  public static getDeviceLabel(): string {
    if (typeof navigator === "undefined") return "Web Browser";
    const ua = navigator.userAgent || "";
    let browser = "Browser";
    if (/Edg\//i.test(ua)) browser = "Edge";
    else if (/OPR\//i.test(ua) || /Opera/i.test(ua)) browser = "Opera";
    else if (/Firefox\//i.test(ua)) browser = "Firefox";
    else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browser = "Chrome";
    else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = "Safari";

    let os = "Device";
    if (/iPhone/i.test(ua)) os = "iPhone";
    else if (/iPad/i.test(ua)) os = "iPad";
    else if (/Android/i.test(ua)) os = "Android";
    else if (/Windows/i.test(ua)) os = "Windows";
    else if (/Macintosh|Mac OS X/i.test(ua)) os = "macOS";
    else if (/Linux/i.test(ua)) os = "Linux";

    return `${browser} on ${os}`;
  }

  public static getLocalSession(): LocalDeviceSession | null {
    if (typeof window === "undefined") return null;
    try {
      const raw = localStorage.getItem(ACTIVE_SESSION_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.userId && parsed.sessionId && parsed.deviceId) {
        return parsed as LocalDeviceSession;
      }
    } catch {
      // ignore storage errors
    }
    return null;
  }

  public static saveLocalSession(session: LocalDeviceSession): void {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(ACTIVE_SESSION_STORAGE_KEY, JSON.stringify(session));
    } catch {
      // ignore storage errors
    }
  }

  public static clearLocalSession(): void {
    if (typeof window === "undefined") return;
    try {
      localStorage.removeItem(ACTIVE_SESSION_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  }

  public static async claimSession(params: {
    userId: string;
    email: string;
    forceTakeover?: boolean;
  }): Promise<ClaimSessionResult> {
    const deviceId = this.getDeviceId();
    const deviceLabel = this.getDeviceLabel();

    try {
      const res = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          action: "login",
          userId: params.userId,
          email: params.email,
          deviceId,
          deviceLabel,
          forceTakeover: Boolean(params.forceTakeover),
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.status === 409 && data?.code === "ACTIVE_SESSION_EXISTS") {
        return {
          ok: false,
          blockedByOtherDevice: true,
          error:
            data.error ||
            "This account is already signed in on another device. Only 1 active device is allowed at a time.",
          activeDeviceLabel: data.activeDeviceLabel,
          activeSignedInAt: data.activeSignedInAt,
          activeLastSeenAt: data.activeLastSeenAt,
        };
      }

      if (!res.ok || !data?.ok || !data?.session) {
        return {
          ok: false,
          error: data?.error || "Unable to start a verified device session. Please try again.",
        };
      }

      const localSession: LocalDeviceSession = {
        userId: data.session.userId,
        sessionId: data.session.sessionId,
        deviceId: data.session.deviceId,
        deviceLabel: data.session.deviceLabel || deviceLabel,
        signedInAt: data.session.signedInAt || new Date().toISOString(),
      };
      this.saveLocalSession(localSession);

      return { ok: true, session: localSession };
    } catch (err) {
      console.error("SessionManager.claimSession error:", err);
      return {
        ok: false,
        error: "Network error while verifying single-device sign-in. Please check your connection and try again.",
      };
    }
  }

  public static async validateHeartbeat(userId: string): Promise<HeartbeatSessionResult> {
    if (!userId) return { valid: false, reason: "NO_ACTIVE_SESSION" };
    const deviceId = this.getDeviceId();
    const local = this.getLocalSession();

    try {
      const res = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          action: "heartbeat",
          userId,
          sessionId: local && local.userId === userId ? local.sessionId : "",
          deviceId,
        }),
      });

      if (!res.ok) {
        return { valid: true, reason: "NETWORK_SKIP" };
      }

      const data = await res.json().catch(() => null);
      if (!data) return { valid: true, reason: "NETWORK_SKIP" };

      if (data.valid && data.session) {
        this.saveLocalSession({
          userId: data.session.userId,
          sessionId: data.session.sessionId,
          deviceId: data.session.deviceId,
          deviceLabel: data.session.deviceLabel || this.getDeviceLabel(),
          signedInAt: data.session.signedInAt || new Date().toISOString(),
        });
        return { valid: true };
      }

      return {
        valid: false,
        reason: data.reason || "SIGNED_IN_ELSEWHERE",
        activeDeviceLabel: data.activeDeviceLabel,
      };
    } catch {
      // Avoid kicking users out during momentary offline blips
      return { valid: true, reason: "NETWORK_SKIP" };
    }
  }

  public static async releaseCurrentSession(explicitUserId?: string): Promise<void> {
    if (typeof window === "undefined") return;
    const local = this.getLocalSession();
    const userId = explicitUserId || local?.userId;
    const sessionId = local?.sessionId || "";
    const deviceId = this.getDeviceId();

    this.clearLocalSession();

    if (!userId) return;

    try {
      await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        keepalive: true,
        body: JSON.stringify({
          action: "logout",
          userId,
          sessionId,
          deviceId,
        }),
      });
    } catch {
      // non-fatal
    }
  }

  public static releaseCurrentSessionBeacon(explicitUserId?: string): void {
    if (typeof window === "undefined") return;
    const local = this.getLocalSession();
    const userId = explicitUserId || local?.userId;
    const sessionId = local?.sessionId || "";
    const deviceId = this.getDeviceId();

    this.clearLocalSession();

    if (!userId) return;

    const payload = JSON.stringify({
      action: "logout",
      userId,
      sessionId,
      deviceId,
    });

    try {
      if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
        navigator.sendBeacon("/api/session", payload);
      } else {
        fetch("/api/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          keepalive: true,
          body: payload,
        }).catch(() => {});
      }
    } catch {
      // non-fatal
    }
  }
}
