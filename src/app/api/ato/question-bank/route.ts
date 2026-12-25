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
import { Question, RegisteredSchool, SubjectCode } from "@/types";

export const dynamic = "force-dynamic";

const STORE_KEY = "ato_custom_question_bank";
const FILE_NAME = "ato-custom-question-bank.json";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

function jsonResponse(payload: unknown, status = 200) {
  return NextResponse.json(payload, { status, headers: NO_STORE_HEADERS });
}

async function resolveEnterpriseSchool(schoolId?: string, schoolName?: string, actorId?: string) {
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

  const targetSchool =
    (schoolId ? schools.find((s) => s.id === schoolId) : undefined) ||
    (schoolName
      ? schools.find((s) => isSchoolNameMatch(s.displayName, schoolName) || isSchoolNameMatch(s.name, schoolName))
      : undefined) ||
    (actor?.flightSchool || actor?.ato_name
      ? schools.find((s) =>
          isSchoolNameMatch(s.displayName, actor.flightSchool || actor.ato_name)
        )
      : undefined);

  const entitlements = getPackageEntitlements(actor, targetSchool);
  return { actor, school: targetSchool, entitlements };
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const schoolId = (searchParams.get("schoolId") || "").trim();
    const schoolName = (searchParams.get("schoolName") || "").trim();
    const actorId = (searchParams.get("actorId") || "").trim();

    const { school, entitlements } = await resolveEnterpriseSchool(schoolId, schoolName, actorId);

    if (!entitlements.features.customQuestionBankIngestion) {
      return jsonResponse(
        {
          questions: [],
          locked: true,
          requiredPackage: "ATO_ENTERPRISE",
          error:
            "Custom Internal Question Bank Ingestion is exclusive to the Academy Enterprise package.",
        },
        403
      );
    }

    const allQuestions = await readUniversalStore<Question[]>(STORE_KEY, FILE_NAME, []);
    const list = Array.isArray(allQuestions) ? allQuestions : [];

    const filtered = list.filter((q) => {
      if (school?.id && q.schoolId === school.id) return true;
      if (schoolName && q.schoolName && isSchoolNameMatch(q.schoolName, schoolName)) return true;
      if (school?.name && q.schoolName && isSchoolNameMatch(q.schoolName, school.name)) return true;
      return false;
    });

    return jsonResponse({ questions: filtered, schoolId: school?.id || schoolId });
  } catch (err: any) {
    console.error("GET /api/ato/question-bank error:", err);
    return jsonResponse({ questions: [], error: err?.message || "Failed to load internal questions." }, 500);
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
    const action = String(body?.action || "ingest").toLowerCase();
    const schoolId = String(body?.schoolId || "").trim();
    const schoolName = String(body?.schoolName || "").trim();
    const actorId = String(body?.actorId || "").trim();
    const actorName = String(body?.actorName || "ATO Chief Instructor").trim();

    const { school, entitlements } = await resolveEnterpriseSchool(schoolId, schoolName, actorId);
    if (!entitlements.features.customQuestionBankIngestion) {
      return jsonResponse(
        {
          error:
            "Custom Internal Question Bank Ingestion requires the Academy Enterprise package.",
          packageRestricted: true,
          requiredPackage: "ATO_ENTERPRISE",
        },
        403
      );
    }

    const resolvedSchoolId = school?.id || schoolId || `sch_name_${schoolName.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`;
    const resolvedSchoolName = school?.displayName || schoolName || "Enterprise Flight Academy";

    const existingRaw = await readUniversalStore<Question[]>(STORE_KEY, FILE_NAME, []);
    const existing = Array.isArray(existingRaw) ? [...existingRaw] : [];

    if (action === "delete") {
      const questionId = String(body?.questionId || "").trim();
      if (!questionId) return jsonResponse({ error: "questionId is required." }, 400);
      const next = existing.filter(
        (q) => !(q.question_id === questionId && (q.schoolId === resolvedSchoolId || isSchoolNameMatch(q.schoolName, resolvedSchoolName)))
      );
      await writeUniversalStore(STORE_KEY, FILE_NAME, next);
      return jsonResponse({
        success: true,
        questions: next.filter((q) => q.schoolId === resolvedSchoolId || isSchoolNameMatch(q.schoolName, resolvedSchoolName)),
      });
    }

    const incomingRaw: any[] = Array.isArray(body?.questions)
      ? body.questions
      : body?.question
      ? [body.question]
      : [];

    if (incomingRaw.length === 0) {
      return jsonResponse({ error: "Provide at least one question to ingest." }, 400);
    }

    const nowIso = new Date().toISOString();
    const sanitizedIncoming: Question[] = [];

    for (let i = 0; i < incomingRaw.length; i++) {
      const raw = incomingRaw[i];
      const text = String(raw?.question_text || "").trim();
      const subjectCode = String(raw?.subject_code || "POF_H").trim() as SubjectCode;
      if (!text || !Array.isArray(raw?.options) || raw.options.length < 2) continue;

      const qId =
        typeof raw.question_id === "string" && raw.question_id.trim().length > 0
          ? raw.question_id.trim()
          : `ato_q_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`;

      sanitizedIncoming.push({
        question_id: qId,
        subject_code: subjectCode,
        subject_name: String(raw?.subject_name || subjectCode),
        sub_topic_id: String(raw?.sub_topic_id || `${subjectCode.toLowerCase()}_internal`),
        sub_topic_name: String(raw?.sub_topic_name || "Internal School Syllabus"),
        difficulty_level:
          raw?.difficulty_level === "ADVANCED" || raw?.difficulty_level === "EXAM_STANDARD"
            ? raw.difficulty_level
            : "STANDARD",
        question_type:
          raw?.question_type === "PRACTICE" || raw?.question_type === "MOCK"
            ? raw.question_type
            : "BOTH",
        question_text: text,
        options: raw.options.slice(0, 4).map((opt: any, idx: number) => ({
          option_id: (["A", "B", "C", "D"][idx] || "A") as "A" | "B" | "C" | "D",
          text: String(opt?.text || "").trim(),
          is_correct: Boolean(opt?.is_correct),
          explanation: String(opt?.explanation || "Internal flight school ground briefing reference.").trim(),
        })),
        syllabus_reference: String(raw?.syllabus_reference || `${resolvedSchoolName} Internal SOP`).trim(),
        status: "APPROVED",
        is_active: true,
        schoolId: resolvedSchoolId,
        schoolName: resolvedSchoolName,
        isSchoolInternal: true,
        uploadedBy: actorName,
        uploadedAt: nowIso,
      });
    }

    if (sanitizedIncoming.length === 0) {
      return jsonResponse({ error: "No valid questions found in payload." }, 400);
    }

    const byId = new Map<string, Question>();
    for (const q of existing) byId.set(q.question_id, q);
    for (const q of sanitizedIncoming) byId.set(q.question_id, q);

    const nextAll = Array.from(byId.values());
    await writeUniversalStore(STORE_KEY, FILE_NAME, nextAll);

    const schoolQuestions = nextAll.filter(
      (q) => q.schoolId === resolvedSchoolId || isSchoolNameMatch(q.schoolName, resolvedSchoolName)
    );

    return jsonResponse({
      success: true,
      ingestedCount: sanitizedIncoming.length,
      questions: schoolQuestions,
    });
  } catch (err: any) {
    console.error("POST /api/ato/question-bank error:", err);
    return jsonResponse({ error: err?.message || "Failed to ingest internal questions." }, 500);
  }
}
