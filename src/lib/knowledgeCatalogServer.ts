import fs from "fs";
import path from "path";
import bundledCatalog from "./data/textbookCatalog.json";
import { SUBJECTS, MANDATORY_SUBJECT_CODES, isMandatorySubjectCode } from "./data/subjects";
import {
  OPTIONAL_SUBJECTS_FILE_NAME,
  OPTIONAL_SUBJECTS_STORE_KEY,
  normalizeOptionalSubject,
} from "./optionalSubjects";
import { readUniversalStore, writeUniversalStore } from "./universalStore";
import { KnowledgeSourceEntry, Subject, SubjectCode } from "@/types";

export const KNOWLEDGE_SOURCES_STORE_KEY = "knowledge_sources";
export const KNOWLEDGE_SOURCES_FILE_NAME = "knowledge_sources.json";

export interface MergedKnowledgeCatalog {
  storeDisplayName: string;
  updatedAt: string;
  totalSubjects: number; // Always 8 mandatory SACAA subjects
  indexedSubjects: string[]; // All subject codes (mandatory + optional) with >= 1 PDF
  indexedMandatorySubjects: string[];
  missingSubjects: string[]; // Mandatory SACAA subjects missing a PDF
  textbooks: KnowledgeSourceEntry[]; // All PDFs across all subjects (multiple PDFs per subject supported)
  sourcesBySubject: Record<string, KnowledgeSourceEntry[]>;
  optionalSubjects: Subject[];
  allSubjects: Subject[];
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
}

/**
 * Loads the complete multi-PDF knowledge catalog across all 8 mandatory SACAA subjects
 * AND any admin-created optional subjects.
 */
export async function loadMergedKnowledgeCatalog(): Promise<MergedKnowledgeCatalog> {
  const [optionalSubjects, uploadedSources] = await Promise.all([
    loadOptionalSubjectsServer(),
    loadUploadedKnowledgeSources(),
  ]);
  const bundledSources = loadBundledTextbookEntries();

  const allSubjects: Subject[] = [...SUBJECTS, ...optionalSubjects];
  const subjectNameByCode = new Map<string, string>();
  for (const s of allSubjects) {
    subjectNameByCode.set(s.code, s.name);
  }

  // Deduplicate by documentName or (subjectCode + fileName) while preserving multiple PDFs per subject!
  const dedupMap = new Map<string, KnowledgeSourceEntry>();
  const addEntry = (entry: KnowledgeSourceEntry) => {
    const key = entry.documentName
      ? `doc:${entry.documentName}`
      : `file:${entry.subjectCode.toUpperCase()}::${entry.fileName.toLowerCase()}`;
    dedupMap.set(key, {
      ...entry,
      subjectName: subjectNameByCode.get(entry.subjectCode) || entry.subjectName || entry.subjectCode,
      isOptional: !isMandatorySubjectCode(entry.subjectCode),
    });
  };

  for (const b of bundledSources) addEntry(b);
  for (const u of uploadedSources) addEntry({ ...u, sourceOrigin: "UPLOADED" });

  const textbooks = Array.from(dedupMap.values());
  const sourcesBySubject: Record<string, KnowledgeSourceEntry[]> = {};
  for (const s of allSubjects) {
    sourcesBySubject[s.code] = [];
  }
  for (const t of textbooks) {
    if (!sourcesBySubject[t.subjectCode]) {
      sourcesBySubject[t.subjectCode] = [];
    }
    sourcesBySubject[t.subjectCode].push(t);
  }

  const indexedSubjects = Array.from(new Set(textbooks.map((t) => t.subjectCode))).sort();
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
    optionalSubjects,
    allSubjects,
  };
}

export async function findSubjectServer(code?: SubjectCode | null): Promise<Subject | undefined> {
  if (!code) return undefined;
  const mandatory = SUBJECTS.find((s) => s.code === code);
  if (mandatory) return mandatory;
  const optional = await loadOptionalSubjectsServer();
  return optional.find((s) => s.code === code);
}
