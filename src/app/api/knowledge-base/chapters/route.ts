import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { SUBJECTS } from "@/lib/data/subjects";
import { getGeminiConfig, MODEL_FALLBACK_CHAIN } from "@/lib/geminiRagTutor";
import { findSubjectServer, loadMergedKnowledgeCatalog, loadOptionalSubjectsServer } from "@/lib/knowledgeCatalogServer";
import {
  HELICOPTER_ONLY_SYSTEM_DIRECTIVE,
  detectFixedWingContamination,
} from "@/lib/rotaryWingGuard";
import { readUniversalStore, writeUniversalStore } from "@/lib/universalStore";
import {
  CHAPTERS_FILE_NAME,
  CHAPTERS_STORE_KEY,
  EMPTY_CHAPTERS,
  StoredTextbookChapters,
  buildMergedChaptersMap,
  loadMergedTextbookChapters,
  mergeChaptersForSubject,
  slugifyChapterId,
} from "@/lib/textbookChapters";
import { SubjectCode, SubTopic } from "@/types";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

function jsonResponse(payload: unknown, status = 200) {
  return NextResponse.json(payload, { status, headers: NO_STORE_HEADERS });
}

function parseChapterArrayJson(rawText: string): { name: string; description?: string }[] {
  const trimmed = rawText.trim();
  const fence = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fence ? fence[1].trim() : trimmed;
  try {
    const parsed = JSON.parse(candidate);
    if (Array.isArray(parsed)) return parsed;
    if (parsed && Array.isArray(parsed.chapters)) return parsed.chapters;
  } catch {
    const start = candidate.indexOf("[");
    const end = candidate.lastIndexOf("]");
    if (start !== -1 && end > start) {
      const parsed = JSON.parse(candidate.slice(start, end + 1));
      if (Array.isArray(parsed)) return parsed;
    }
  }
  return [];
}

async function extractChaptersFromPdf(
  ai: GoogleGenAI,
  storeName: string,
  subjectCode: SubjectCode,
  bookDisplayName: string
): Promise<SubTopic[]> {
  const prompt = `Search the uploaded "${bookDisplayName}" textbook PDF (especially its Table of Contents, Contents pages, and chapter headings) and list EVERY SINGLE chapter, part, or major section in the entire textbook from start to finish without skipping any chapter number.

CRITICAL RULES:
- Include EVERY chapter/part that applies to helicopters or general aviation theory applicable to helicopters.
- EXCLUDE any chapter or section that the textbook explicitly labels as applicable ONLY to fixed-wing aeroplanes / PPL(A).
- Do NOT skip any chapter numbers. Use the exact chapter/part numbers and titles from the uploaded textbook.
- Write concise, helicopter-focused 1-sentence descriptions (never mention aeroplanes or fixed-wing aircraft).

Return ONLY a valid JSON array:
[
  { "name": "Chapter 1: Exact Title from Textbook", "description": "Concise helicopter-focused summary of chapter topics." }
]`;

  let lastError: unknown = null;
  for (const model of MODEL_FALLBACK_CHAIN) {
    try {
      const res = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction: `You are extracting the complete Table of Contents from an uploaded SACAA PPL(H) textbook PDF.\n\n${HELICOPTER_ONLY_SYSTEM_DIRECTIVE}`,
          temperature: 0.1,
          abortSignal: AbortSignal.timeout(30000),
          tools: [
            {
              fileSearch: {
                fileSearchStoreNames: [storeName],
                metadataFilter: `subject_code = "${subjectCode}"`,
                topK: 20,
              },
            },
          ],
        },
      });
      const text = (res.text || "").trim();
      const rawItems = parseChapterArrayJson(text);
      const prefix = subjectCode.replace("_H", "");
      const cleaned: SubTopic[] = [];
      for (let i = 0; i < rawItems.length; i++) {
        const item = rawItems[i];
        const name = String(item?.name || "").trim();
        const description = String(item?.description || "").trim();
        if (!name) continue;
        if (detectFixedWingContamination(`${name} ${description}`).length > 0) continue;
        cleaned.push({
          id: slugifyChapterId(prefix, name, i),
          name,
          description: description || `SACAA PPL(H) textbook chapter: ${name}`,
        });
      }
      if (cleaned.length > 0) return cleaned;
    } catch (err) {
      lastError = err;
    }
  }
  if (lastError) throw lastError;
  return [];
}

