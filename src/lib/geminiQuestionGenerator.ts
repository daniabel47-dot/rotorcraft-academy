import { GoogleGenAI } from "@google/genai";
import { Question, QuestionModeType, SubjectCode, SubTopic } from "@/types";
import { SUBJECTS } from "./data/subjects";
import {
  getGeminiConfig,
  loadTextbookCatalog,
} from "./geminiRagTutor";
import {
  HELICOPTER_ONLY_SYSTEM_DIRECTIVE,
  detectFixedWingContamination,
  isExclusivelyFixedWingExcerpt,
  isFixedWingOnlyQuery,
} from "./rotaryWingGuard";
import { loadMergedTextbookChapters } from "./textbookChapters";

const GENERATOR_MODELS = Array.from(
  new Set([
    process.env.GEMINI_TUTOR_MODEL || "gemini-3.5-flash-lite",
    "gemini-3.5-flash",
    "gemini-3.8-flash",
    "gemini-3.7-flash",
  ])
);

export interface GenerateQuestionsRequest {
  subjectCode: SubjectCode;
  subTopicId?: string;
  subTopicIds?: string[];
  difficulty: "STANDARD" | "EXAM_STANDARD" | "ADVANCED";
  questionType: "PRACTICE" | "MOCK";
  count?: number;
  focusTopic?: string;
  existingQuestionIds?: string[];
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
  for (const candidateModel of GENERATOR_MODELS) {
    try {
      const response = await ai.models.generateContent(buildRequest(candidateModel));
      return { response, model: candidateModel };
    } catch (err: any) {
      lastError = err;
      const msg = String(err?.message || "");
      const status = err?.status;
      const isRetryable =
        status === 503 ||
        status === 429 ||
        status === 404 ||
        err?.name === "TimeoutError" ||
        err?.name === "AbortError" ||
        msg.includes("503") ||
        msg.includes("UNAVAILABLE") ||
        msg.includes("429") ||
        msg.includes("NOT_FOUND") ||
        msg.includes("timeout") ||
        msg.includes("high demand");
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
      "Prioritize CORE DEFINITIONS, fundamental helicopter terminology, primary rules, basic component functions, and straightforward single-concept principles clearly stated in the textbook.",
    authoringRubric: `DIFFICULTY LEVEL: STANDARD (Foundational Study — Bloom's Level 1–2: Remember & Understand)
- Cognitive Rigor: Test ONE clear, foundational helicopter concept, definition, primary rule, or basic mechanism per question.
- Question Stem Style: Direct, concise, unambiguous 1-sentence question (e.g., "What is the primary purpose of...", "Which aerodynamic effect causes...", "According to the textbook, what defines..."). DO NOT write multi-variable compound flight scenarios, convoluted exceptions, or double-negative trick stems.
- Option & Distractor Standard: Provide 4 clear, distinct, realistic helicopter options representing genuinely different textbook concepts or values so a student who understands the core principle can identify the correct answer cleanly without falling for pedantic word-play traps.
- Explanation Style: Clear, foundational step-by-step teaching explanations defining the core concept in plain aviation language.`,
    stage2Reminder:
      "STRICTLY enforce STANDARD (foundational single-concept) difficulty: direct 1-sentence stems, core textbook definitions/rules, and clearly distinct (non-trick) helicopter options.",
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
- Cognitive Rigor: Match the exact technical depth, regulatory precision, and rotary-wing specificity of the official SACAA PPL(H) examination. Require applying textbook rules, exact figures, or aerodynamic principles to realistic VFR helicopter flight situations.
- Question Stem Style: Crisp, exam-authentic 1–2 sentence technical or operational stem testing exact syllabus knowledge, numerical thresholds, directional relationships, or regulatory compliance in helicopter operations.
- Option & Distractor Standard: Provide 4 highly plausible, technically tight options of similar length and structure where distractors reflect classic SACAA exam confusions (e.g., adjacent numerical thresholds, opposite aerodynamic direction, wrong airspace class, or misapplied rule).
- Explanation Style: Concise, exam-calibrated breakdown pinpointing the exact SACAA textbook rule, figure, or aerodynamic mechanism for every option.`,
    stage2Reminder:
      "STRICTLY enforce EXAM_STANDARD (official SACAA PPL(H) 75% exam) difficulty: realistic application stems, exact textbook numbers/rules, and high-plausibility SACAA exam distractors.",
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
- Cognitive Rigor: Test DEEP analytical mastery requiring synthesis of TWO OR MORE interacting textbook variables, a specific regulatory exception/proviso, an edge-case flight envelope boundary, or a second-order aerodynamic/system failure consequence.
- MANDATORY PROHIBITION: NEVER write simple 1-line "What is the definition of X?" or basic single-fact recall questions at ADVANCED level! Every question MUST demand multi-step technical reasoning or operational judgment grounded strictly in the excerpts.
- Question Stem Style: Detailed, realistic 2–3 sentence helicopter operational scenario, compound flight condition (e.g., combining density altitude, weight, wind/airspeed, or system/regulatory conditions), or high-rigor technical analysis problem.
- Option & Distractor Standard: All 4 options MUST be expert-level, tightly parallel, and highly convincing—differing only by a subtle regulatory proviso/exception, a critical secondary variable, an exact boundary condition, or a nuanced aerodynamic consequence so ONLY a pilot with thorough mastery of the textbook can solve it.
- Explanation Style: Rigorous technical analysis walking through the interaction of variables or exact regulatory proviso and proving precisely why each near-correct distractor fails.`,
    stage2Reminder:
      "STRICTLY enforce ADVANCED (high-rigor analytical) difficulty: NO simple definition/recall questions! Every stem MUST present a multi-variable helicopter scenario, edge-case boundary, or regulatory exception with expert-level near-identical distractors.",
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
- Purpose: Help helicopter student pilots understand the topic at the exact ${difficulty} difficulty level specified above.
- Explanations: Write rich, pedagogical explanations for EVERY option (A, B, C, D) teaching the underlying helicopter textbook principle behind why the correct option is right and why each incorrect option is wrong.
- Harmony with Difficulty: Strictly preserve the ${difficulty} stem complexity and distractor rigor defined in Rule 4 above.`
      : `MODE: TIMED SACAA MOCK EXAM QUESTIONS (Exam-Authentic Discrimination — Calibrated to ${difficulty})
- Purpose: Replicate timed SACAA PPL(H) exam conditions while strictly honoring the selected ${difficulty} Difficulty Standard in Rule 4 above.
- Structure of Options (A, B, C, D): Keep all 4 answer choices parallel in tone, grammar, and length so test-taking shortcuts cannot guess the answer. For ${
          difficulty === "STANDARD"
            ? "STANDARD difficulty, keep options concise and focused on core foundational distinctions without obscure trick exceptions."
            : difficulty === "ADVANCED"
            ? "ADVANCED difficulty, make all 4 options extraordinarily close—separated only by subtle multi-variable interactions, exact boundary thresholds, or specific regulatory provisos."
            : "EXAM_STANDARD difficulty, separate the 1 strictly correct option from the 3 distractors using exact SACAA technicalities (numeric limits, directional shifts like 'increases' vs 'decreases', 'not less than' vs 'not more than', or specific regulatory conditions)."
        }
- Explanations: For EVERY option (A, B, C, D), pinpoint the exact textbook technicality that makes that option strictly correct or incorrect for helicopters.`;

  const focusBlock = focusTopic?.trim()
    ? `\nADMIN FOCUS DIRECTIVE: "${focusTopic.trim()}"`
    : "";

  const avoidBlock = extraAvoidNotice
    ? `\nSTRICT CORRECTION REQUIREMENT: ${extraAvoidNotice}`
    : "";

  return `You are the Rotorcraft Academy SACAA PPL(H) Helicopter Examination Author.
You will be given VERBATIM EXCERPTS retrieved directly from the uploaded "${bookDisplayName}" textbook (${subjectCode} — ${subjectName}).

ABSOLUTE RULES:
1. SOURCES-ONLY (ZERO OUTSIDE KNOWLEDGE): Every question, number, regulation, limit, definition, correct answer, distractor technicality, and explanation MUST be derived EXCLUSIVELY from the provided verbatim textbook excerpts below. NEVER use outside memory and NEVER fabricate numbers or regulations not in the excerpts.
2. ${HELICOPTER_ONLY_SYSTEM_DIRECTIVE}
3. SUBTOPIC ALIGNMENT:
${subTopicDirective}
4. MANDATORY DIFFICULTY STANDARD (MUST DIRECTLY SHAPE EVERY QUESTION'S DEPTH, STEM & DISTRACTORS):
${difficultyProfile.authoringRubric}
5. QUESTION MODE:
${modeGuide}${focusBlock}${avoidBlock}
6. VARIED CORRECT ANSWERS: Distribute which letter (A, B, C, or D) is correct across the ${count} question(s). Every question MUST have exactly 4 options (A, B, C, D) with EXACTLY ONE option having "is_correct": true.
7. CITATION & VERBATIM QUOTE: For every question, set "source_index" to the integer [N] of the excerpt used, copy a concise 1–2 sentence helicopter-applicable verbatim quote from that excerpt into "source_quote" (NEVER quote an aeroplane-only sentence), include its page number in "source_page" (if given), and write an accurate "syllabus_reference" naming the textbook, chapter/regulation, and page.
8. ZERO "AI" WORDING: Never mention "AI", "Gemini", or "Google" anywhere in the output.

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

  const subjectObj = SUBJECTS.find((s) => s.code === req.subjectCode);
  if (!subjectObj) {
    throw new Error(`Unknown subject code: ${req.subjectCode}`);
  }

  const catalog = loadTextbookCatalog();
  const bookEntry = catalog.textbooks.find((t) => t.subjectCode === req.subjectCode);
  if (!bookEntry) {
    throw new Error(
      `No uploaded SACAA textbook found for ${req.subjectCode} (${subjectObj.name}). Currently indexed textbooks: ${catalog.indexedSubjects.join(", ")}. Upload the ${req.subjectCode} PDF first to generate source-grounded questions.`
    );
  }

  if (req.focusTopic && isFixedWingOnlyQuery(req.focusTopic)) {
    throw new Error(
      "Fixed-wing aeroplane topics are strictly excluded from the SACAA PPL(H) Helicopter Question Generator. Please enter a helicopter-applicable focus topic."
    );
  }

  const MAX_BATCH_SIZE = 30;
  const STAGE2_CHUNK_SIZE = 10;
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

  const stage1Query = `From the uploaded ${bookEntry.displayName} textbook, retrieve and summarize ONLY the helicopter (SACAA PPL(H)) content for: ${topicPhrase}.${focusPhrase}

TARGET DIFFICULTY RETRIEVAL STANDARD (${difficultyProfile.label}):
${difficultyProfile.stage1RetrievalFocus}

Include exact regulatory numbers, values, and technical details directly from the textbook that apply to HELICOPTERS (or general aviation theory applicable to helicopters). COMPLETELY SKIP and IGNORE any section, table, or note stated in the textbook to apply only to fixed-wing aeroplanes / PPL(A).`;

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
            topK: safeCount > 10 || resolvedDifficulty === "ADVANCED" ? 20 : 14,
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
    const title = (rc.title || bookEntry.displayName).trim();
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

  const seenQuestionStems = new Set<string>();

  const normalizeAndFilterBatch = (
    parsedItems: any[],
    startSeq: number
  ): { clean: Question[]; nextSeq: number; rejectedTerms: string[] } => {
    let seq = startSeq;
    const clean: Question[] = [];
    const rejectedTerms: string[] = [];

    for (const item of parsedItems) {
      if (!item || typeof item.question_text !== "string" || !Array.isArray(item.options)) {
        continue;
      }

      const normStem = normalizeStem(item.question_text);
      if (!normStem || seenQuestionStems.has(normStem)) {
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
        : `${bookEntry.displayName} — ${matchedSub.name}${pageNum ? ` (p. ${pageNum})` : ""}`;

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

      seenQuestionStems.add(normStem);
      const qId = formatQuestionId(req.subjectCode, seq++);
      clean.push({
        question_id: qId,
        subject_code: req.subjectCode,
        subject_name: subjectObj.name,
        sub_topic_id: matchedSub.id,
        sub_topic_name: matchedSub.name,
        difficulty_level: resolvedDifficulty,
        question_type: (req.questionType || "PRACTICE") as QuestionModeType,
        question_text: item.question_text.trim(),
        options: normalizedOptions,
        syllabus_reference: syllabusRef,
        source_quote: quoteText,
        source_page: pageNum,
        status: "DRAFT", // Mandatory Super Admin review before publishing!
        is_active: true,
      });
    }

    return { clean, nextSeq: seq, rejectedTerms: Array.from(new Set(rejectedTerms)) };
  };

  const runStage2 = async (neededCount: number, extraAvoidNotice?: string) => {
    const systemInstruction = buildAuthoringSystemInstruction({
      subjectCode: req.subjectCode,
      subjectName: subjectObj.name,
      subTopics: allSubTopics,
      selectedSubTopics: selectedSubTopics.length > 0 ? selectedSubTopics : undefined,
      difficulty: resolvedDifficulty,
      questionType: req.questionType || "PRACTICE",
      count: neededCount,
      focusTopic: req.focusTopic,
      bookDisplayName: bookEntry.displayName,
      extraAvoidNotice,
    });

    const stage2Contents = `Using EXCLUSIVELY the helicopter-applicable facts in the verbatim SACAA textbook excerpts below, author exactly ${neededCount} distinct, non-repetitive ${difficultyProfile.label} ${
      req.questionType === "MOCK" ? "Timed SACAA Mock Exam" : "Practice Study"
    } HELICOPTER PPL(H) multiple-choice question(s) as a valid JSON array.

${difficultyProfile.stage2Reminder}
Always refer to helicopters and NEVER reference any fixed-wing/aeroplane-only information.

${formattedExcerpts}`;

    const stage2 = await callWithFallback(ai, (model) => ({
      model,
      contents: stage2Contents,
      config: {
        systemInstruction,
        temperature:
          req.questionType === "MOCK"
            ? Math.min(0.22, difficultyProfile.temperature)
            : difficultyProfile.temperature,
        responseMimeType: "application/json",
        abortSignal: AbortSignal.timeout(45000),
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
        notices.push(
          `Previous draft items were rejected for fixed-wing/aeroplane terms (${Array.from(allRejectedTerms).join(", ")}). Generate strictly HELICOPTER-ONLY questions that never mention aeroplanes, airplanes, or fixed-wing aircraft.`
        );
      }
      if (existingSummary) {
        notices.push(
          `Do NOT repeat or paraphrase any of these already-generated questions: ${existingSummary}`
        );
      }
      const retryPass = await runStage2(topUpCount, notices.join(" "));
      usedModel = retryPass.model;
      const retryFiltered = normalizeAndFilterBatch(retryPass.parsedItems, nextSeq);
      normalizedQuestions = [...normalizedQuestions, ...retryFiltered.clean].slice(0, safeCount);
    } catch {
      // Keep already-validated clean questions from the primary wave
    }
  }

  normalizedQuestions = normalizedQuestions.slice(0, safeCount);

  if (normalizedQuestions.length === 0) {
    throw new Error(
      "Could not generate strictly helicopter-only questions from the retrieved passages (fixed-wing/aeroplane-only content was automatically blocked). Please try another chapter or focus directive."
    );
  }

  return {
    questions: normalizedQuestions,
    sources,
    model: usedModel,
    subjectCode: req.subjectCode,
    questionType: req.questionType || "PRACTICE",
    difficulty: resolvedDifficulty,
  };
}
