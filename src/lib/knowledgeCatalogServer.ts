import fs from "fs";
import path from "path";
import { GoogleGenAI } from "@google/genai";
import bundledCatalog from "./data/textbookCatalog.json";
import { SUBJECTS, MANDATORY_SUBJECT_CODES, isMandatorySubjectCode } from "./data/subjects";
import {
  OPTIONAL_SUBJECTS_FILE_NAME,
  OPTIONAL_SUBJECTS_STORE_KEY,
  normalizeOptionalSubject,
} from "./optionalSubjects";
import { readUniversalStore, writeUniversalStore } from "./universalStore";
import { detectSubjectCodeFromMetadata } from "./knowledgeSubjectClassifier";
import { KnowledgeSourceEntry, Subject, SubjectCode } from "@/types";

export const KNOWLEDGE_SOURCES_STORE_KEY = "knowledge_sources";
export const KNOWLEDGE_SOURCES_FILE_NAME = "knowledge_sources.json";

const DEFAULT_STORE_NAME = "fileSearchStores/rotorcraft-academy-sacaa-pp-uiwo4swnon7y";
const LIVE_STORE_CACHE_TTL_MS = 30_000;

interface LiveStoreCache {
  storeName: string;
  fetchedAt: number;
  entries: KnowledgeSourceEntry[];
}

const globalForCatalog = globalThis as typeof globalThis & {
  __rotorcraftLiveStoreCache?: LiveStoreCache | null;
};

export function invalidateLiveGeminiStoreCache(): void {
  globalForCatalog.__rotorcraftLiveStoreCache = null;
}

export interface MergedKnowledgeCatalog {
  storeDisplayName: string;
  updatedAt: string;
  totalSubjects: number; // Always 8 mandatory SACAA subjects
  indexedSubjects: string[]; // All subject codes (mandatory + optional) with >= 1 active PDF
  indexedMandatorySubjects: string[];
  missingSubjects: string[]; // Mandatory SACAA subjects missing a PDF
  textbooks: KnowledgeSourceEntry[]; // All PDFs across all subjects (multiple PDFs per subject supported)
  sourcesBySubject: Record<string, KnowledgeSourceEntry[]>;
  unassignedSources: KnowledgeSourceEntry[]; // Live store PDFs whose subjectCode is not in mandatory/optional subjects
  optionalSubjects: Subject[];
  allSubjects: Subject[];
  liveStoreSynced: boolean;
  liveStoreDocumentCount: number;
}

function getLiveStoreCredentials(): { apiKey?: string; storeName: string } {
  const apiKey =
    (
      process.env.GEMINI_API_KEY ||
      process.env.GOOGLE_API_KEY ||
      process.env.NEXT_PUBLIC_GEMINI_API_KEY ||
      ""
    ).trim() || undefined;
  const storeName = (
    process.env.GEMINI_FILE_SEARCH_STORE_NAME || DEFAULT_STORE_NAME
  ).trim();
  return { apiKey, storeName };
}

function normalizeGeminiDocState(rawState?: string): string {
  const s = String(rawState || "").toUpperCase();
  if (s.includes("FAIL")) return "FAILED";
  if (s.includes("PEND") || s.includes("INDEX") || s.includes("PROCESS")) return "INDEXING";
  return "ACTIVE";
}

/**
 * Fetches live documents directly from the Google Gemini File Search Store so
 * PDFs ingested via CLI (`scripts/ingest_sacaa_textbooks.mjs`) or added from
 * another deployment immediately pull through without needing a git push/redeploy.
 */
