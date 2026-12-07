import { GoogleGenAI, type Content } from "@google/genai";
import fs from "fs";
import path from "path";
import bundledCatalog from "./data/textbookCatalog.json";
import {
  AiTutorQueryResponse,
  GroundedSourceCitation,
  GroundingSupportSpan,
  SubjectCode,
  TutorChatTurn,
} from "@/types";
import { executeRagGroundTutorQuery } from "./ragEngine";
import { loadMergedKnowledgeCatalog } from "./knowledgeCatalogServer";
import {
  HELICOPTER_ONLY_SYSTEM_DIRECTIVE,
  isFixedWingOnlyQuery,
  detectFixedWingContamination,
  isExclusivelyFixedWingExcerpt,
} from "./rotaryWingGuard";

export const DEFAULT_FILE_SEARCH_STORE_NAME =
  "fileSearchStores/rotorcraft-academy-sacaa-pp-uiwo4swnon7y";

export function getGeminiConfig(): {
  apiKey: string | undefined;
  storeName: string;
  configured: boolean;
  hasApiKey: boolean;
  hasStoreName: boolean;
} {
  const apiKey = (
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.NEXT_PUBLIC_GEMINI_API_KEY ||
    ""
  ).trim() || undefined;
  const storeName = (
    process.env.GEMINI_FILE_SEARCH_STORE_NAME ||
    DEFAULT_FILE_SEARCH_STORE_NAME
  ).trim();
  return {
    apiKey,
    storeName,
    configured: Boolean(apiKey && storeName),
    hasApiKey: Boolean(apiKey),
    hasStoreName: Boolean(storeName),
  };
}

export const MODEL_FALLBACK_CHAIN = Array.from(
  new Set([
    process.env.GEMINI_TUTOR_MODEL || "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite",
    "gemini-4-hydrogen",
    "gemini-3.6-flash",
    "gemini-3.8-flash",
  ])
);

const SUBJECT_LABELS: Record<SubjectCode, string> = {
  POF_H: "Principles of Flight — Helicopter",
  ATG_H: "Aircraft Technical & General — Helicopter",
  FPP_H: "Flight Planning & Performance — Helicopter",
  ALW_H: "Air Law & Operational Procedures",
  MET_H: "Meteorology",
  HP_H: "Human Performance",
  NAV_H: "Navigation",
  COM_H: "Radiotelephony / Communications",
};

export interface TextbookCatalogEntry {
  subjectCode: SubjectCode | string;
  subjectName: string;
  displayName: string;
  fileName: string;
  fileSizeBytes: number;
  documentName?: string | null;
  state?: string;
  indexedAt?: string;
}

export interface TextbookCatalog {
  storeDisplayName: string;
  updatedAt: string;
  totalSubjects: number;
  indexedSubjects: string[];
  missingSubjects: string[];
  textbooks: TextbookCatalogEntry[];
}

export function loadTextbookCatalog(): TextbookCatalog {
  try {
    const catalogPath = path.join(process.cwd(), "src", "lib", "data", "textbookCatalog.json");
    if (fs.existsSync(catalogPath)) {
      const raw = fs.readFileSync(catalogPath, "utf8");
      return JSON.parse(raw) as TextbookCatalog;
    }
  } catch {
    // Fall back to statically bundled catalog (guaranteed present in Vercel serverless builds)
  }
  return bundledCatalog as TextbookCatalog;
}

/**
 * Convert UTF-8 byte offsets (returned by Gemini groundingSupports.segment)
 * into UTF-16 JS string indices safely.
 */
function utf8ByteOffsetToCharIndex(text: string, byteOffset: number): number {
  if (byteOffset <= 0) return 0;
  const buf = Buffer.from(text, "utf8");
  if (byteOffset >= buf.length) return text.length;
  // Slice byte buffer safely without splitting a multi-byte UTF-8 sequence
  let safeEnd = byteOffset;
  while (safeEnd > 0 && (buf[safeEnd] & 0xc0) === 0x80) {
    safeEnd--;
  }
  return buf.subarray(0, safeEnd).toString("utf8").length;
}

