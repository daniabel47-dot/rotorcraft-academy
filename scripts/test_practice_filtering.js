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

console.log("=== ALL PRACTICE FILTERING TESTS PASSED! ===");
