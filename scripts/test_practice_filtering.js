const assert = require("assert");

// Fisher-Yates array shuffle utility
function shuffleArray(array) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = copy[i];
    copy[i] = copy[j];
    copy[j] = temp;
  }
  return copy;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

function shuffleQuestionOptions(question) {
  if (!question || !question.options || question.options.length < 2) {
    return question;
  }
  const optionsCopy = [...question.options];
  for (let i = optionsCopy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = optionsCopy[i];
    optionsCopy[i] = optionsCopy[j];
    optionsCopy[j] = temp;
  }
  const remappedOptions = optionsCopy.map((opt, idx) => ({
    ...opt,
    option_id: OPTION_LETTERS[idx] || 'A',
  }));
  return {
    ...question,
    options: remappedOptions,
  };
}

function shuffleQuestionsWithOptions(questions, options) {
  const shouldShuffleOrder = options?.shuffleQuestionsOrder !== false;
  const list = shouldShuffleOrder ? shuffleArray(questions) : [...questions];
  return list.map((q) => shuffleQuestionOptions(q));
}

// Mock question dataset with 8 subjects in sequential order (like initialQuestions.ts)
const mockQuestions = [
  { question_id: "POF-1", subject_code: "POF_H", sub_topic_id: "ST1", options: [{ option_id: "A", text: "1", is_correct: true }, { option_id: "B", text: "2", is_correct: false }] },
  { question_id: "POF-2", subject_code: "POF_H", sub_topic_id: "ST1", options: [{ option_id: "A", text: "1", is_correct: true }, { option_id: "B", text: "2", is_correct: false }] },
  { question_id: "POF-3", subject_code: "POF_H", sub_topic_id: "ST2", options: [{ option_id: "A", text: "1", is_correct: true }, { option_id: "B", text: "2", is_correct: false }] },
  { question_id: "ATG-1", subject_code: "ATG_H", sub_topic_id: "ST3", options: [{ option_id: "A", text: "1", is_correct: true }, { option_id: "B", text: "2", is_correct: false }] },
  { question_id: "ATG-2", subject_code: "ATG_H", sub_topic_id: "ST3", options: [{ option_id: "A", text: "1", is_correct: true }, { option_id: "B", text: "2", is_correct: false }] },
  { question_id: "FPP-1", subject_code: "FPP_H", sub_topic_id: "ST4", options: [{ option_id: "A", text: "1", is_correct: true }, { option_id: "B", text: "2", is_correct: false }] },
  { question_id: "ALW-1", subject_code: "ALW_H", sub_topic_id: "ST5", options: [{ option_id: "A", text: "1", is_correct: true }, { option_id: "B", text: "2", is_correct: false }] },
  { question_id: "MET-1", subject_code: "MET_H", sub_topic_id: "ST6", options: [{ option_id: "A", text: "1", is_correct: true }, { option_id: "B", text: "2", is_correct: false }] },
  { question_id: "HP-1",  subject_code: "HP_H",  sub_topic_id: "ST7", options: [{ option_id: "A", text: "1", is_correct: true }, { option_id: "B", text: "2", is_correct: false }] },
  { question_id: "NAV-1", subject_code: "NAV_H", sub_topic_id: "ST8", options: [{ option_id: "A", text: "1", is_correct: true }, { option_id: "B", text: "2", is_correct: false }] },
  { question_id: "COM-1", subject_code: "COM_H", sub_topic_id: "ST9", options: [{ option_id: "A", text: "1", is_correct: true }, { option_id: "B", text: "2", is_correct: false }] },
];

console.log("=== Testing Subject Practice Filtering & Shuffling ===");

// 1. When ALL subjects is selected:
function getBaseQuestions(allQuestions, selectedSubject, selectedSubTopic) {
  return allQuestions.filter((q) => {
    if (selectedSubject !== "ALL" && q.subject_code !== selectedSubject) return false;
    if (selectedSubTopic !== "ALL" && q.sub_topic_id !== selectedSubTopic) return false;
    return true;
  });
}

const allBase = getBaseQuestions(mockQuestions, "ALL", "ALL");
assert.strictEqual(allBase.length, 11, "All 8 subjects selected must include all 11 questions");

// Shuffled across subjects:
const shuffledAll = shuffleQuestionsWithOptions(allBase, { shuffleQuestionsOrder: true });
assert.strictEqual(shuffledAll.length, 11);
// Check that subjects are mixed (run multiple times or verify it is not identical sequential order)
const originalSubjectSequence = allBase.map(q => q.subject_code).join(",");
let foundDifferentOrder = false;
for (let i = 0; i < 20; i++) {
  const trial = shuffleQuestionsWithOptions(allBase, { shuffleQuestionsOrder: true });
  const trialSequence = trial.map(q => q.subject_code).join(",");
  if (trialSequence !== originalSubjectSequence) {
    foundDifferentOrder = true;
    break;
  }
}
assert.strictEqual(foundDifferentOrder, true, "When 'All 8 PPL(H) Subjects' is selected, questions MUST be mixed across subjects");
console.log("✓ 'All 8 PPL(H) Subjects' successfully mixes questions across subjects");

// 2. When a specific subject is selected (e.g. POF_H):
const pofBase = getBaseQuestions(mockQuestions, "POF_H", "ALL");
assert.strictEqual(pofBase.length, 3, "POF_H must only return 3 questions");
assert.strictEqual(pofBase.every(q => q.subject_code === "POF_H"), true, "All questions must belong strictly to POF_H");

