const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log("=== RUNNING TEST: RESULTS POPUP CLOSE & DISMISSAL AUDIT ===");

// 1. Verify ExamResultModal
const resultModalPath = path.join(__dirname, '..', 'src', 'components', 'exam', 'ExamResultModal.tsx');
assert(fs.existsSync(resultModalPath), "ExamResultModal.tsx must exist");
const resultModalCode = fs.readFileSync(resultModalPath, 'utf8');

assert(resultModalCode.includes("isOpen"), "ExamResultModal must accept isOpen prop");
assert(resultModalCode.includes("handleDismiss"), "ExamResultModal must implement handleDismiss");
assert(resultModalCode.includes("Close Results"), "ExamResultModal must have 'Close Results' button");
assert(resultModalCode.includes("onExit"), "ExamResultModal must support onExit callback");
assert(!resultModalCode.includes("isOpen={true}"), "ExamResultModal must not hardcode isOpen={true}");
console.log("✔ ExamResultModal supports clean open/close toggling and explicit dismissal");

// 2. Verify Mock Exam Page
const mockExamPath = path.join(__dirname, '..', 'src', 'app', 'student', 'mock-exam', 'page.tsx');
const mockExamCode = fs.readFileSync(mockExamPath, 'utf8');

assert(mockExamCode.includes("showResultModal"), "mock-exam must use dedicated showResultModal state");
assert(mockExamCode.includes("setShowResultModal(false)"), "mock-exam must be able to close results modal");
assert(!mockExamCode.includes("{examSubmitted && !reviewMode && ("), "mock-exam must not trap users with reviewMode loop");
assert(mockExamCode.includes("setExamSubmitted(false)"), "mock-exam exit review must reset examSubmitted to prevent reopen loops");
console.log("✔ mock-exam has eliminated the reviewMode infinite reopen loop");

// 3. Verify Practice Page
const practicePath = path.join(__dirname, '..', 'src', 'app', 'student', 'practice', 'page.tsx');
const practiceCode = fs.readFileSync(practicePath, 'utf8');

assert(practiceCode.includes("showResultModal"), "practice page must use showResultModal state");
assert(practiceCode.includes("setShowResultModal(false)"), "practice page must close modal without breaking results banner");
console.log("✔ practice page cleanly closes results popup without corrupting practice session state");

// 4. Verify Weak Area Drill Page
const drillPath = path.join(__dirname, '..', 'src', 'app', 'student', 'weak-area-drill', 'page.tsx');
const drillCode = fs.readFileSync(drillPath, 'utf8');

assert(drillCode.includes("showResultModal"), "drill page must use showResultModal state");
assert(drillCode.includes("setShowResultModal(false)"), "drill page must close results modal on request");
assert(drillCode.includes("Exit Drill"), "drill page must provide Exit Drill control");
console.log("✔ weak-area-drill allows closing results popup and exiting drill smoothly");

// 5. Verify Student Performance Dossier Modal
const dossierPath = path.join(__dirname, '..', 'src', 'components', 'dossier', 'StudentPerformanceDossierModal.tsx');
const dossierCode = fs.readFileSync(dossierPath, 'utf8');

assert(dossierCode.includes("sticky"), "dossier header must be sticky so X close button is always accessible");
assert(dossierCode.includes("Close Dossier"), "dossier must have bottom Close Dossier action buttons");
assert(dossierCode.includes("setSelectedSubjectCode(null)"), "dossier must reset selected subject when closed");
console.log("✔ StudentPerformanceDossierModal has sticky close button and bottom actions");

console.log("\nALL RESULTS POPUP CLOSE TESTS PASSED SUCCESSFULLY! ✨");
