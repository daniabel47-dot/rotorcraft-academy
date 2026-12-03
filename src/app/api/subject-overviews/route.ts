import { NextResponse } from "next/server";
import { readUniversalStore, writeUniversalStore } from "@/lib/universalStore";
import { isMandatorySubjectCode } from "@/lib/data/subjects";
import type { MandatorySubjectCode } from "@/types";
import type { SubjectOverviewContent } from "@/lib/data/subjectOverviews";

export const dynamic = "force-dynamic";

const STORE_KEY = "subject_overviews_overrides";
const STORE_FILE = "subject_overviews_overrides.json";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

interface StoredOverviewOverrides {
  overrides: Partial<Record<MandatorySubjectCode, SubjectOverviewContent>>;
  updatedAt?: string;
}

function jsonResponse(payload: unknown, status = 200) {
  return NextResponse.json(payload, { status, headers: NO_STORE_HEADERS });
}

export async function GET() {
  try {
    const data = await readUniversalStore<StoredOverviewOverrides>(
      STORE_KEY,
      STORE_FILE,
      { overrides: {} },
      { throwOnRedisError: true, skipSeedWrite: true }
    );
    return jsonResponse({
      overrides: data?.overrides && typeof data.overrides === "object" ? data.overrides : {},
      updatedAt: data?.updatedAt || null,
    });
  } catch (err) {
    console.error("GET /api/subject-overviews error:", err);
    return jsonResponse({ overrides: {}, error: "Overview store temporarily unavailable" }, 503);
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
    const rawCode = String(body?.code || "").toUpperCase();
    if (!isMandatorySubjectCode(rawCode)) {
      return jsonResponse({ error: "Valid mandatory subject code is required" }, 400);
    }
    const overview = body?.overview;
    if (!overview || typeof overview !== "object" || typeof overview.displayTitle !== "string") {
      return jsonResponse({ error: "Valid SubjectOverviewContent object is required" }, 400);
    }

    const existing = await readUniversalStore<StoredOverviewOverrides>(
      STORE_KEY,
      STORE_FILE,
      { overrides: {} },
      { throwOnRedisError: true, skipSeedWrite: true }
    );

    const nextOverrides: Partial<Record<MandatorySubjectCode, SubjectOverviewContent>> = {
      ...(existing?.overrides || {}),
      [rawCode]: {
        ...overview,
        code: rawCode,
      },
    };

    const nextPayload: StoredOverviewOverrides = {
      overrides: nextOverrides,
      updatedAt: new Date().toISOString(),
    };

    await writeUniversalStore(STORE_KEY, STORE_FILE, nextPayload);
    return jsonResponse({ success: true, code: rawCode, updatedAt: nextPayload.updatedAt });
  } catch (err) {
    console.error("POST /api/subject-overviews error:", err);
    return jsonResponse({ error: "Failed to persist subject overview update" }, 503);
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawCode = String(searchParams.get("code") || "").toUpperCase();
    if (!isMandatorySubjectCode(rawCode)) {
      return jsonResponse({ error: "Valid mandatory subject code is required" }, 400);
    }

    const existing = await readUniversalStore<StoredOverviewOverrides>(
      STORE_KEY,
      STORE_FILE,
      { overrides: {} },
      { throwOnRedisError: true, skipSeedWrite: true }
    );

    const nextOverrides: Partial<Record<MandatorySubjectCode, SubjectOverviewContent>> = {
      ...(existing?.overrides || {}),
    };
    delete nextOverrides[rawCode];

    const nextPayload: StoredOverviewOverrides = {
      overrides: nextOverrides,
      updatedAt: new Date().toISOString(),
    };

    await writeUniversalStore(STORE_KEY, STORE_FILE, nextPayload);
    return jsonResponse({ success: true, reset: rawCode, updatedAt: nextPayload.updatedAt });
  } catch (err) {
    console.error("DELETE /api/subject-overviews error:", err);
    return jsonResponse({ error: "Failed to reset subject overview" }, 503);
  }
}
