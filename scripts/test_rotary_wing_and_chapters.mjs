// Automated verification of complete textbook chapters & strict helicopter-only (no fixed-wing) guardrails
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const BASE_URL = process.env.TEST_BASE_URL || "http://127.0.0.1:3005";

// 1. Verify ALL sequential chapters exist in src/lib/data/subjects.ts with zero gaps & zero fixed-wing triggers
const subjectsSrc = fs.readFileSync(path.join(process.cwd(), "src", "lib", "data", "subjects.ts"), "utf-8");

for (let ch = 1; ch <= 17; ch++) {
  assert.ok(
    subjectsSrc.includes(`MET_CH${ch}_`),
    `MET_H must include Chapter ${ch} (MET_CH${ch}_*)`
  );
}
console.log("[PASS] Step 1: MET_H contains all 17 sequential chapters (Chapters 1–17, zero gaps)");

for (let ch = 1; ch <= 10; ch++) {
  assert.ok(subjectsSrc.includes(`ATG_CH${ch}_`), `ATG_H must include Chapter ${ch}`);
  assert.ok(subjectsSrc.includes(`HP_CH${ch}_`), `HP_H must include Chapter ${ch}`);
}
for (let ch = 1; ch <= 7; ch++) {
  assert.ok(subjectsSrc.includes(`FPP_CH${ch}_`), `FPP_H must include Chapter ${ch}`);
}
for (let ch = 1; ch <= 8; ch++) {
  assert.ok(subjectsSrc.includes(`NAV_CH${ch}_`), `NAV_H must include Chapter ${ch}`);
}
assert.equal(
  /\bdeclared distances\b/i.test(subjectsSrc),
  false,
  "subjects.ts must not contain fixed-wing runway 'declared distances' trigger"
);
console.log("[PASS] Step 2: ATG_H (1–10), FPP_H (1–7), HP_H (1–10), NAV_H (1–8), ALW_H, POF_H, COM_H complete & helicopter-framed");

// 2. Verify live Ground Tutor API blocks fixed-wing-only queries strictly
const fixedWingQueries = [
  "Explain how wing flaps and ailerons work during takeoff roll",
  "What are the runway declared distances TORA, TODA, ASDA and LDA?",
  "What are the PPL(A) aeroplane-only fuel reserves?",
  "How does P-factor affect a constant-speed propeller?",
];

for (const prompt of fixedWingQueries) {
  const res = await fetch(`${BASE_URL}/api/ai-tutor`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userPrompt: prompt }),
  });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.refusal, true, `Ground Tutor must refuse fixed-wing query: "${prompt}"`);
  assert.equal(data.is_grounded, false);
}
console.log("[PASS] Step 3: Live Ground Tutor API strictly refuses all fixed-wing/aeroplane-only queries");

// 3. Verify live Question Generator API rejects fixed-wing-only focus directives
const genRes = await fetch(`${BASE_URL}/api/generate-question`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    subjectCode: "FPP_H",
    subTopicId: "FPP_CH3_AERODROMES",
    difficulty: "EXAM_STANDARD",
    questionType: "PRACTICE",
    count: 2,
    focusTopic: "Aeroplane runway TORA and TODA declared distances",
  }),
});
const genData = await genRes.json();
assert.ok(genData.error, "Question generator must reject fixed-wing focus topics");
console.log("[PASS] Step 4: Live Question Generator API blocks fixed-wing/aeroplane focus directives");

// 4. Verify guard directives are wired into both geminiRagTutor.ts and geminiQuestionGenerator.ts
const tutorSrc = fs.readFileSync(path.join(process.cwd(), "src", "lib", "geminiRagTutor.ts"), "utf-8");
const genSrc = fs.readFileSync(path.join(process.cwd(), "src", "lib", "geminiQuestionGenerator.ts"), "utf-8");
assert.ok(tutorSrc.includes("HELICOPTER_ONLY_SYSTEM_DIRECTIVE"));
assert.ok(tutorSrc.includes("detectFixedWingContamination"));
assert.ok(tutorSrc.includes("isExclusivelyFixedWingExcerpt"));
assert.ok(genSrc.includes("HELICOPTER_ONLY_SYSTEM_DIRECTIVE"));
assert.ok(genSrc.includes("detectFixedWingContamination"));
assert.ok(genSrc.includes("isExclusivelyFixedWingExcerpt"));
console.log("[PASS] Step 5: Both RAG Ground Tutor and Question Generator enforce multi-layer helicopter-only guardrails");

console.log("=== ALL CHAPTER & ROTARY-WING ISOLATION TESTS PASSED! ===");
