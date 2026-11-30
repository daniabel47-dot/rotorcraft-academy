"use client";

import React, { useState, useEffect } from "react";
import { SUBJECTS } from "@/lib/data/subjects";
import bundledCatalog from "@/lib/data/textbookCatalog.json";
import { SubjectCode, SubTopic } from "@/types";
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
} from "lucide-react";

interface IndexedTextbook {
  subjectCode: string;
  subjectName: string;
  displayName: string;
  fileName: string;
  fileSizeBytes: number;
  documentName?: string | null;
  state?: string;
  indexedAt?: string;
}

interface CloudCorpusResponse {
  configured: boolean;
  hasApiKey?: boolean;
  hasStoreName?: boolean;
  storeName?: string;
  engine: "GEMINI_FILE_SEARCH" | "LOCAL_FALLBACK";
  totalSubjects: number;
  indexedSubjects: string[];
  missingSubjects: string[];
  textbooks: IndexedTextbook[];
  updatedAt: string | null;
}

const INITIAL_CORPUS: CloudCorpusResponse = {
  configured: true,
  hasApiKey: true,
  hasStoreName: true,
  engine: "GEMINI_FILE_SEARCH",
  totalSubjects: bundledCatalog.totalSubjects,
  indexedSubjects: bundledCatalog.indexedSubjects,
  missingSubjects: bundledCatalog.missingSubjects,
  textbooks: bundledCatalog.textbooks,
  updatedAt: bundledCatalog.updatedAt,
};

function buildInitialChaptersMap(): Record<SubjectCode, SubTopic[]> {
  const map = {} as Record<SubjectCode, SubTopic[]>;
  for (const s of SUBJECTS) {
    map[s.code] = s.subTopics;
  }
  return map;
}

