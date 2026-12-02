"use client";

import React, { useState, useEffect, useRef } from "react";
import { SUBJECTS, applyLiveIndexedSubjects } from "@/lib/data/subjects";
import { OptionalSubjectManager, normalizeOptionalSubjectCode } from "@/lib/optionalSubjects";
import { MAX_WEB_UPLOAD_BYTES, MAX_WEB_UPLOAD_MB } from "@/lib/knowledgeSubjectClassifier";
import bundledCatalog from "@/lib/data/textbookCatalog.json";
import { KnowledgeSourceEntry, Subject, SubTopic } from "@/types";
import {
  CheckCircle2,
  ShieldCheck,
  BookOpen,
  Clock,
  FileText,
  RefreshCw,
  Terminal,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  ListChecks,
  Sparkles,
  Plus,
  Upload,
  Trash2,
  Layers,
  X,
} from "lucide-react";

interface CloudCorpusResponse {
  configured: boolean;
  hasApiKey?: boolean;
  hasStoreName?: boolean;
  storeName?: string;
  engine: "GEMINI_FILE_SEARCH" | "LOCAL_FALLBACK";
  totalSubjects: number;
  indexedSubjects: string[];
  indexedMandatorySubjects?: string[];
  missingSubjects: string[];
  textbooks: KnowledgeSourceEntry[];
  sourcesBySubject?: Record<string, KnowledgeSourceEntry[]>;
  unassignedSources?: KnowledgeSourceEntry[];
  optionalSubjects?: Subject[];
  liveStoreSynced?: boolean;
  liveStoreDocumentCount?: number;
  maxUploadMb?: number;
  updatedAt: string | null;
}

interface UploadProgressState {
  subjectCode: string;
  fileName: string;
  phase: "UPLOADING" | "INDEXING";
  percent: number;
  uploadedMb: string;
  totalMb: string;
  fileIndex: number;
  fileTotal: number;
}

const INITIAL_CORPUS: CloudCorpusResponse = {
  configured: true,
  hasApiKey: true,
  hasStoreName: true,
  engine: "GEMINI_FILE_SEARCH",
  totalSubjects: bundledCatalog.totalSubjects,
  indexedSubjects: bundledCatalog.indexedSubjects,
  indexedMandatorySubjects: bundledCatalog.indexedSubjects,
  missingSubjects: bundledCatalog.missingSubjects,
  textbooks: bundledCatalog.textbooks.map((t, idx) => ({
    ...t,
    id: `bundled_${t.subjectCode}_${idx + 1}`,
    isOptional: false,
    sourceOrigin: "BUNDLED" as const,
  })),
  unassignedSources: [],
  optionalSubjects: [],
  updatedAt: bundledCatalog.updatedAt,
};

function buildInitialChaptersMap(): Record<string, SubTopic[]> {
  const map: Record<string, SubTopic[]> = {};
  for (const s of SUBJECTS) {
    map[s.code] = s.subTopics;
  }
  return map;
}

