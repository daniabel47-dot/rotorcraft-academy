import { NextResponse } from "next/server";
import { readUniversalStore, writeUniversalStore } from "@/lib/universalStore";
import { DEMO_USER_IDS, INITIAL_USERS } from "@/lib/userManager";
import { UserProfile } from "@/types";

export const dynamic = "force-dynamic";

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
      return NextResponse.json({ error: "User profile not found" }, { status: 404 });
    }

    const { key, file } = profileStoreInfo(userId);
    const profile = await readUniversalStore<UserProfile | null>(key, file, null);
    if (profile && profile.id) {
      return NextResponse.json(profile);
    }

    const users = await readUniversalStore<UserProfile[]>("users", "users.json", INITIAL_USERS);
    const matched = Array.isArray(users) ? users.find((u) => u.id === userId && !u.isDemo) : undefined;
    if (matched) {
      return NextResponse.json(matched);
    }

    return NextResponse.json(
      { error: `User profile not found for userId: ${userId}` },
      { status: 404 }
    );
  } catch (err) {
    console.error("GET /api/profile error:", err);
    return NextResponse.json({ error: "Failed to load profile" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body: UserProfile = await request.json();

    if (!body || !body.id || DEMO_USER_IDS.has(body.id) || body.isDemo) {
      return NextResponse.json({ error: "Invalid profile payload" }, { status: 400 });
    }

    const { key, file } = profileStoreInfo(body.id);
    const existingProfile = await readUniversalStore<UserProfile | null>(key, file, null);

    let mergedBody: UserProfile = { ...body };
    if (existingProfile && (existingProfile.hasCompletedTour || existingProfile.tourCompletedAt)) {
      mergedBody = {
        ...mergedBody,
        hasCompletedTour: true,
        tourCompletedAt: existingProfile.tourCompletedAt || mergedBody.tourCompletedAt,
      };
    }

    await writeUniversalStore(key, file, mergedBody);

    // Keep users directory synchronized universally
    try {
      const users = await readUniversalStore<UserProfile[]>("users", "users.json", INITIAL_USERS);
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
          await writeUniversalStore("users", "users.json", users);
        }
      }
    } catch (e) {
      console.error("Failed to sync profile update into universal users store:", e);
    }

    return NextResponse.json({ success: true, profile: mergedBody });
  } catch (err) {
    console.error("POST /api/profile error:", err);
    return NextResponse.json({ error: "Failed to persist profile" }, { status: 500 });
  }
}
