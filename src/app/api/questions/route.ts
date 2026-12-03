import { NextResponse } from "next/server";
import { readUniversalStore, writeUniversalStore } from "@/lib/universalStore";
import { LEGACY_DEMO_QUESTION_IDS } from "@/lib/data/initialQuestions";
import { sanitizeQuestionSourceReferences } from "@/lib/sourceReferenceSanitizer";
import { ensureAlwNavExamAdvancedPurgeMigration } from "@/lib/questionPurgeMigration";
import { Question } from "@/types";

export const dynamic = "force-dynamic";

const STORE_KEY = "questions";
const FILE_NAME = "questions.json";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

let questionMutationQueue: Promise<unknown> = Promise.resolve();
function withQuestionLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = questionMutationQueue.then(fn, fn);
  questionMutationQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

function jsonResponse(payload: unknown, status = 200) {
  return NextResponse.json(payload, { status, headers: NO_STORE_HEADERS });
}

function normalizeQuestionText(text?: string): string {
  return (text || "")
    .toLowerCase()
    .replace(/[\u2018\u2019\u201C\u201D'"`]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function sanitizeQuestions(list: Question[]): Question[] {
  const seenIds = new Map<string, Question>();
  const seenTextNorms = new Set<string>();

  for (const rawQ of list) {
    if (!rawQ || !rawQ.question_id || LEGACY_DEMO_QUESTION_IDS.has(rawQ.question_id)) continue;
    const q = sanitizeQuestionSourceReferences(rawQ);
    const norm = normalizeQuestionText(q.question_text);
    if (norm && seenTextNorms.has(norm) && !seenIds.has(q.question_id)) {
      continue;
    }
    if (norm) seenTextNorms.add(norm);
    seenIds.set(q.question_id, q);
  }
  return Array.from(seenIds.values());
}

/**
 * Safely merges incoming questions into existing universal questions so a fresh device
 * can NEVER accidentally wipe previously uploaded questions. Questions remain saved
 * indefinitely until explicitly removed via action: "delete".
 */
function mergeQuestionsIndefinitely(
  existing: Question[],
  incoming: Question[]
): { merged: Question[]; addedCount: number; skippedDuplicateIds: string[] } {
  const byId = new Map<string, Question>();
  const textToId = new Map<string, string>();

  for (const rawQ of existing) {
    if (!rawQ || !rawQ.question_id || LEGACY_DEMO_QUESTION_IDS.has(rawQ.question_id)) continue;
    const q = sanitizeQuestionSourceReferences(rawQ);
    byId.set(q.question_id, q);
    const norm = normalizeQuestionText(q.question_text);
    if (norm && !textToId.has(norm)) {
      textToId.set(norm, q.question_id);
    }
  }

  let addedCount = 0;
  const skippedDuplicateIds: string[] = [];

  for (const rawQ of incoming) {
    if (!rawQ || !rawQ.question_id || LEGACY_DEMO_QUESTION_IDS.has(rawQ.question_id)) continue;
    const q = sanitizeQuestionSourceReferences(rawQ);
    const norm = normalizeQuestionText(q.question_text);
    const existingOwnerId = norm ? textToId.get(norm) : undefined;

    // Block duplicates across both Practice and Mock modes when text belongs to a different question_id
    if (existingOwnerId && existingOwnerId !== q.question_id) {
      skippedDuplicateIds.push(q.question_id);
      continue;
    }

    if (!byId.has(q.question_id)) {
      addedCount++;
    }
    byId.set(q.question_id, q);
    if (norm) {
      textToId.set(norm, q.question_id);
    }
  }

  return {
    merged: Array.from(byId.values()),
    addedCount,
    skippedDuplicateIds,
  };
}

export async function GET() {
  return withQuestionLock(async () => {
    try {
      const raw = await readUniversalStore<Question[]>(STORE_KEY, FILE_NAME, [], {
        throwOnRedisError: true,
      });
      const sanitized = sanitizeQuestions(Array.isArray(raw) ? raw : []);
      const { questions } = await ensureAlwNavExamAdvancedPurgeMigration(sanitized);
      return jsonResponse(questions);
    } catch (err) {
      console.error("GET /api/questions error:", err);
      return jsonResponse([], 500);
    }
  });
}

export async function POST(request: Request) {
  let body: any;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON payload" }, 400);
  }

  return withQuestionLock(async () => {
    try {
      let existingRaw: Question[];
      try {
        existingRaw = await readUniversalStore<Question[]>(STORE_KEY, FILE_NAME, [], {
          throwOnRedisError: true,
        });
      } catch (readErr) {
        console.error("POST /api/questions read error (refusing to overwrite store):", readErr);
        return jsonResponse({ error: "Question bank store temporarily unavailable. Please retry." }, 503);
      }

      const sanitizedExisting = sanitizeQuestions(Array.isArray(existingRaw) ? existingRaw : []);
      const { questions: existing } = await ensureAlwNavExamAdvancedPurgeMigration(sanitizedExisting);

      // Explicit permanent removal of a single question
      if (body && typeof body === "object" && !Array.isArray(body) && body.action === "delete" && body.question_id) {
        const filtered = existing.filter((q) => q.question_id !== body.question_id);
        await writeUniversalStore(STORE_KEY, FILE_NAME, filtered);
        return jsonResponse({ success: true, count: filtered.length, questions: filtered });
      }

      // Explicit clear/reset (only when intentionally requested by admin reset action)
      if (body && typeof body === "object" && !Array.isArray(body) && body.action === "clear_all") {
        await writeUniversalStore(STORE_KEY, FILE_NAME, []);
        return jsonResponse({ success: true, count: 0, questions: [] });
      }

      // Persist source-reference sanitization across all existing universal questions
      if (body && typeof body === "object" && !Array.isArray(body) && body.action === "sanitize_all") {
        await writeUniversalStore(STORE_KEY, FILE_NAME, existing);
        return jsonResponse({ success: true, count: existing.length });
      }

      // Atomic merge-safe batch upsert (never deletes existing universal questions!)
      if (
        body &&
        typeof body === "object" &&
        !Array.isArray(body) &&
        body.action === "upsert_batch" &&
        Array.isArray(body.questions)
      ) {
        const { merged, addedCount, skippedDuplicateIds } = mergeQuestionsIndefinitely(
          existing,
          body.questions
        );
        await writeUniversalStore(STORE_KEY, FILE_NAME, merged);
        return jsonResponse({
          success: true,
          count: merged.length,
          addedCount,
          skippedDuplicateIds,
          questions: merged,
        });
      }

      // Array payload: ALWAYS merge with existing universal questions (never wipe existing server bank!)
      if (Array.isArray(body)) {
        const { merged, addedCount, skippedDuplicateIds } = mergeQuestionsIndefinitely(
          existing,
          body
        );
        await writeUniversalStore(STORE_KEY, FILE_NAME, merged);
        return jsonResponse({
          success: true,
          count: merged.length,
          addedCount,
          skippedDuplicateIds,
          questions: merged,
        });
      }

      // Single question upsert with strict cross-mode duplicate check
      if (body && typeof body === "object" && body.question_id) {
        if (LEGACY_DEMO_QUESTION_IDS.has(body.question_id)) {
          return jsonResponse({ error: "Demo question IDs are disabled" }, 400);
        }
        const sanitizedBody = sanitizeQuestionSourceReferences(body as Question);
        const incomingNorm = normalizeQuestionText(sanitizedBody.question_text);
        const dupMatch = incomingNorm
          ? existing.find(
              (q) =>
                q.question_id !== sanitizedBody.question_id &&
                normalizeQuestionText(q.question_text) === incomingNorm
            )
          : undefined;
        if (dupMatch) {
          return jsonResponse(
            {
              error: `Duplicate question blocked: matches existing question ${dupMatch.question_id} (${dupMatch.question_type || "PRACTICE / MOCK"}).`,
              duplicateOfId: dupMatch.question_id,
            },
            409
          );
        }

        const map = new Map<string, Question>();
        existing.forEach((q) => map.set(q.question_id, q));
        map.set(sanitizedBody.question_id, sanitizedBody);
        const merged = sanitizeQuestions(Array.from(map.values()));
        await writeUniversalStore(STORE_KEY, FILE_NAME, merged);
        return jsonResponse({ success: true, count: merged.length, questions: merged });
      }

      return jsonResponse({ error: "Invalid question payload" }, 400);
    } catch (err) {
      console.error("POST /api/questions error:", err);
      return jsonResponse({ error: "Failed to persist questions" }, 500);
    }
  });
}
