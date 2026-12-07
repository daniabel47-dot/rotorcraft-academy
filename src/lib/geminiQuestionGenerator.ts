import { GoogleGenAI } from "@google/genai";
import { Question, QuestionModeType, SubjectCode, SubTopic } from "@/types";
import { isMandatorySubjectCode } from "./data/subjects";
import { getGeminiConfig } from "./geminiRagTutor";
import {
  findSubjectServer,
  loadMergedKnowledgeCatalog,
} from "./knowledgeCatalogServer";
import {
  HELICOPTER_ONLY_SYSTEM_DIRECTIVE,
  detectFixedWingContamination,
  isExclusivelyFixedWingExcerpt,
  isFixedWingOnlyQuery,
} from "./rotaryWingGuard";
import {
  NO_MNEMONIC_IN_QUESTION_DIRECTIVE,
  NO_SOURCE_SELF_REFERENCE_DIRECTIVE,
  detectQuestionStemMnemonicAssist,
  detectSourceSelfReference,
  detectStrictMnemonicViolation,
  sanitizeQuestionSourceReferences,
} from "./sourceReferenceSanitizer";
import { loadMergedTextbookChapters } from "./textbookChapters";

const GENERATOR_MODELS = Array.from(
  new Set([
    process.env.GEMINI_TUTOR_MODEL || "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite",
    "gemini-4-hydrogen",
    "gemini-3.6-flash",
    "gemini-3.8-flash",
    "gemini-2.5-flash-lite",
  ])
);

const modelCooldownUntil = new Map<string, number>();

export interface GenerateQuestionsRequest {
  subjectCode: SubjectCode;
  subTopicId?: string;
  subTopicIds?: string[];
  difficulty: "STANDARD" | "EXAM_STANDARD" | "ADVANCED";
  questionType: "PRACTICE" | "MOCK";
  count?: number;
  focusTopic?: string;
  existingQuestionIds?: string[];
  existingQuestionStems?: string[];
}

export interface GeneratedQuestionSource {
  index: number;
  title: string;
  pageNumber?: number;
  excerpt: string;
}

export interface GenerateQuestionsResponse {
  questions: Question[];
  sources: GeneratedQuestionSource[];
  model: string;
  subjectCode: SubjectCode;
  questionType: "PRACTICE" | "MOCK";
  difficulty: "STANDARD" | "EXAM_STANDARD" | "ADVANCED";
}

function getIdPrefix(subjectCode: SubjectCode): string {
  return subjectCode.replace(/_/g, "").toUpperCase();
}

function computeNextSequenceNumber(
  subjectCode: SubjectCode,
  existingQuestionIds: string[] = []
): number {
  const prefix = getIdPrefix(subjectCode);
  let maxNum = 100;
  const regex = new RegExp(`^${prefix}-0*(\\d+)$`, "i");
  for (const id of existingQuestionIds) {
    const m = String(id || "").trim().match(regex);
    if (m) {
      const n = parseInt(m[1], 10);
      if (!isNaN(n) && n > maxNum) maxNum = n;
    }
  }
  return maxNum + 1;
}

function formatQuestionId(subjectCode: SubjectCode, seqNum: number): string {
  const prefix = getIdPrefix(subjectCode);
  return `${prefix}-${String(seqNum).padStart(5, "0")}`;
}

