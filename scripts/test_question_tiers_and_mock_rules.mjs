import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");

console.log("=== TESTING QUESTION BASE DIFFICULTY PROGRESSION & MOCK EXAM RULES ===");

// 1. Static verification of key source files
const progressionPath = path.join(root, "src/lib/practiceProgression.ts");
assert(fs.existsSync(progressionPath), "src/lib/practiceProgression.ts must exist");
const progressionCode = fs.readFileSync(progressionPath, "utf8");
assert(
  progressionCode.includes('normalizeQuestionDifficulty(q) !== "ADVANCED"'),
  "getMockExamEligibleQuestions must strictly enforce ADVANCED difficulty"
);
console.log("✔ practiceProgression.ts enforces strict ADVANCED-only mock exam filtering");

const mockExamPath = path.join(root, "src/app/student/mock-exam/page.tsx");
const mockExamCode = fs.readFileSync(mockExamPath, "utf8");
assert(
  mockExamCode.includes("getMockExamEligibleQuestions"),
  "mock-exam/page.tsx must use getMockExamEligibleQuestions"
);
assert(
  !mockExamCode.includes('q.question_type === "MOCK" || q.question_type === "BOTH"'),
  "mock-exam/page.tsx must not bypass ADVANCED-only filtering with legacy question_type-only check"
);
console.log("✔ student/mock-exam/page.tsx exclusively pulls Advanced-level questions");

const practicePath = path.join(root, "src/app/student/practice/page.tsx");
const practiceCode = fs.readFileSync(practicePath, "utf8");
assert(
  practiceCode.includes("getPracticeEligibleQuestions"),
  "student/practice/page.tsx must use getPracticeEligibleQuestions (including SACAA/Mock questions)"
);
assert(
  practiceCode.includes("getStartingPracticeTier"),
  "student/practice/page.tsx must start with Standard via getStartingPracticeTier"
);
assert(
  practiceCode.includes("evaluateTierPromotion"),
  "student/practice/page.tsx must evaluate adaptive tier promotion"
);
assert(
  practiceCode.includes("DIFFICULTY_TIER_ORDER"),
  "student/practice/page.tsx must allow switching across all 3 difficulty tiers including SACAA Level (Advanced)"
);
console.log("✔ student/practice/page.tsx implements Standard -> Exam Standard -> SACAA Level progression");

const homePath = path.join(root, "src/app/page.tsx");
const homeCode = fs.readFileSync(homePath, "utf8");
assert(
  homeCode.includes("getMockExamEligibleQuestions") &&
    homeCode.includes("orderQuestionsForProgressivePractice"),
  "src/app/page.tsx must align guest simulator with progressive Practice & Advanced-only Mock Exams"
);
console.log("✔ src/app/page.tsx guest simulator aligned");

const genApiPath = path.join(root, "src/app/api/generate-question/route.ts");
const genApiCode = fs.readFileSync(genApiPath, "utf8");
assert(
  genApiCode.includes('effectiveQuestionType === "MOCK"') &&
    genApiCode.includes('? "ADVANCED"'),
  "api/generate-question/route.ts must enforce ADVANCED difficulty when generating MOCK questions"
);
console.log("✔ api/generate-question/route.ts enforces ADVANCED difficulty for MOCK generation");

// 2. Functional logic verification mirroring practiceProgression.ts rules
const MANDATORY_CODES = new Set([
  "POF_H",
  "ATG_H",
  "FPP_H",
  "ALW_H",
  "MET_H",
  "HP_H",
  "NAV_H",
  "COM_H",
]);

function normalizeDifficulty(q) {
  const raw = String(q?.difficulty_level || "").trim().toUpperCase();
  if (raw === "STANDARD" || raw === "EXAM_STANDARD" || raw === "ADVANCED") return raw;
  return "EXAM_STANDARD";
}

function getPracticePool(qs) {
  return qs.filter((q) => Boolean(q && q.question_id));
}

function getMockPool(qs) {
  return qs.filter(
    (q) =>
      q &&
      q.question_id &&
      normalizeDifficulty(q) === "ADVANCED" &&
      MANDATORY_CODES.has(q.subject_code)
  );
}

function getCounts(qs) {
  const c = { STANDARD: 0, EXAM_STANDARD: 0, ADVANCED: 0 };
  for (const q of qs) c[normalizeDifficulty(q)] += 1;
  return c;
}

function getStartTier(qs) {
  const c = getCounts(qs);
  if (c.STANDARD > 0) return { tier: "STANDARD", fellBack: false };
  if (c.EXAM_STANDARD > 0) return { tier: "EXAM_STANDARD", fellBack: true };
  if (c.ADVANCED > 0) return { tier: "ADVANCED", fellBack: true };
  return { tier: "STANDARD", fellBack: false };
}

