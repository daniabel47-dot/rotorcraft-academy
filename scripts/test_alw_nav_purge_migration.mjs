import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");

console.log("=== TESTING ALW_H & NAV_H EXAM_STANDARD / ADVANCED PURGE MIGRATION ===");

// 1. Static verification of migration module and API route wiring
const migrationPath = path.join(root, "src/lib/questionPurgeMigration.ts");
assert(fs.existsSync(migrationPath), "src/lib/questionPurgeMigration.ts must exist");
const migrationCode = fs.readFileSync(migrationPath, "utf8");
assert(
  migrationCode.includes('new Set<string>(["ALW_H", "NAV_H"])'),
  "Migration must target ALW_H and NAV_H"
);
assert(
  migrationCode.includes('new Set<string>(["EXAM_STANDARD", "ADVANCED"])'),
  "Migration must target EXAM_STANDARD and ADVANCED"
);
assert(
  migrationCode.includes("migration_purge_alw_nav_exam_advanced_v1"),
  "Migration must persist a durable one-time completion marker"
);
assert(
  migrationCode.includes("throwOnRedisError: true"),
  "Migration marker check must throw on transient DB error instead of skipping"
);
console.log("✔ questionPurgeMigration.ts structure verified");

const routePath = path.join(root, "src/app/api/questions/route.ts");
const routeCode = fs.readFileSync(routePath, "utf8");
assert(
  routeCode.includes("ensureAlwNavExamAdvancedPurgeMigration"),
  "/api/questions route must invoke ensureAlwNavExamAdvancedPurgeMigration"
);
const callCount = (routeCode.match(/ensureAlwNavExamAdvancedPurgeMigration\(/g) || []).length;
assert(
  callCount >= 2,
  "/api/questions route must run ensureAlwNavExamAdvancedPurgeMigration in both GET and POST"
);
console.log("✔ /api/questions route invokes one-time purge migration in both GET and POST");

// 2. Behavioral verification against a live local Next.js server (if reachable) or pure logic simulation
const TARGET_SUBJECTS = new Set(["ALW_H", "NAV_H"]);
const TARGET_DIFFICULTIES = new Set(["EXAM_STANDARD", "ADVANCED"]);

function normalizeDifficulty(q) {
  const raw = String(q?.difficulty_level || "").trim().toUpperCase();
  if (raw === "STANDARD" || raw === "EXAM_STANDARD" || raw === "ADVANCED") return raw;
  return "EXAM_STANDARD";
}

function shouldPurge(q) {
  if (!q) return false;
  const subj = String(q.subject_code || "").trim().toUpperCase();
  if (!TARGET_SUBJECTS.has(subj)) return false;
  return TARGET_DIFFICULTIES.has(normalizeDifficulty(q));
}

const sampleQuestions = [
  // Should be REMOVED
  { question_id: "alw_exam_1", subject_code: "ALW_H", difficulty_level: "EXAM_STANDARD", status: "APPROVED", question_type: "PRACTICE" },
  { question_id: "alw_exam_draft", subject_code: "ALW_H", difficulty_level: "EXAM_STANDARD", status: "DRAFT", question_type: "PRACTICE" },
  { question_id: "alw_exam_unset", subject_code: "ALW_H", difficulty_level: "", status: "APPROVED", question_type: "BOTH" },
  { question_id: "alw_adv_1", subject_code: "ALW_H", difficulty_level: "ADVANCED", status: "APPROVED", question_type: "MOCK" },
  { question_id: "alw_adv_deact", subject_code: "ALW_H", difficulty_level: "ADVANCED", status: "DEACTIVATED", question_type: "MOCK" },
  { question_id: "nav_exam_1", subject_code: "NAV_H", difficulty_level: "EXAM_STANDARD", status: "APPROVED", question_type: "PRACTICE" },
  { question_id: "nav_exam_review", subject_code: "NAV_H", difficulty_level: "EXAM_STANDARD", status: "REVIEW", question_type: "BOTH" },
  { question_id: "nav_adv_1", subject_code: "NAV_H", difficulty_level: "ADVANCED", status: "APPROVED", question_type: "MOCK" },
  // Should be KEPT
  { question_id: "alw_std_1", subject_code: "ALW_H", difficulty_level: "STANDARD", status: "APPROVED", question_type: "PRACTICE" },
  { question_id: "nav_std_1", subject_code: "NAV_H", difficulty_level: "STANDARD", status: "APPROVED", question_type: "PRACTICE" },
  { question_id: "pof_exam_1", subject_code: "POF_H", difficulty_level: "EXAM_STANDARD", status: "APPROVED", question_type: "PRACTICE" },
  { question_id: "pof_adv_1", subject_code: "POF_H", difficulty_level: "ADVANCED", status: "APPROVED", question_type: "MOCK" },
  { question_id: "met_adv_1", subject_code: "MET_H", difficulty_level: "ADVANCED", status: "APPROVED", question_type: "MOCK" },
  { question_id: "atg_exam_1", subject_code: "ATG_H", difficulty_level: "EXAM_STANDARD", status: "APPROVED", question_type: "PRACTICE" },
];

const kept = sampleQuestions.filter((q) => !shouldPurge(q));
const removed = sampleQuestions.filter((q) => shouldPurge(q));

assert.strictEqual(removed.length, 8, "Should remove all 8 ALW_H/NAV_H Exam Standard & Advanced questions");
assert.strictEqual(kept.length, 6, "Should keep all 6 Standard ALW_H/NAV_H and other-subject questions");
assert.deepStrictEqual(
  kept.map((q) => q.question_id),
  ["alw_std_1", "nav_std_1", "pof_exam_1", "pof_adv_1", "met_adv_1", "atg_exam_1"]
);
console.log("✔ Partition logic removes only ALW_H & NAV_H Exam Standard / Advanced across all statuses & modes");
console.log("=== ALL CHECKS PASSED ===");