export default function AdminKnowledgeBasePage() {
  const [corpus, setCorpus] = useState<CloudCorpusResponse>(INITIAL_CORPUS);
  const [chaptersBySubject, setChaptersBySubject] = useState<Record<SubjectCode, SubTopic[]>>(
    buildInitialChaptersMap
  );
  const [syncedSubjects, setSyncedSubjects] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [syncingAll, setSyncingAll] = useState(false);
  const [syncNotice, setSyncNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [expandedChapters, setExpandedChapters] = useState<Record<string, boolean>>({});

  const toggleChapters = (code: string) => {
    setExpandedChapters((prev) => ({ ...prev, [code]: !prev[code] }));
  };

  const loadCorpus = async () => {
    setLoading(true);
    try {
      const [corpusRes, chaptersRes] = await Promise.all([
        fetch("/api/knowledge-base"),
        fetch("/api/knowledge-base/chapters", { cache: "no-store" }),
      ]);
      if (corpusRes.ok) {
        const data: CloudCorpusResponse = await corpusRes.json();
        setCorpus(data);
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

  const handleSyncAllChaptersFromPdfs = async () => {
    if (syncingAll) return;
    setSyncingAll(true);
    setSyncNotice(null);
    try {
      const res = await fetch("/api/knowledge-base/chapters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "EXTRACT_FROM_TEXTBOOK", subjectCode: "ALL" }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        setSyncNotice({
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
      setSyncNotice({
        type: "success",
        text: "Synced all helicopter-applicable textbook chapters from your uploaded PDFs and saved them permanently for the Question Generator.",
      });
    } catch (err: any) {
      setSyncNotice({
        type: "error",
        text: err?.message || "Network error while syncing chapters from PDFs.",
      });
    } finally {
      setSyncingAll(false);
    }
  };

  useEffect(() => {
    // Purge any legacy demo chunks from browser localStorage
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem("rotorcraft_custom_knowledge_chunks");
      } catch {}
    }
    loadCorpus();
  }, []);

  const indexedSet = new Set(corpus?.indexedSubjects || []);
  const indexedCount = corpus?.textbooks?.length ?? 0;
  const totalSubjects = corpus?.totalSubjects ?? 8;
  const totalChaptersCount = SUBJECTS.reduce(
    (acc, s) => acc + (chaptersBySubject[s.code] || s.subTopics).length,
    0
  );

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
              Helicopter PPL(H) Only • Fixed-Wing Excluded
            </span>
            <span className="text-xs font-semibold text-cyan-700">
              {totalChaptersCount} Textbook Chapters Mapped
            </span>
          </div>
          <h1 className="text-2xl font-black text-indigo-950 dark:text-white tracking-tight">
            SACAA PPL(H) Approved Textbook Library
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Both the RAG Ground Tutor and Question Generator search all chapters below strictly for helicopters and automatically exclude any textbook sections explicitly marked as fixed-wing aeroplane only.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 font-mono text-xs bg-emerald-50 dark:bg-emerald-950/60 px-3.5 py-2 rounded-xl border border-emerald-200 dark:border-emerald-800">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span className="font-bold text-emerald-900 dark:text-emerald-300">
              {indexedCount} of {totalSubjects} Textbooks Active
            </span>
          </div>

          <button
            type="button"
            onClick={handleSyncAllChaptersFromPdfs}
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

      {syncNotice && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-semibold flex items-center gap-2.5 ${
            syncNotice.type === "success"
              ? "bg-emerald-50 border-emerald-300 text-emerald-900"
              : "bg-red-50 border-red-300 text-red-900"
          }`}
        >
          {syncNotice.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0" />
          )}
          <span>{syncNotice.text}</span>
        </div>
      )}

      {/* Missing GEMINI_API_KEY Diagnostic Banner on Server */}
      {corpus && corpus.configured === false && (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-200 text-xs flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-bold">
              Server API Key Not Detected on This Deployment
            </div>
            <p className="leading-relaxed">
              Your {indexedCount} SACAA textbooks are already indexed in the cloud File Search Store, but this server environment is missing{" "}
              <code className="px-1 py-0.5 rounded bg-amber-200/70 font-mono">GEMINI_API_KEY</code>. Add{" "}
              <code className="px-1 py-0.5 rounded bg-amber-200/70 font-mono">GEMINI_API_KEY</code> under Vercel Project Settings → Environment Variables (Production) and redeploy.
            </p>
          </div>
        </div>
      )}

      {/* Uploaded & Indexed Textbooks Grid */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-6 shadow-card space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-indigo-950 dark:text-white flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-cyan-600" />
              <span>Indexed SACAA PPL(H) Textbooks ({indexedCount}) &amp; All Extracted Chapters ({totalChaptersCount})</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Verified PDF textbooks actively powering inline citations in the RAG Ground Tutor and helicopter-only Question Generator.
            </p>
          </div>
          {corpus?.updatedAt && (
            <span className="font-mono text-[11px] text-slate-400">
              Last synced: {new Date(corpus.updatedAt).toLocaleString("en-ZA")}
            </span>
          )}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
          {SUBJECTS.map((subj) => {
            const book = corpus?.textbooks?.find((t) => t.subjectCode === subj.code);
            const isLoaded = indexedSet.has(subj.code) && Boolean(book);
            const isExpanded = Boolean(expandedChapters[subj.code]);
            const subjectChapters = chaptersBySubject[subj.code] || subj.subTopics;
            const isTocSynced = syncedSubjects.includes(subj.code);

            return (
              <div
                key={subj.code}
                className={`p-4 rounded-xl border transition-all flex flex-col justify-between space-y-3 ${
                  isLoaded
                    ? "bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800"
                    : "bg-slate-50 dark:bg-slate-800/40 border-dashed border-slate-300 dark:border-slate-700"
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-900 text-cyan-300">
                      {subj.code}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {isTocSynced && (
                        <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-cyan-100 text-cyan-900">
                          TOC SYNCED
                        </span>
                      )}
                      {isLoaded ? (
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                          <CheckCircle2 className="w-3 h-3" />
                          ACTIVE
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                          <Clock className="w-3 h-3" />
                          PENDING UPLOAD
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    {subj.name}
                  </div>

                  {book ? (
                    <div className="space-y-1 text-[11px] text-slate-600 dark:text-slate-300 font-mono">
                      <div className="flex items-center gap-1.5 truncate">
                        <FileText className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                        <span className="truncate">{book.fileName}</span>
                      </div>
                      <div className="text-[10px] text-slate-500">
                        Size: {(book.fileSizeBytes / (1024 * 1024)).toFixed(1)} MB • Tagged subject_code={book.subjectCode}
                      </div>
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-500">
                      No PDF textbook uploaded yet for {subj.code}. Add the PDF to your textbooks folder and re-run the ingestion script.
                    </p>
                  )}

                  {/* Full Chapter Coverage Drawer */}
                  <div className="pt-2 border-t border-slate-200/80 dark:border-slate-700/70">
                    <button
                      type="button"
                      onClick={() => toggleChapters(subj.code)}
                      className="w-full flex items-center justify-between text-[11px] font-bold text-indigo-900 dark:text-cyan-300 hover:underline cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <ListChecks className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                        <span>All {subjectChapters.length} Chapters / Parts</span>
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
          })}
        </div>
      </div>

      {/* Instructions for Adding Remaining Textbooks */}
      {corpus && corpus.missingSubjects.length > 0 && (
        <div className="bg-indigo-950 text-white rounded-2xl p-6 shadow-card space-y-3">
          <div className="flex items-center gap-2 text-cyan-400 font-bold text-xs uppercase tracking-wider">
            <Terminal className="w-4 h-4" />
            <span>Adding Remaining Subject Textbooks ({corpus.missingSubjects.join(", ")})</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            When your remaining SACAA-approved PDF textbooks are ready, drop them into{" "}
            <code className="px-1.5 py-0.5 rounded bg-indigo-900 text-cyan-300 font-mono">
              C:\Users\vande\Downloads\SAACA_Textbooks
            </code>{" "}
            prefixed with their subject code (e.g.{" "}
            <code className="px-1.5 py-0.5 rounded bg-indigo-900 text-cyan-300 font-mono">
              POF_H - Principles of Flight.pdf
            </code>{" "}
            and{" "}
            <code className="px-1.5 py-0.5 rounded bg-indigo-900 text-cyan-300 font-mono">
              COM_H - Communications.pdf
            </code>
            ) and run{" "}
            <code className="px-1.5 py-0.5 rounded bg-indigo-900 text-cyan-300 font-mono">
              node scripts/ingest_sacaa_textbooks.mjs
            </code>
            . Existing textbooks are automatically skipped.
          </p>
        </div>
      )}
    </div>
  );
}