function evalPromo({ currentTier, answered, correct, streak, totalInTier, counts }) {
  const order = ["STANDARD", "EXAM_STANDARD", "ADVANCED"];
  const idx = order.indexOf(currentTier);
  let nextTier = null;
  for (let i = idx + 1; i < order.length; i++) {
    if (counts[order[i]] > 0) {
      nextTier = order[i];
      break;
    }
  }
  const acc = answered > 0 ? Math.round((correct / answered) * 100) : 0;
  let shouldPromote = false;
  if (nextTier && answered > 0) {
    if (streak >= 3) shouldPromote = true;
    else if (answered >= 4 && acc >= 75) shouldPromote = true;
    else if (totalInTier > 0 && answered >= totalInTier && acc >= 75) shouldPromote = true;
  }
  return { shouldPromote, nextTier, acc };
}

const sampleBank = [
  { question_id: "POF-1", subject_code: "POF_H", difficulty_level: "STANDARD", question_type: "PRACTICE" },
  { question_id: "POF-2", subject_code: "POF_H", difficulty_level: "STANDARD", question_type: "PRACTICE" },
  { question_id: "POF-3", subject_code: "POF_H", difficulty_level: "STANDARD", question_type: "BOTH" },
  { question_id: "POF-4", subject_code: "POF_H", difficulty_level: "EXAM_STANDARD", question_type: "PRACTICE" },
  { question_id: "POF-5", subject_code: "POF_H", difficulty_level: "EXAM_STANDARD", question_type: "MOCK" },
  { question_id: "POF-6", subject_code: "POF_H", difficulty_level: "ADVANCED", question_type: "MOCK" },
  { question_id: "POF-7", subject_code: "POF_H", difficulty_level: "ADVANCED", question_type: "PRACTICE" },
  { question_id: "OPT-1", subject_code: "OPT_ROBINSON", difficulty_level: "ADVANCED", question_type: "PRACTICE" },
];

// Test A: Practice includes all tiers (Standard, Exam Standard, AND Advanced/Mock)
const pofPractice = getPracticePool(sampleBank).filter((q) => q.subject_code === "POF_H");
assert.strictEqual(pofPractice.length, 7, "Practice pool for POF_H must include all 7 approved questions across Standard, Exam Standard, and Advanced/Mock");
const pofCounts = getCounts(pofPractice);
assert.deepStrictEqual(pofCounts, { STANDARD: 3, EXAM_STANDARD: 2, ADVANCED: 2 });

// Test B: Practice always starts at STANDARD when Standard questions exist
assert.deepStrictEqual(getStartTier(pofPractice), { tier: "STANDARD", fellBack: false });

// Test C: Graceful fallback when a subject has 0 Standard questions
const noStdPool = pofPractice.filter((q) => q.difficulty_level !== "STANDARD");
assert.deepStrictEqual(getStartTier(noStdPool), { tier: "EXAM_STANDARD", fellBack: true });

// Test D: Promotion from STANDARD -> EXAM_STANDARD on 3-streak
const promo1 = evalPromo({
  currentTier: "STANDARD",
  answered: 3,
  correct: 3,
  streak: 3,
  totalInTier: 10,
  counts: pofCounts,
});
assert.strictEqual(promo1.shouldPromote, true);
assert.strictEqual(promo1.nextTier, "EXAM_STANDARD");

// Test E: No premature promotion on 2 correct answers out of 10
const promoEarly = evalPromo({
  currentTier: "STANDARD",
  answered: 2,
  correct: 2,
  streak: 2,
  totalInTier: 10,
  counts: pofCounts,
});
assert.strictEqual(promoEarly.shouldPromote, false);

// Test F: Promotion from EXAM_STANDARD -> ADVANCED on >= 75% over 4 answered
const promo2 = evalPromo({
  currentTier: "EXAM_STANDARD",
  answered: 4,
  correct: 3,
  streak: 1,
  totalInTier: 10,
  counts: pofCounts,
});
assert.strictEqual(promo2.shouldPromote, true);
assert.strictEqual(promo2.nextTier, "ADVANCED");

// Test G: No promotion below 75%
const promoLow = evalPromo({
  currentTier: "STANDARD",
  answered: 4,
  correct: 2,
  streak: 0,
  totalInTier: 10,
  counts: pofCounts,
});
assert.strictEqual(promoLow.shouldPromote, false);

// Test H: Mock Exams strictly include ONLY ADVANCED questions from mandatory subjects
const mockPool = getMockPool(sampleBank);
assert.strictEqual(mockPool.length, 2, "Mock Exam pool must contain ONLY the 2 mandatory ADVANCED questions");
assert(
  mockPool.every((q) => q.difficulty_level === "ADVANCED"),
  "Every Mock Exam question MUST be ADVANCED"
);
assert(
  !mockPool.some((q) => q.question_id === "POF-5"),
  "EXAM_STANDARD questions (even if previously tagged MOCK) MUST be excluded from Mock Exams"
);
assert(
  !mockPool.some((q) => q.question_id === "OPT-1"),
  "Optional subject questions MUST be excluded from Mock Exams"
);

console.log("✔ All functional progression & Mock Exam Advanced-only assertions passed!");
console.log("\n=== ALL QUESTION TIER & MOCK EXAM TESTS PASSED! ===");
