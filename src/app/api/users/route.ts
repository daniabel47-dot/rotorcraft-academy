import { NextResponse } from "next/server";
import { DEMO_USER_IDS, SUPER_ADMIN_USER } from "@/lib/userManager";
import {
  deletePermanentUser,
  readPermanentUserDirectory,
  upsertPermanentUsers,
} from "@/lib/userStoreServer";
import { UserProfile, UserRole } from "@/types";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

function jsonResponse(payload: unknown, status = 200) {
  return NextResponse.json(payload, { status, headers: NO_STORE_HEADERS });
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const includeMeta = searchParams.get("includeMeta") === "1";

    const dir = await readPermanentUserDirectory({ throwOnCloudError: true });
    if (includeMeta) {
      return jsonResponse({
        users: dir.users,
        deletedIds: dir.deletedIds,
      });
    }
    return jsonResponse(dir.users);
  } catch (err) {
    console.error("GET /api/users error:", err);
    return jsonResponse(
      { error: "User directory temporarily unavailable. Please retry." },
      503
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = (searchParams.get("id") || "").trim();
    const deletedBy = (searchParams.get("deletedBy") || "").trim() || undefined;
    if (!id) {
      return jsonResponse({ error: "User id is required." }, 400);
    }
    if (id === SUPER_ADMIN_USER.id) {
      return jsonResponse({ error: "Primary Super Admin cannot be deleted." }, 400);
    }
    const result = await deletePermanentUser(id, deletedBy);
    return jsonResponse({
      success: true,
      count: result.users.length,
      users: result.users,
      deletedIds: result.deletedIds,
    });
  } catch (err) {
    console.error("DELETE /api/users error:", err);
    return jsonResponse({ error: "Failed to delete user permanently." }, 503);
  }
}

export async function POST(request: Request) {
  let body: any;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON payload" }, 400);
  }

  try {
    // 1. Explicit permanent delete
    if (body && typeof body === "object" && !Array.isArray(body) && body.action === "delete" && body.id) {
      if (body.id === SUPER_ADMIN_USER.id) {
        return jsonResponse({ error: "Primary Super Admin cannot be deleted." }, 400);
      }
      const result = await deletePermanentUser(String(body.id), body.deletedBy ? String(body.deletedBy) : undefined);
      return jsonResponse({
        success: true,
        count: result.users.length,
        users: result.users,
        deletedIds: result.deletedIds,
      });
    }

    // 2. Explicit single-user create or upsert envelope (supports `{ action, user, actorId, actorRole }` and `{ user, actorId, actorRole }`)
    if (
      body &&
      typeof body === "object" &&
      !Array.isArray(body) &&
      body.user &&
      typeof body.user === "object" &&
      body.user.id
    ) {
      const targetUser = body.user as UserProfile;
      if (DEMO_USER_IDS.has(targetUser.id) || targetUser.isDemo) {
        return jsonResponse({ error: "Demo profiles are disabled" }, 400);
      }
      const result = await upsertPermanentUsers([targetUser], {
        respectTimestamp: false,
        syncProfiles: true,
        actorId: body.actorId ? String(body.actorId) : undefined,
        actorRole: body.actorRole as UserRole | undefined,
      });
      if (result.rejectedDeletedIds.includes(targetUser.id)) {
        return jsonResponse(
          { error: "This user account was deleted and cannot be restored.", deleted: true },
          410
        );
      }
      return jsonResponse({
        success: true,
        count: result.users.length,
        user: result.upserted[0] || null,
        users: result.users,
        deletedIds: result.deletedIds,
      });
    }

    // 3. Batch sync array (lossless merge that strictly respects server tombstones & updatedAt timestamps)
    if (Array.isArray(body)) {
      const result = await upsertPermanentUsers(body as UserProfile[], {
        respectTimestamp: true,
        syncProfiles: false,
      });
      return jsonResponse({
        success: true,
        count: result.users.length,
        users: result.users,
        deletedIds: result.deletedIds,
      });
    }

    // 4. Legacy single-user object payload ({ id, email, ... })
    if (body && typeof body === "object" && body.id) {
      if (DEMO_USER_IDS.has(body.id) || body.isDemo) {
        return jsonResponse({ error: "Demo profiles are disabled" }, 400);
      }
      const result = await upsertPermanentUsers([body as UserProfile], {
        respectTimestamp: false,
        syncProfiles: true,
      });
      if (result.rejectedDeletedIds.includes(body.id)) {
        return jsonResponse(
          { error: "This user account was deleted and cannot be restored.", deleted: true },
          410
        );
      }
      return jsonResponse({
        success: true,
        count: result.users.length,
        user: result.upserted[0] || null,
        users: result.users,
        deletedIds: result.deletedIds,
      });
    }

    return jsonResponse({ error: "Invalid data format" }, 400);
  } catch (err) {
    console.error("POST /api/users error:", err);
    return jsonResponse(
      { error: "Failed to persist user data permanently. Please retry." },
      503
    );
  }
}
