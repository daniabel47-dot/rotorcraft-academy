import { NextResponse } from "next/server";
import { readUniversalStore, writeUniversalStore } from "@/lib/universalStore";
import {
  OPTIONAL_SUBJECTS_FILE_NAME,
  OPTIONAL_SUBJECTS_STORE_KEY,
  normalizeOptionalSubject,
} from "@/lib/optionalSubjects";
import { isMandatorySubjectCode } from "@/lib/data/subjects";
import { Subject } from "@/types";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

function jsonResponse(payload: unknown, status = 200) {
  return NextResponse.json(payload, { status, headers: NO_STORE_HEADERS });
}

export async function GET() {
  try {
    const raw = await readUniversalStore<Subject[]>(
      OPTIONAL_SUBJECTS_STORE_KEY,
      OPTIONAL_SUBJECTS_FILE_NAME,
      []
    );
    const subjects = (Array.isArray(raw) ? raw : [])
      .map((s) => normalizeOptionalSubject(s))
      .filter((s): s is Subject => Boolean(s));
    return jsonResponse({ subjects });
  } catch (err) {
    console.error("GET /api/optional-subjects error:", err);
    return jsonResponse({ subjects: [] }, 500);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const action = String(body?.action || "create");

    const existingRaw = await readUniversalStore<Subject[]>(
      OPTIONAL_SUBJECTS_STORE_KEY,
      OPTIONAL_SUBJECTS_FILE_NAME,
      [],
      { throwOnRedisError: true }
    );
    const existing = (Array.isArray(existingRaw) ? existingRaw : [])
      .map((s) => normalizeOptionalSubject(s))
      .filter((s): s is Subject => Boolean(s));

    if (action === "delete") {
      const code = String(body?.code || "").trim().toUpperCase();
      if (!code || isMandatorySubjectCode(code)) {
        return jsonResponse({ error: "Mandatory SACAA subjects cannot be deleted." }, 400);
      }
      const next = existing.filter((s) => s.code !== code);
      await writeUniversalStore(OPTIONAL_SUBJECTS_STORE_KEY, OPTIONAL_SUBJECTS_FILE_NAME, next);
      return jsonResponse({ success: true, subjects: next });
    }

    const incoming = normalizeOptionalSubject(body?.subject || body);
    if (!incoming) {
      return jsonResponse(
        {
          error:
            "Please provide a valid optional subject name and a unique code (cannot overwrite one of the 8 mandatory SACAA subject codes).",
        },
        400
      );
    }

    const map = new Map<string, Subject>();
    for (const s of existing) map.set(s.code, s);
    map.set(incoming.code, incoming);
    const next = Array.from(map.values());

    await writeUniversalStore(OPTIONAL_SUBJECTS_STORE_KEY, OPTIONAL_SUBJECTS_FILE_NAME, next);
    return jsonResponse({ success: true, subject: incoming, subjects: next });
  } catch (err: any) {
    console.error("POST /api/optional-subjects error:", err);
    return jsonResponse(
      { error: err?.message || "Failed to save optional subject." },
      500
    );
  }
}
