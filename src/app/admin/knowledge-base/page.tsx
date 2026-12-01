"use client";

import React, { useState, useEffect, useRef } from "react";
import { SUBJECTS } from "@/lib/data/subjects";
import { OptionalSubjectManager, normalizeOptionalSubjectCode } from "@/lib/optionalSubjects";
import bundledCatalog from "@/lib/data/textbookCatalog.json";
import { KnowledgeSourceEntry, Subject, SubjectCode, SubTopic } from "@/types";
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
  optionalSubjects?: Subject[];
  updatedAt: string | null;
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

  const loadCorpus = async () => {
    setLoading(true);
    try {
      const [corpusRes, chaptersRes] = await Promise.all([
        fetch("/api/knowledge-base", { cache: "no-store" }),
        fetch("/api/knowledge-base/chapters", { cache: "no-store" }),
      ]);
      if (corpusRes.ok) {
        const data: CloudCorpusResponse = await corpusRes.json();
        setCorpus(data);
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
    loadCorpus();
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

  const handleUploadPdfForSubject = async (subjectCode: string, file: File) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setNotice({ type: "error", text: "Only PDF (.pdf) files can be uploaded as knowledge sources." });
      return;
    }
    // Vercel Serverless Request Body limit (~4.5 MB): guide user cleanly for huge PDFs
    if (file.size > 4.2 * 1024 * 1024) {
      setNotice({
        type: "error",
        text: `"${file.name}" is ${(file.size / (1024 * 1024)).toFixed(1)} MB (over the 4 MB browser upload limit). Drop it into your textbooks folder prefixed with "${subjectCode} - " and run: node scripts/ingest_sacaa_textbooks.mjs --subject ${subjectCode}`,
      });
      return;
    }

    setUploadingSubject(subjectCode);
    setNotice(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("subjectCode", subjectCode);

      const res = await fetch("/api/knowledge-base", {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.error) {
        setNotice({
          type: "error",
          text: data.error || "Could not upload and index this PDF.",
        });
        return;
      }

      await loadCorpus();
      setNotice({
        type: "success",
        text: `Uploaded & indexed "${file.name}" into ${subjectCode}. Both the RAG Ground Tutor and Question Generator now search it alongside all other PDFs for ${subjectCode}.`,
      });
    } catch (err: any) {
      setNotice({
        type: "error",
        text: err?.message || "Upload failed. For large PDFs, use scripts/ingest_sacaa_textbooks.mjs.",
      });
    } finally {
      setUploadingSubject(null);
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
      await loadCorpus();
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
                      <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                        {(src.fileSizeBytes / (1024 * 1024)).toFixed(1)} MB •{" "}
                        {src.sourceOrigin === "UPLOADED" ? "Uploaded" : "Primary Corpus"}
                      </div>
                    </div>
                    {src.sourceOrigin === "UPLOADED" && (
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => handleDeleteUploadedSource(src)}
                        title="Remove this uploaded PDF source"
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
              No PDF knowledge sources attached yet for {subj.code}. Upload one or more PDFs below.
            </p>
          )}

          {/* Add Another PDF Button (Multi-PDF Support) */}
          <div className="flex items-center gap-2 pt-1">
            <input
              ref={(el) => {
                fileInputRefs.current[subj.code] = el;
              }}
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) {
                  handleUploadPdfForSubject(subj.code, file);
                }
              }}
            />
            <button
              type="button"
              disabled={isUploadingThis}
              onClick={() => fileInputRefs.current[subj.code]?.click()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-dashed border-cyan-400 dark:border-cyan-700 bg-white/80 dark:bg-slate-900/60 hover:bg-cyan-50 dark:hover:bg-cyan-950/40 text-cyan-800 dark:text-cyan-300 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50"
            >
              <Upload className={`w-3.5 h-3.5 ${isUploadingThis ? "animate-bounce" : ""}`} />
              <span>
                {isUploadingThis
                  ? "Uploading & Indexing PDF..."
                  : sources.length > 0
                  ? "Add Another PDF Source"
                  : "Upload PDF Source"}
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
              {corpus?.configured ? "Live File Search Store Connected" : "Store Status"}
            </span>
            <span className="font-mono text-xs font-bold text-indigo-900 bg-cyan-100 px-2 py-0.5 rounded uppercase tracking-wider">
              Multi-PDF Per Subject • Rotary Only
            </span>
            <span className="text-xs font-semibold text-cyan-700">
              {totalPdfCount} PDFs • {totalChaptersCount} Chapters Mapped
            </span>
          </div>
          <h1 className="text-2xl font-black text-indigo-950 dark:text-white tracking-tight">
            SACAA PPL(H) &amp; Optional Knowledge Library
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Attach multiple PDF knowledge sources to each of the 8 mandatory SACAA subjects, or create optional non-mandatory subjects (Practice Mode &amp; RAG Ground Tutor only — excluded from Readiness % and the SACAA Sign-Off Sheet).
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
            onClick={loadCorpus}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 text-slate-700 dark:text-slate-200 font-bold text-xs shadow-xs cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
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

      {/* CLI Instructions for Large (>4 MB) Multi-PDF Batch Uploads */}
      <div className="bg-indigo-950 text-white rounded-2xl p-6 shadow-card space-y-3">
        <div className="flex items-center gap-2 text-cyan-400 font-bold text-xs uppercase tracking-wider">
          <Terminal className="w-4 h-4" />
          <span>Uploading Large (&gt;4 MB) Multi-PDF Textbooks &amp; Supplements via CLI</span>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          PDFs up to <strong>4 MB</strong> can be uploaded directly on any subject card above. For large textbooks (10–60 MB), place one or more PDFs into{" "}
          <code className="px-1.5 py-0.5 rounded bg-indigo-900 text-cyan-300 font-mono">
            C:\Users\vande\Downloads\SAACA_Textbooks
          </code>{" "}
          prefixed with the subject code (e.g.{" "}
          <code className="px-1.5 py-0.5 rounded bg-indigo-900 text-cyan-300 font-mono">
            NAV_H - AIP Supplement.pdf
          </code>{" "}
          or{" "}
          <code className="px-1.5 py-0.5 rounded bg-indigo-900 text-cyan-300 font-mono">
            R44_POH - Flight Manual.pdf
          </code>
          ) and run{" "}
          <code className="px-1.5 py-0.5 rounded bg-indigo-900 text-cyan-300 font-mono">
            node scripts/ingest_sacaa_textbooks.mjs
          </code>{" "}
          (or{" "}
          <code className="px-1.5 py-0.5 rounded bg-indigo-900 text-cyan-300 font-mono">
            node scripts/ingest_sacaa_textbooks.mjs &quot;C:\folder&quot; --subject R44_POH
          </code>
          ). Multiple PDFs per subject are indexed side-by-side without overwriting existing ones.
        </p>
      </div>
    </div>
  );
}
