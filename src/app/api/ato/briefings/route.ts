import { NextResponse } from "next/server";
import { readUniversalStore, writeUniversalStore } from "@/lib/universalStore";
import {
  SCHOOLS_FILE_NAME,
  SCHOOLS_STORE_KEY,
  isSchoolNameMatch,
  normalizeRegisteredSchool,
} from "@/lib/schoolManager";
import { getPackageEntitlements } from "@/lib/packageEntitlements";
import { readPermanentUserDirectory } from "@/lib/userStoreServer";
import { RegisteredSchool, SyllabusBriefing } from "@/types";

export const dynamic = "force-dynamic";

const STORE_KEY = "caa_syllabus_briefings";
const FILE_NAME = "caa-syllabus-briefings.json";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

function jsonResponse(payload: unknown, status = 200) {
  return NextResponse.json(payload, { status, headers: NO_STORE_HEADERS });
}

const DEFAULT_BRIEFINGS: SyllabusBriefing[] = [
  {
    id: "brief_2026_q4",
    quarter: "Q4 2026",
    title: "SACAA Part 61.02 PPL(H) Exam Alignment & Highveld Density Altitude Updates",
    publishedAt: "2026-10-15T08:00:00Z",
    sacaaReference: "SACAA AIC 18.4 / CAR Part 61 & Part 91 (2026 Rev 4)",
    affectedSubjects: ["ALW_H", "FPP_H", "POF_H"],
    summary:
      "Quarterly review of SACAA PPL(H) theoretical examination emphasis areas, including updated HIGE/HOGE performance chart tolerances and Part 91 helicopter VFR minima.",
    keyChanges: [
      "Increased weighting on Vortex Ring State (VRS) recovery vs. Vuichard technique in POF_H.",
      "Clarified SACAA Part 61.02 ground school sign-off retention & electronic audit trail requirements.",
      "Updated high-elevation density altitude hover margin scenarios for FPP_H.",
    ],
    actionItems: [
      "Brief instructors on updated FPP_H density altitude calculation questions before Q1 exam sittings.",
      "Ensure all candidates log ≥ 75% across timed mock exams prior to CAR 61.02 PDF clearance.",
    ],
    presenterName: "Capt. Dani Abel — SACAA Syllabus Lead",
    scheduledDate: "2027-01-15T09:00:00Z",
    schoolRequests: [],
  },
  {
    id: "brief_2026_q3",
    quarter: "Q3 2026",
    title: "Meteorology & Navigation Chart Plotting — SACAA Examiner Feedback",
    publishedAt: "2026-07-10T08:00:00Z",
    sacaaReference: "SACAA PPL(H) Theory Bulletin 2026-Q3",
    affectedSubjects: ["MET_H", "NAV_H", "HP_H"],
    summary:
      "Analysis of national PPL(H) pass-rate bottlenecks in South African coastal fog, berg wind shear, 1:500,000 chart plotting, and spatial disorientation.",
    keyChanges: [
      "Added scenario-based METAR/TAF decoding items for FAGM, FALA, and FACT.",
      "Refined wind-triangle drift & groundspeed tolerances in NAV_H mock exams.",
      "Expanded vestibular illusion and hypoxia recognition items in HP_H.",
    ],
    actionItems: [
      "Assign targeted Weak Area Auto-Drills to students scoring below 75% in MET_H and NAV_H.",
    ],
    presenterName: "Capt. Dani Abel — SACAA Syllabus Lead",
    schoolRequests: [],
  },
];