export default function AdminKnowledgeBasePage() {
  const [corpus, setCorpus] = useState<CloudCorpusResponse>(INITIAL_CORPUS);
  const [optionalSubjects, setOptionalSubjects] = useState<Subject[]>([]);
  const [chaptersBySubject, setChaptersBySubject] = useState<Record<string, SubTopic[]>>(
    buildInitialChaptersMap
  );
  const [syncedSubjects, setSyncedSubjects] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [syncingAll, setSyncingAll] = useState(false);
  const [uploadingSubject, setUploadingSubject] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<UploadProgressState | null>(null);
  const [deletingSourceId, setDeletingSourceId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [expandedChapters, setExpandedChapters] = useState<Record<string, boolean>>({});

  // Create Optional Subject Form State
  const [showCreateOptional, setShowCreateOptional] = useState(false);
  const [optName, setOptName] = useState("");
  const [optCode, setOptCode] = useState("");
  const [optCodeTouched, setOptCodeTouched] = useState(false);
  const [optDescription, setOptDescription] = useState("");
  const [optTopicsText, setOptTopicsText] = useState("");
  const [creatingOptional, setCreatingOptional] = useState(false);

  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const toggleChapters = (code: string) => {
    setExpandedChapters((prev) => ({ ...prev, [code]: !prev[code] }));
  };

  const loadCorpus = async (forceRefresh = false) => {
    setLoading(true);
    try {
      const kbUrl = forceRefresh ? "/api/knowledge-base?refresh=1" : "/api/knowledge-base";
      const [corpusRes, chaptersRes] = await Promise.all([
        fetch(kbUrl, { cache: "no-store" }),
        fetch("/api/knowledge-base/chapters", { cache: "no-store" }),
      ]);
      if (corpusRes.ok) {
        const data: CloudCorpusResponse = await corpusRes.json();
        setCorpus(data);
        if (Array.isArray(data.indexedSubjects)) {
          applyLiveIndexedSubjects(data.indexedSubjects);
        }
        if (Array.isArray(data.optionalSubjects)) {
          setOptionalSubjects(data.optionalSubjects);
        }
      }
      if (chaptersRes.ok) {
        const chData = await chaptersRes.json();
        if (chData?.chaptersBySubject) {
          setChaptersBySubject((prev) => ({ ...prev, ...chData.chaptersBySubject }));
        }
        if (Array.isArray(chData?.syncedSubjects)) {
          setSyncedSubjects(chData.syncedSubjects);
        }
      }
    } catch {
      // ignore network error
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem("rotorcraft_custom_knowledge_chunks");
      } catch {}
    }
    loadCorpus(true);
  }, []);

  const handleSyncAllChaptersFromPdfs = async (targetSubject: string = "ALL") => {
    if (syncingAll) return;
    setSyncingAll(true);
    setNotice(null);
    try {
      const res = await fetch("/api/knowledge-base/chapters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "EXTRACT_FROM_TEXTBOOK", subjectCode: targetSubject }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        setNotice({
          type: "error",
          text: data.error || "Could not extract chapters from uploaded PDFs.",
        });
        return;
      }
      if (data.chaptersBySubject) {
        setChaptersBySubject((prev) => ({ ...prev, ...data.chaptersBySubject }));
      }
      if (Array.isArray(data.syncedSubjects)) {
        setSyncedSubjects(data.syncedSubjects);
      }
      setNotice({
        type: "success",
        text:
          targetSubject === "ALL"
            ? "Synced helicopter-applicable chapters from all uploaded PDF sources across every subject."
            : `Synced chapters from all uploaded PDFs for ${targetSubject}.`,
      });
    } catch (err: any) {
      setNotice({
        type: "error",
        text: err?.message || "Network error while syncing chapters from PDFs.",
      });
    } finally {
      setSyncingAll(false);
    }
  };

  const uploadSinglePdfChunked = async (
    subjectCode: string,
    file: File,
    fileIndex: number,
    fileTotal: number
  ): Promise<{ fileName: string; state: string }> => {
    const totalMb = (file.size / (1024 * 1024)).toFixed(1);
    setUploadProgress({
      subjectCode,
      fileName: file.name,
      phase: "UPLOADING",
      percent: 0,
      uploadedMb: "0.0",
      totalMb,
      fileIndex,
      fileTotal,
    });

    // 1. Initialize Google Gemini Resumable Upload session on server
    const initRes = await fetch("/api/knowledge-base/upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "init",
        subjectCode,
        fileName: file.name,
        fileSizeBytes: file.size,
      }),
    });
    const initData = await initRes.json().catch(() => ({}));
    if (!initRes.ok || initData.error || !initData.uploadToken) {
      throw new Error(initData.error || `Failed to start upload for "${file.name}".`);
    }

    const { uploadToken, uploadMode, chunkSize, directUploadUrl } = initData as {
      uploadToken: string;
      uploadMode: "proxy" | "direct";
      chunkSize: number;
      directUploadUrl?: string;
    };

    let finalOpName: string | null = null;
    let finalDone = false;
    let finalEntryId: string | undefined;

    // 2. Upload file in chunks (<= 3 MiB each in proxy mode — always under Vercel's 4.5 MB limit!)
    const effectiveChunkSize = Math.max(256 * 1024, Number(chunkSize) || 3 * 1024 * 1024);
    let offset = 0;

    while (offset < file.size) {
      const end = Math.min(offset + effectiveChunkSize, file.size);
      const isFinal = end >= file.size;
      const chunkBlob = file.slice(offset, end);

      if (uploadMode === "direct" && directUploadUrl) {
        const directRes = await fetch(directUploadUrl, {
          method: "POST",
          headers: {
            "X-Goog-Upload-Offset": String(offset),
            "X-Goog-Upload-Command": isFinal ? "upload, finalize" : "upload",
          },
          body: chunkBlob,
        });
        if (!directRes.ok) {
          const errText = await directRes.text().catch(() => "");
          throw new Error(
            `Direct upload failed (HTTP ${directRes.status}): ${errText.slice(0, 200) || "Network error"}`
          );
        }
        if (isFinal) {
          const opJson = await directRes.json().catch(() => ({}));
          if (opJson?.error) {
            throw new Error(opJson.error?.message || "Gemini indexing error.");
          }
          finalOpName = typeof opJson?.name === "string" ? opJson.name : null;
          finalDone = Boolean(opJson?.done);
          const regRes = await fetch("/api/knowledge-base/upload", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "register_direct",
              uploadToken,
              operationName: finalOpName,
              done: finalDone,
              documentName:
                opJson?.response?.documentName || opJson?.metadata?.documentName || null,
            }),
          });
          const regData = await regRes.json().catch(() => ({}));
          if (!regRes.ok || regData.error) {
            throw new Error(regData.error || "Uploaded PDF but failed to register metadata.");
          }
          finalEntryId = regData?.entry?.id;
        }
      } else {
        const chunkRes = await fetch("/api/knowledge-base/upload", {
          method: "POST",
          headers: {
            "Content-Type": "application/octet-stream",
            "x-upload-token": uploadToken,
            "x-chunk-offset": String(offset),
            "x-is-final": isFinal ? "true" : "false",
          },
          body: chunkBlob,
        });
        const chunkData = await chunkRes.json().catch(() => ({}));
        if (!chunkRes.ok || chunkData.error) {
          throw new Error(
            chunkData.error || `Chunk upload failed at ${(offset / (1024 * 1024)).toFixed(1)} MB.`
          );
        }
        if (isFinal) {
          finalOpName = chunkData.operationName || null;
          finalDone = Boolean(chunkData.done);
          finalEntryId = chunkData?.entry?.id;
        }
      }

      offset = end;
      const pct = Math.min(100, Math.round((offset / file.size) * 100));
      setUploadProgress({
        subjectCode,
        fileName: file.name,
        phase: isFinal ? "INDEXING" : "UPLOADING",
        percent: pct,
        uploadedMb: (offset / (1024 * 1024)).toFixed(1),
        totalMb,
        fileIndex,
        fileTotal,
      });
    }

    // 3. Poll Gemini indexing operation cleanly (fast short requests, never hits serverless timeouts!)
    if (!finalDone && finalOpName) {
      const pollStart = Date.now();
      while (Date.now() - pollStart < 90_000) {
        await new Promise((r) => setTimeout(r, 2500));
        const pollRes = await fetch("/api/knowledge-base/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "poll",
            operationName: finalOpName,
            entryId: finalEntryId,
          }),
        });
        const pollData = await pollRes.json().catch(() => ({}));
        if (pollData?.error) {
          throw new Error(pollData.error);
        }
        if (pollData?.done) {
          finalDone = true;
          break;
        }
      }
    }

    return { fileName: file.name, state: finalDone ? "ACTIVE" : "INDEXING" };
  };

  const handleUploadPdfsForSubject = async (subjectCode: string, fileList: FileList | File[]) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    for (const file of files) {
      if (!file.name.toLowerCase().endsWith(".pdf")) {
        setNotice({
          type: "error",
          text: `"${file.name}" is not a PDF. Only PDF (.pdf) files can be uploaded as knowledge sources.`,
        });
        return;
      }
      if (file.size === 0) {
        setNotice({ type: "error", text: `"${file.name}" is empty (0 bytes).` });
        return;
      }
      if (file.size > MAX_WEB_UPLOAD_BYTES) {
        setNotice({
          type: "error",
          text: `"${file.name}" is ${(file.size / (1024 * 1024)).toFixed(1)} MB (over the ${MAX_WEB_UPLOAD_MB} MB web upload limit). Drop it into your textbooks folder prefixed with "${subjectCode} - " and run: node scripts/ingest_sacaa_textbooks.mjs --subject ${subjectCode}`,
        });
        return;
      }
    }

    setUploadingSubject(subjectCode);
    setNotice(null);
    const uploadedResults: Array<{ fileName: string; state: string }> = [];
    try {
      for (let i = 0; i < files.length; i++) {
        const res = await uploadSinglePdfChunked(subjectCode, files[i], i + 1, files.length);
        uploadedResults.push(res);
      }

      await loadCorpus(true);
      const stillIndexing = uploadedResults.some((r) => r.state === "INDEXING");
      const names =
        uploadedResults.length === 1
          ? `"${uploadedResults[0].fileName}"`
          : `${uploadedResults.length} PDFs (${uploadedResults.map((r) => r.fileName).join(", ")})`;
      setNotice({
        type: "success",
        text: stillIndexing
          ? `Uploaded ${names} into ${subjectCode}. Gemini File Search is finishing background indexing — click Refresh in a few seconds to confirm ACTIVE status.`
          : `Uploaded & indexed ${names} into ${subjectCode}. Both the RAG Ground Tutor and Question Generator now search it alongside all other PDFs for ${subjectCode}.`,
      });
    } catch (err: any) {
      if (uploadedResults.length > 0) {
        await loadCorpus(true);
      }
      setNotice({
        type: "error",
        text:
          err?.message ||
          `Upload failed. For PDFs larger than ${MAX_WEB_UPLOAD_MB} MB, use scripts/ingest_sacaa_textbooks.mjs.`,
      });
    } finally {
      setUploadingSubject(null);
      setUploadProgress(null);
    }
  };

  const handleDeleteUploadedSource = async (entry: KnowledgeSourceEntry) => {
    const key = entry.id || entry.documentName || entry.fileName;
    setDeletingSourceId(key);
    setNotice(null);
    try {
      const res = await fetch("/api/knowledge-base", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "delete_source",
          id: entry.id,
          documentName: entry.documentName,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.error) {
        setNotice({ type: "error", text: data.error || "Could not remove PDF source." });
        return;
      }
      await loadCorpus(true);
      setNotice({ type: "success", text: `Removed "${entry.fileName}" from ${entry.subjectCode}.` });
    } catch (err: any) {
      setNotice({ type: "error", text: err?.message || "Network error removing PDF source." });
    } finally {
      setDeletingSourceId(null);
    }
  };

  const handleCreateOptionalSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!optName.trim()) {
      setNotice({ type: "error", text: "Please enter a name for the optional subject." });
      return;
    }
    setCreatingOptional(true);
    setNotice(null);
    try {
      const code = normalizeOptionalSubjectCode(optCode || optName);
      const parsedTopics: SubTopic[] = optTopicsText
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line, idx) => ({
          id: `${code}_T${idx + 1}_${line
            .toUpperCase()
            .replace(/[^A-Z0-9]+/g, "_")
            .slice(0, 18)}`,
          name: line,
          description: `${optName.trim()} — ${line}`,
        }));

      const res = await OptionalSubjectManager.createSubject({
        code,
        name: optName.trim(),
        shortName: optName.trim().slice(0, 28),
        description: optDescription.trim(),
        subTopics: parsedTopics.length > 0 ? parsedTopics : undefined,
      });

      if (!res.ok) {
        setNotice({ type: "error", text: res.error || "Could not create optional subject." });
        return;
      }

      setOptName("");
      setOptCode("");
      setOptCodeTouched(false);
      setOptDescription("");
      setOptTopicsText("");
      setShowCreateOptional(false);
      await loadCorpus();
      setNotice({
        type: "success",
        text: `Created optional subject "${res.subject?.name}" (${res.subject?.code}). You can now upload multiple PDFs to it for Practice Mode and RAG Ground Tutor (excluded from SACAA Readiness % and Sign-Off).`,
      });
    } finally {
      setCreatingOptional(false);
    }
  };

  const handleDeleteOptionalSubject = async (subj: Subject) => {
    setNotice(null);
    const res = await OptionalSubjectManager.deleteSubject(subj.code);
    if (!res.ok) {
      setNotice({ type: "error", text: res.error || "Could not delete optional subject." });
      return;
    }
    await loadCorpus();
    setNotice({
      type: "success",
      text: `Removed optional subject "${subj.name}" (${subj.code}).`,
    });
  };

  const allPdfs = corpus?.textbooks || [];
  const getSourcesForSubject = (code: string): KnowledgeSourceEntry[] => {
    if (corpus?.sourcesBySubject && Array.isArray(corpus.sourcesBySubject[code])) {
      return corpus.sourcesBySubject[code];
    }
    return allPdfs.filter((t) => t.subjectCode === code);
  };

  const mandatoryIndexedCount = SUBJECTS.filter(
    (s) => getSourcesForSubject(s.code).length > 0
  ).length;
  const totalPdfCount = allPdfs.length;
  const totalChaptersCount = [...SUBJECTS, ...optionalSubjects].reduce(
    (acc, s) => acc + (chaptersBySubject[s.code] || s.subTopics).length,
    0
  );

  const renderSubjectCard = (subj: Subject, isOptionalCard: boolean) => {
    const sources = getSourcesForSubject(subj.code);
    const isLoaded = sources.length > 0;
    const isExpanded = Boolean(expandedChapters[subj.code]);
    const subjectChapters = chaptersBySubject[subj.code] || subj.subTopics;
    const isTocSynced = syncedSubjects.includes(subj.code);
    const isUploadingThis = uploadingSubject === subj.code;

    return (
      <div
        key={subj.code}
        className={`p-4 rounded-xl border transition-all flex flex-col justify-between space-y-3 ${
          isLoaded
            ? isOptionalCard
              ? "bg-violet-50/40 dark:bg-violet-950/20 border-violet-200 dark:border-violet-800"
              : "bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800"
            : "bg-slate-50 dark:bg-slate-800/40 border-dashed border-slate-300 dark:border-slate-700"
        }`}
      >
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded ${
                  isOptionalCard
                    ? "bg-violet-900 text-violet-200"
                    : "bg-indigo-900 text-cyan-300"
                }`}
              >
                {subj.code}
              </span>
              {isOptionalCard && (
                <span className="font-mono text-[9px] font-bold px-1.5 py-0.5 rounded bg-violet-100 dark:bg-violet-900/60 text-violet-800 dark:text-violet-200 uppercase">
                  Optional
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {isTocSynced && (
                <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-cyan-100 text-cyan-900">
                  TOC SYNCED
                </span>
              )}
              {isLoaded ? (
                <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                  <CheckCircle2 className="w-3 h-3" />
                  {sources.length} {sources.length === 1 ? "PDF" : "PDFs"}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800 uppercase">
                  <Clock className="w-3 h-3" />
                  Coming Soon
                </span>
              )}
              {isOptionalCard && (
                <button
                  type="button"
                  onClick={() => handleDeleteOptionalSubject(subj)}
                  title="Remove optional subject"
                  className="p-1 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div>
            <div className="text-sm font-bold text-slate-900 dark:text-white">
              {subj.name}
            </div>
            {isOptionalCard && subj.description && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                {subj.description}
              </p>
            )}
          </div>

          {/* Multi-PDF Source List */}
          {sources.length > 0 ? (
            <div className="space-y-1.5">
              {sources.map((src, sIdx) => {
                const srcKey = src.id || src.documentName || `${subj.code}_${sIdx}`;
                const isDeleting = deletingSourceId === srcKey;
                const originLabel =
                  src.sourceOrigin === "UPLOADED"
                    ? "Web Upload"
                    : src.sourceOrigin === "GEMINI_LIVE"
                    ? "Cloud Store (Synced)"
                    : "Primary Corpus";
                const canDelete =
                  src.sourceOrigin === "UPLOADED" || src.sourceOrigin === "GEMINI_LIVE";
                return (
                  <div
                    key={srcKey}
                    className="p-2 rounded-lg bg-white/80 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/70 flex items-center justify-between gap-2 text-[11px]"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 font-mono text-slate-700 dark:text-slate-200">
                        <FileText className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                        <span className="truncate font-semibold" title={src.fileName}>
                          {src.fileName}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono mt-0.5 flex items-center gap-1.5 flex-wrap">
                        <span>
                          {src.fileSizeBytes > 0
                            ? `${(src.fileSizeBytes / (1024 * 1024)).toFixed(1)} MB`
                            : "Cloud PDF"}{" "}
                          • {originLabel}
                        </span>
                        {src.state === "INDEXING" && (
                          <span className="px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 font-bold">
                            INDEXING
                          </span>
                        )}
                      </div>
                    </div>
                    {canDelete && (
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => handleDeleteUploadedSource(src)}
                        title="Remove this PDF source from the cloud knowledge store"
                        className="p-1 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer disabled:opacity-40"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-[11px] text-slate-500">
              No PDF knowledge sources attached yet for {subj.code}. Upload one or more PDFs below (up to {MAX_WEB_UPLOAD_MB} MB each).
            </p>
          )}

          {/* Live Chunked Upload Progress Bar */}
          {isUploadingThis && uploadProgress && uploadProgress.subjectCode === subj.code && (
            <div className="p-2.5 rounded-lg bg-cyan-50/80 dark:bg-cyan-950/40 border border-cyan-200 dark:border-cyan-800 space-y-1.5 text-[10px]">
              <div className="flex items-center justify-between gap-2 font-mono font-bold text-cyan-900 dark:text-cyan-200">
                <span className="truncate" title={uploadProgress.fileName}>
                  {uploadProgress.fileTotal > 1
                    ? `[${uploadProgress.fileIndex}/${uploadProgress.fileTotal}] `
                    : ""}
                  {uploadProgress.fileName}
                </span>
                <span className="flex-shrink-0">
                  {uploadProgress.phase === "INDEXING"
                    ? "Indexing..."
                    : `${uploadProgress.percent}%`}
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-cyan-200/70 dark:bg-cyan-900 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    uploadProgress.phase === "INDEXING"
                      ? "bg-emerald-500 animate-pulse w-full"
                      : "bg-cyan-600"
                  }`}
                  style={
                    uploadProgress.phase === "INDEXING"
                      ? undefined
                      : { width: `${Math.max(4, uploadProgress.percent)}%` }
                  }
                />
              </div>
              <div className="text-cyan-800/80 dark:text-cyan-300/80 font-mono">
                {uploadProgress.phase === "INDEXING"
                  ? "Uploaded to Gemini — extracting & indexing textbook passages..."
                  : `Uploading ${uploadProgress.uploadedMb} / ${uploadProgress.totalMb} MB...`}
              </div>
            </div>
          )}

          {/* Add Another PDF Button (Multi-PDF Support up to 40 MB) */}
          <div className="flex items-center gap-2 pt-1">
            <input
              ref={(el) => {
                fileInputRefs.current[subj.code] = el;
              }}
              type="file"
              accept="application/pdf,.pdf"
              multiple
              className="hidden"
              onChange={(e) => {
                const selectedFiles = e.target.files ? Array.from(e.target.files) : [];
                e.target.value = "";
                if (selectedFiles.length > 0) {
                  handleUploadPdfsForSubject(subj.code, selectedFiles);
                }
              }}
            />
            <button
              type="button"
              disabled={Boolean(uploadingSubject)}
              onClick={() => fileInputRefs.current[subj.code]?.click()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-dashed border-cyan-400 dark:border-cyan-700 bg-white/80 dark:bg-slate-900/60 hover:bg-cyan-50 dark:hover:bg-cyan-950/40 text-cyan-800 dark:text-cyan-300 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50"
            >
              <Upload className={`w-3.5 h-3.5 ${isUploadingThis ? "animate-bounce" : ""}`} />
              <span>
                {isUploadingThis
                  ? uploadProgress?.phase === "INDEXING"
                    ? "Indexing PDF..."
                    : `Uploading (${uploadProgress?.percent ?? 0}%)...`
                  : sources.length > 0
                  ? `Add PDF Source (Max ${MAX_WEB_UPLOAD_MB} MB)`
                  : `Upload PDF Source (Max ${MAX_WEB_UPLOAD_MB} MB)`}
              </span>
            </button>
            {isLoaded && (
              <button
                type="button"
                disabled={syncingAll}
                onClick={() => handleSyncAllChaptersFromPdfs(subj.code)}
                title={`Sync chapters from all ${sources.length} PDF(s) for ${subj.code}`}
                className="px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 text-slate-600 dark:text-slate-300 text-[11px] font-bold cursor-pointer disabled:opacity-40"
              >
                <Sparkles className="w-3.5 h-3.5 text-cyan-600" />
              </button>
            )}
          </div>

          {/* Full Chapter Coverage Drawer */}
          <div className="pt-2 border-t border-slate-200/80 dark:border-slate-700/70">
            <button
              type="button"
              onClick={() => toggleChapters(subj.code)}
              className="w-full flex items-center justify-between text-[11px] font-bold text-indigo-900 dark:text-cyan-300 hover:underline cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <ListChecks className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                <span>All {subjectChapters.length} Chapters / Topics</span>
              </span>
              {isExpanded ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>

            {isExpanded && (
              <ul className="mt-2 space-y-1.5 max-h-56 overflow-y-auto pr-1 text-[11px] text-slate-700 dark:text-slate-300">
                {subjectChapters.map((ch) => (
                  <li
                    key={ch.id}
                    className="p-2 rounded-lg bg-white/80 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-700/70"
                  >
                    <div className="font-bold text-slate-900 dark:text-white leading-snug">
                      {ch.name}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                      {ch.description}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Top Banner */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-6 shadow-card flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="font-mono text-xs font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded uppercase tracking-wider">
              {corpus?.configured
                ? corpus?.liveStoreSynced
                  ? "Live Cloud Store Synced"
                  : "Live File Search Store Connected"
                : "Store Status"}
            </span>
            <span className="font-mono text-xs font-bold text-indigo-900 bg-cyan-100 px-2 py-0.5 rounded uppercase tracking-wider">
              Multi-PDF • Up to {MAX_WEB_UPLOAD_MB} MB Web Upload
            </span>
            <span className="text-xs font-semibold text-cyan-700">
              {totalPdfCount} PDFs • {totalChaptersCount} Chapters Mapped
            </span>
          </div>
          <h1 className="text-2xl font-black text-indigo-950 dark:text-white tracking-tight">
            SACAA PPL(H) &amp; Optional Knowledge Library
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Attach multiple PDF knowledge sources (up to {MAX_WEB_UPLOAD_MB} MB each directly from your browser) to each of the 8 mandatory SACAA subjects, or create optional non-mandatory subjects (Practice Mode &amp; RAG Ground Tutor only — excluded from Readiness % and the SACAA Sign-Off Sheet).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 font-mono text-xs bg-emerald-50 dark:bg-emerald-950/60 px-3.5 py-2 rounded-xl border border-emerald-200 dark:border-emerald-800">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span className="font-bold text-emerald-900 dark:text-emerald-300">
              {mandatoryIndexedCount} / 8 SACAA Active ({totalPdfCount} PDFs)
            </span>
          </div>

          <button
            type="button"
            onClick={() => handleSyncAllChaptersFromPdfs("ALL")}
            disabled={syncingAll}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-cyan-300 dark:border-cyan-700 bg-cyan-50 dark:bg-cyan-950/50 hover:bg-cyan-100 text-cyan-900 dark:text-cyan-300 font-bold text-xs shadow-xs cursor-pointer disabled:opacity-50"
          >
            <Sparkles className={`w-3.5 h-3.5 ${syncingAll ? "animate-spin" : ""}`} />
            <span>{syncingAll ? "Syncing Chapters..." : "Sync All Chapters from PDFs"}</span>
          </button>

          <button
            type="button"
            onClick={() => loadCorpus(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 text-slate-700 dark:text-slate-200 font-bold text-xs shadow-xs cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh Store</span>
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-semibold flex items-center justify-between gap-2.5 ${
            notice.type === "success"
              ? "bg-emerald-50 border-emerald-300 text-emerald-900"
              : "bg-red-50 border-red-300 text-red-900"
          }`}
        >
          <div className="flex items-center gap-2.5">
            {notice.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0" />
            )}
            <span>{notice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="p-0.5 opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Missing GEMINI_API_KEY Diagnostic Banner */}
      {corpus && corpus.configured === false && (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-200 text-xs flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-bold">Server API Key Not Detected on This Deployment</div>
            <p className="leading-relaxed">
              Add <code className="px-1 py-0.5 rounded bg-amber-200/70 font-mono">GEMINI_API_KEY</code> under Vercel Project Settings → Environment Variables (Production) and redeploy.
            </p>
          </div>
        </div>
      )}

      {/* Section 1: 8 Mandatory SACAA PPL(H) Subjects (Multi-PDF Per Subject) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-6 shadow-card space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-indigo-950 dark:text-white flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-cyan-600" />
              <span>8 Mandatory SACAA PPL(H) Subjects — Multiple PDFs Supported</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              These 8 subjects power Practice Mode, Timed SACAA Mock Exams, Readiness %, and the Official SACAA Sign-Off Clearance Sheet. Attach multiple PDFs per subject (textbooks, supplements, AICs, charts).
            </p>
          </div>
          {corpus?.updatedAt && (
            <span className="font-mono text-[11px] text-slate-400">
              Last synced: {new Date(corpus.updatedAt).toLocaleString("en-ZA")}
            </span>
          )}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
          {SUBJECTS.map((subj) => renderSubjectCard(subj, false))}
        </div>
      </div>

      {/* Section 2: Additional / Optional Knowledge Subjects (Non-Mandatory) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-violet-200 dark:border-violet-900/60 p-6 shadow-card space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-violet-100 dark:bg-violet-950/70 text-violet-800 dark:text-violet-300 uppercase">
                Non-Mandatory • Practice &amp; RAG Tutor Only
              </span>
              <span className="text-[11px] font-semibold text-slate-500">
                Excluded from Timed Mock Exams, Readiness % &amp; SACAA Sign-Off Sheet
              </span>
            </div>
            <h2 className="text-base font-bold text-indigo-950 dark:text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-violet-600" />
              <span>Additional / Optional Subject Knowledge ({optionalSubjects.length})</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Create optional subjects (e.g., Robinson R44 POH, Mountain Flying, Night Rating, Sling Loads) and upload multiple PDFs to each. Students can study them in Practice Mode and ask the RAG Ground Tutor without impacting SACAA exam readiness or sign-off.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowCreateOptional((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-700 hover:bg-violet-800 text-white font-bold text-xs shadow-xs cursor-pointer flex-shrink-0"
          >
            {showCreateOptional ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            <span>{showCreateOptional ? "Cancel" : "Add Optional Subject"}</span>
          </button>
        </div>

        {/* Inline Create Optional Subject Form */}
        {showCreateOptional && (
          <form
            onSubmit={handleCreateOptionalSubject}
            className="p-4 rounded-xl bg-violet-50/60 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-800 space-y-3"
          >
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Optional Subject Name *
                </label>
                <input
                  type="text"
                  required
                  value={optName}
                  onChange={(e) => {
                    setOptName(e.target.value);
                    if (!optCodeTouched) {
                      setOptCode(normalizeOptionalSubjectCode(e.target.value));
                    }
                  }}
                  placeholder="e.g. Robinson R44 POH & Systems"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Subject Code *
                </label>
                <input
                  type="text"
                  required
                  value={optCode}
                  onChange={(e) => {
                    setOptCodeTouched(true);
                    setOptCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, ""));
                  }}
                  placeholder="e.g. R44_POH"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                Description
              </label>
              <input
                type="text"
                value={optDescription}
                onChange={(e) => setOptDescription(e.target.value)}
                placeholder="Brief summary of what this optional reference covers for helicopter students..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                Initial Chapters / Topics (Optional — 1 per line; or sync automatically after uploading PDFs)
              </label>
              <textarea
                rows={3}
                value={optTopicsText}
                onChange={(e) => setOptTopicsText(e.target.value)}
                placeholder={"Chapter 1: Limitations & Vne\nChapter 2: Emergency Procedures\nChapter 3: Weight, Balance & Performance"}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreateOptional(false)}
                className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creatingOptional}
                className="px-4 py-2 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {creatingOptional ? "Creating..." : "Create Optional Subject"}
              </button>
            </div>
          </form>
        )}

        {optionalSubjects.length === 0 ? (
          <div className="p-8 rounded-xl border border-dashed border-violet-200 dark:border-violet-800 bg-violet-50/30 dark:bg-violet-950/10 text-center space-y-2">
            <Layers className="w-8 h-8 text-violet-400 mx-auto" />
            <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
              No Optional Subjects Created Yet
            </div>
            <p className="text-[11px] text-slate-500 max-w-md mx-auto">
              Click <strong>Add Optional Subject</strong> above to add non-mandatory study topics (such as R44/R22 Type POHs, Mountain Flying, or Bush Operations). Each optional subject supports multiple PDFs and never counts toward SACAA Readiness % or Sign-Off.
            </p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
            {optionalSubjects.map((subj) => renderSubjectCard(subj, true))}
          </div>
        )}
      </div>

      {/* Section 3: Unassigned / Other Cloud Store Sources (only shown if any live store doc has an unrecognized code) */}
      {Array.isArray(corpus?.unassignedSources) && corpus.unassignedSources.length > 0 && (
        <div className="bg-amber-50/70 dark:bg-amber-950/20 rounded-2xl border border-amber-300 dark:border-amber-800 p-6 shadow-card space-y-3">
          <div className="flex items-center gap-2 text-amber-900 dark:text-amber-300 font-bold text-sm">
            <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
            <span>
              Unassigned Cloud Store PDFs ({corpus.unassignedSources.length})
            </span>
          </div>
          <p className="text-xs text-amber-900/80 dark:text-amber-200/80">
            These PDFs exist in your Gemini File Search Store under a subject code that does not match one of the 8 mandatory SACAA subjects or an existing optional subject. Create an optional subject with the matching code above, or remove and re-upload under the target subject card.
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {corpus.unassignedSources.map((src, idx) => {
              const srcKey = src.id || src.documentName || `unassigned_${idx}`;
              const isDeleting = deletingSourceId === srcKey;
              return (
                <div
                  key={srcKey}
                  className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-900">
                        {src.subjectCode}
                      </span>
                      <span className="truncate font-semibold text-slate-800 dark:text-slate-100" title={src.fileName}>
                        {src.fileName}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                      {src.fileSizeBytes > 0
                        ? `${(src.fileSizeBytes / (1024 * 1024)).toFixed(1)} MB`
                        : "Cloud PDF"}{" "}
                      • Cloud Store
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={() => handleDeleteUploadedSource(src)}
                    title="Remove this PDF from the cloud store"
                    className="p-1 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer disabled:opacity-40"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* CLI Instructions for Very Large (>40 MB) or Bulk Folder Ingestion */}
      <div className="bg-indigo-950 text-white rounded-2xl p-6 shadow-card space-y-3">
        <div className="flex items-center gap-2 text-cyan-400 font-bold text-xs uppercase tracking-wider">
          <Terminal className="w-4 h-4" />
          <span>Uploading Very Large (&gt;{MAX_WEB_UPLOAD_MB} MB) PDFs or Syncing Local Textbook Folder via CLI</span>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          PDFs up to <strong>{MAX_WEB_UPLOAD_MB} MB</strong> can be uploaded directly on any subject card above (multi-file chunked upload supported). For files larger than <strong>{MAX_WEB_UPLOAD_MB} MB</strong> or bulk local folder ingestion, place your PDFs into{" "}
          <code className="px-1.5 py-0.5 rounded bg-indigo-900 text-cyan-300 font-mono">
            C:\Users\vande\Downloads\SAACA_Textbooks
          </code>{" "}
          (or a subject subfolder / prefixed with the subject code, e.g.{" "}
          <code className="px-1.5 py-0.5 rounded bg-indigo-900 text-cyan-300 font-mono">
            NAV_H - AIP Supplement.pdf
          </code>{" "}
          or{" "}
          <code className="px-1.5 py-0.5 rounded bg-indigo-900 text-cyan-300 font-mono">
            R44_POH - Flight Manual.pdf
          </code>
          ), run{" "}
          <code className="px-1.5 py-0.5 rounded bg-indigo-900 text-cyan-300 font-mono">
            node scripts/ingest_sacaa_textbooks.mjs
          </code>{" "}
          (or{" "}
          <code className="px-1.5 py-0.5 rounded bg-indigo-900 text-cyan-300 font-mono">
            node scripts/ingest_sacaa_textbooks.mjs &quot;C:\folder&quot; --subject R44_POH
          </code>
          ), and then click <strong>Refresh Store</strong> above to pull the newly indexed cloud sources into the live portal immediately.
        </p>
      </div>
    </div>
  );
}