function buildSystemInstruction(
  subjectCode?: SubjectCode,
  isFilteredToSubject?: boolean,
  resolvedSubjectName?: string
): string {
  const label = resolvedSubjectName || (subjectCode ? SUBJECT_LABELS[subjectCode] || subjectCode : "");
  const subjectScope =
    subjectCode && isFilteredToSubject
      ? `You are currently focused on the helicopter subject: ${subjectCode} — ${label}.`
      : `You are searching across all uploaded SACAA PPL(H) approved helicopter textbooks and optional reference PDFs.`;

  return `You are the Rotorcraft Academy RAG Ground Tutor — a strict, textbook-grounded ground school instructor for South African Civil Aviation Authority (SACAA) Private Pilot Licence (Helicopter) [PPL(H)] student pilots.

${subjectScope}

STRICT RULES YOU MUST OBEY WITHOUT EXCEPTION:
1. TEXTBOOK-ONLY GROUNDING (ZERO HALLUCINATION):
   - Answer EXCLUSIVELY from the passages retrieved via the File Search tool from the uploaded SACAA PPL(H) textbooks.
   - NEVER use outside memory, general aviation trivia, or unverified assumptions to fill gaps.
   - Every regulation number, limit, altitude, speed, formula, definition, or procedure you state MUST come directly from the retrieved textbook text.
2. STRICT REFUSAL WHEN NOT IN TEXTBOOKS:
   - If the File Search tool does not return relevant helicopter-applicable passages answering the student's question, OR if the only matching passages in the textbook are explicitly marked as fixed-wing/aeroplane-only, OR if the question is outside the uploaded SACAA PPL(H) textbooks, you MUST start your response with the exact token [OUT_OF_SYLLABUS] followed by a concise, helpful refusal advising the student to consult their flight instructor.
3. ${HELICOPTER_ONLY_SYSTEM_DIRECTIVE}
4. CLEAR, PEDAGOGICAL STYLE:
   - Explain concepts clearly, accurately, and concisely for a helicopter student pilot preparing for SACAA PPL(H) exams.
   - Use structured bullet points or numbered steps where helpful.
   - Do NOT invent fake "[1]" citation brackets inside your prose (citation badges are rendered automatically from grounding metadata).
   - Never refer to yourself as "AI", "Gemini", or "Google" — always refer to yourself simply as the "RAG Ground Tutor".`;
}

export interface GeminiTutorParams {
  userPrompt?: string;
  questionText?: string;
  subjectCode?: SubjectCode;
  subTopicId?: string;
  conversationHistory?: TutorChatTurn[];
  customChunks?: any[];
}