async function resolveContext(schoolId?: string, schoolName?: string, actorId?: string) {
  const rawSchools = await readUniversalStore<RegisteredSchool[]>(
    SCHOOLS_STORE_KEY,
    SCHOOLS_FILE_NAME,
    []
  ).catch(() => []);
  const schools = (Array.isArray(rawSchools) ? rawSchools : [])
    .map((s) => normalizeRegisteredSchool(s))
    .filter((s): s is RegisteredSchool => Boolean(s));

  const dir = await readPermanentUserDirectory({ throwOnCloudError: false }).catch(() => ({
    users: [],
    deletedIds: [],
  }));
  const actor = actorId ? dir.users.find((u) => u.id === actorId) : undefined;
  const school =
    (schoolId ? schools.find((s) => s.id === schoolId) : undefined) ||
    (schoolName
      ? schools.find((s) => isSchoolNameMatch(s.displayName, schoolName) || isSchoolNameMatch(s.name, schoolName))
      : undefined) ||
    (actor?.flightSchool || actor?.ato_name
      ? schools.find((s) => isSchoolNameMatch(s.displayName, actor.flightSchool || actor.ato_name))
      : undefined);

  const entitlements = getPackageEntitlements(actor, school);
  return { actor, school, entitlements };
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const schoolId = (searchParams.get("schoolId") || "").trim();
    const schoolName = (searchParams.get("schoolName") || "").trim();
    const actorId = (searchParams.get("actorId") || "").trim();

    const { entitlements } = await resolveContext(schoolId, schoolName, actorId);
    if (!entitlements.features.quarterlyCaaBriefings) {
      return jsonResponse(
        {
          briefings: [],
          locked: true,
          requiredPackage: "ATO_ENTERPRISE",
          error:
            "Quarterly CAA Syllabus Review Briefings are exclusive to the Academy Enterprise package.",
        },
        403
      );
    }

    const stored = await readUniversalStore<SyllabusBriefing[]>(
      STORE_KEY,
      FILE_NAME,
      DEFAULT_BRIEFINGS
    );
    const briefings = Array.isArray(stored) && stored.length > 0 ? stored : DEFAULT_BRIEFINGS;
    return jsonResponse({ briefings });
  } catch (err: any) {
    console.error("GET /api/ato/briefings error:", err);
    return jsonResponse({ briefings: [], error: err?.message || "Failed to load briefings." }, 500);
  }
}

export async function POST(request: Request) {
  let body: any;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON payload." }, 400);
  }

  try {
    const action = String(body?.action || "request_session").toLowerCase();
    const schoolId = String(body?.schoolId || "").trim();
    const schoolName = String(body?.schoolName || "").trim();
    const actorId = String(body?.actorId || "").trim();

    const { actor, school, entitlements } = await resolveContext(schoolId, schoolName, actorId);
    if (!entitlements.features.quarterlyCaaBriefings) {
      return jsonResponse(
        {
          error:
            "Quarterly CAA Syllabus Review Briefings require the Academy Enterprise package.",
          packageRestricted: true,
          requiredPackage: "ATO_ENTERPRISE",
        },
        403
      );
    }

    const stored = await readUniversalStore<SyllabusBriefing[]>(
      STORE_KEY,
      FILE_NAME,
      DEFAULT_BRIEFINGS
    );
    const briefings = Array.isArray(stored) && stored.length > 0 ? [...stored] : [...DEFAULT_BRIEFINGS];

    if (action === "request_session") {
      const briefingId = String(body?.briefingId || briefings[0]?.id || "").trim();
      const preferredDate = String(body?.preferredDate || "").trim();
      const notes = String(body?.notes || "").trim();

      const target = briefings.find((b) => b.id === briefingId);
      if (!target) {
        return jsonResponse({ error: "Briefing not found." }, 404);
      }

      target.schoolRequests = [
        {
          schoolId: school?.id || schoolId || "enterprise_school",
          schoolName: school?.displayName || schoolName || actor?.flightSchool || "Enterprise ATO",
          requestedBy: String(body?.requestedBy || actor?.name || "Chief Flight Instructor"),
          requestedEmail: String(body?.requestedEmail || actor?.email || ""),
          preferredDate: preferredDate || new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0],
          notes: notes || undefined,
          requestedAt: new Date().toISOString(),
          status: "REQUESTED",
        },
        ...(target.schoolRequests || []),
      ];

      await writeUniversalStore(STORE_KEY, FILE_NAME, briefings);
      return jsonResponse({ success: true, briefings });
    }

    return jsonResponse({ error: "Unsupported briefing action." }, 400);
  } catch (err: any) {
    console.error("POST /api/ato/briefings error:", err);
    return jsonResponse({ error: err?.message || "Failed to process briefing request." }, 500);
  }
}
