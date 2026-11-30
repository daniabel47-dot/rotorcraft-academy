import { GoogleGenAI } from "@google/genai";
import { Question, QuestionModeType, SubjectCode } from "@/types";
import { SUBJECTS } from "./data/subjects";
import {
  getGeminiConfig,
  loadTextbookCatalog,
} from "./geminiRagTutor";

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

function buildAuthoringSystemInstruction(params: {
  subjectCode: SubjectCode;
  subjectName: string;
  subTopics: { id: string; name: string; description: string }[];
  selectedSubTopic?: { id: string; name: string; description: string };
  difficulty: "STANDARD" | "EXAM_STANDARD" | "ADVANCED";
  questionType: "PRACTICE" | "MOCK";
  count: number;
  focusTopic?: string;
  bookDisplayName: string;
}): string {
  const {
    subjectCode,
    subjectName,
    subTopics,
    selectedSubTopic,
    difficulty,
    questionType,
    count,
    focusTopic,
    bookDisplayName,
  } = params;

  const subTopicListText = subTopics
    .map((st) => `  - id: "${st.id}" | name: "${st.name}" (${st.description})`)
    .join("\n");

  const subTopicDirective = selectedSubTopic
    ? `Assign EVERY question strictly to:\n  - sub_topic_id: "${selectedSubTopic.id}"\n  - sub_topic_name: "${selectedSubTopic.name}"`
    : `Assign each question the single most accurate sub_topic_id and sub_topic_name from this verified textbook chapter list:\n${subTopicListText}`;

  const difficultyGuide =
    difficulty === "STANDARD"
      ? `STANDARD (Foundational Study): Test core definitions, primary rules, and fundamental mechanisms directly stated in the provided textbook excerpts.`
      : difficulty === "ADVANCED"
      ? `ADVANCED (High-Rigor Operational / Technical Mastery): Test complex multi-variable relationships, edge-case regulatory exceptions, numerical precision, and operational judgment grounded strictly in the provided textbook excerpts.`
      : `EXAM_STANDARD (Official SACAA PPL(H) Exam Standard): Match the exact technical depth, regulatory precision, and rotary-wing specificity expected on the official SACAA 75%-pass PPL(H) examination.`;

  const modeGuide =
    questionType === "PRACTICE"
      ? `MODE: PRACTICE STUDY QUESTIONS (Conceptual Understanding & Learning)
- Purpose: Help student pilots deeply understand the topic, mechanisms, and underlying concepts so they can study effectively.
- Question Stem: Clear, pedagogical, concept-focused (testing "why", "how", or "what happens when" strictly per the excerpts).
- Options (A, B, C, D): Four clear, distinct, realistic helicopter-theory options (no absurd jokes).
- Explanations: Write clear, educational rationales for EVERY option (A, B, C, D) teaching the textbook principle behind why the correct option is right and why each incorrect option is wrong.`
      : `MODE: TIMED SACAA MOCK EXAM QUESTIONS (High-Precision Minor-Technicality Discrimination)
- Purpose: Replicate official timed SACAA PPL(H) examinations designed to ensure students have a VERY in-depth, exact understanding of the textbook content.
- CRITICAL STRUCTURE OF OPTIONS (A, B, C, D):
  * All 4 answer choices MUST be VERY SIMILAR in wording, sentence structure, length, and technical plausibility!
  * Only MINOR, EXACT TECHNICALITIES directly verified in the provided textbook excerpts should separate the 1 strictly correct option from the 3 subtly incorrect options (e.g., exact numeric limits/altitudes/minima/distances/times, subtle phrasing shifts like "not less than" vs "not more than", "increases" vs "decreases", "clockwise" vs "counter-clockwise", "with" vs "without", specific regulatory condition or exception, or exact component/process distinction).
  * NEVER write obviously wrong or wildly different distractors. All 4 options must look convincing at a glance so ONLY a pilot with VERY in-depth mastery of the textbook can identify the exact correct technicality!
- Explanations: For EVERY option (A, B, C, D), pinpoint the exact minor technicality from the textbook excerpt that makes that option strictly correct or subtly incorrect.`;

  const focusBlock = focusTopic?.trim()
    ? `\nADMIN FOCUS DIRECTIVE: "${focusTopic.trim()}"`
    : "";

  return `You are the Rotorcraft Academy SACAA PPL(H) Examination Author.
You will be given VERBATIM EXCERPTS retrieved directly from the uploaded "${bookDisplayName}" textbook (${subjectCode} — ${subjectName}).

ABSOLUTE RULES:
1. SOURCES-ONLY (ZERO OUTSIDE KNOWLEDGE): Every question, number, regulation, limit, definition, correct answer, distractor technicality, and explanation MUST be derived EXCLUSIVELY from the provided verbatim textbook excerpts below. NEVER use outside memory, NEVER fabricate numbers or regulations not in the excerpts, and NEVER include fixed-wing aeroplane concepts (no ailerons, wing flaps, fixed-wing stall speeds).
2. SUBTOPIC ALIGNMENT:
${subTopicDirective}
3. DIFFICULTY STANDARD:
${difficultyGuide}
4. QUESTION MODE:
${modeGuide}${focusBlock}
5. VARIED CORRECT ANSWERS: Distribute which letter (A, B, C, or D) is correct across the ${count} question(s). Every question MUST have exactly 4 options (A, B, C, D) with EXACTLY ONE option having "is_correct": true.
6. CITATION & VERBATIM QUOTE: For every question, set "source_index" to the integer [N] of the excerpt used, copy a concise 1–2 sentence verbatim quote from that excerpt into "source_quote", include its page number in "source_page" (if given), and write an accurate "syllabus_reference" naming the textbook, chapter/regulation, and page.
7. ZERO "AI" WORDING: Never mention "AI", "Gemini", or "Google" anywhere in the output.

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

  const safeCount = Math.min(10, Math.max(1, Math.floor(req.count || 3)));
  const selectedSubTopic =
    req.subTopicId && req.subTopicId !== "ALL"
      ? subjectObj.subTopics.find((st) => st.id === req.subTopicId)
      : undefined;

  const ai = new GoogleGenAI({ apiKey });

  // =========================================================================
  // STAGE 1: Plain-Prose Retrieval via Gemini File Search
  // (Plain prose guarantees Gemini populates groundingMetadata.groundingChunks
  // with verbatim textbook excerpts + exact PDF page numbers!)
  // =========================================================================
  const topicPhrase = selectedSubTopic
    ? `${selectedSubTopic.name}: ${selectedSubTopic.description}`
    : subjectObj.subTopics.map((s) => s.name).join("; ");
  const focusPhrase = req.focusTopic?.trim()
    ? ` Specifically focus on: ${req.focusTopic.trim()}.`
    : "";

  const stage1Query = `From the uploaded ${bookEntry.displayName} textbook, summarize the key examinable rules, definitions, exact numerical limits, conditions, exceptions, and technical mechanisms for: ${topicPhrase}.${focusPhrase} Include exact regulatory numbers, values, and technical details directly from the textbook.`;

  const stage1 = await callWithFallback(ai, (model) => ({
    model,
    contents: stage1Query,
    config: {
      systemInstruction:
        "You are a factual textbook research assistant. Retrieve and summarize exact rules, figures, procedures, and technical mechanisms strictly from the File Search textbook passages. Respond in clear prose.",
      temperature: 0.1,
      abortSignal: AbortSignal.timeout(30000),
      tools: [
        {
          fileSearch: {
            fileSearchStoreNames: [storeName],
            metadataFilter: `subject_code = "${req.subjectCode}"`,
            topK: 10,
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

  // Strict sources-only guardrail: refuse if ZERO textbook passages were retrieved
  if (sources.length === 0) {
    throw new Error(
      `No matching passages were retrieved from the uploaded ${req.subjectCode} textbook for this topic. Try broadening the focus directive or selecting another chapter.`
    );
  }

  // =========================================================================
  // STAGE 2: Author Strictly Grounded Practice or SACAA Mock Questions (JSON)
  // Using ONLY the verified verbatim textbook excerpts retrieved in Stage 1!
  // =========================================================================
  const systemInstruction = buildAuthoringSystemInstruction({
    subjectCode: req.subjectCode,
    subjectName: subjectObj.name,
    subTopics: subjectObj.subTopics,
    selectedSubTopic,
    difficulty: req.difficulty || "EXAM_STANDARD",
    questionType: req.questionType || "PRACTICE",
    count: safeCount,
    focusTopic: req.focusTopic,
    bookDisplayName: bookEntry.displayName,
  });

  const formattedExcerpts = sources
    .map(
      (s) =>
        `=== EXCERPT [${s.index}] | Source: ${s.title}${s.pageNumber ? ` | Page ${s.pageNumber}` : ""} ===\n${s.excerpt}`
    )
    .join("\n\n");

  const stage2Contents = `Using EXCLUSIVELY the verbatim SACAA textbook excerpts below, author exactly ${safeCount} ${req.difficulty || "EXAM_STANDARD"} ${
    req.questionType === "MOCK" ? "Timed SACAA Mock Exam" : "Practice Study"
  } multiple-choice question(s) as a valid JSON array.\n\n${formattedExcerpts}`;

  const stage2 = await callWithFallback(ai, (model) => ({
    model,
    contents: stage2Contents,
    config: {
      systemInstruction,
      temperature: req.questionType === "MOCK" ? 0.2 : 0.25,
      responseMimeType: "application/json",
      abortSignal: AbortSignal.timeout(40000),
    },
  }));

  const rawJsonText = (stage2.response.text || "").trim();
  const parsedItems = extractJsonArray(rawJsonText);

  let nextSeq = computeNextSequenceNumber(req.subjectCode, req.existingQuestionIds || []);
  const normalizedQuestions: Question[] = [];

  for (const item of parsedItems) {
    if (!item || typeof item.question_text !== "string" || !Array.isArray(item.options)) {
      continue;
    }

    const matchedSub =
      selectedSubTopic ||
      subjectObj.subTopics.find(
        (st) =>
          st.id.toLowerCase() === String(item.sub_topic_id || "").toLowerCase() ||
          st.name.toLowerCase() === String(item.sub_topic_name || "").toLowerCase()
      ) ||
      subjectObj.subTopics[0];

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

    // Match back to the verified Stage 1 textbook source chunk for accurate page & quote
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

    const qId = formatQuestionId(req.subjectCode, nextSeq++);

    normalizedQuestions.push({
      question_id: qId,
      subject_code: req.subjectCode,
      subject_name: subjectObj.name,
      sub_topic_id: matchedSub.id,
      sub_topic_name: matchedSub.name,
      difficulty_level: req.difficulty || "EXAM_STANDARD",
      question_type: (req.questionType || "PRACTICE") as QuestionModeType,
      question_text: item.question_text.trim(),
      options: normalizedOptions,
      syllabus_reference: syllabusRef,
      source_quote: String(item.source_quote || matchedSource?.excerpt?.slice(0, 360) || "").trim(),
      source_page: pageNum,
      status: "DRAFT", // Mandatory Super Admin review before publishing!
      is_active: true,
    });
  }

  if (normalizedQuestions.length === 0) {
    throw new Error("The generator did not return valid multiple-choice questions. Please retry.");
  }

  return {
    questions: normalizedQuestions,
    sources,
    model: stage2.model,
    subjectCode: req.subjectCode,
    questionType: req.questionType || "PRACTICE",
    difficulty: req.difficulty || "EXAM_STANDARD",
  };
}
