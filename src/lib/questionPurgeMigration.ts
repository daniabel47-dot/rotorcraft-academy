import { FlaggedQuestionRecord, Question } from "@/types";
import { normalizeQuestionDifficulty } from "@/lib/practiceProgression";
import { readUniversalStore, writeUniversalStore } from "@/lib/universalStore";

const QUESTIONS_STORE_KEY = "questions";
const QUESTIONS_FILE_NAME = "questions.json";
const FLAGGED_STORE_KEY = "flagged_questions";
const FLAGGED_FILE_NAME = "flagged_questions.json";

export const ALW_NAV_PURGE_MIGRATION_KEY = "migration_purge_alw_nav_exam_advanced_v1";
export const ALW_NAV_PURGE_MIGRATION_FILE = "migration_purge_alw_nav_exam_advanced_v1.json";

export const PURGE_TARGET_SUBJECTS = new Set<string>(["ALW_H", "NAV_H"]);
export const PURGE_TARGET_DIFFICULTIES = new Set<string>(["EXAM_STANDARD", "ADVANCED"]);

export interface PurgeMigrationMarker {
  version: number;
  completed: boolean;
  completedAt: string;
  targetSubjects: string[];
  targetDifficulties: string[];
  removedCount: number;
  remainingCount: number;
  removedBySubjectAndDifficulty: Record<string, number>;
  removedQuestionIds: string[];
}

// In-process fast-path once the durable marker is confirmed completed in universalStore.
let migrationVerifiedInMemory = false;

/**
 * Resets the in-memory verification cache (intended for automated tests only).
 */
export function resetPurgeMigrationMemoryCache(): void {
  migrationVerifiedInMemory = false;
}

/**
 * Returns true if a question belongs to Air Law (ALW_H) or Navigation (NAV_H)
 * and is at Exam Standard or Advanced difficulty level.
 */
export function shouldPurgeAlwNavExamAdvancedQuestion(
  question: Pick<Question, "subject_code" | "difficulty_level"> | null | undefined
): boolean {
  if (!question) return false;
  const subjectCode = String(question.subject_code || "")
    .trim()
    .toUpperCase();
  if (!PURGE_TARGET_SUBJECTS.has(subjectCode)) return false;

  const normalizedDifficulty = normalizeQuestionDifficulty(question);
  return PURGE_TARGET_DIFFICULTIES.has(normalizedDifficulty);
}

/**
 * Partitions a question list into kept and removed items for the one-time
 * Air Law (ALW_H) & Navigation (NAV_H) Exam Standard / Advanced purge.
 */
export function partitionAlwNavExamAdvancedPurge(questions: Question[]): {
  kept: Question[];
  removed: Question[];
  removedBySubjectAndDifficulty: Record<string, number>;
} {
  const kept: Question[] = [];
  const removed: Question[] = [];
  const removedBySubjectAndDifficulty: Record<string, number> = {};

  for (const q of Array.isArray(questions) ? questions : []) {
    if (shouldPurgeAlwNavExamAdvancedQuestion(q)) {
      removed.push(q);
      const subjectCode = String(q.subject_code || "").trim().toUpperCase();
      const difficulty = normalizeQuestionDifficulty(q);
      const bucket = `${subjectCode}:${difficulty}`;
      removedBySubjectAndDifficulty[bucket] =
        (removedBySubjectAndDifficulty[bucket] || 0) + 1;
    } else {
      kept.push(q);
    }
  }

  return { kept, removed, removedBySubjectAndDifficulty };
}

/**
 * One-time, idempotent, durably-tracked migration that permanently removes all
 * Exam Standard and Advanced questions currently on the system for Air Law (ALW_H)
 * and Navigation (NAV_H), along with any orphaned flag records referencing them.
 *
 * Once completed and recorded under `migration_purge_alw_nav_exam_advanced_v1`,
 * it will never run again so future Exam Standard / Advanced questions uploaded
 * or generated for ALW_H or NAV_H are preserved normally.
 */
export async function ensureAlwNavExamAdvancedPurgeMigration(
  existingQuestions: Question[]
): Promise<{ questions: Question[]; ran: boolean; removedCount: number }> {
  if (migrationVerifiedInMemory) {
    return { questions: existingQuestions, ran: false, removedCount: 0 };
  }

  const marker = await readUniversalStore<PurgeMigrationMarker | null>(
    ALW_NAV_PURGE_MIGRATION_KEY,
    ALW_NAV_PURGE_MIGRATION_FILE,
    null,
    { throwOnRedisError: true, skipSeedWrite: true }
  );

  if (marker && marker.completed === true) {
    migrationVerifiedInMemory = true;
    return { questions: existingQuestions, ran: false, removedCount: 0 };
  }

  const { kept, removed, removedBySubjectAndDifficulty } =
    partitionAlwNavExamAdvancedPurge(existingQuestions);

  if (removed.length > 0) {
    await writeUniversalStore(QUESTIONS_STORE_KEY, QUESTIONS_FILE_NAME, kept);

    // Best-effort cleanup of orphaned flagged-question records for the purged IDs
    try {
      const removedIdSet = new Set(removed.map((q) => q.question_id));
      const existingFlags = await readUniversalStore<FlaggedQuestionRecord[]>(
        FLAGGED_STORE_KEY,
        FLAGGED_FILE_NAME,
        [],
        { skipSeedWrite: true }
      );
      if (Array.isArray(existingFlags) && existingFlags.length > 0) {
        const remainingFlags = existingFlags.filter(
          (f) => !f || !removedIdSet.has(f.question_id)
        );
        if (remainingFlags.length !== existingFlags.length) {
          await writeUniversalStore(
            FLAGGED_STORE_KEY,
            FLAGGED_FILE_NAME,
            remainingFlags
          );
        }
      }
    } catch (flagErr) {
      console.warn(
        "[questionPurgeMigration] Failed to prune orphaned flagged_questions (continuing):",
        flagErr
      );
    }
  }

  const completedMarker: PurgeMigrationMarker = {
    version: 1,
    completed: true,
    completedAt: new Date().toISOString(),
    targetSubjects: ["ALW_H", "NAV_H"],
    targetDifficulties: ["EXAM_STANDARD", "ADVANCED"],
    removedCount: removed.length,
    remainingCount: kept.length,
    removedBySubjectAndDifficulty,
    removedQuestionIds: removed.map((q) => q.question_id),
  };

  await writeUniversalStore(
    ALW_NAV_PURGE_MIGRATION_KEY,
    ALW_NAV_PURGE_MIGRATION_FILE,
    completedMarker
  );

  migrationVerifiedInMemory = true;

  console.info(
    `[questionPurgeMigration] Permanently removed ${removed.length} Exam Standard / Advanced questions from ALW_H & NAV_H (${kept.length} remaining).`,
    removedBySubjectAndDifficulty
  );

  return { questions: kept, ran: true, removedCount: removed.length };
}
