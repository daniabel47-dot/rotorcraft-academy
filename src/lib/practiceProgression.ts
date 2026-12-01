import { Question } from "@/types";
import { isMandatorySubjectCode } from "@/lib/data/subjects";
import { shuffleQuestionsWithOptions } from "@/lib/utils";

export type DifficultyTier = "STANDARD" | "EXAM_STANDARD" | "ADVANCED";

export const DIFFICULTY_TIER_ORDER: DifficultyTier[] = [
  "STANDARD",
  "EXAM_STANDARD",
  "ADVANCED",
];

export const PROMOTION_PASS_THRESHOLD = 75; // Official SACAA 75% pass benchmark
export const PROMOTION_MIN_STREAK = 3; // 3 consecutive correct answers triggers promotion
export const PROMOTION_MIN_ANSWERED = 4; // Or >= 4 answered with >= 75% accuracy
export const STEP_DOWN_MIN_ANSWERED = 4;
export const STEP_DOWN_THRESHOLD = 50;

export interface DifficultyTierMeta {
  id: DifficultyTier;
  step: number;
  label: string;
  shortLabel: string;
  badgeLabel: string;
  subtitle: string;
  description: string;
}

export const DIFFICULTY_TIER_META: Record<DifficultyTier, DifficultyTierMeta> = {
  STANDARD: {
    id: "STANDARD",
    step: 1,
    label: "Standard",
    shortLabel: "Standard",
    badgeLabel: "Standard",
    subtitle: "Foundational Core Concepts",
    description:
      "Start here to lock in core helicopter definitions, primary rules, and fundamental aerodynamic & regulatory principles.",
  },
  EXAM_STANDARD: {
    id: "EXAM_STANDARD",
    step: 2,
    label: "Exam Standard",
    shortLabel: "Exam Standard",
    badgeLabel: "Exam Standard",
    subtitle: "SACAA 75% Exam Standard",
    description:
      "Applied SACAA PPL(H) questions testing exact limits, procedures, and exam distinctions after mastering Standard.",
  },
  ADVANCED: {
    id: "ADVANCED",
    step: 3,
    label: "SACAA Level (Advanced)",
    shortLabel: "SACAA Level",
    badgeLabel: "SACAA Level • Advanced",
    subtitle: "Official Mock & High-Rigor Mastery",
    description:
      "High-rigor SACAA exam-level scenarios, boundary conditions, and regulatory provisos — the exclusive level used in Timed Mock Exams.",
  },
};

/**
 * Normalizes any question's difficulty_level into one of the 3 canonical tiers.
 */
export function normalizeQuestionDifficulty(
  question: Pick<Question, "difficulty_level"> | null | undefined
): DifficultyTier {
  const raw = String(question?.difficulty_level || "")
    .trim()
    .toUpperCase();
  if (raw === "STANDARD" || raw === "EXAM_STANDARD" || raw === "ADVANCED") {
    return raw;
  }
  return "EXAM_STANDARD";
}

/**
 * Practice Mode draws from the entire approved question base (Standard, Exam Standard,
 * and SACAA Level / Advanced — including questions tagged as PRACTICE, MOCK, or BOTH)
 * so students progress from Standard -> Exam Standard and can also practice SACAA-level questions.
 */
export function getPracticeEligibleQuestions(approvedQuestions: Question[]): Question[] {
  if (!Array.isArray(approvedQuestions)) return [];
  return approvedQuestions.filter((q) => Boolean(q && q.question_id));
}

/**
 * Timed Mock Exams EXCLUSIVELY include Advanced-level questions (SACAA Level)
 * from mandatory SACAA PPL(H) subjects. Standard and Exam Standard questions are
 * strictly excluded from Mock Exams.
 */
export function getMockExamEligibleQuestions(
  approvedQuestions: Question[],
  options?: { mandatoryOnly?: boolean }
): Question[] {
  if (!Array.isArray(approvedQuestions)) return [];
  const mandatoryOnly = options?.mandatoryOnly !== false;
  return approvedQuestions.filter((q) => {
    if (!q || !q.question_id) return false;
    if (normalizeQuestionDifficulty(q) !== "ADVANCED") return false;
    if (mandatoryOnly && !isMandatorySubjectCode(q.subject_code)) return false;
    return true;
  });
}

/**
 * Filters a pool of questions to a specific difficulty tier.
 */
export function getQuestionsForPracticeTier(
  questions: Question[],
  tier: DifficultyTier
): Question[] {
  if (!Array.isArray(questions)) return [];
  return questions.filter((q) => normalizeQuestionDifficulty(q) === tier);
}

/**
 * Counts how many questions exist in each of the 3 difficulty tiers.
 */
export function getTierCounts(questions: Question[]): Record<DifficultyTier, number> {
  const counts: Record<DifficultyTier, number> = {
    STANDARD: 0,
    EXAM_STANDARD: 0,
    ADVANCED: 0,
  };
  if (!Array.isArray(questions)) return counts;
  for (const q of questions) {
    if (!q || !q.question_id) continue;
    counts[normalizeQuestionDifficulty(q)] += 1;
  }
  return counts;
}

/**
 * Determines the starting practice tier for a subject/subtopic pool.
 * Always starts at STANDARD when Standard questions exist; if none exist yet,
 * gracefully falls back to EXAM_STANDARD, then ADVANCED.
 */
