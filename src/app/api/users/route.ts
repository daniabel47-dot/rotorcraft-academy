import { NextResponse } from "next/server";
import { DEMO_USER_IDS, SUPER_ADMIN_USER } from "@/lib/userManager";
import {
  deletePermanentUser,
  readPermanentUserDirectory,
  upsertPermanentUsers,
} from "@/lib/userStoreServer";
import { readUniversalStore } from "@/lib/universalStore";
import {
  SCHOOLS_FILE_NAME,
  SCHOOLS_STORE_KEY,
  isSchoolNameMatch,
  normalizeRegisteredSchool,
} from "@/lib/schoolManager";
import { RegisteredSchool, UserProfile, UserRole } from "@/types";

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

      // Server-side ATO seat limit & package feature enforcement
      if ((body.action === "create" || body.action === "upsert") && body.actorRole === "ATO_MANAGER" && body.actorId) {
        const dir = await readPermanentUserDirectory({ throwOnCloudError: false });
        const existingTarget = dir.users.find((u) => u.id === targetUser.id);
        const alreadyExists = Boolean(existingTarget);
        const actor = dir.users.find((u) => u.id === String(body.actorId));
        if (actor && actor.role === "ATO_MANAGER") {
          const actorSchool = (actor.flightSchool || actor.ato_name || "").trim();
          const rawSchools = await readUniversalStore<RegisteredSchool[]>(
            SCHOOLS_STORE_KEY,
            SCHOOLS_FILE_NAME,
            []
          ).catch(() => []);
          const regSchool = (Array.isArray(rawSchools) ? rawSchools : [])
            .map((s) => normalizeRegisteredSchool(s))
            .find((s) => s && actorSchool && isSchoolNameMatch(s.displayName, actorSchool));

          const { getPackageEntitlements } = await import("@/lib/packageEntitlements");
          const entitlements = getPackageEntitlements(actor, regSchool);

          // Gate Instant Seat Reallocation (marking a student graduated to free a seat) to Flight School Pro & Academy Enterprise
          if (targetUser.isGraduated && !existingTarget?.isGraduated && !entitlements.features.instantSeatReallocation) {
            return jsonResponse(
              {
                error:
                  "Instant Seat Reallocation for graduated students requires the Flight School Pro or Academy Enterprise package.",
                packageRestricted: true,
                requiredPackage: "ATO_PRO",
              },
              403
            );
          }

          if (body.action === "create" && !alreadyExists) {
            const schoolTs = regSchool?.updatedAt ? Date.parse(regSchool.updatedAt) || 0 : 0;
            const atoTs = actor.updatedAt ? Date.parse(actor.updatedAt) || 0 : 0;
            const preferAto = atoTs > schoolTs;

            const studentLimit = preferAto
              ? actor.student_seat_limit || regSchool?.studentSeatLimit || entitlements.definition.defaultStudentSeats
              : regSchool?.studentSeatLimit || actor.student_seat_limit || entitlements.definition.defaultStudentSeats;
            const atoLimit = entitlements.unlimitedInstructors
              ? Number.POSITIVE_INFINITY
              : preferAto
              ? actor.ato_seat_limit || regSchool?.atoSeatLimit || entitlements.definition.defaultInstructorSeats
              : regSchool?.atoSeatLimit || actor.ato_seat_limit || entitlements.definition.defaultInstructorSeats;

            if (targetUser.role === "STUDENT") {
              const currentStudents = dir.users.filter((u) => {
                if (u.role !== "STUDENT" || u.isDemo) return false;
                if (u.isGraduated) return false; // Graduated students free their seat
                if (u.seat_request_status === "PENDING" || u.seat_request_status === "REJECTED") return false;
                const isCreator = u.createdBy === actor.id;
                const isSchool = Boolean(actorSchool && isSchoolNameMatch(u.flightSchool || u.ato_name, actorSchool));
                const isAtoCode = Boolean(actor.ato_id && u.ato_id === actor.ato_id);
                if (!isCreator && !isSchool && !isAtoCode) return false;
                if (u.isIndependentStudent || (!u.createdBy && !u.isDemo)) {
                  return u.ato_access_status === "APPROVED";
                }
                return true;
              });
              if (currentStudents.length >= studentLimit) {
                return jsonResponse(
                  {
                    error: `Student seat limit reached (${currentStudents.length} / ${studentLimit}). Request additional student seats from Rotorcraft Admin.`,
                    seatLimitReached: true,
                  },
                  403
                );
              }
            } else if (targetUser.role === "ATO_MANAGER" && !entitlements.unlimitedInstructors) {
              const currentAtos = dir.users.filter((u) => {
                if (u.role !== "ATO_MANAGER" || u.isDemo) return false;
                const isCreator = u.createdBy === actor.id;
                const isSchool = Boolean(actorSchool && isSchoolNameMatch(u.flightSchool || u.ato_name, actorSchool));
                const isAtoCode = Boolean(actor.ato_id && u.ato_id === actor.ato_id);
                return isCreator || isSchool || isAtoCode;
              });
              if (currentAtos.length >= atoLimit) {
                return jsonResponse(
                  {
                    error: `ATO / Instructor seat limit reached (${currentAtos.length} / ${atoLimit}). Upgrade to Academy Enterprise for Unlimited Instructor Accounts or request additional seats from Rotorcraft Admin.`,
                    seatLimitReached: true,
                  },
                  403
                );
              }
            }
          }
        }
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