export async function loadLiveGeminiStoreSources(options?: {
  forceRefresh?: boolean;
}): Promise<{ entries: KnowledgeSourceEntry[]; synced: boolean }> {
  const { apiKey, storeName } = getLiveStoreCredentials();
  if (!apiKey || !storeName) {
    return { entries: [], synced: false };
  }

  const now = Date.now();
  const cached = globalForCatalog.__rotorcraftLiveStoreCache;
  if (
    !options?.forceRefresh &&
    cached &&
    cached.storeName === storeName &&
    now - cached.fetchedAt < LIVE_STORE_CACHE_TTL_MS
  ) {
    return { entries: cached.entries, synced: true };
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const docPager = await ai.fileSearchStores.documents.list({
      parent: storeName,
      config: {
        pageSize: 20,
        abortSignal: AbortSignal.timeout(8000),
      },
    });

    const entries: KnowledgeSourceEntry[] = [];
    let idx = 0;
    for await (const doc of docPager) {
      idx += 1;
      const metaList = Array.isArray((doc as any)?.customMetadata)
        ? (doc as any).customMetadata
        : [];
      const subjMeta = metaList.find((m: any) => m?.key === "subject_code")?.stringValue;
      const srcMeta = metaList.find((m: any) => m?.key === "source_file")?.stringValue;

      const rawDisplayName = String((doc as any)?.displayName || "").trim();
      const rawDocName = String((doc as any)?.name || "").trim() || null;
      const fallbackFileName =
        srcMeta ||
        rawDisplayName ||
        (rawDocName ? rawDocName.split("/").pop() : "") ||
        `document_${idx}.pdf`;

      const subjectCode = detectSubjectCodeFromMetadata({
        explicitCode: subjMeta,
        fileName: srcMeta,
        displayName: rawDisplayName,
      });

      const sizeBytes = Number((doc as any)?.sizeBytes || 0);
      const state = normalizeGeminiDocState((doc as any)?.state);
      const indexedAt =
        (doc as any)?.updateTime ||
        (doc as any)?.createTime ||
        new Date().toISOString();

      entries.push({
        id: rawDocName ? `live_${rawDocName.split("/").pop()}` : `live_${subjectCode}_${idx}`,
        subjectCode,
        subjectName: subjectCode,
        displayName: rawDisplayName || fallbackFileName,
        fileName: fallbackFileName,
        fileSizeBytes: Number.isFinite(sizeBytes) ? sizeBytes : 0,
        documentName: rawDocName,
        state,
        indexedAt,
        isOptional: !isMandatorySubjectCode(subjectCode),
        sourceOrigin: "GEMINI_LIVE",
      });
    }

    globalForCatalog.__rotorcraftLiveStoreCache = {
      storeName,
      fetchedAt: Date.now(),
      entries,
    };

    return { entries, synced: true };
  } catch (err) {
    console.warn("loadLiveGeminiStoreSources warning (falling back to cached/local catalog):", err);
    if (cached && cached.storeName === storeName) {
      return { entries: cached.entries, synced: false };
    }
    return { entries: [], synced: false };
  }
}

export async function loadOptionalSubjectsServer(): Promise<Subject[]> {
  try {
    const raw = await readUniversalStore<Subject[]>(
      OPTIONAL_SUBJECTS_STORE_KEY,
      OPTIONAL_SUBJECTS_FILE_NAME,
      []
    );
    return (Array.isArray(raw) ? raw : [])
      .map((s) => normalizeOptionalSubject(s))
      .filter((s): s is Subject => Boolean(s));
  } catch {
    return [];
  }
}

export function loadBundledTextbookEntries(): KnowledgeSourceEntry[] {
  let rawCatalog: any = bundledCatalog;
  try {
    const catalogPath = path.join(process.cwd(), "src", "lib", "data", "textbookCatalog.json");
    if (fs.existsSync(catalogPath)) {
      rawCatalog = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
    }
  } catch {
    // fallback to statically bundled JSON
  }
  const list: any[] = Array.isArray(rawCatalog?.textbooks) ? rawCatalog.textbooks : [];
  return list.map((t, idx) => ({
    id: t.id || `bundled_${t.subjectCode}_${idx + 1}`,
    subjectCode: String(t.subjectCode || ""),
    subjectName: String(t.subjectName || t.subjectCode || ""),
    displayName: String(t.displayName || t.fileName || ""),
    fileName: String(t.fileName || ""),
    fileSizeBytes: Number(t.fileSizeBytes || 0),
    documentName: t.documentName || null,
    state: t.state || "ACTIVE",
    indexedAt: t.indexedAt || rawCatalog?.updatedAt || undefined,
    isOptional: !isMandatorySubjectCode(t.subjectCode),
    sourceOrigin: "BUNDLED" as const,
  }));
}