function countSentences(text: string): number {
  const cleaned = (text || "")
    .trim()
    // Mask decimals, regulation numbers (e.g. 91.02.1), and common abbreviations
    .replace(/\b\d+(?:\.\d+)+\b/g, "NUM")
    .replace(/\b(?:e\.g|i\.e|etc|vs|approx|min|max|avg|hrs|ft|nm|kt|kts|deg|no|st|dr|mr|mrs)\./gi, "ABBR")
    .trim();
  if (!cleaned) return 0;
  const parts = cleaned
    .split(/[.!?]+(?:\s+|$)/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  return parts.length;
}

function hasBracketedAssist(text: string): boolean {
  return /[()\[\]]/.test(text || "");
}

function isLazyOtherAnswerOnlyExplanation(explanation: string): boolean {
  const exp = (explanation || "").trim();
  if (exp.length < 55) return true;
  if (/\b(?:option\s+[A-D]\s+is\s+(?:the\s+)?correct|the\s+other\s+(?:answer|option)\s+is\s+correct|correct\s+answer\s+is\s+option\s+[A-D])\b/i.test(exp)) {
    return true;
  }
  // Short dismissal that only says "Incorrect. The correct X is Y, not Z." without explaining why
  if (
    exp.length < 105 &&
    /^incorrect[.,:;]?\s+(?:the\s+)?(?:correct|right|mandatory|required|proper|actual)\s+(?:answer|value|interval|figure|limit|rule|definition|option)\s+is\b/i.test(
      exp
    )
  ) {
    return true;
  }
  return false;
}

function extractJsonArray(rawText: string): any[] {
  const trimmed = rawText.trim();
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;

  try {
    const parsed = JSON.parse(candidate);
    if (Array.isArray(parsed)) return parsed;
    if (parsed && Array.isArray(parsed.questions)) return parsed.questions;
    if (parsed && typeof parsed === "object" && parsed.question_text) return [parsed];
  } catch {
    const start = candidate.indexOf("[");
    const end = candidate.lastIndexOf("]");
    if (start !== -1 && end > start) {
      const slice = candidate.slice(start, end + 1);
      const parsed = JSON.parse(slice);
      if (Array.isArray(parsed)) return parsed;
    }
  }
  throw new Error("Unable to parse structured JSON questions from model output.");
}

async function callWithFallback(
  ai: GoogleGenAI,
  buildRequest: (model: string) => Parameters<typeof ai.models.generateContent>[0]
): Promise<{
  response: Awaited<ReturnType<typeof ai.models.generateContent>>;
  model: string;
}> {
  let lastError: unknown = null;
  const now = Date.now();
  const readyModels = GENERATOR_MODELS.filter(
    (m) => (modelCooldownUntil.get(m) || 0) <= now
  );
  const orderedModels =
    readyModels.length > 0
      ? readyModels
      : [...GENERATOR_MODELS].sort(
          (a, b) => (modelCooldownUntil.get(a) || 0) - (modelCooldownUntil.get(b) || 0)
        );

  for (const candidateModel of orderedModels) {
    try {
      const response = await ai.models.generateContent(buildRequest(candidateModel));
      modelCooldownUntil.delete(candidateModel);
      return { response, model: candidateModel };
    } catch (err: any) {
      lastError = err;
      const msg = String(err?.message || "");
      const status = err?.status;
      if (status === 404 || msg.includes("NOT_FOUND") || msg.includes("404")) {
        modelCooldownUntil.set(candidateModel, Date.now() + 3600_000);
      } else if (status === 429 || msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED")) {
        const retryMatch = msg.match(/"retryDelay"\s*:\s*"(\d+)s"/i);
        const retrySec = retryMatch ? parseInt(retryMatch[1], 10) : 35;
        const coolMs = Math.min(900, Math.max(25, retrySec)) * 1000;
        modelCooldownUntil.set(candidateModel, Date.now() + coolMs);
      }
      const isRetryable =
        status === 503 ||
        status === 429 ||
        status === 404 ||
        status === 400 ||
        err?.name === "TimeoutError" ||
        err?.name === "AbortError" ||
        msg.includes("503") ||
        msg.includes("UNAVAILABLE") ||
        msg.includes("429") ||
        msg.includes("NOT_FOUND") ||
        msg.includes("timeout") ||
        msg.includes("high demand") ||
        msg.includes("not supported");
      if (!isRetryable) throw err;
    }
  }
  throw lastError || new Error("All Gemini models are temporarily unavailable.");
}

export type DifficultyLevel = "STANDARD" | "EXAM_STANDARD" | "ADVANCED";

export const DIFFICULTY_PROFILES: Record<
  DifficultyLevel,
  {
    label: string;
    stage1RetrievalFocus: string;
    authoringRubric: string;
    stage2Reminder: string;
    chunkAngles: [string, string, string];
    temperature: number;
  }
> = {
  STANDARD: {
    label: "STANDARD (Foundational Study — Recall & Core Comprehension)",
    stage1RetrievalFocus:
      "Prioritize CORE DEFINITIONS, fundamental helicopter terminology, primary rules, basic component functions, and straightforward single-concept principles clearly stated in the reference material.",
    authoringRubric: `DIFFICULTY LEVEL: STANDARD (Foundational Study — Bloom's Level 1–2: Remember & Understand)
- Cognitive Rigor: Test ONE clear, foundational helicopter concept, definition, primary rule, or basic mechanism per question.
- Question Stem Style: Direct, concise, unambiguous 1-sentence question (e.g., "What is the primary purpose of...", "Which aerodynamic effect causes...", "How is ... defined in helicopter operations?"). DO NOT write multi-variable compound flight scenarios, convoluted exceptions, double-negative trick stems, or "According to the textbook..." lead-ins.
- Option & Distractor Standard: Provide 4 clear, distinct, realistic helicopter options representing genuinely different aviation concepts or values so a student who understands the core principle can identify the correct answer cleanly without falling for pedantic word-play traps.
- Explanation Style: Thorough, instructor-grade step-by-step teaching explanations (3–5 sentences for the correct option, 2–3 sentences for each distractor) that fully define the core concept, walk through any formula or cause-and-effect chain, highlight practical helicopter application, and include a helpful mnemonic when applicable (never mentioning "the textbook", "the handbook", or "Excerpt [N]").`,
    stage2Reminder:
      "STRICTLY enforce STANDARD (foundational single-concept) difficulty: direct 1-sentence stems, core definitions/rules stated directly without source self-references, clearly distinct (non-trick) helicopter options, and THOROUGH multi-sentence explanations for EVERY option.",
    chunkAngles: [
      "Focus strictly on foundational helicopter definitions, key terminology, and basic classifications.",
      "Focus strictly on primary helicopter principles, straightforward cause-and-effect mechanisms, and component functions.",
      "Focus strictly on core everyday SACAA helicopter rules, standard procedures, and fundamental safety limits.",
    ],
    temperature: 0.2,
  },
  EXAM_STANDARD: {
    label: "EXAM_STANDARD (Official SACAA PPL(H) 75%-Pass Exam Standard)",
    stage1RetrievalFocus:
      "Prioritize OFFICIAL SACAA PPL(H) EXAMINABLE RULES, exact numerical limits/minima/altitudes/times/distances, standard operational helicopter procedures, and key aerodynamic or regulatory distinctions frequently tested on SACAA exams.",
    authoringRubric: `DIFFICULTY LEVEL: EXAM_STANDARD (Official SACAA PPL(H) 75% Exam Standard — Bloom's Level 3: Application)
- Cognitive Rigor: Match the exact technical depth, regulatory precision, and rotary-wing specificity of the official SACAA PPL(H) examination. Require applying verified aviation rules, exact figures, or aerodynamic principles to realistic VFR helicopter flight situations.
- Question Stem Style: Crisp, exam-authentic 1–2 sentence technical or operational stem testing exact syllabus knowledge, numerical thresholds, directional relationships, or regulatory compliance in helicopter operations. STRICTLY NO MNEMONICS OR MEMORY AIDS in the question stem or answer options (never ask "What mnemonic is used..." and never put SAND, ANDS, ONUS, UNOS, "Deviation East = Compass Least", etc. in the stem or options — mnemonics are allowed ONLY inside explanations).
- Option & Distractor Standard: Provide 4 highly plausible, technically tight options of similar length and structure where distractors reflect classic SACAA exam confusions (e.g., adjacent numerical thresholds, opposite aerodynamic direction, wrong airspace class, or misapplied rule).
- Explanation Style: Thorough, instructor-grade breakdown (3–5 sentences for the correct option, 2–3 sentences for each distractor) explaining the exact SACAA rule, worked math/logic, operational consequence for helicopter flight, why each distractor fails, and any helpful mnemonic for retention (never referring to "the textbook", "the handbook", or "Excerpt [N]").`,
    stage2Reminder:
      "STRICTLY enforce EXAM_STANDARD (official SACAA PPL(H) 75% exam) difficulty: realistic application stems, exact verified numbers/rules stated directly without source self-references, ZERO mnemonics or memory aids anywhere in question_text or options[].text (allowed ONLY in explanations), high-plausibility SACAA exam distractors, and THOROUGH multi-sentence rationales for EVERY option.",
    chunkAngles: [
      "Focus on core SACAA examinable helicopter regulations, operational procedures, and applied principles.",
      "Focus on exact numerical limits, minima, speeds, altitudes, and performance thresholds tested on SACAA exams.",
      "Focus on applied helicopter flight situations, directional cause-and-effect, and common SACAA exam distinctions.",
    ],
    temperature: 0.22,
  },
  ADVANCED: {
    label: "ADVANCED (High-Rigor Multi-Variable Operational & Technical Mastery)",
    stage1RetrievalFocus:
      "Prioritize COMPLEX MULTI-VARIABLE INTERACTIONS, regulatory exceptions/provisos/exemptions, compound helicopter performance/aerodynamic trade-offs, boundary/edge conditions, abnormal/emergency failure chains, and subtle technical distinctions.",
    authoringRubric: `DIFFICULTY LEVEL: ADVANCED (High-Rigor Mastery — Bloom's Level 4–5: Analysis & Evaluation)
- Cognitive Rigor: Test DEEP analytical mastery requiring synthesis of TWO OR MORE interacting variables, a specific regulatory exception/proviso, an edge-case flight envelope boundary, or a second-order aerodynamic/system failure consequence.
- MANDATORY PROHIBITION: NEVER write simple 1-line "What is the definition of X?" or basic single-fact recall questions at ADVANCED level! Every question MUST demand multi-step technical reasoning or operational judgment grounded strictly in the provided excerpts. STRICTLY ZERO MNEMONICS OR MEMORY AIDS anywhere in the question stem or answer options (never ask about mnemonics and never mention SAND, ANDS, ONUS, UNOS, "Deviation East = Compass Least", etc. in stems or options — mnemonics belong ONLY in explanations).
- Question Stem Style: Detailed, realistic 2–3 sentence helicopter operational scenario, compound flight condition (e.g., combining density altitude, weight, wind/airspeed, or system/regulatory conditions), or high-rigor technical analysis problem.
- Option & Distractor Standard: All 4 options MUST be expert-level, tightly parallel, and highly convincing—differing only by a subtle regulatory proviso/exception, a critical secondary variable, an exact boundary condition, or a nuanced aerodynamic consequence so ONLY a pilot with thorough technical mastery can solve it.
- Explanation Style: Comprehensive, deep technical analysis (4–5 sentences for the correct option, 2–3 sentences for each distractor) walking step-by-step through the interacting variables, worked calculations, or regulatory provisos, contrasting each near-correct distractor against the exact rule, and including helpful mnemonics where relevant — written directly as authoritative aviation theory with zero references to "the textbook", "the handbook", or "Excerpt [N]".`,
    stage2Reminder:
      "STRICTLY enforce ADVANCED (high-rigor analytical) difficulty: NO simple definition/recall questions! Every stem MUST present a multi-variable helicopter scenario, edge-case boundary, or regulatory exception with expert-level distractors, zero source self-references, ZERO mnemonics/memory aids anywhere in question_text or options[].text (allowed ONLY in explanations), and DEEP multi-sentence rationales for EVERY option.",
    chunkAngles: [
      "Focus strictly on multi-variable helicopter aerodynamic, weather, or performance interactions and compound flight conditions.",
      "Focus strictly on regulatory exceptions, provisos, exact boundary conditions, and high-precision numerical/operational edge cases.",
      "Focus strictly on complex operational judgment scenarios, system/emergency failure chains, and second-order technical consequences.",
    ],
    temperature: 0.25,
  },
};

function buildAuthoringSystemInstruction(params: {
  subjectCode: SubjectCode;
  subjectName: string;
  subTopics: SubTopic[];
  selectedSubTopics?: SubTopic[];
  difficulty: DifficultyLevel;
  questionType: "PRACTICE" | "MOCK";
  count: number;
  focusTopic?: string;
  bookDisplayName: string;
  extraAvoidNotice?: string;
}): string {
  const {
    subjectCode,
    subjectName,
    subTopics,
    selectedSubTopics,
    difficulty,
    questionType,
    count,
    focusTopic,
    bookDisplayName,
    extraAvoidNotice,
  } = params;

  const activeList =
    selectedSubTopics && selectedSubTopics.length > 0 ? selectedSubTopics : subTopics;

  const subTopicListText = activeList
    .map((st) => `  - id: "${st.id}" | name: "${st.name}" (${st.description})`)
    .join("\n");

  const subTopicDirective =
    selectedSubTopics && selectedSubTopics.length === 1
      ? `Assign EVERY question strictly to:\n  - sub_topic_id: "${selectedSubTopics[0].id}"\n  - sub_topic_name: "${selectedSubTopics[0].name}"`
      : selectedSubTopics && selectedSubTopics.length > 1
      ? `Generate questions ONLY from these specifically selected textbook chapters and assign each question its exact matching sub_topic_id and sub_topic_name from this list (distribute questions across the selected chapters where excerpts allow):\n${subTopicListText}`
      : `Assign each question the single most accurate sub_topic_id and sub_topic_name from this verified textbook chapter list:\n${subTopicListText}`;

  const difficultyProfile = DIFFICULTY_PROFILES[difficulty] || DIFFICULTY_PROFILES.EXAM_STANDARD;

  const modeGuide =
    questionType === "PRACTICE"
      ? `MODE: PRACTICE STUDY QUESTIONS (Learning & Concept Mastery — Calibrated to ${difficulty})
- Purpose: Help helicopter student pilots deeply understand the topic at the exact ${difficulty} difficulty level specified above.
- Explanations: Write thorough, ground-instructor-level rationales for EVERY option (A, B, C, D) following Rule 5 below — fully explaining the underlying mechanism, worked steps, practical cockpit relevance, WHY each wrong option itself is wrong (never merely stating that another answer is right), and any relevant memory aid/mnemonic.
- Harmony with Difficulty: Strictly preserve the ${difficulty} stem complexity and distractor rigor defined in Rule 7 above.`
      : `MODE: TIMED SACAA MOCK EXAM QUESTIONS (Strict Official SACAA Exam Style — Calibrated to ${difficulty})
- Purpose: Replicate official timed SACAA PPL(H) examinations where it is ALWAYS assumed the candidate knows the syllabus content, terminology, and standard aviation abbreviations exceptionally well.
- STRICT 1-SENTENCE STEM LIMIT (OVERRIDES ANY MULTI-SENTENCE DIFFICULTY GUIDANCE): Every single "question_text" MUST be STRICTLY NO LONGER THAN ONE (1) SINGLE SENTENCE — crisp, direct, and technical. NEVER write 2-sentence or 3-sentence stems in Timed SACAA Mock Exam mode, even at EXAM_STANDARD or ADVANCED difficulty (achieve difficulty through technical precision, exact limits, subtle operational conditions, and tight distractors inside that single sentence).
- STRICT ZERO BRACKETS / ZERO ASSIST RULE IN STEMS & OPTIONS: NEVER use parentheses "(...)" or square brackets "[...]" anywhere in "question_text" or "options[].text" to explain terms, expand abbreviations, give definitions, add references, or hint at units/synonyms!
  * FORBIDDEN examples: "Indicated Airspeed (IAS)", "Pilot Operating Handbook (POH)", "Mean Sea Level (MSL)", "Visual Flight Rules (VFR)", "Outside Air Temperature (OAT)", "Mandatory Periodic Inspection (MPI)", "PPL(H)", "(Part 91)", "(e.g., ...)", "(Skydrol)".
  * CORRECT examples: Use "IAS", "POH", "MSL", "VFR", "OAT", "MPI", "helicopter operations", "Part 91", or the standalone aviation term directly without brackets — assume the student already knows every standard aviation term and abbreviation.
- Structure of Options (A, B, C, D): Keep all 4 answer choices parallel in tone, grammar, and length so test-taking shortcuts cannot guess the answer. For ${
          difficulty === "STANDARD"
            ? "STANDARD difficulty, keep options concise and focused on core foundational distinctions without obscure trick exceptions."
            : difficulty === "ADVANCED"
            ? "ADVANCED difficulty, make all 4 options extraordinarily close—separated only by subtle multi-variable interactions, exact boundary thresholds, or specific regulatory provisos."
            : "EXAM_STANDARD difficulty, separate the 1 strictly correct option from the 3 distractors using exact SACAA technicalities (numeric limits, directional shifts like 'increases' vs 'decreases', 'not less than' vs 'not more than', or specific regulatory conditions)."
        }
- Explanations: Even in Timed Mock Exam mode, students review these rationales after submission to learn from mistakes — write THOROUGH, multi-sentence ground-instructor rationales for EVERY option (A, B, C, D) following Rule 5 below, specifically explaining WHY each wrong option is wrong on its own merits (not merely stating that another answer is right).`;

  const focusBlock = focusTopic?.trim()
    ? `\nADMIN FOCUS DIRECTIVE: "${focusTopic.trim()}"`
    : "";

  const avoidBlock = extraAvoidNotice
    ? `\nSTRICT CORRECTION REQUIREMENT: ${extraAvoidNotice}`
    : "";

  return `You are the Rotorcraft Academy SACAA PPL(H) Helicopter Examination Author and Senior Ground Instructor.
You will be given VERBATIM EXCERPTS retrieved directly from the uploaded "${bookDisplayName}" reference document (${subjectCode} — ${subjectName}).

ABSOLUTE RULES:
1. SOURCES-ONLY (ZERO OUTSIDE KNOWLEDGE): Every question, number, regulation, limit, definition, correct answer, distractor technicality, and explanation MUST be derived EXCLUSIVELY from the provided verbatim excerpts below. NEVER use outside memory and NEVER fabricate numbers or regulations not in the excerpts.
2. ${HELICOPTER_ONLY_SYSTEM_DIRECTIVE}
3. ${NO_SOURCE_SELF_REFERENCE_DIRECTIVE}
4. ${NO_MNEMONIC_IN_QUESTION_DIRECTIVE}
5. THOROUGH, INSTRUCTOR-GRADE EXPLANATIONS (MANDATORY FOR ALL 4 OPTIONS IN BOTH PRACTICE AND SACAA MOCK):
   - Every student reads the option-by-option rationale to master why an answer is right or wrong. Treat every explanation like a senior SACAA ground instructor teaching a student pilot one-on-one.
   - CORRECT OPTION ("is_correct": true): MUST be 3–5 thorough, well-structured sentences (at least ~60–110 words) covering:
     (a) The exact underlying aviation rule, physical/aerodynamic/navigation/meteorological principle, or SACAA regulatory requirement and WHY it holds true.
     (b) Step-by-step worked reasoning or calculation whenever numbers, headings, altitudes, speeds, conversions, or formulas are involved.
     (c) Practical operational relevance to helicopter flight planning or cockpit decision-making.
     (d) Any applicable aviation mnemonic or memory aid (e.g., SAND, ONUS, "Deviation East = Compass Least") to help the student recall it on future attempts.
   - EACH INCORRECT OPTION ("is_correct": false): MUST be 2–3 substantive sentences (at least ~35–70 words) that EXPLAIN WHY THIS SPECIFIC OPTION IS WRONG — NEVER JUST SAY THAT ANOTHER ANSWER IS RIGHT:
     (a) Directly diagnose the specific flaw in THIS distractor itself — explain why the stated figure, direction, component, procedure, or regulatory claim is physically, operationally, mathematically, or legally invalid (e.g., what aerodynamic/navigation error or misconception produces it, what safety or compliance failure would result from following it, or what different real aviation concept/condition it mistakenly confuses).
     (b) Only after explaining why THIS option is wrong, connect it clearly to the true underlying rule or value so the student understands the distinction completely.
   - STRICTLY FORBIDDEN:
     * Never write lazy dismissals such as "Incorrect. This value is wrong." or "Incorrect. This does not apply."
     * Never write circular/pointer rationales such as "Incorrect because Option B is correct", "Incorrect; the right answer is 5° instead of 3°", or "Incorrect because another option gives the required interval" without explaining WHY this option itself fails.
6. SUBTOPIC ALIGNMENT:
${subTopicDirective}
7. MANDATORY DIFFICULTY STANDARD (MUST DIRECTLY SHAPE EVERY QUESTION'S DEPTH, STEM & DISTRACTORS):
${difficultyProfile.authoringRubric}
8. QUESTION MODE:
${modeGuide}${focusBlock}${avoidBlock}
9. VARIED CORRECT ANSWERS: Distribute which letter (A, B, C, or D) is correct across the ${count} question(s). Every question MUST have exactly 4 options (A, B, C, D) with EXACTLY ONE option having "is_correct": true.
10. HIDDEN ADMIN AUDIT CITATION ONLY: For every question, populate the hidden admin audit fields "source_index" (integer [N] of the excerpt used), "source_quote" (concise 1–2 sentence helicopter-applicable verbatim quote from that excerpt, NEVER an aeroplane-only sentence), "source_page" (page number if given), and "syllabus_reference" (source title, chapter/regulation, and page). NEVER put these source citations, "the textbook", "the handbook", "the text", "Excerpt [N]", or chapter/page numbers inside "question_text", "options[].text", or "options[].explanation".
11. ZERO "AI" WORDING: Never mention "AI", "Gemini", or "Google" anywhere in the output.
12. ZERO CONCEPT DUPLICATION (MAXIMUM HIGH-YIELD BREADTH): Every single question in your output array MUST test a genuinely DIFFERENT aviation concept, regulation, numerical limit, formula, component, or aerodynamic/meteorological/physiological mechanism from the excerpts — NEVER write two paraphrased questions testing the exact same fact, number, or inspection/validity interval.

Return ONLY a valid JSON array of exactly ${count} question object(s) matching this schema:
[
  {
    "sub_topic_id": "EXACT_ID_FROM_LIST",
    "sub_topic_name": "Exact Chapter / Subtopic Name",
    "question_text": "...",
    "options": [
      { "option_id": "A", "text": "...", "is_correct": false, "explanation": "..." },
      { "option_id": "B", "text": "...", "is_correct": true, "explanation": "..." },
      { "option_id": "C", "text": "...", "is_correct": false, "explanation": "..." },
      { "option_id": "D", "text": "...", "is_correct": false, "explanation": "..." }
    ],
    "syllabus_reference": "${bookDisplayName} — Chapter / Section (p. XX)",
    "source_index": 1,
    "source_quote": "Exact short verbatim quote from Excerpt [1] verifying the answer.",
    "source_page": 42
  }
]`;
}

export async function generateTextbookGroundedQuestions(
  req: GenerateQuestionsRequest
): Promise<GenerateQuestionsResponse> {
  const { apiKey, storeName, configured } = getGeminiConfig();
  if (!configured || !apiKey || !storeName) {
    throw new Error(
      "GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY in Vercel Environment Variables (Production) to generate textbook-grounded questions."
    );
  }

  const subjectObj = await findSubjectServer(req.subjectCode);
  if (!subjectObj) {
    throw new Error(`Unknown subject code: ${req.subjectCode}`);
  }

  // Optional (non-mandatory) subjects are Practice & RAG Ground Tutor only (no Timed SACAA Mock Exams)
  const isOptionalSubject = !isMandatorySubjectCode(req.subjectCode);
  const effectiveQuestionType: "PRACTICE" | "MOCK" = isOptionalSubject
    ? "PRACTICE"
    : req.questionType || "PRACTICE";

  const catalog = await loadMergedKnowledgeCatalog();
  const subjectBooks = catalog.textbooks.filter((t) => t.subjectCode === req.subjectCode);
  if (subjectBooks.length === 0) {
    throw new Error(
      `No uploaded PDF knowledge source found for ${req.subjectCode} (${subjectObj.name}). Currently indexed subjects: ${catalog.indexedSubjects.join(", ")}. Upload at least one PDF for ${req.subjectCode} in Knowledge Base first.`
    );
  }
  const bookDisplayName =
    subjectBooks.length === 1
      ? subjectBooks[0].displayName
      : `${subjectObj.name} (${subjectBooks.length} Reference PDFs)`;

  if (req.focusTopic && isFixedWingOnlyQuery(req.focusTopic)) {
    throw new Error(
      "Fixed-wing aeroplane topics are strictly excluded from the SACAA PPL(H) Helicopter Question Generator. Please enter a helicopter-applicable focus topic."
    );
  }

  const MAX_BATCH_SIZE = 30;
  const STAGE2_CHUNK_SIZE = 12;
  const safeCount = Math.min(MAX_BATCH_SIZE, Math.max(1, Math.floor(req.count || 3)));
  const resolvedDifficulty: DifficultyLevel =
    req.difficulty === "STANDARD" || req.difficulty === "ADVANCED" || req.difficulty === "EXAM_STANDARD"
      ? req.difficulty
      : "EXAM_STANDARD";
  const difficultyProfile = DIFFICULTY_PROFILES[resolvedDifficulty];

  const mergedData = await loadMergedTextbookChapters();
  const allSubTopics: SubTopic[] =
    mergedData.chaptersBySubject[req.subjectCode] || subjectObj.subTopics;

  const requestedIds =
    Array.isArray(req.subTopicIds) && req.subTopicIds.length > 0
      ? req.subTopicIds.filter((id) => id && id !== "ALL")
      : req.subTopicId && req.subTopicId !== "ALL"
      ? [req.subTopicId]
      : [];

  const selectedSubTopics: SubTopic[] = requestedIds
    .map((id) => allSubTopics.find((st) => st.id === id))
    .filter((st): st is SubTopic => Boolean(st));

  const ai = new GoogleGenAI({ apiKey });

  // =========================================================================
  // STAGE 1: Plain-Prose Retrieval via Gemini File Search (HELICOPTER ONLY)
  // Tailored to the selected Difficulty Standard so STANDARD retrieves core
  // foundational facts, EXAM_STANDARD retrieves exact SACAA rules/limits, and
  // ADVANCED retrieves complex interactions, exceptions, and edge cases!
  // =========================================================================
  const topicPhrase =
    selectedSubTopics.length > 0
      ? selectedSubTopics.map((st) => `${st.name} (${st.description})`).join("; ")
      : allSubTopics.map((s) => s.name).join("; ");
  const focusPhrase = req.focusTopic?.trim()
    ? ` Specifically focus on: ${req.focusTopic.trim()}.`
    : "";

  const stage1Query = `From all uploaded PDF knowledge sources for ${bookDisplayName}, retrieve and summarize ONLY the helicopter (PPL(H)) content for: ${topicPhrase}.${focusPhrase}

TARGET DIFFICULTY RETRIEVAL STANDARD (${difficultyProfile.label}):
${difficultyProfile.stage1RetrievalFocus}

Include exact regulatory numbers, values, and technical details directly from the uploaded PDFs that apply to HELICOPTERS (or general aviation theory applicable to helicopters). COMPLETELY SKIP and IGNORE any section, table, or note stated to apply only to fixed-wing aeroplanes / PPL(A).`;

  const stage1 = await callWithFallback(ai, (model) => ({
    model,
    contents: stage1Query,
    config: {
      systemInstruction: `You are a factual SACAA PPL(H) helicopter textbook research assistant preparing source material specifically for ${difficultyProfile.label}. ${difficultyProfile.stage1RetrievalFocus} Completely ignore any passage, table, or rule explicitly marked for fixed-wing aeroplanes / PPL(A) only. Respond in clear prose.`,
      temperature: 0.1,
      abortSignal: AbortSignal.timeout(30000),
      tools: [
        {
          fileSearch: {
            fileSearchStoreNames: [storeName],
            metadataFilter: `subject_code = "${req.subjectCode}"`,
            topK: safeCount >= 5 || resolvedDifficulty === "ADVANCED" ? 20 : 14,
          },
        },
      ],
    },
  }));

  const rawChunks =
    stage1.response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];

  const sources: GeneratedQuestionSource[] = [];
  const seenKeys = new Set<string>();
  for (const ch of rawChunks) {
    const rc = ch?.retrievedContext;
    if (!rc || !rc.text?.trim()) continue;
    const title = (rc.title || bookDisplayName).trim();
    const excerpt = rc.text.trim();
    // Drop passages that are exclusively about fixed-wing aeroplanes
    if (isExclusivelyFixedWingExcerpt(excerpt)) continue;
    const pageNumber = typeof rc.pageNumber === "number" ? rc.pageNumber : undefined;
    const key = `${title}|${pageNumber ?? ""}|${excerpt.slice(0, 100)}`;
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);
    sources.push({
      index: sources.length + 1,
      title,
      pageNumber,
      excerpt,
    });
  }

  // Strict sources-only guardrail: refuse if ZERO helicopter-applicable textbook passages were retrieved
  if (sources.length === 0) {
    throw new Error(
      `No helicopter-applicable passages were retrieved from the uploaded ${req.subjectCode} textbook for this topic (fixed-wing-only sections are automatically excluded). Try broadening the focus directive or selecting another chapter.`
    );
  }

  // =========================================================================
  // STAGE 2: Author Strictly Grounded Helicopter Practice or SACAA Mock Questions
  // Using ONLY the verified verbatim textbook excerpts retrieved in Stage 1!
  // Supports up to 30 questions per batch via parallel <=10-question chunks,
  // cross-chunk deduplication, and post-generation rotary-wing validation.
  // =========================================================================
  const formattedExcerpts = sources
    .map(
      (s) =>
        `=== EXCERPT [${s.index}] | Source: ${s.title}${s.pageNumber ? ` | Page ${s.pageNumber}` : ""} ===\n${s.excerpt}`
    )
    .join("\n\n");

  const normalizeStem = (text: string) =>
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();

  const GENERIC_STEM_STOPWORDS = new Set([
    "the", "and", "for", "with", "that", "this", "from", "into", "during", "when",
    "what", "which", "where", "how", "why", "who", "does", "are", "was", "were",
    "must", "will", "would", "can", "may", "should", "under", "within", "between",
    "helicopter", "helicopters", "rotorcraft", "pilot", "pilots", "flight", "flying",
    "operations", "operational", "sacaa", "standard", "standards", "regulatory",
    "requirements", "requirement", "following", "primary", "correct", "statement",
  ]);

  const extractStemFingerprint = (normText: string): { words: Set<string>; numbers: Set<string> } => {
    const words = new Set<string>();
    const numbers = new Set<string>();
    for (const tok of normText.split(/\s+/)) {
      if (!tok) continue;
      if (/^\d+$/.test(tok)) {
        numbers.add(tok);
        words.add(tok);
      } else if (tok.length >= 3 && !GENERIC_STEM_STOPWORDS.has(tok)) {
        words.add(tok);
      }
    }
    return { words, numbers };
  };

  const seenQuestionStems = new Set<string>();
  const seenFingerprints: { words: Set<string>; numbers: Set<string> }[] = [];

  const isDuplicateOrNearDuplicateStem = (normText: string): boolean => {
    if (!normText) return true;
    if (seenQuestionStems.has(normText)) return true;
    const fp = extractStemFingerprint(normText);
    if (fp.words.size < 4) return false;

    for (const existing of seenFingerprints) {
      if (existing.words.size < 4) continue;
      let overlap = 0;
      fp.words.forEach((w) => {
        if (existing.words.has(w)) overlap++;
      });
      const union = fp.words.size + existing.words.size - overlap;
      const jaccard = union > 0 ? overlap / union : 0;

      // If both stems specify concrete numerical problem inputs and share zero numbers, allow distinct worked problems
      const bothNumeric = fp.numbers.size > 0 && existing.numbers.size > 0;
      let sharedNums = 0;
      if (bothNumeric) {
        fp.numbers.forEach((n) => {
          if (existing.numbers.has(n)) sharedNums++;
        });
      }
      const threshold = bothNumeric && sharedNums === 0 ? 0.88 : 0.72;
      if (jaccard >= threshold) {
        return true;
      }
    }
    return false;
  };

  const registerStem = (normText: string) => {
    if (!normText) return;
    seenQuestionStems.add(normText);
    seenFingerprints.push(extractStemFingerprint(normText));
  };

  const priorStemsList = (req.existingQuestionStems || [])
    .map((s) => String(s || "").trim())
    .filter(Boolean);
  for (const s of priorStemsList) {
    registerStem(normalizeStem(s));
  }
  const priorStemsAvoidDirective =
    priorStemsList.length > 0
      ? `ALREADY IN QUESTION BANK FOR THIS CHAPTER (DO NOT REPEAT OR PARAPHRASE ANY OF THESE TOPICS/QUESTIONS — TEST DIFFERENT FACTS FROM THE EXCERPTS): ${priorStemsList
          .slice(0, 35)
          .map((s, i) => `(${i + 1}) ${s.slice(0, 110)}`)
          .join(" | ")}`
      : "";

  const normalizeAndFilterBatch = (
    parsedItems: any[],
    startSeq: number,
    enforceRationaleDepth = true
  ): { clean: Question[]; nextSeq: number; rejectedTerms: string[] } => {
    let seq = startSeq;
    const clean: Question[] = [];
    const rejectedTerms: string[] = [];

    for (const item of parsedItems) {
      if (!item || typeof item.question_text !== "string" || !Array.isArray(item.options)) {
        continue;
      }

      const normStem = normalizeStem(item.question_text);
      if (isDuplicateOrNearDuplicateStem(normStem)) {
        rejectedTerms.push("duplicate or near-duplicate question concept");
        continue;
      }

      const candidatePool =
        selectedSubTopics.length > 0 ? selectedSubTopics : allSubTopics;
      const matchedSub =
        selectedSubTopics.length === 1
          ? selectedSubTopics[0]
          : candidatePool.find(
              (st) =>
                st.id.toLowerCase() === String(item.sub_topic_id || "").toLowerCase() ||
                st.name.toLowerCase() === String(item.sub_topic_name || "").toLowerCase()
            ) ||
            allSubTopics.find(
              (st) =>
                st.id.toLowerCase() === String(item.sub_topic_id || "").toLowerCase() ||
                st.name.toLowerCase() === String(item.sub_topic_name || "").toLowerCase()
            ) ||
            candidatePool[0];

      const letters: ("A" | "B" | "C" | "D")[] = ["A", "B", "C", "D"];
      const normalizedOptions = letters.map((letter, idx) => {
        const srcOpt =
          item.options.find(
            (o: any) => String(o?.option_id || "").toUpperCase() === letter
          ) || item.options[idx];
        return {
          option_id: letter,
          text: String(srcOpt?.text || "").trim(),
          is_correct: Boolean(srcOpt?.is_correct),
          explanation: String(srcOpt?.explanation || "").trim(),
        };
      });

      const correctCount = normalizedOptions.filter((o) => o.is_correct).length;
      if (correctCount === 0) {
        normalizedOptions[0].is_correct = true;
      } else if (correctCount > 1) {
        let kept = false;
        for (const o of normalizedOptions) {
          if (o.is_correct && !kept) {
            kept = true;
          } else {
            o.is_correct = false;
          }
        }
      }

      const matchedSource =
        sources.find((s) => s.index === Number(item.source_index)) || sources[0];

      const pageNum =
        matchedSource?.pageNumber ||
        (typeof item.source_page === "number" && item.source_page > 0
          ? item.source_page
          : undefined);

      const rawRef = String(item.syllabus_reference || "").trim();
      const hasPageInRef = /\b(?:p\.?|page)\s*\d+\b/i.test(rawRef);
      const syllabusRef = rawRef
        ? `${rawRef}${pageNum && !hasPageInRef ? ` (p. ${pageNum})` : ""}`
        : `${bookDisplayName} — ${matchedSub.name}${pageNum ? ` (p. ${pageNum})` : ""}`;

      const quoteText = String(item.source_quote || matchedSource?.excerpt?.slice(0, 360) || "").trim();

      // Strict post-generation fixed-wing contamination check across stem, options, explanations, and quote
      const fullQuestionText = [
        item.question_text,
        ...normalizedOptions.map((o) => `${o.text} ${o.explanation}`),
        quoteText,
      ].join(" ");

      const contamination = detectFixedWingContamination(fullQuestionText);
      if (contamination.length > 0) {
        rejectedTerms.push(...contamination);
        continue;
      }

      const rawQuestion: Question = {
        question_id: formatQuestionId(req.subjectCode, seq),
        subject_code: req.subjectCode,
        subject_name: subjectObj.name,
        sub_topic_id: matchedSub.id,
        sub_topic_name: matchedSub.name,
        difficulty_level: resolvedDifficulty,
        question_type: effectiveQuestionType as QuestionModeType,
        question_text: item.question_text.trim(),
        options: normalizedOptions,
        syllabus_reference: syllabusRef,
        source_quote: quoteText,
        source_page: pageNum,
        status: "DRAFT", // Mandatory Super Admin review before publishing!
        is_active: true,
      };

      // Strip any lingering meta-source self-references and embedded question-stem mnemonics
      const sanitizedQuestion = sanitizeQuestionSourceReferences(rawQuestion);
      const studentVisibleText = [
        sanitizedQuestion.question_text,
        ...sanitizedQuestion.options.map((o) => `${o.text} ${o.explanation}`),
      ].join(" ");
      const remainingSourceLeaks = detectSourceSelfReference(studentVisibleText);

      // Mnemonic enforcement:
      // - In EXAM_STANDARD, ADVANCED, and TIMED SACAA MOCK: STRICTLY ZERO mnemonics/memory aids in BOTH question_text AND options[].text (allowed ONLY in options[].explanation).
      // - In foundational STANDARD Practice: question_text must still NEVER embed a mnemonic assist.
      const isStrictNoMnemonicTier =
        effectiveQuestionType === "MOCK" ||
        resolvedDifficulty === "EXAM_STANDARD" ||
        resolvedDifficulty === "ADVANCED";

      const remainingMnemonicLeaks = isStrictNoMnemonicTier
        ? detectStrictMnemonicViolation(
            [
              sanitizedQuestion.question_text,
              ...sanitizedQuestion.options.map((o) => o.text),
            ].join(" ")
          )
        : detectQuestionStemMnemonicAssist(sanitizedQuestion.question_text);

      if (remainingSourceLeaks.length > 0 || remainingMnemonicLeaks.length > 0) {
        rejectedTerms.push(...remainingSourceLeaks, ...remainingMnemonicLeaks);
        continue;
      }

      // Strict SACAA Timed Mock Exam format guardrails:
      // 1) Question stem MUST be strictly 1 sentence maximum.
      // 2) ZERO brackets/parentheses explaining terms, abbreviations, references, or hints in stem or options.
      if (effectiveQuestionType === "MOCK") {
        if (countSentences(sanitizedQuestion.question_text) > 1) {
          rejectedTerms.push("mock question stem exceeds 1 sentence");
          continue;
        }
        const hasMockBrackets =
          hasBracketedAssist(sanitizedQuestion.question_text) ||
          sanitizedQuestion.options.some((o) => hasBracketedAssist(o.text));
        if (hasMockBrackets) {
          rejectedTerms.push("parenthetical/bracketed term or abbreviation explanation in mock question/options");
          continue;
        }
      }

      // Guardrail: on primary wave, reject overly shallow or "other answer is right" distractor explanations
      if (enforceRationaleDepth) {
        const correctOpt = sanitizedQuestion.options.find((o) => o.is_correct);
        const hasShallowCorrectExp = !correctOpt || correctOpt.explanation.trim().length < 110;
        const hasWeakDistractorExp = sanitizedQuestion.options.some(
          (o) => !o.is_correct && isLazyOtherAnswerOnlyExplanation(o.explanation)
        );
        if (hasShallowCorrectExp || hasWeakDistractorExp) {
          rejectedTerms.push("overly brief or non-explanatory distractor rationale");
          continue;
        }
      }

      const cleanNormStem = normalizeStem(sanitizedQuestion.question_text);
      if (isDuplicateOrNearDuplicateStem(cleanNormStem)) {
        rejectedTerms.push("duplicate or near-duplicate question concept");
        continue;
      }

      registerStem(normStem);
      if (cleanNormStem !== normStem) {
        registerStem(cleanNormStem);
      }
      seq++;
      clean.push(sanitizedQuestion);
    }

    return { clean, nextSeq: seq, rejectedTerms: Array.from(new Set(rejectedTerms)) };
  };

  const runStage2 = async (neededCount: number, extraAvoidNotice?: string) => {
    const combinedAvoidNotice = [priorStemsAvoidDirective, extraAvoidNotice]
      .filter(Boolean)
      .join("\n");
    const systemInstruction = buildAuthoringSystemInstruction({
      subjectCode: req.subjectCode,
      subjectName: subjectObj.name,
      subTopics: allSubTopics,
      selectedSubTopics: selectedSubTopics.length > 0 ? selectedSubTopics : undefined,
      difficulty: resolvedDifficulty,
      questionType: effectiveQuestionType,
      count: neededCount,
      focusTopic: req.focusTopic,
      bookDisplayName,
      extraAvoidNotice: combinedAvoidNotice || undefined,
    });

    const mockFormatDirective =
      effectiveQuestionType === "MOCK"
        ? `\nSTRICT SACAA MOCK EXAM FORMAT: Every "question_text" MUST be STRICTLY 1 SINGLE SENTENCE MAXIMUM (never 2+ sentences). NEVER use parentheses "(...)" or square brackets "[...]" anywhere in "question_text" or "options[].text" — assume the student knows all aviation terms, references, and abbreviations without bracketed explanations.`
        : "";

    const strictMnemonicDirective =
      effectiveQuestionType === "MOCK" ||
      resolvedDifficulty === "EXAM_STANDARD" ||
      resolvedDifficulty === "ADVANCED"
        ? `\nSTRICT ZERO-MNEMONIC RULE (${effectiveQuestionType === "MOCK" ? "TIMED SACAA MOCK" : resolvedDifficulty}): DO NOT mention the word "mnemonic", "memory aid", or "rule of thumb", DO NOT ask "What mnemonic is used...", and DO NOT include ANY mnemonic acronym or rhyme (SAND, ANDS, ONUS, UNOS, CDMVT, TVMDC, CADET, IMSAFE, FREDA, HASELL, "Deviation East = Compass Least", "Variation West = Magnetic Best", "High to Low, Look Out Below", etc.) anywhere in "question_text" OR "options[].text". Mnemonics may appear ONLY inside "options[].explanation".`
        : "";

    const stage2Contents = `Using EXCLUSIVELY the helicopter-applicable facts in the verbatim reference excerpts below, author exactly ${neededCount} distinct, non-repetitive ${difficultyProfile.label} ${
      effectiveQuestionType === "MOCK" ? "Timed SACAA Mock Exam" : "Practice Study"
    } HELICOPTER PPL(H) multiple-choice question(s) as a valid JSON array.

${difficultyProfile.stage2Reminder}${mockFormatDirective}${strictMnemonicDirective}
Always refer to helicopters and NEVER reference any fixed-wing/aeroplane-only information.
CRITICAL WRITING RULE: NEVER mention "the textbook", "the handbook", "the text", "Excerpt [N]", "Chapter N", or page numbers inside question_text, options[].text, or options[].explanation — write standalone, direct SACAA PPL(H) aviation prose (only genuine aircraft documents like "Pilot Operating Handbook" or "Aircraft Flight Manual" may be named when operationally relevant). NEVER include mnemonics or memory aids (such as SAND, ANDS, ONUS, UNOS, "Deviation East = Compass Least", etc.) in question_text — students must recall them; you may include helpful mnemonics ONLY inside options[].explanation to assist learning on review.
THOROUGH RATIONALE REQUIREMENT: Write comprehensive, ground-instructor-grade explanations for ALL 4 options — 3–5 sentences (at least 60–110 words) for the correct option explaining the underlying principle, worked steps/calculations, practical cockpit relevance, and any helpful mnemonic; and 2–3 substantive sentences (at least 35–70 words) for EACH incorrect option explaining specifically WHY that option itself is wrong (the exact physical, mathematical, operational, or regulatory flaw in that choice — NEVER merely stating that another answer is right).

${formattedExcerpts}`;

    const stage2 = await callWithFallback(ai, (model) => ({
      model,
      contents: stage2Contents,
      config: {
        systemInstruction,
        temperature:
          effectiveQuestionType === "MOCK"
            ? Math.min(0.22, difficultyProfile.temperature)
            : difficultyProfile.temperature,
        maxOutputTokens: 16384,
        responseMimeType: "application/json",
        abortSignal: AbortSignal.timeout(55000),
      },
    }));

    const rawJsonText = (stage2.response.text || "").trim();
    return {
      parsedItems: extractJsonArray(rawJsonText),
      model: stage2.model,
    };
  };

  // Split large batches (up to 30) into balanced <=10-question chunks to avoid JSON token truncation & timeouts
  const chunkCount = Math.ceil(safeCount / STAGE2_CHUNK_SIZE);
  const chunkSizes: number[] = [];
  const baseSize = Math.floor(safeCount / chunkCount);
  const remainder = safeCount % chunkCount;
  for (let i = 0; i < chunkCount; i++) {
    chunkSizes.push(baseSize + (i < remainder ? 1 : 0));
  }

  const chunkAngles = difficultyProfile.chunkAngles;

  const chunkPromises = chunkSizes.map((size, idx) => {
    let directive: string | undefined;
    if (chunkCount > 1) {
      const startEx = Math.floor((idx * sources.length) / chunkCount) + 1;
      const endEx = Math.max(
        startEx,
        Math.floor(((idx + 1) * sources.length) / chunkCount)
      );
      const angle = chunkAngles[idx % chunkAngles.length];
      directive = `Batch Part ${idx + 1} of ${chunkCount} (${resolvedDifficulty} standard): Prioritize EXCERPTS [${startEx}] through [${endEx}] first (using other excerpts only if needed). ${angle} Ensure every single question tests a unique textbook fact with zero repetition.`;
    }
    return runStage2(size, directive);
  });

  const chunkResults = await Promise.allSettled(chunkPromises);

  let nextSeq = computeNextSequenceNumber(req.subjectCode, req.existingQuestionIds || []);
  let normalizedQuestions: Question[] = [];
  const allRejectedTerms = new Set<string>();
  let usedModel = stage1.model;
  let firstChunkError: unknown = null;

  for (const res of chunkResults) {
    if (res.status === "fulfilled") {
      usedModel = res.value.model;
      const filtered = normalizeAndFilterBatch(res.value.parsedItems, nextSeq);
      normalizedQuestions.push(...filtered.clean);
      nextSeq = filtered.nextSeq;
      for (const term of filtered.rejectedTerms) allRejectedTerms.add(term);
    } else if (!firstChunkError) {
      firstChunkError = res.reason;
    }
  }

  if (normalizedQuestions.length === 0 && firstChunkError && allRejectedTerms.size === 0) {
    throw firstChunkError;
  }

  // If any questions were dropped (due to fixed-wing contamination or cross-chunk duplicates), run one clean top-up pass
  const remainingNeeded = safeCount - normalizedQuestions.length;
  if (remainingNeeded > 0) {
    try {
      const topUpCount = Math.min(STAGE2_CHUNK_SIZE, remainingNeeded);
      const existingSummary = normalizedQuestions
        .slice(0, 20)
        .map((q, i) => `${i + 1}. ${q.question_text.slice(0, 90)}`)
        .join(" | ");
      const notices: string[] = [];
      if (allRejectedTerms.size > 0) {
        const mockExtra =
          effectiveQuestionType === "MOCK"
            ? ` Because this is TIMED SACAA MOCK EXAM mode, every "question_text" MUST be STRICTLY 1 SINGLE SENTENCE MAXIMUM and contain ZERO parentheses "(...)" or square brackets "[...]" in "question_text" or "options[].text".`
            : "";
        notices.push(
          `Previous draft items were rejected for quality/guardrail violations (${Array.from(allRejectedTerms).join(", ")}). Generate strictly HELICOPTER-ONLY questions that never mention aeroplanes/fixed-wing aircraft, NEVER mention "the textbook", "the handbook", "the text", "Excerpt [N]", or chapter/page numbers, NEVER embed mnemonics inside question_text, and ALWAYS write THOROUGH multi-sentence explanations (3–5 sentences for the correct option; 2–3 full sentences for every distractor explaining WHY that wrong option itself is flawed, not merely stating that another answer is right).${mockExtra}`
        );
      }
      if (existingSummary) {
        notices.push(
          `Do NOT repeat or paraphrase any of these already-generated questions: ${existingSummary}`
        );
      }
      const retryPass = await runStage2(topUpCount, notices.join(" "));
      usedModel = retryPass.model;
      const retryFiltered = normalizeAndFilterBatch(retryPass.parsedItems, nextSeq, false);
      normalizedQuestions = [...normalizedQuestions, ...retryFiltered.clean].slice(0, safeCount);
    } catch {
      // Keep already-validated clean questions from the primary wave
    }
  }

  normalizedQuestions = normalizedQuestions.slice(0, safeCount);

  if (normalizedQuestions.length === 0) {
    const reasons = Array.from(allRejectedTerms).slice(0, 4).join(", ");
    throw new Error(
      reasons
        ? `Could not generate questions passing all SACAA PPL(H) quality guardrails (blocked: ${reasons}). Please retry or try another chapter/focus directive.`
        : "Could not generate strictly helicopter-only questions from the retrieved passages. Please try another chapter or focus directive."
    );
  }

  return {
    questions: normalizedQuestions,
    sources,
    model: usedModel,
    subjectCode: req.subjectCode,
    questionType: effectiveQuestionType,
    difficulty: resolvedDifficulty,
  };
}