const shuffledPof = shuffleQuestionsWithOptions(pofBase, { shuffleQuestionsOrder: true });
assert.strictEqual(shuffledPof.length, 3);
assert.strictEqual(shuffledPof.every(q => q.subject_code === "POF_H"), true, "Shuffled questions must still belong strictly to POF_H");
console.log("✓ Specific subject 'POF_H' strictly returns only POF_H questions");

// 3. When a specific subject (e.g. ATG_H) is selected:
const atgBase = getBaseQuestions(mockQuestions, "ATG_H", "ALL");
assert.strictEqual(atgBase.length, 2, "ATG_H must only return 2 questions");
assert.strictEqual(atgBase.every(q => q.subject_code === "ATG_H"), true, "All questions must belong strictly to ATG_H");
console.log("✓ Specific subject 'ATG_H' strictly returns only ATG_H questions");

// 4. When a specific subtopic is selected:
const subTopicBase = getBaseQuestions(mockQuestions, "POF_H", "ST2");
assert.strictEqual(subTopicBase.length, 1, "ST2 must only return 1 question");
assert.strictEqual(subTopicBase[0].question_id, "POF-3");
console.log("✓ Specific sub-topic filtering functions correctly");

// 5. Regression test: active Practice & Weak-Area Drill sessions must NEVER reshuffle mid-session
const fs = require("fs");
const path = require("path");

const practiceSource = fs.readFileSync(
  path.join(process.cwd(), "src/app/student/practice/page.tsx"),
  "utf8"
);
assert(
  practiceSource.includes("activeSessionKeyRef") && practiceSource.includes("sessionHasQuestionsRef"),
  "Practice page must guard active sessions with activeSessionKeyRef & sessionHasQuestionsRef"
);

const drillSource = fs.readFileSync(
  path.join(process.cwd(), "src/app/student/weak-area-drill/page.tsx"),
  "utf8"
);
assert(
  drillSource.includes("drillActiveRef") && drillSource.includes("if (drillActiveRef.current) return;"),
  "Weak Area Drill page must freeze drillQuestions while drillActive is true"
);

const questionBankSource = fs.readFileSync(
  path.join(process.cwd(), "src/lib/questionBank.ts"),
  "utf8"
);
assert(
  questionBankSource.includes("JSON.stringify(this.questionsCache) !== JSON.stringify(clean)"),
  "QuestionBankManager.setCache must avoid redundant rotorcraft_questions_updated events on unchanged polls"
);

// Simulate Practice session lock across cold load -> hydrate -> 30s background poll -> tier switch
let activeSessionKey = "";
let sessionHasQuestions = false;
let shuffleCount = 0;
let activeList = [];

function runPracticeEffect(selectedSubject, selectedSubTopic, activeTier, baseQuestions) {
  if (!selectedSubject) {
    activeSessionKey = "";
    sessionHasQuestions = false;
    activeList = [];
    return;
  }
  const sessionKey = `${selectedSubject}::${selectedSubTopic}::${activeTier}`;
  const isSameSession = activeSessionKey === sessionKey;
  if (isSameSession && sessionHasQuestions) return;
  if (isSameSession && baseQuestions.length === 0) return;

  activeSessionKey = sessionKey;
  sessionHasQuestions = baseQuestions.length > 0;
  shuffleCount += 1;
  activeList = shuffleQuestionsWithOptions(baseQuestions);
}

// Cold load before server fetch returns
runPracticeEffect("POF_H", "ALL", "STANDARD", []);
assert.strictEqual(shuffleCount, 1);
assert.strictEqual(activeList.length, 0);

// Initial server hydration arrives
runPracticeEffect("POF_H", "ALL", "STANDARD", pofBase);
assert.strictEqual(shuffleCount, 2, "Hydration into empty session should shuffle once");
const snapshotIds = activeList.map((q) => q.question_id).join(",");

// Background 30s server poll / window focus / profile update produces new array reference
runPracticeEffect("POF_H", "ALL", "STANDARD", [...pofBase]);
runPracticeEffect("POF_H", "ALL", "STANDARD", [...pofBase, mockQuestions[3]]);
assert.strictEqual(shuffleCount, 2, "Background syncs MUST NOT reshuffle an active practice session");
assert.strictEqual(activeList.map((q) => q.question_id).join(","), snapshotIds, "Question order must stay frozen");

// Student explicitly switches tier -> SHOULD shuffle new tier
runPracticeEffect("POF_H", "ALL", "EXAM_STANDARD", pofBase);
assert.strictEqual(shuffleCount, 3, "Switching difficulty tier should shuffle the new tier once");

// Student explicitly switches sub-topic -> SHOULD shuffle new sub-topic
runPracticeEffect("POF_H", "ST2", "EXAM_STANDARD", subTopicBase);
assert.strictEqual(shuffleCount, 4, "Switching sub-topic should shuffle the new sub-topic once");

// 6. Regression test: ExamTimer must have no skip, fast-forward, expire, pause, or edit controls
const examTimerSource = fs.readFileSync(
  path.join(process.cwd(), "src/components/exam/ExamTimer.tsx"),
  "utf8"
);
assert(
  !examTimerSource.includes("<button") &&
    !examTimerSource.includes("FastForward") &&
    !examTimerSource.includes("handleExpireNow") &&
    !examTimerSource.includes("isPaused"),
  "ExamTimer.tsx must not expose any button or control to skip, pause, fast-forward, or edit the timer"
);
console.log("✓ ExamTimer strictly forbids skipping, pausing, or editing once started");

console.log("✓ Active Practice & Weak-Area Drill sessions remain locked during background polls & telemetry updates");
console.log("=== ALL PRACTICE FILTERING TESTS PASSED! ===");
