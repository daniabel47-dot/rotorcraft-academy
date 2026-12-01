import { SUBJECTS } from "@/lib/data/subjects";
import { loadOptionalSubjectsServer } from "@/lib/knowledgeCatalogServer";
import { detectFixedWingContamination } from "@/lib/rotaryWingGuard";
import { readUniversalStore } from "@/lib/universalStore";
import { Subject, SubjectCode, SubTopic } from "@/types";

export const CHAPTERS_STORE_KEY = "textbook_chapters";
export const CHAPTERS_FILE_NAME = "textbook_chapters.json";

export interface StoredTextbookChapters {
  chaptersBySubject: Partial<Record<SubjectCode, SubTopic[]>>;
  syncedSubjects: string[];
  updatedAt: string;
}

export const EMPTY_CHAPTERS: StoredTextbookChapters = {
  chaptersBySubject: {},
  syncedSubjects: [],
  updatedAt: "",
};

export function slugifyChapterId(prefix: string, name: string, index: number): string {
  const chMatch = name.match(/(?:chapter|part|section|module)\s*(\d+)/i);
  const numPart = chMatch ? `CH${chMatch[1]}` : `CH${index + 1}`;
  const slug = name
    .replace(/^(?:chapter|part|section|module)\s*\d+\s*[:.\-—]?\s*/i, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 28);
  return `${prefix}_${numPart}_${slug || "TOPIC"}`;
}

export function extractChapterNumber(name: string): number | null {
  const m = name.match(/(?:chapter|part|section|module)\s*(\d+)/i);
  if (m) return parseInt(m[1], 10);
  const lead = name.trim().match(/^(\d+)\s*[.:)\-—]/);
  if (lead) return parseInt(lead[1], 10);
  return null;
}

export function mergeChaptersForSubject(
  subjectCode: SubjectCode,
  baseline: SubTopic[],
  extracted?: SubTopic[]
): SubTopic[] {
  if (!Array.isArray(extracted) || extracted.length === 0) {
    return baseline;
  }

  // Keep extracted chapters in textbook order while preserving baseline IDs when chapter numbers match
  const baselineByNum = new Map<number, SubTopic>();
  const baselineById = new Map<string, SubTopic>();
  for (const b of baseline) {
    baselineById.set(b.id, b);
    const num = extractChapterNumber(b.name);
    if (num !== null && !baselineByNum.has(num)) {
      baselineByNum.set(num, b);
    }
  }

  const result: SubTopic[] = [];
  const usedIds = new Set<string>();
  const usedNums = new Set<number>();

  for (let i = 0; i < extracted.length; i++) {
    const ext = extracted[i];
    if (!ext || !ext.name?.trim()) continue;
    const cleanName = ext.name.trim();
    const cleanDesc = (ext.description || "").trim();
    if (detectFixedWingContamination(`${cleanName} ${cleanDesc}`).length > 0) {
      continue;
    }

    const num = extractChapterNumber(cleanName);
    const matchedBaseline =
      (ext.id && baselineById.get(ext.id)) ||
      (num !== null ? baselineByNum.get(num) : undefined);

    const id =
      matchedBaseline && !usedIds.has(matchedBaseline.id)
        ? matchedBaseline.id
        : ext.id && !usedIds.has(ext.id)
        ? ext.id
        : slugifyChapterId(subjectCode.replace("_H", ""), cleanName, i);

    if (usedIds.has(id)) continue;
    usedIds.add(id);
    if (num !== null) usedNums.add(num);

    result.push({
      id,
      name: cleanName,
      description:
        cleanDesc ||
        matchedBaseline?.description ||
        `SACAA PPL(H) textbook chapter: ${cleanName}`,
    });
  }

  // Append any baseline chapters not already covered by chapter number or ID
  for (const b of baseline) {
    const bNum = extractChapterNumber(b.name);
    if (usedIds.has(b.id) || (bNum !== null && usedNums.has(bNum))) continue;
    result.push(b);
  }

  // Sort numerically by chapter/part number when present so ordering matches textbook TOC
  result.sort((a, b) => {
    const na = extractChapterNumber(a.name);
    const nb = extractChapterNumber(b.name);
    if (na !== null && nb !== null && na !== nb) return na - nb;
    return 0;
  });

  return result;
}

export function buildMergedChaptersMap(
  stored: StoredTextbookChapters,
  optionalSubjects: Subject[] = []
): Record<SubjectCode, SubTopic[]> {
  const out = {} as Record<SubjectCode, SubTopic[]>;
  const allSubjects = [...SUBJECTS, ...optionalSubjects];
  for (const subj of allSubjects) {
    out[subj.code] = mergeChaptersForSubject(
      subj.code,
      subj.subTopics,
      stored.chaptersBySubject?.[subj.code]
    );
  }
  return out;
}

export async function loadMergedTextbookChapters(): Promise<{
  chaptersBySubject: Record<SubjectCode, SubTopic[]>;
  syncedSubjects: string[];
  updatedAt: string | null;
}> {
  const optionalSubjects = await loadOptionalSubjectsServer();
  try {
    const stored = await readUniversalStore<StoredTextbookChapters>(
      CHAPTERS_STORE_KEY,
      CHAPTERS_FILE_NAME,
      EMPTY_CHAPTERS
    );
    return {
      chaptersBySubject: buildMergedChaptersMap(stored || EMPTY_CHAPTERS, optionalSubjects),
      syncedSubjects: Array.isArray(stored?.syncedSubjects) ? stored.syncedSubjects : [],
      updatedAt: stored?.updatedAt || null,
    };
  } catch (err) {
    console.error("[textbookChapters] Fallback to baseline chapters:", err);
    return {
      chaptersBySubject: buildMergedChaptersMap(EMPTY_CHAPTERS, optionalSubjects),
      syncedSubjects: [],
      updatedAt: null,
    };
  }
}
