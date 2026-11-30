import { NextResponse } from "next/server";
import { readUniversalStore, writeUniversalStore } from "@/lib/universalStore";
import { DEMO_USER_IDS, INITIAL_USERS } from "@/lib/userManager";
import { UserProfile } from "@/types";

export const dynamic = "force-dynamic";

const PERMANENT_EXPIRY_ISO = "2099-12-31T23:59:59Z";
const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

function jsonResponse(payload: unknown, status = 200) {
  return NextResponse.json(payload, { status, headers: NO_STORE_HEADERS });
}

function profileStoreInfo(userId: string) {
  const safeId = userId.replace(/[^a-zA-Z0-9_-]/g, "_");
  return {
    key: `profile:${safeId}`,
    file: `profiles/${safeId}.json`,
  };
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    if (!userId || DEMO_USER_IDS.has(userId)) {
      return jsonResponse({ error: "User profile not found" }, 404);
    }

    const { key, file } = profileStoreInfo(userId);
    const profile = await readUniversalStore<UserProfile | null>(key, file, null);
    if (profile && profile.id) {
      return jsonResponse(profile);
    }

    const users = await readUniversalStore<UserProfile[]>("users", "users.json", INITIAL_USERS);
    const matched = Array.isArray(users) ? users.find((u) => u.id === userId && !u.isDemo) : undefined;
    if (matched) {
      return jsonResponse(matched);
    }

    return jsonResponse({ error: `User profile not found for userId: ${userId}` }, 404);
  } catch (err) {
    console.error("GET /api/profile error:", err);
    return jsonResponse({ error: "Failed to load profile" }, 500);
  }
}

export async function POST(request: Request) {
  try {
    const body: UserProfile = await request.json();

    if (!body || !body.id || DEMO_USER_IDS.has(body.id) || body.isDemo) {
      return jsonResponse({ error: "Invalid profile payload" }, 400);
    }

    const { key, file } = profileStoreInfo(body.id);
    const existingProfile = await readUniversalStore<UserProfile | null>(key, file, null);

    const accessUntilRevoked = body.access_until_revoked !== false;
    let mergedBody: UserProfile = {
      ...existingProfile,
      ...body,
      access_until_revoked: accessUntilRevoked,
      access_expires_at: accessUntilRevoked
        ? PERMANENT_EXPIRY_ISO
        : body.access_expires_at || PERMANENT_EXPIRY_ISO,
    };
    if (existingProfile && (existingProfile.hasCompletedTour || existingProfile.tourCompletedAt)) {
      mergedBody = {
        ...mergedBody,
        hasCompletedTour: true,
        tourCompletedAt: existingProfile.tourCompletedAt || mergedBody.tourCompletedAt,
      };
    }

    await writeUniversalStore(key, file, mergedBody);

    // Keep users directory synchronized universally (upsert even if not yet present)
    try {
      const users = await readUniversalStore<UserProfile[]>("users", "users.json", INITIAL_USERS, {
        throwOnRedisError: true,
      });
      if (Array.isArray(users)) {
        const idx = users.findIndex((u) => u.id === mergedBody.id);
        if (idx !== -1) {
          const prev = users[idx];
          users[idx] = {
            ...prev,
            ...mergedBody,
            hasCompletedTour: Boolean(prev.hasCompletedTour || mergedBody.hasCompletedTour) || undefined,
            tourCompletedAt: prev.tourCompletedAt || mergedBody.tourCompletedAt,
          };
        } else if (mergedBody.email) {
          users.unshift(mergedBody);
        }
        await writeUniversalStore("users", "users.json", users);
      }
    } catch (e) {
      console.error("Failed to sync profile update into universal users store:", e);
    }

    return jsonResponse({ success: true, profile: mergedBody });
  } catch (err) {
    console.error("POST /api/profile error:", err);
    return jsonResponse({ error: "Failed to persist profile" }, 500);
  }
}