export async function loadUploadedKnowledgeSources(): Promise<KnowledgeSourceEntry[]> {
  try {
    const raw = await readUniversalStore<KnowledgeSourceEntry[]>(
      KNOWLEDGE_SOURCES_STORE_KEY,
      KNOWLEDGE_SOURCES_FILE_NAME,
      []
    );
    return (Array.isArray(raw) ? raw : []).filter(
      (s) => Boolean(s && s.subjectCode && s.fileName)
    );
  } catch {
    return [];
  }
}

export async function saveUploadedKnowledgeSources(
  sources: KnowledgeSourceEntry[]
): Promise<void> {
  await writeUniversalStore(
    KNOWLEDGE_SOURCES_STORE_KEY,
    KNOWLEDGE_SOURCES_FILE_NAME,
    sources
  );
  invalidateLiveGeminiStoreCache();
}

/**
 * Loads the complete multi-PDF knowledge catalog across all 8 mandatory SACAA subjects,
 * any admin-created optional subjects, AND live documents in the Gemini File Search Store.
 */
export async function loadMergedKnowledgeCatalog(options?: {
  forceRefresh?: boolean;
}): Promise<MergedKnowledgeCatalog> {
  const [optionalSubjects, uploadedSources, liveResult] = await Promise.all([
    loadOptionalSubjectsServer(),
    loadUploadedKnowledgeSources(),
    loadLiveGeminiStoreSources({ forceRefresh: options?.forceRefresh }),
  ]);
  const bundledSources = loadBundledTextbookEntries();

  const allSubjects: Subject[] = [...SUBJECTS, ...optionalSubjects];
  const knownSubjectCodes = new Set<string>(allSubjects.map((s) => s.code));
  const subjectNameByCode = new Map<string, string>();
  for (const s of allSubjects) {
    subjectNameByCode.set(s.code, s.name);
  }

  // Deduplicate by documentName first, then by (subjectCode + fileName), preserving multiple PDFs per subject!
  const dedupMap = new Map<string, KnowledgeSourceEntry>();
  const fileKeyToMapKey = new Map<string, string>();

  const buildFileKey = (subjectCode: string, fileName: string) =>
    `file:${subjectCode.toUpperCase()}::${fileName.trim().toLowerCase()}`;

  const addOrMergeEntry = (entry: KnowledgeSourceEntry) => {
    const normalizedCode = detectSubjectCodeFromMetadata({
      explicitCode: entry.subjectCode,
      fileName: entry.fileName,
      displayName: entry.displayName,
    });
    const finalSubjectCode =
      entry.subjectCode && entry.subjectCode !== "GENERAL" && knownSubjectCodes.has(entry.subjectCode)
        ? entry.subjectCode
        : normalizedCode;

    const docKey = entry.documentName ? `doc:${entry.documentName}` : null;
    const fileKey = buildFileKey(finalSubjectCode, entry.fileName);

    const existingKey =
      (docKey && dedupMap.has(docKey) ? docKey : null) ||
      (fileKeyToMapKey.has(fileKey) ? fileKeyToMapKey.get(fileKey)! : null);

    if (existingKey && dedupMap.has(existingKey)) {
      const prev = dedupMap.get(existingKey)!;
      // When live Gemini metadata merges onto an existing BUNDLED or UPLOADED entry,
      // preserve friendly filename/origin while refreshing state & documentName.
      const merged: KnowledgeSourceEntry =
        entry.sourceOrigin === "GEMINI_LIVE"
          ? {
              ...prev,
              documentName: prev.documentName || entry.documentName || null,
              fileSizeBytes: prev.fileSizeBytes > 0 ? prev.fileSizeBytes : entry.fileSizeBytes,
              state: entry.state || prev.state || "ACTIVE",
              indexedAt: prev.indexedAt || entry.indexedAt,
              subjectCode: prev.subjectCode !== "GENERAL" ? prev.subjectCode : finalSubjectCode,
              subjectName:
                subjectNameByCode.get(
                  prev.subjectCode !== "GENERAL" ? prev.subjectCode : finalSubjectCode
                ) ||
                prev.subjectName ||
                finalSubjectCode,
              isOptional: !isMandatorySubjectCode(
                prev.subjectCode !== "GENERAL" ? prev.subjectCode : finalSubjectCode
              ),
            }
          : {
              ...prev,
              ...entry,
              subjectCode: finalSubjectCode,
              subjectName:
                subjectNameByCode.get(finalSubjectCode) ||
                entry.subjectName ||
                finalSubjectCode,
              isOptional: !isMandatorySubjectCode(finalSubjectCode),
            };

      const targetKey = merged.documentName ? `doc:${merged.documentName}` : existingKey;
      if (targetKey !== existingKey) {
        dedupMap.delete(existingKey);
      }
      dedupMap.set(targetKey, merged);
      fileKeyToMapKey.set(buildFileKey(merged.subjectCode, merged.fileName), targetKey);
      return;
    }

    const key = docKey || fileKey;
    const normalizedEntry: KnowledgeSourceEntry = {
      ...entry,
      subjectCode: finalSubjectCode,
      subjectName:
        subjectNameByCode.get(finalSubjectCode) || entry.subjectName || finalSubjectCode,
      isOptional: !isMandatorySubjectCode(finalSubjectCode),
    };
    dedupMap.set(key, normalizedEntry);
    fileKeyToMapKey.set(fileKey, key);
  };

  for (const b of bundledSources) addOrMergeEntry(b);
  for (const u of uploadedSources) addOrMergeEntry({ ...u, sourceOrigin: "UPLOADED" });
  for (const l of liveResult.entries) addOrMergeEntry(l);

  const textbooks = Array.from(dedupMap.values());
  const sourcesBySubject: Record<string, KnowledgeSourceEntry[]> = {};
  for (const s of allSubjects) {
    sourcesBySubject[s.code] = [];
  }
  const unassignedSources: KnowledgeSourceEntry[] = [];
  for (const t of textbooks) {
    if (!sourcesBySubject[t.subjectCode]) {
      sourcesBySubject[t.subjectCode] = [];
    }
    sourcesBySubject[t.subjectCode].push(t);
    if (!knownSubjectCodes.has(t.subjectCode)) {
      unassignedSources.push(t);
    }
  }

  const activeTextbooks = textbooks.filter((t) => t.state !== "FAILED");
  const indexedSubjects = Array.from(
    new Set(activeTextbooks.map((t) => t.subjectCode).filter((c) => c !== "GENERAL"))
  ).sort();
  const indexedMandatorySubjects = MANDATORY_SUBJECT_CODES.filter((code) =>
    indexedSubjects.includes(code)
  );
  const missingSubjects = MANDATORY_SUBJECT_CODES.filter(
    (code) => !indexedSubjects.includes(code)
  );

  const latestDate = textbooks
    .map((t) => t.indexedAt || "")
    .filter(Boolean)
    .sort()
    .pop();

  return {
    storeDisplayName:
      (bundledCatalog as any)?.storeDisplayName ||
      "Rotorcraft Academy - SACAA PPL(H) Approved Textbooks",
    updatedAt: latestDate || (bundledCatalog as any)?.updatedAt || new Date().toISOString(),
    totalSubjects: MANDATORY_SUBJECT_CODES.length,
    indexedSubjects,
    indexedMandatorySubjects,
    missingSubjects,
    textbooks,
    sourcesBySubject,
    unassignedSources,
    optionalSubjects,
    allSubjects,
    liveStoreSynced: liveResult.synced,
    liveStoreDocumentCount: liveResult.entries.length,
  };
}

export async function findSubjectServer(code?: SubjectCode | null): Promise<Subject | undefined> {
  if (!code) return undefined;
  const mandatory = SUBJECTS.find((s) => s.code === code);
  if (mandatory) return mandatory;
  const optional = await loadOptionalSubjectsServer();
  return optional.find((s) => s.code === code);
}