export function getStartingPracticeTier(questions: Question[]): {
  tier: DifficultyTier;
  fellBackFromStandard: boolean;
} {
  const counts = getTierCounts(questions);
  if (counts.STANDARD > 0) {
    return { tier: "STANDARD", fellBackFromStandard: false };
  }
  if (counts.EXAM_STANDARD > 0) {
    return { tier: "EXAM_STANDARD", fellBackFromStandard: true };
  }
  if (counts.ADVANCED > 0) {
    return { tier: "ADVANCED", fellBackFromStandard: true };
  }
  return { tier: "STANDARD", fellBackFromStandard: false };
}

/**
 * Returns the next higher difficulty tier that currently has at least 1 question, or null.
 */
export function getNextAvailableTier(
  currentTier: DifficultyTier,
  tierCounts: Record<DifficultyTier, number>
): DifficultyTier | null {
  const idx = DIFFICULTY_TIER_ORDER.indexOf(currentTier);
  for (let i = idx + 1; i < DIFFICULTY_TIER_ORDER.length; i++) {
    const candidate = DIFFICULTY_TIER_ORDER[i];
    if ((tierCounts[candidate] || 0) > 0) {
      return candidate;
    }
  }
  return null;
}

/**
 * Returns the next lower difficulty tier that currently has at least 1 question, or null.
 */
export function getPreviousAvailableTier(
  currentTier: DifficultyTier,
  tierCounts: Record<DifficultyTier, number>
): DifficultyTier | null {
  const idx = DIFFICULTY_TIER_ORDER.indexOf(currentTier);
  for (let i = idx - 1; i >= 0; i--) {
    const candidate = DIFFICULTY_TIER_ORDER[i];
    if ((tierCounts[candidate] || 0) > 0) {
      return candidate;
    }
  }
  return null;
}

export interface TierPromotionInput {
  currentTier: DifficultyTier;
  answeredInTier: number;
  correctInTier: number;
  consecutiveCorrectInTier: number;
  totalQuestionsInTier: number;
  tierCounts: Record<DifficultyTier, number>;
}

export interface TierPromotionEvaluation {
  shouldPromote: boolean;
  nextTier: DifficultyTier | null;
  accuracyPct: number;
  reason: "STREAK" | "ACCURACY" | "COMPLETED_TIER" | null;
  shouldSuggestStepDown: boolean;
  previousTier: DifficultyTier | null;
}

/**
 * Evaluates whether a student practicing in `currentTier` is doing well enough
 * to advance to the next difficulty tier (Standard -> Exam Standard -> SACAA Level / Advanced),
 * or whether a gentle step-down suggestion is helpful.
 */
export function evaluateTierPromotion(
  input: TierPromotionInput
): TierPromotionEvaluation {
  const {
    currentTier,
    answeredInTier,
    correctInTier,
    consecutiveCorrectInTier,
    totalQuestionsInTier,
    tierCounts,
  } = input;

  const accuracyPct =
    answeredInTier > 0 ? Math.round((correctInTier / answeredInTier) * 100) : 0;
  const nextTier = getNextAvailableTier(currentTier, tierCounts);
  const previousTier = getPreviousAvailableTier(currentTier, tierCounts);

  let shouldPromote = false;
  let reason: TierPromotionEvaluation["reason"] = null;

  if (nextTier && answeredInTier > 0) {
    if (consecutiveCorrectInTier >= PROMOTION_MIN_STREAK) {
      shouldPromote = true;
      reason = "STREAK";
    } else if (
      answeredInTier >= PROMOTION_MIN_ANSWERED &&
      accuracyPct >= PROMOTION_PASS_THRESHOLD
    ) {
      shouldPromote = true;
      reason = "ACCURACY";
    } else if (
      totalQuestionsInTier > 0 &&
      answeredInTier >= totalQuestionsInTier &&
      accuracyPct >= PROMOTION_PASS_THRESHOLD
    ) {
      shouldPromote = true;
      reason = "COMPLETED_TIER";
    }
  }

  const shouldSuggestStepDown =
    !shouldPromote &&
    previousTier !== null &&
    answeredInTier >= STEP_DOWN_MIN_ANSWERED &&
    accuracyPct < STEP_DOWN_THRESHOLD;

  return {
    shouldPromote,
    nextTier,
    accuracyPct,
    reason,
    shouldSuggestStepDown,
    previousTier,
  };
}

/**
 * Orders a practice question list progressively by tier (STANDARD -> EXAM_STANDARD -> ADVANCED),
 * shuffling questions and options within each tier so practice begins with Standard questions
 * and escalates naturally through Exam Standard to SACAA Level (Advanced).
 */
export function orderQuestionsForProgressivePractice<T extends Question>(
  questions: T[]
): T[] {
  if (!Array.isArray(questions) || questions.length === 0) return [];
  const standard = shuffleQuestionsWithOptions(
    questions.filter((q) => normalizeQuestionDifficulty(q) === "STANDARD")
  );
  const examStandard = shuffleQuestionsWithOptions(
    questions.filter((q) => normalizeQuestionDifficulty(q) === "EXAM_STANDARD")
  );
  const advanced = shuffleQuestionsWithOptions(
    questions.filter((q) => normalizeQuestionDifficulty(q) === "ADVANCED")
  );
  return [...standard, ...examStandard, ...advanced];
}
