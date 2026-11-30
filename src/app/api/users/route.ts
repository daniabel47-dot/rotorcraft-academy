import { NextResponse } from "next/server";
import { INITIAL_USERS, SUPER_ADMIN_USER, DEMO_USER_IDS } from "@/lib/userManager";
import { readUniversalStore, writeUniversalStore } from "@/lib/universalStore";
import { UserProfile } from "@/types";

export const dynamic = "force-dynamic";

const STORE_KEY = "users";
const FILE_NAME = "users.json";
const PERMANENT_EXPIRY_ISO = "2099-12-31T23:59:59Z";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

let userMutationQueue: Promise<unknown> = Promise.resolve();
function withUserLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = userMutationQueue.then(fn, fn);
  userMutationQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

function jsonResponse(payload: unknown, status = 200) {
  return NextResponse.json(payload, { status, headers: NO_STORE_HEADERS });
}

function normalizeUserAccess(u: UserProfile): UserProfile {
  const accessUntilRevoked = u.access_until_revoked !== false;
  return {
    ...u,
    access_until_revoked: accessUntilRevoked,
    access_expires_at: accessUntilRevoked
      ? PERMANENT_EXPIRY_ISO
      : u.access_expires_at || PERMANENT_EXPIRY_ISO,
  };
}

function sanitizeUsersList(list: UserProfile[]): UserProfile[] {
  const emailSeen = new Map<string, UserProfile>();
  for (const raw of list) {
    if (!raw || !raw.id || DEMO_USER_IDS.has(raw.id) || raw.isDemo) continue;
    const cleanEmail = (raw.email || "").trim().toLowerCase();
    if (!cleanEmail) continue;
    const normalized = normalizeUserAccess(raw);
    if (!emailSeen.has(cleanEmail)) {
      emailSeen.set(cleanEmail, normalized);
    }
  }
  if (!emailSeen.has(SUPER_ADMIN_USER.email.toLowerCase())) {
    emailSeen.set(SUPER_ADMIN_USER.email.toLowerCase(), normalizeUserAccess({ ...SUPER_ADMIN_USER }));
  }
  return Array.from(emailSeen.values());
}

export async function GET() {
  try {
    const raw = await readUniversalStore<UserProfile[]>(STORE_KEY, FILE_NAME, INITIAL_USERS);
    const clean = sanitizeUsersList(Array.isArray(raw) ? raw : INITIAL_USERS);
    return jsonResponse(clean);
  } catch (err) {
    console.error("GET /api/users error:", err);
    return jsonResponse(INITIAL_USERS, 500);
  }
}

export async function POST(request: Request) {
  let body: any;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON payload" }, 400);
  }

  return withUserLock(async () => {
    try {
      let existingRaw: UserProfile[];
      try {
        existingRaw = await readUniversalStore<UserProfile[]>(STORE_KEY, FILE_NAME, INITIAL_USERS, {
          throwOnRedisError: true,
        });
      } catch (readErr) {
        console.error("POST /api/users read error (refusing to overwrite store):", readErr);
        return jsonResponse({ error: "User directory temporarily unavailable. Please retry." }, 503);
      }

      const existingUsers = Array.isArray(existingRaw) ? existingRaw : [...INITIAL_USERS];

      if (body && typeof body === "object" && !Array.isArray(body) && body.action === "delete" && body.id) {
        if (body.id === SUPER_ADMIN_USER.id) {
          return jsonResponse({ error: "Primary Super Admin cannot be deleted." }, 400);
        }
        const filtered = sanitizeUsersList(existingUsers.filter((u) => u.id !== body.id));
        await writeUniversalStore(STORE_KEY, FILE_NAME, filtered);
        return jsonResponse({ success: true, count: filtered.length, users: filtered });
      }

      if (Array.isArray(body)) {
        // Lossless merge: preserve EVERY existing universal user and upsert incoming records
        const userMap = new Map<string, UserProfile>();

        existingUsers.forEach((u) => {
          if (u && u.id && !DEMO_USER_IDS.has(u.id) && !u.isDemo) {
            userMap.set(u.id, normalizeUserAccess(u));
          }
        });

        body.forEach((u: UserProfile) => {
          if (!u || !u.id || DEMO_USER_IDS.has(u.id) || u.isDemo) return;
          const prev = userMap.get(u.id);
          userMap.set(
            u.id,
            normalizeUserAccess({
              ...prev,
              ...u,
              hasCompletedTour: Boolean(prev?.hasCompletedTour || u.hasCompletedTour) || undefined,
              tourCompletedAt: prev?.tourCompletedAt || u.tourCompletedAt,
            })
          );
        });

        const merged = sanitizeUsersList(Array.from(userMap.values()));
        await writeUniversalStore(STORE_KEY, FILE_NAME, merged);
        return jsonResponse({ success: true, count: merged.length, users: merged });
      } else if (body && typeof body === "object" && body.id) {
        if (DEMO_USER_IDS.has(body.id) || body.isDemo) {
          return jsonResponse({ error: "Demo profiles are disabled" }, 400);
        }

        const singleUser = normalizeUserAccess(body as UserProfile);

        const cleanedExisting = existingUsers.filter(
          (u) => u && u.id && !DEMO_USER_IDS.has(u.id) && !u.isDemo
        );
        const idx = cleanedExisting.findIndex(
          (u) =>
            u.id === singleUser.id ||
            (u.email && singleUser.email && u.email.trim().toLowerCase() === singleUser.email.trim().toLowerCase())
        );
        if (idx !== -1) {
          const prev = cleanedExisting[idx];
          cleanedExisting[idx] = normalizeUserAccess({
            ...prev,
            ...singleUser,
            hasCompletedTour: Boolean(prev.hasCompletedTour || singleUser.hasCompletedTour) || undefined,
            tourCompletedAt: prev.tourCompletedAt || singleUser.tourCompletedAt,
          });
        } else {
          cleanedExisting.unshift(singleUser);
        }

        const merged = sanitizeUsersList(cleanedExisting);
        await writeUniversalStore(STORE_KEY, FILE_NAME, merged);
        return jsonResponse({ success: true, count: merged.length, users: merged });
      }

      return jsonResponse({ error: "Invalid data format" }, 400);
    } catch (err) {
      console.error("POST /api/users error:", err);
      return jsonResponse({ error: "Failed to persist users" }, 500);
    }
  });
}
