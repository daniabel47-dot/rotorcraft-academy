import crypto from "crypto";
import { readUniversalStore, writeUniversalStore } from "./universalStore";

export const ACTIVE_SESSIONS_STORE_KEY = "active_device_sessions";
export const ACTIVE_SESSIONS_FILE_NAME = "active_device_sessions.json";

/**
 * If a device stops sending heartbeats (e.g., browser killed or computer lost power
 * without clicking Sign Out), the lock automatically expires after 10 minutes.
 * Active tabs heartbeat every 10 seconds to stay continuously fresh.
 */
export const SESSION_ACTIVE_WINDOW_MS = 10 * 60 * 1000;

export interface ActiveDeviceSession {
  userId: string;
  email: string;
  sessionId: string;
  deviceId: string;
  deviceLabel: string;
  signedInAt: string;
  lastSeenAt: string;
}

type SessionMap = Record<string, ActiveDeviceSession>;

function isSessionFresh(session: ActiveDeviceSession | undefined, nowMs = Date.now()): boolean {
  if (!session || !session.lastSeenAt) return false;
  const lastSeenMs = new Date(session.lastSeenAt).getTime();
  if (!Number.isFinite(lastSeenMs)) return false;
  return nowMs - lastSeenMs < SESSION_ACTIVE_WINDOW_MS;
}

async function readSessionMap(): Promise<SessionMap> {
  const raw = await readUniversalStore<SessionMap>(
    ACTIVE_SESSIONS_STORE_KEY,
    ACTIVE_SESSIONS_FILE_NAME,
    {},
    { skipSeedWrite: true }
  );
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {};
  }
  return { ...raw };
}

async function writeSessionMap(map: SessionMap): Promise<void> {
  // Prune stale sessions older than 24 hours to keep storage compact
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  const pruned: SessionMap = {};
  for (const [uid, sess] of Object.entries(map)) {
    if (!sess || !sess.sessionId) continue;
    const t = new Date(sess.lastSeenAt || sess.signedInAt || 0).getTime();
    if (Number.isFinite(t) && t >= cutoff) {
      pruned[uid] = sess;
    }
  }
  await writeUniversalStore(ACTIVE_SESSIONS_STORE_KEY, ACTIVE_SESSIONS_FILE_NAME, pruned);
}

export async function claimDeviceSession(params: {
  userId: string;
  email: string;
  deviceId: string;
  deviceLabel?: string;
  forceTakeover?: boolean;
}): Promise<
  | { ok: true; session: ActiveDeviceSession; tookOverOtherDevice: boolean }
  | { ok: false; code: "ACTIVE_SESSION_EXISTS"; activeSession: ActiveDeviceSession }
> {
  const userId = String(params.userId || "").trim();
  const email = String(params.email || "").trim().toLowerCase();
  const deviceId = String(params.deviceId || "").trim();
  const deviceLabel = String(params.deviceLabel || "Another Device").trim().slice(0, 80);
  const forceTakeover = Boolean(params.forceTakeover);

  const map = await readSessionMap();
  const existing = map[userId];
  const nowIso = new Date().toISOString();

  const otherDeviceIsActive =
    Boolean(existing) &&
    existing.deviceId !== deviceId &&
    isSessionFresh(existing);

  if (otherDeviceIsActive && !forceTakeover) {
    return {
      ok: false,
      code: "ACTIVE_SESSION_EXISTS",
      activeSession: existing,
    };
  }

  // Same device re-logging in, stale session expired, or explicit takeover
  const newSession: ActiveDeviceSession = {
    userId,
    email,
    sessionId:
      existing && existing.deviceId === deviceId && isSessionFresh(existing)
        ? existing.sessionId
        : `sess_${crypto.randomBytes(16).toString("hex")}`,
    deviceId,
    deviceLabel,
    signedInAt:
      existing && existing.deviceId === deviceId && isSessionFresh(existing)
        ? existing.signedInAt
        : nowIso,
    lastSeenAt: nowIso,
  };

  map[userId] = newSession;
  await writeSessionMap(map);

  return {
    ok: true,
    session: newSession,
    tookOverOtherDevice: otherDeviceIsActive && forceTakeover,
  };
}

export async function validateAndHeartbeatSession(params: {
  userId: string;
  sessionId?: string;
  deviceId: string;
}): Promise<{
  valid: boolean;
  reason?: "SIGNED_IN_ELSEWHERE" | "SESSION_EXPIRED" | "NO_ACTIVE_SESSION";
  activeDeviceLabel?: string;
  activeSignedInAt?: string;
  session?: ActiveDeviceSession;
}> {
  const userId = String(params.userId || "").trim();
  const sessionId = String(params.sessionId || "").trim();
  const deviceId = String(params.deviceId || "").trim();

  const map = await readSessionMap();
  const existing = map[userId];

  if (!existing) {
    return { valid: false, reason: "NO_ACTIVE_SESSION" };
  }

  // Another device now holds the active session -> immediately invalidate this device
  if (existing.deviceId !== deviceId || (sessionId && existing.sessionId !== sessionId)) {
    if (isSessionFresh(existing)) {
      return {
        valid: false,
        reason: "SIGNED_IN_ELSEWHERE",
        activeDeviceLabel: existing.deviceLabel,
        activeSignedInAt: existing.signedInAt,
      };
    }
    return { valid: false, reason: "SESSION_EXPIRED" };
  }

  // Same device & matching session: refresh heartbeat timestamp
  const updated: ActiveDeviceSession = {
    ...existing,
    lastSeenAt: new Date().toISOString(),
  };
  map[userId] = updated;
  await writeSessionMap(map);

  return { valid: true, session: updated };
}

export async function releaseDeviceSession(params: {
  userId: string;
  sessionId?: string;
  deviceId?: string;
}): Promise<{ released: boolean }> {
  const userId = String(params.userId || "").trim();
  const sessionId = String(params.sessionId || "").trim();
  const deviceId = String(params.deviceId || "").trim();

  if (!userId) return { released: false };

  const map = await readSessionMap();
  const existing = map[userId];
  if (!existing) return { released: false };

  // Only release if the caller owns the active session (matches sessionId or deviceId)
  const matchesSession = Boolean(sessionId && existing.sessionId === sessionId);
  const matchesDevice = Boolean(deviceId && existing.deviceId === deviceId);

  if (!matchesSession && !matchesDevice) {
    return { released: false };
  }

  delete map[userId];
  await writeSessionMap(map);
  return { released: true };
}
