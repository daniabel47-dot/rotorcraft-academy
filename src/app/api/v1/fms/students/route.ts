import crypto from "crypto";
import { NextResponse } from "next/server";
import { readUniversalStore, writeUniversalStore } from "@/lib/universalStore";
import {
  SCHOOLS_FILE_NAME,
  SCHOOLS_STORE_KEY,
  isSchoolNameMatch,
  normalizeRegisteredSchool,
} from "@/lib/schoolManager";
import { getPackageEntitlements } from "@/lib/packageEntitlements";
import { readPermanentUserDirectory, upsertPermanentUsers } from "@/lib/userStoreServer";
import { RegisteredSchool, UserProfile } from "@/types";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

function jsonResponse(payload: unknown, status = 200) {
  return NextResponse.json(payload, { status, headers: NO_STORE_HEADERS });
}

function extractApiKey(request: Request): string {
  const headerKey = request.headers.get("x-api-key") || "";
  if (headerKey.trim()) return headerKey.trim();
  const auth = request.headers.get("authorization") || "";
  if (auth.toLowerCase().startsWith("bearer ")) {
    return auth.slice(7).trim();
  }
  return "";
}

async function authenticateEnterpriseFmsKey(request: Request): Promise<{
  school?: RegisteredSchool;
  error?: string;
  status?: number;
}> {
  const rawKey = extractApiKey(request);
  if (!rawKey) {
    return { error: "Missing API key. Provide X-API-Key or Authorization: Bearer <key>.", status: 401 };
  }
  const keyHash = crypto.createHash("sha256").update(rawKey).digest("hex");

  const rawSchools = await readUniversalStore<RegisteredSchool[]>(
    SCHOOLS_STORE_KEY,
    SCHOOLS_FILE_NAME,
    []
  ).catch(() => []);
  const schools = (Array.isArray(rawSchools) ? rawSchools : [])
    .map((s) => normalizeRegisteredSchool(s))
    .filter((s): s is RegisteredSchool => Boolean(s));

  for (let i = 0; i < schools.length; i++) {
    const s = schools[i];
    const keys = s.fmsIntegration?.apiKeys || [];
    const matchedKey = keys.find((k) => !k.revokedAt && k.keyHash === keyHash);
    if (matchedKey) {
      const entitlements = getPackageEntitlements(null, s);
      if (!entitlements.features.fmsApiIntegration) {
        return {
          error: "FMS API Integration is only active on the Academy Enterprise package.",
          status: 403,
        };
      }
      // Update lastUsedAt
      const nowIso = new Date().toISOString();
      matchedKey.lastUsedAt = nowIso;
      if (s.fmsIntegration) {
        s.fmsIntegration.lastSyncedAt = nowIso;
      }
      await writeUniversalStore(SCHOOLS_STORE_KEY, SCHOOLS_FILE_NAME, schools).catch(() => {});
      return { school: s };
    }
  }

  return { error: "Invalid or revoked FMS API key.", status: 401 };
}

export async function GET(request: Request) {
  const auth = await authenticateEnterpriseFmsKey(request);
  if (!auth.school) {
    return jsonResponse({ error: auth.error }, auth.status || 401);
  }

  const school = auth.school;
  const dir = await readPermanentUserDirectory({ throwOnCloudError: false }).catch(() => ({
    users: [],
    deletedIds: [],
  }));

  const schoolStudents = dir.users.filter(
    (u) =>
      u.role === "STUDENT" &&
      !u.isDemo &&
      isSchoolNameMatch(u.flightSchool || u.ato_name, school.displayName)
  );

  return jsonResponse({
    school: {
      id: school.id,
      name: school.displayName,
      atoNumber: school.atoNumber,
      packageTier: school.packageTier,
      studentSeatLimit: school.studentSeatLimit,
      activeSeatsUsed: schoolStudents.filter((s) => !s.isGraduated).length,
    },
    students: schoolStudents.map((s) => ({
      id: s.id,
      name: s.name,
      email: s.email,
      splNumber: s.splNumber,
      status: s.status || "ACTIVE",
      isGraduated: Boolean(s.isGraduated),
      graduatedAt: s.graduatedAt,
      readinessStatus: s.readiness_status || "NOT_STARTED",
      assignedInstructorId: s.assignedInstructorId,
      assignedInstructorName: s.assignedInstructorName,
      assignedSubjects: s.assignedSubjects || [],
      accessExpiresAt: s.access_expires_at,
    })),
    syncedAt: new Date().toISOString(),
  });
}

export async function POST(request: Request) {
  const auth = await authenticateEnterpriseFmsKey(request);
  if (!auth.school) {
    return jsonResponse({ error: auth.error }, auth.status || 401);
  }

  let body: any;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON payload." }, 400);
  }

  const name = String(body?.name || "").trim();
  const email = String(body?.email || "").trim().toLowerCase();
  if (!name || !email || !email.includes("@")) {
    return jsonResponse({ error: "Valid student name and email are required." }, 400);
  }

  const school = auth.school;
  const nowIso = new Date().toISOString();
  const newStudent: UserProfile = {
    id: `usr_fms_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name,
    email,
    password: String(body?.password || `Rotor!${Math.floor(100 + Math.random() * 900)}`),
    role: "STUDENT",
    status: "ACTIVE",
    flightSchool: school.displayName,
    ato_name: school.displayName,
    ato_id: school.atoNumber,
    splNumber: body?.splNumber ? String(body.splNumber).trim() : undefined,
    active_pass_type: "ATO_ENTERPRISE",
    packageTier: "ATO_ENTERPRISE",
    access_expires_at: new Date(Date.now() + 365 * 86400000).toISOString(),
    createdAt: nowIso,
    updatedAt: nowIso,
    createdByName: "FMS API Sync",
    createdByRole: "ATO_MANAGER",
  };

  await upsertPermanentUsers([newStudent], { respectTimestamp: false, syncProfiles: true });

  return jsonResponse(
    {
      success: true,
      student: {
        id: newStudent.id,
        name: newStudent.name,
        email: newStudent.email,
        flightSchool: newStudent.flightSchool,
        accessExpiresAt: newStudent.access_expires_at,
      },
    },
    201
  );
}
