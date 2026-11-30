import { NextResponse } from "next/server";
import { readUniversalStore, writeUniversalStore } from "@/lib/universalStore";
import { DEMO_STUDENT_OR_ATO_IDS } from "@/lib/userManager";
import { FlaggedQuestionRecord } from "@/types";

export const dynamic = "force-dynamic";

const STORE_KEY = "flagged_questions";
const FILE_NAME = "flagged_questions.json";

function sanitizeFlags(list: FlaggedQuestionRecord[]): FlaggedQuestionRecord[] {
  const map = new Map<string, FlaggedQuestionRecord>();
  for (const f of list) {
    if (!f || !f.id || f.id.includes("_demo") || DEMO_STUDENT_OR_ATO_IDS.has(f.flagged_by_id)) continue;
    map.set(f.id, f);
  }
  return Array.from(map.values());
}

export async function GET() {
  try {
    const raw = await readUniversalStore<FlaggedQuestionRecord[]>(STORE_KEY, FILE_NAME, []);
    return NextResponse.json(sanitizeFlags(Array.isArray(raw) ? raw : []));
  } catch (err) {
    console.error("GET /api/flagged-questions error:", err);
    return NextResponse.json([]);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!Array.isArray(body)) {
      return NextResponse.json({ error: "Expected flagged questions array" }, { status: 400 });
    }
    const clean = sanitizeFlags(body);
    await writeUniversalStore(STORE_KEY, FILE_NAME, clean);
    return NextResponse.json({ success: true, count: clean.length, flags: clean });
  } catch (err) {
    console.error("POST /api/flagged-questions error:", err);
    return NextResponse.json({ error: "Failed to persist flagged questions" }, { status: 500 });
  }
}