export async function executeGeminiFileSearchTutor(
  params: GeminiTutorParams
): Promise<AiTutorQueryResponse> {
  const { userPrompt, questionText, subjectCode, conversationHistory = [] } = params;
  const combinedQuery = `${questionText || ""} ${userPrompt || ""}`.trim();

  // Guardrail 1: Fast fixed-wing prohibition check
  if (isFixedWingOnlyQuery(combinedQuery)) {
    return {
      answer:
        "I am restricted strictly to SACAA PPL(H) helicopter theory and rotary-wing operations. Information or procedures specific to fixed-wing aeroplanes are outside the PPL(H) helicopter syllabus. Please ask a helicopter-specific question or consult your flight instructor.",
      citations: ["Rotorcraft Academy Guardrail: Rotary-Wing Isolated Grounding"],
      source_citations: [],
      grounded_chunks: [],
      is_grounded: false,
      refusal: true,
      engine: "GEMINI_FILE_SEARCH",
      active_subject_filter: subjectCode || "ALL",
    };
  }

  const { apiKey, storeName } = getGeminiConfig();

  // Fallback gracefully if Gemini credentials are not configured
  if (!apiKey || !storeName) {
    const fallback = executeRagGroundTutorQuery(params);
    return {
      ...fallback,
      source_citations: fallback.grounded_chunks.map((chunk, idx) => ({
        index: idx + 1,
        title: `${chunk.source_title} — ${chunk.source_chapter}`,
        excerpt: chunk.content,
        subjectCode: chunk.subject_code,
      })),
      engine: "LOCAL_FALLBACK",
      active_subject_filter: subjectCode || "ALL",
    };
  }

  // Check if the requested subjectCode actually has >= 1 indexed PDF in the merged knowledge store (mandatory or optional)
  const catalog = await loadMergedKnowledgeCatalog();
  const hasSubjectBook =
    Boolean(subjectCode) &&
    (!catalog || catalog.indexedSubjects.includes(subjectCode as string));
  const resolvedSubjectObj = subjectCode
    ? catalog.allSubjects.find((s) => s.code === subjectCode)
    : undefined;

  const metadataFilter =
    subjectCode && hasSubjectBook ? `subject_code = "${subjectCode}"` : undefined;

  const ai = new GoogleGenAI({ apiKey });

  // Build multi-turn conversation history (last 8 turns max to stay focused & fast)
  const contents: Content[] = [];
  const recentHistory = conversationHistory.slice(-8);
  for (const turn of recentHistory) {
    if (!turn?.text?.trim()) continue;
    contents.push({
      role: turn.role === "user" ? "user" : "model",
      parts: [{ text: turn.text.trim() }],
    });
  }

  // Construct current user turn, including practice question context when inside AiTutorDrawer
  let currentMessage = (userPrompt || "").trim();
  if (questionText && currentMessage) {
    currentMessage = `Practice Exam Question Context (${subjectCode || "PPL-H"}):\n"${questionText}"\n\nStudent Question:\n${currentMessage}`;
  } else if (questionText && !currentMessage) {
    currentMessage = `Please explain the SACAA PPL(H) textbook concept behind this practice question:\n"${questionText}"`;
  }

  if (!currentMessage) {
    return {
      answer: "Please enter a SACAA PPL(H) ground school question so I can search your approved textbooks.",
      citations: [],
      source_citations: [],
      grounded_chunks: [],
      is_grounded: false,
      refusal: true,
      engine: "GEMINI_FILE_SEARCH",
      active_subject_filter: subjectCode || "ALL",
    };
  }

  contents.push({
    role: "user",
    parts: [{ text: currentMessage }],
  });

  const fileSearchConfig: {
    fileSearchStoreNames: string[];
    metadataFilter?: string;
    topK?: number;
  } = {
    fileSearchStoreNames: [storeName],
    topK: 8,
  };
  if (metadataFilter) {
    fileSearchConfig.metadataFilter = metadataFilter;
  }

  let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null;
  let usedModel = MODEL_FALLBACK_CHAIN[0];
  let lastError: unknown = null;

  for (const candidateModel of MODEL_FALLBACK_CHAIN) {
    try {
      usedModel = candidateModel;
      response = await ai.models.generateContent({
        model: candidateModel,
        contents,
        config: {
          abortSignal: AbortSignal.timeout(25000),
          systemInstruction: buildSystemInstruction(
            subjectCode,
            Boolean(metadataFilter),
            resolvedSubjectObj?.name
          ),
          temperature: 0.15,
          tools: [
            {
              fileSearch: fileSearchConfig,
            },
          ],
        },
      });
      break;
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
      console.warn(`[geminiRagTutor] Model ${candidateModel} unavailable (${msg.slice(0, 120)}), trying next fallback...`);
      if (!isRetryable) {
        throw err;
      }
    }
  }

  if (!response) {
    throw lastError || new Error("All Gemini models temporarily unavailable");
  }

  const rawText = (response.text || "").trim();
  const candidate = response.candidates?.[0];
  const groundingMetadata = candidate?.groundingMetadata;
  const rawChunks = groundingMetadata?.groundingChunks || [];
  const rawSupports = groundingMetadata?.groundingSupports || [];

  // Map original groundingChunk index -> 1-based deduplicated source_citation index
  const sourceCitations: GroundedSourceCitation[] = [];
  const chunkIndexToCitationIndex = new Map<number, number>();
  const dedupKeyToCitationIndex = new Map<string, number>();

  rawChunks.forEach((chunk, originalIdx) => {
    const rc = chunk?.retrievedContext;
    if (!rc) return;

    const title = (rc.title || "SACAA PPL(H) Approved Textbook").trim();
    const excerpt = (rc.text || "").trim();
    const pageNumber = typeof rc.pageNumber === "number" ? rc.pageNumber : undefined;

    // Extract subject_code from customMetadata or title prefix
    let detectedSubject: string | undefined;
    if (Array.isArray(rc.customMetadata)) {
      const meta = rc.customMetadata.find((m) => m.key === "subject_code");
      if (meta?.stringValue) detectedSubject = meta.stringValue;
    }
    if (!detectedSubject) {
      const match = title.match(/\b(POF_H|ATG_H|FPP_H|ALW_H|MET_H|HP_H|NAV_H|COM_H)\b/);
      if (match) detectedSubject = match[1];
    }

    if (isExclusivelyFixedWingExcerpt(excerpt)) {
      return;
    }

    const dedupKey = `${title}|${pageNumber ?? ""}|${excerpt.slice(0, 120)}`;
    if (dedupKeyToCitationIndex.has(dedupKey)) {
      chunkIndexToCitationIndex.set(originalIdx, dedupKeyToCitationIndex.get(dedupKey)!);
      return;
    }

    const citationIdx = sourceCitations.length + 1;
    dedupKeyToCitationIndex.set(dedupKey, citationIdx);
    chunkIndexToCitationIndex.set(originalIdx, citationIdx);

    sourceCitations.push({
      index: citationIdx,
      title,
      excerpt: excerpt || "Relevant passage retrieved from this SACAA PPL(H) textbook.",
      pageNumber,
      subjectCode: detectedSubject,
    });
  });

  // Check for explicit model refusal OR missing helicopter-applicable textbook grounding
  const modelRefused = rawText.startsWith("[OUT_OF_SYLLABUS]") || rawText.includes("[OUT_OF_SYLLABUS]");
  let cleanedAnswer = rawText.replace(/\[OUT_OF_SYLLABUS\]\s*/g, "").trim();

  if (modelRefused || sourceCitations.length === 0) {
    const pendingBookNote =
      subjectCode && !hasSubjectBook
        ? ` Note: The dedicated textbook for ${subjectCode} (${SUBJECT_LABELS[subjectCode]}) has not been uploaded yet (currently ${catalog?.indexedSubjects.length ?? 6} of 8 SACAA textbooks are indexed).`
        : "";

    const refusalText =
      modelRefused && cleanedAnswer
        ? `${cleanedAnswer}${pendingBookNote}`
        : `I could not find helicopter-applicable information covering this in the uploaded SACAA PPL(H) textbooks.${pendingBookNote} I am strictly grounded in helicopter PPL(H) syllabus material and exclude fixed-wing-only textbook sections. Please consult your flight instructor for further guidance.`;

    return {
      answer: refusalText,
      citations: [],
      source_citations: [],
      grounding_supports: [],
      grounded_chunks: [],
      is_grounded: false,
      refusal: true,
      engine: "GEMINI_FILE_SEARCH",
      active_subject_filter: metadataFilter ? subjectCode : "ALL",
      model: usedModel,
    };
  }

  // Post-generation rotary-wing verification: if shared textbook text leaked any fixed-wing-only
  // terminology or aeroplane-only clause, run one strict helicopter-only rewrite pass.
  let wasRewritten = false;
  const fixedWingHits = detectFixedWingContamination(cleanedAnswer);
  if (fixedWingHits.length > 0) {
    try {
      const excerptContext = sourceCitations
        .map((c) => `[${c.index}] ${c.title}${c.pageNumber ? ` (p. ${c.pageNumber})` : ""}:\n${c.excerpt}`)
        .join("\n\n");
      const rewriteResp = await ai.models.generateContent({
        model: usedModel,
        contents: `Rewrite the following draft answer for a SACAA PPL(H) helicopter student pilot using ONLY the helicopter-applicable facts in the provided textbook excerpts. Remove EVERY mention of aeroplanes, airplanes, fixed-wing aircraft, or any rule stated to apply only to fixed-wing aeroplanes (detected terms to eliminate: ${fixedWingHits.join(", ")}). Always refer strictly to helicopters. If no helicopter-applicable answer exists in the excerpts, respond ONLY with [OUT_OF_SYLLABUS].\n\nTEXTBOOK EXCERPTS:\n${excerptContext}\n\nDRAFT ANSWER:\n${cleanedAnswer}`,
        config: {
          abortSignal: AbortSignal.timeout(15000),
          systemInstruction: HELICOPTER_ONLY_SYSTEM_DIRECTIVE,
          temperature: 0.1,
        },
      });
      const rewritten = (rewriteResp.text || "").trim();
      if (!rewritten || rewritten.includes("[OUT_OF_SYLLABUS]")) {
        return {
          answer:
            "This specific textbook section applies only to fixed-wing aeroplanes and is excluded from SACAA PPL(H) helicopter instruction. Please ask a helicopter-specific question or consult your flight instructor.",
          citations: [],
          source_citations: [],
          grounding_supports: [],
          grounded_chunks: [],
          is_grounded: false,
          refusal: true,
          engine: "GEMINI_FILE_SEARCH",
          active_subject_filter: metadataFilter ? subjectCode : "ALL",
          model: usedModel,
        };
      }
      cleanedAnswer = rewritten;
      wasRewritten = true;
    } catch {
      // If rewrite fails transiently, fall back cleanly rather than returning fixed-wing content
      if (fixedWingHits.some((h) => h.includes("aeroplane-only") || h.includes("PPL(A)"))) {
        return {
          answer:
            "This textbook passage is specific to fixed-wing aeroplanes and is excluded from SACAA PPL(H) helicopter training. Please consult your flight instructor for helicopter-specific guidance.",
          citations: [],
          source_citations: [],
          grounding_supports: [],
          grounded_chunks: [],
          is_grounded: false,
          refusal: true,
          engine: "GEMINI_FILE_SEARCH",
          active_subject_filter: metadataFilter ? subjectCode : "ALL",
          model: usedModel,
        };
      }
    }
  }

  // Convert groundingSupports into UTF-16 spans referencing our 1-based sourceCitations
  const groundingSupports: GroundingSupportSpan[] = [];
  if (!wasRewritten) {
    for (const sup of rawSupports) {
      const seg = sup?.segment;
      const indices = sup?.groundingChunkIndices;
      if (!seg || typeof seg.endIndex !== "number" || !Array.isArray(indices) || indices.length === 0) {
        continue;
      }
      const mapped = Array.from(
        new Set(
          indices
            .map((i) => chunkIndexToCitationIndex.get(i))
            .filter((n): n is number => typeof n === "number")
        )
      ).sort((a, b) => a - b);

      if (mapped.length === 0) continue;

      const startChar = utf8ByteOffsetToCharIndex(cleanedAnswer, seg.startIndex || 0);
      const endChar = utf8ByteOffsetToCharIndex(cleanedAnswer, seg.endIndex);
      if (endChar > startChar && endChar <= cleanedAnswer.length) {
        groundingSupports.push({
          startIndex: startChar,
          endIndex: endChar,
          citationIndices: mapped,
        });
      }
    }
  }

  const citations = sourceCitations.map((c) => {
    const pagePart = c.pageNumber ? ` — Page ${c.pageNumber}` : "";
    return `[${c.index}] ${c.title}${pagePart}`;
  });

  return {
    answer: cleanedAnswer,
    citations,
    source_citations: sourceCitations,
    grounding_supports: groundingSupports,
    grounded_chunks: [],
    is_grounded: true,
    refusal: false,
    engine: "GEMINI_FILE_SEARCH",
    active_subject_filter: metadataFilter ? subjectCode : "ALL",
    model: usedModel,
  };
}
