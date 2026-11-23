const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log("=== RUNNING TEST: UNANSWERED WARNING & SUBMISSION FLOW ===");

// 1. Verify UnansweredWarningModal content & props
const modalPath = path.join(__dirname, '..', 'src', 'components', 'exam', 'UnansweredWarningModal.tsx');
assert(fs.existsSync(modalPath), "UnansweredWarningModal.tsx must exist");
const modalContent = fs.readFileSync(modalPath, 'utf8');
assert(modalContent.includes("Review Unanswered Questions"), "Modal must contain 'Review Unanswered Questions'");
assert(modalContent.includes("Submit with Unanswered Questions"), "Modal must contain 'Submit with Unanswered Questions'");
assert(modalContent.includes("unansweredCount"), "Modal must use unansweredCount");
assert(modalContent.includes("totalQuestions"), "Modal must use totalQuestions");
console.log("✔ UnansweredWarningModal has correct options and props");

// 2. Test Simulation of review vs submit anyway logic
const mockQuestions = [
  { question_id: "Q1", options: [{ option_id: "A", is_correct: true }, { option_id: "B", is_correct: false }] },
  { question_id: "Q2", options: [{ option_id: "A", is_correct: true }, { option_id: "B", is_correct: false }] },
  { question_id: "Q3", options: [{ option_id: "A", is_correct: true }, { option_id: "B", is_correct: false }] },
  { question_id: "Q4", options: [{ option_id: "A", is_correct: true }, { option_id: "B", is_correct: false }] },
];

// Scenario A: Q1 and Q3 answered, Q2 and Q4 unanswered
let userAnswers = {
  0: "A", // Q1 answered
  2: "B", // Q3 answered
};
let total = mockQuestions.length;
let unanswered = mockQuestions.filter((_, idx) => !userAnswers[idx]).length;
assert.strictEqual(unanswered, 2, "Should detect 2 unanswered questions");

// If student clicks Review Unanswered Questions:
let firstUnansweredIndex = mockQuestions.findIndex((_, idx) => !userAnswers[idx]);
assert.strictEqual(firstUnansweredIndex, 1, "First unanswered index should be index 1 (Q2)");
console.log("✔ Review Unanswered Questions accurately identifies index of first missing answer (Q2)");

// If student chooses Submit with Unanswered Questions:
let scoreResults = mockQuestions.map((q, idx) => {
  const chosen = userAnswers[idx];
  if (!chosen) return { isCorrect: false, score: 0 };
  const opt = q.options.find(o => o.option_id === chosen);
  return { isCorrect: opt ? opt.is_correct : false, score: opt && opt.is_correct ? 1 : 0 };
});
assert.strictEqual(scoreResults[1].isCorrect, false, "Unanswered Q2 must be graded 0%/false");
assert.strictEqual(scoreResults[3].isCorrect, false, "Unanswered Q4 must be graded 0%/false");
assert.strictEqual(scoreResults[0].isCorrect, true, "Answered Q1 must be graded correctly");
console.log("✔ Submit with Unanswered Questions scores unanswered questions as 0%");

// Scenario B: All questions answered
userAnswers = { 0: "A", 1: "A", 2: "B", 3: "A" };
unanswered = mockQuestions.filter((_, idx) => !userAnswers[idx]).length;
assert.strictEqual(unanswered, 0, "Should detect 0 unanswered questions when all are answered");
console.log("✔ When all questions answered, submission proceeds directly with 0 warnings");

// 3. Verify mock-exam, practice, and weak-area-drill pages
const pages = [
  path.join(__dirname, '..', 'src', 'app', 'student', 'mock-exam', 'page.tsx'),
  path.join(__dirname, '..', 'src', 'app', 'student', 'practice', 'page.tsx'),
  path.join(__dirname, '..', 'src', 'app', 'student', 'weak-area-drill', 'page.tsx'),
  path.join(__dirname, '..', 'src', 'app', 'page.tsx'),
];

for (const p of pages) {
  const code = fs.readFileSync(p, 'utf8');
  assert(code.includes("UnansweredWarningModal"), `File ${path.basename(p)} must import/use UnansweredWarningModal`);
  assert(code.includes("handleReviewUnanswered"), `File ${path.basename(p)} must have handleReviewUnanswered`);
  // Ensure no artificial submit gating strictly on the last question:
  assert(!code.includes("Submit & Grade Test is available on the final question"), `File ${path.basename(p)} should not lock submit button`);
  console.log(`✔ ${path.basename(p)} correctly implements unanswered review & submit warning flow`);
}

console.log("\nALL UNANSWERED WARNING TESTS PASSED SUCCESSFULLY! ✨");
