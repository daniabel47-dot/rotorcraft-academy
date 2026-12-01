import { NextResponse } from "next/server";
import { readUniversalStore } from "@/lib/universalStore";
import { DEMO_USER_IDS } from "@/lib/userManager";
import {
  isUserDeletedOnServer,
  readPermanentUserDirectory,
  safeStorageId,
  upsertPermanentUsers,
} from "@/lib/userStoreServer";
import { UserProfile } from "@/types";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

function jsonResponse(payload: unknown, status = 200) {
  return NextResponse.json(payload, { status, headers: NO_STORE_HEADERS });
}

function profileStoreInfo(userId: string) {
  const safeId = safeStorageId(userId);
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

    const dir = await readPermanentUserDirectory({ throwOnCloudError: true });
    if (dir.deletedMap[userId]) {
      return jsonResponse({ error: "User account has been deleted", deleted: true }, 410);
    }

    const matched = dir.users.find((u) => u.id === userId && !u.isDemo);
    if (matched) {
      return jsonResponse(matched);
    }

    const { key, file } = profileStoreInfo(userId);
    const profile = await readUniversalStore<UserProfile | null>(key, file, null, {
      skipSeedWrite: true,
    });
    if (profile && profile.id && !profile.isDemo) {
      return jsonResponse(profile);
    }

    return jsonResponse({ error: `User profile not found for userId: ${userId}` }, 404);
  } catch (err) {
    console.error("GET /api/profile error:", err);
    return jsonResponse({ error: "Failed to load profile" }, 503);
  }
}

export async function POST(request: Request) {
  let body: UserProfile;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON payload" }, 400);
  }

  try {
    if (!body || !body.id || DEMO_USER_IDS.has(body.id) || body.isDemo) {
      return jsonResponse({ error: "Invalid profile payload" }, 400);
    }

    if (await isUserDeletedOnServer(body.id)) {
      return jsonResponse(
        { error: "This user account was permanently deleted.", deleted: true },
        410
      );
    }

    // Atomically persist profile & synchronize authoritative user directory via shared lock.
    // Pass actorId/actorRole so non-ADMIN self-saves cannot alter live chat support permissions.
    const result = await upsertPermanentUsers([body], {
      respectTimestamp: false,
      syncProfiles: true,
      actorId: body.id,
      actorRole: body.role,
    });

    if (result.rejectedDeletedIds.includes(body.id)) {
      return jsonResponse(
        { error: "This user account was permanently deleted.", deleted: true },
        410
      );
    }

    const savedProfile = result.upserted[0] || result.users.find((u) => u.id === body.id) || body;
    return jsonResponse({ success: true, profile: savedProfile });
  } catch (err) {
    console.error("POST /api/profile error:", err);
    return jsonResponse({ error: "Failed to persist profile permanently" }, 503);
  }
}