export async function GET() {
  const data = await loadMergedTextbookChapters();
  return jsonResponse(data);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const action = String(body?.action || "");

    const stored = await readUniversalStore<StoredTextbookChapters>(
      CHAPTERS_STORE_KEY,
      CHAPTERS_FILE_NAME,
      EMPTY_CHAPTERS,
      { throwOnRedisError: true }
    );
    const nextStored: StoredTextbookChapters = {
      chaptersBySubject: { ...(stored?.chaptersBySubject || {}) },
      syncedSubjects: Array.isArray(stored?.syncedSubjects) ? [...stored.syncedSubjects] : [],
      updatedAt: new Date().toISOString(),
    };

    if (action === "ADD_CUSTOM_CHAPTER") {
      const subjectCode = String(body.subjectCode || "") as SubjectCode;
      const name = String(body.name || "").trim();
      const description = String(body.description || "").trim();
      const subj = await findSubjectServer(subjectCode);
      const optionalSubjects = await loadOptionalSubjectsServer();
      if (!subj || !name) {
        return jsonResponse({ error: "Valid subjectCode and chapter name are required." }, 400);
      }
      if (detectFixedWingContamination(`${name} ${description}`).length > 0) {
        return jsonResponse(
          { error: "Fixed-wing / aeroplane-only chapters are strictly excluded from PPL(H)." },
          400
        );
      }

      const currentList = mergeChaptersForSubject(
        subjectCode,
        subj.subTopics,
        nextStored.chaptersBySubject[subjectCode]
      );
      const newChapter: SubTopic = {
        id: slugifyChapterId(subjectCode.replace("_H", ""), name, currentList.length),
        name,
        description: description || `Helicopter study chapter: ${name}`,
      };
      nextStored.chaptersBySubject[subjectCode] = [...currentList, newChapter];
      await writeUniversalStore(CHAPTERS_STORE_KEY, CHAPTERS_FILE_NAME, nextStored);

      return jsonResponse({
        success: true,
        addedChapter: newChapter,
        chaptersBySubject: buildMergedChaptersMap(nextStored, optionalSubjects),
        syncedSubjects: nextStored.syncedSubjects,
        updatedAt: nextStored.updatedAt,
      });
    }

    if (action === "EXTRACT_FROM_TEXTBOOK") {
      const { apiKey, storeName, configured } = getGeminiConfig();
      if (!configured || !apiKey || !storeName) {
        return jsonResponse(
          { error: "GEMINI_API_KEY is not configured on the server to extract chapters from PDFs." },
          503
        );
      }

      const catalog = await loadMergedKnowledgeCatalog();
      const targetCode = String(body.subjectCode || "ALL");
      const subjectCodesToSync =
        targetCode === "ALL"
          ? catalog.indexedSubjects
          : catalog.indexedSubjects.includes(targetCode)
          ? [targetCode]
          : [];

      if (subjectCodesToSync.length === 0) {
        return jsonResponse(
          { error: `No uploaded PDF knowledge source found for ${targetCode}.` },
          400
        );
      }

      const ai = new GoogleGenAI({ apiKey });
      const extractedCounts: Record<string, number> = {};

      for (const code of subjectCodesToSync) {
        const subjectDocs = catalog.sourcesBySubject[code] || [];
        if (subjectDocs.length === 0) continue;
        const combinedTitle =
          subjectDocs.length === 1
            ? subjectDocs[0].displayName
            : `${subjectDocs[0].subjectName} (${subjectDocs.length} PDF sources: ${subjectDocs
                .map((d) => d.fileName)
                .join(", ")})`;
        const extracted = await extractChaptersFromPdf(
          ai,
          storeName,
          code as SubjectCode,
          combinedTitle
        );
        if (extracted.length > 0) {
          nextStored.chaptersBySubject[code as SubjectCode] = extracted;
          if (!nextStored.syncedSubjects.includes(code)) {
            nextStored.syncedSubjects.push(code);
          }
          extractedCounts[code] = extracted.length;
        }
      }

      await writeUniversalStore(CHAPTERS_STORE_KEY, CHAPTERS_FILE_NAME, nextStored);

      return jsonResponse({
        success: true,
        extractedCounts,
        chaptersBySubject: buildMergedChaptersMap(nextStored, catalog.optionalSubjects),
        syncedSubjects: nextStored.syncedSubjects,
        updatedAt: nextStored.updatedAt,
      });
    }

    if (action === "RESET_SUBJECT_CHAPTERS") {
      const optionalSubjects = await loadOptionalSubjectsServer();
      const rawCodes: string[] = Array.isArray(body.subjectCodes)
        ? body.subjectCodes.map((c: unknown) => String(c || "").trim()).filter(Boolean)
        : body.subjectCode
        ? [String(body.subjectCode).trim()]
        : [];

      if (rawCodes.length === 0) {
        return jsonResponse({ error: "subjectCode or subjectCodes is required." }, 400);
      }

      for (const code of rawCodes) {
        delete nextStored.chaptersBySubject[code as SubjectCode];
        nextStored.syncedSubjects = nextStored.syncedSubjects.filter((s) => s !== code);
      }

      await writeUniversalStore(CHAPTERS_STORE_KEY, CHAPTERS_FILE_NAME, nextStored);

      return jsonResponse({
        success: true,
        resetSubjects: rawCodes,
        chaptersBySubject: buildMergedChaptersMap(nextStored, optionalSubjects),
        syncedSubjects: nextStored.syncedSubjects,
        updatedAt: nextStored.updatedAt,
      });
    }

    return jsonResponse({ error: `Unknown chapters action: ${action}` }, 400);
  } catch (err: any) {
    console.error("POST /api/knowledge-base/chapters error:", err);
    return jsonResponse(
      { error: err?.message || "Failed to update textbook chapters." },
      500
    );
  }
}
