"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Send,
  Sparkles,
  BookOpen,
  AlertCircle,
  ShieldCheck,
  Ban,
  Filter,
  RotateCcw,
  CheckCircle2,
  Clock,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { KnowledgeBaseManager } from "@/lib/ragKnowledgeStore";
import { ProfileManager } from "@/lib/profileManager";
import { TelemetryManager } from "@/lib/telemetry";
import { SUBJECTS, isMandatorySubjectCode } from "@/lib/data/subjects";
import bundledCatalog from "@/lib/data/textbookCatalog.json";
import {
  AiTutorQueryResponse,
  GroundedSourceCitation,
  GroundingSupportSpan,
  Subject,
  SubjectCode,
  TutorChatTurn,
} from "@/types";
import { GroundedResponseView } from "@/components/tutor/GroundedResponseView";

interface Message {
  id: string;
  sender: "user" | "tutor";
  text: string;
  citations?: string[];
  sourceCitations?: GroundedSourceCitation[];
  groundingSupports?: GroundingSupportSpan[];
  refusal?: boolean;
  subjectFilter?: SubjectCode | "ALL";
}

interface KnowledgeStatus {
  configured: boolean;
  engine: "GEMINI_FILE_SEARCH" | "LOCAL_FALLBACK";
  totalSubjects: number;
  indexedSubjects: string[];
  indexedMandatorySubjects?: string[];
  missingSubjects: string[];
  optionalSubjects?: Subject[];
  textbooks: {
    subjectCode: string;
    subjectName: string;
    displayName: string;
    fileName: string;
    fileSizeBytes: number;
  }[];
}

const STARTER_QUESTIONS: { label: string; subject: SubjectCode | "ALL"; prompt: string }[] = [
  {
    label: "SACAA PPL(H) Medical & Licensing",
    subject: "ALW_H",
    prompt: "What are the SACAA medical and licensing validity requirements for a PPL(H) pilot?",
  },
  {
    label: "Carburettor Icing & Piston Systems",
    subject: "ATG_H",
    prompt: "How does carburettor icing form in a helicopter piston engine and what are the signs?",
  },
  {
    label: "Density Altitude & Hover Performance",
    subject: "FPP_H",
    prompt: "How does high density altitude affect helicopter HIGE and HOGE hover performance?",
  },
  {
    label: "Hypoxia & Vestibular Illusions",
    subject: "HP_H",
    prompt: "What are the main types of hypoxia and how do they affect a helicopter pilot?",
  },
];

function buildWelcomeMessage(indexedCount: number, totalCount: number): Message {
  return {
    id: "init",
    sender: "tutor",
    text: `Hello! I am your Rotorcraft Academy RAG Ground Tutor.

I am strictly grounded in your uploaded SACAA-approved PPL(H) helicopter textbooks (${indexedCount} of ${totalCount} subject textbooks currently indexed). Every answer is verified directly against textbook passages with clickable inline citations so you can inspect the exact source quote.

Ask me any helicopter ground school question below — or pick a specific subject filter to narrow your study session.`,
    citations: [
      `Active Corpus: ${indexedCount} of ${totalCount} SACAA PPL(H) Approved Textbooks (Strict Textbook-Only Mode)`,
    ],
  };
}

export default function AiTutorDedicatedPage() {
  const [kbStatus, setKbStatus] = useState<KnowledgeStatus>({
    configured: true,
    engine: "GEMINI_FILE_SEARCH",
    totalSubjects: bundledCatalog.totalSubjects,
    indexedSubjects: bundledCatalog.indexedSubjects,
    missingSubjects: bundledCatalog.missingSubjects,
    textbooks: bundledCatalog.textbooks,
  });
  const [selectedSubject, setSelectedSubject] = useState<SubjectCode | "ALL">("ALL");
  const [showSourcesPanel, setShowSourcesPanel] = useState(false);
  const [messages, setMessages] = useState<Message[]>([buildWelcomeMessage(6, 8)]);
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(false);

  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/knowledge-base")
      .then((res) => res.json())
      .then((data: KnowledgeStatus) => {
        if (!active) return;
        setKbStatus(data);
        const count = data.indexedSubjects?.length || 0;
        const total = data.totalSubjects || 8;
        if (count > 0) {
          setMessages((prev) =>
            prev.length === 1 && prev[0].id === "init"
              ? [buildWelcomeMessage(count, total)]
              : prev
          );
        }
      })
      .catch(() => {
        // graceful fallback
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleResetChat = () => {
    const count = kbStatus?.indexedSubjects?.length || 6;
    const total = kbStatus?.totalSubjects || 8;
    setMessages([buildWelcomeMessage(count, total)]);
  };

  const handleSend = async (customText?: string, overrideSubject?: SubjectCode | "ALL") => {
    const textToSend = (customText ?? inputText).trim();
    if (!textToSend || loading) return;

    const effectiveSubject = overrideSubject ?? selectedSubject;
    if (overrideSubject) setSelectedSubject(overrideSubject);

    const userMsg: Message = {
      id: Date.now().toString(),
      sender: "user",
      text: textToSend,
      subjectFilter: effectiveSubject,
    };

    // Build multi-turn conversation history (excluding the static welcome banner)
    const history: TutorChatTurn[] = messages
      .filter((m) => m.id !== "init")
      .slice(-8)
      .map((m) => ({
        role: m.sender === "user" ? "user" : "tutor",
        text: m.text,
      }));

    setMessages((prev) => [...prev, userMsg]);
    if (!customText) setInputText("");
    setLoading(true);

    try {
      const p = ProfileManager.getProfile();
      if (p?.id) TelemetryManager.recordBotInteraction(p.id);
    } catch {
      // safe fallback
    }

    try {
      const customChunks = KnowledgeBaseManager.getCustomChunks();
      const res = await fetch("/api/ai-tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userPrompt: textToSend,
          subjectCode: effectiveSubject === "ALL" ? undefined : effectiveSubject,
          conversationHistory: history,
          customChunks,
        }),
      });

      const data: AiTutorQueryResponse = await res.json();

      const tutorMsg: Message = {
        id: (Date.now() + 1).toString(),
        sender: "tutor",
        text: data.answer,
        citations: data.citations,
        sourceCitations: data.source_citations,
        groundingSupports: data.grounding_supports,
        refusal: data.refusal,
        subjectFilter: data.active_subject_filter,
      };

      setMessages((prev) => [...prev, tutorMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: "tutor",
          text: "I am restricted to answering questions directly covered within the uploaded SACAA PPL(H) approved textbooks. Please try again or consult your flight instructor for further guidance on this topic.",
          refusal: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const profile = ProfileManager.getProfile();

  if (profile.status === "REVOKED" || profile.status === "SUSPENDED") {
    return (
      <div className="max-w-xl mx-auto my-12 p-8 rounded-2xl bg-white dark:bg-slate-900 border border-canvas-border shadow-card text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-red-100 dark:bg-red-950/60 text-red-600 flex items-center justify-center mx-auto shadow-inner">
          <Ban className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-black text-indigo-950 dark:text-white">Ground School Access Revoked</h2>
        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          Your RAG Ground Tutor access has been revoked by flight administration.
          {profile.statusReason && (
            <span className="block mt-2 italic font-semibold text-red-700 dark:text-red-400">
              Reason: &quot;{profile.statusReason}&quot;
            </span>
          )}
        </p>
        <p className="text-xs text-slate-500">
          Please contact your flight school or administrator to reinstate your access.
        </p>
        <div className="pt-2">
          <Link
            href="/student/account"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-850 text-white font-bold text-xs transition-colors"
          >
            Review Account Status
          </Link>
        </div>
      </div>
    );
  }

  const indexedSet = new Set(kbStatus?.indexedSubjects || []);
  const optionalSubjects = kbStatus?.optionalSubjects || [];
  const totalPdfCount = kbStatus?.textbooks?.length ?? 6;
  const indexedMandatoryCount =
    kbStatus?.indexedMandatorySubjects?.length ??
    SUBJECTS.filter((s) => indexedSet.has(s.code)).length;
  const totalCount = kbStatus?.totalSubjects ?? 8;
  const getPdfCountForSubject = (code: string) =>
    (kbStatus?.textbooks || []).filter((t) => t.subjectCode === code).length;

  return (
    <div className="space-y-5 animate-fadeIn pb-12 max-w-5xl mx-auto">
      {/* Top Banner */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-5 sm:p-6 shadow-card space-y-4">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-100 text-cyan-900 uppercase">
                Strict Textbook RAG
              </span>
              <span className="text-xs text-slate-400">•</span>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                Zero-Hallucination SACAA PPL(H) Ground Tutor
              </span>
            </div>
            <h1 className="text-2xl font-black text-indigo-950 dark:text-white tracking-tight">
              RAG Ground Tutor
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowSourcesPanel((prev) => !prev)}
              className="px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 font-semibold flex items-center gap-1.5 hover:bg-emerald-100/70 transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>
                {indexedMandatoryCount} of {totalCount} SACAA Subjects • {totalPdfCount} {totalPdfCount === 1 ? "PDF" : "PDFs"} Loaded
              </span>
              {showSourcesPanel ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={handleResetChat}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Start a new study chat"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>New Chat</span>
            </button>
          </div>
        </div>

        {/* Collapsible Indexed Textbooks Drawer */}
        {showSourcesPanel && (
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 animate-fadeIn">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-cyan-600" />
              <span>SACAA PPL(H) Approved Textbook Corpus</span>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {SUBJECTS.map((subj) => {
                const pdfCount = getPdfCountForSubject(subj.code);
                const isLoaded = pdfCount > 0 || indexedSet.has(subj.code);
                return (
                  <div
                    key={subj.code}
                    className={`p-2.5 rounded-xl border text-xs flex items-start gap-2 ${
                      isLoaded
                        ? "bg-emerald-50/50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800"
                        : "bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 opacity-75"
                    }`}
                  >
                    {isLoaded ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                    ) : (
                      <Clock className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] font-bold text-indigo-900 dark:text-cyan-300">
                        {subj.code}
                      </div>
                      <div className="font-semibold text-[11px] text-slate-800 dark:text-slate-200 truncate">
                        {subj.shortName}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        {isLoaded
                          ? `${pdfCount || 1} ${pdfCount === 1 ? "PDF" : "PDFs"} indexed`
                          : "Coming Soon"}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {optionalSubjects.length > 0 && (
              <div className="mt-3 pt-3 border-t border-slate-200/70 dark:border-slate-800">
                <div className="text-[10px] font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300 mb-2">
                  Additional / Optional Reference Subjects (Not Required for SACAA Sign-Off)
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  {optionalSubjects.map((subj) => {
                    const pdfCount = getPdfCountForSubject(subj.code);
                    const isLoaded = pdfCount > 0 || indexedSet.has(subj.code);
                    return (
                      <div
                        key={subj.code}
                        className={`p-2.5 rounded-xl border text-xs flex items-start gap-2 ${
                          isLoaded
                            ? "bg-violet-50/50 dark:bg-violet-950/30 border-violet-200 dark:border-violet-800"
                            : "bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 opacity-75"
                        }`}
                      >
                        {isLoaded ? (
                          <CheckCircle2 className="w-4 h-4 text-violet-600 dark:text-violet-400 flex-shrink-0 mt-0.5" />
                        ) : (
                          <Clock className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <div className="font-mono text-[10px] font-bold text-violet-900 dark:text-violet-300">
                            {subj.code} • Optional
                          </div>
                          <div className="font-semibold text-[11px] text-slate-800 dark:text-slate-200 truncate">
                            {subj.shortName}
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400">
                            {isLoaded ? `${pdfCount} ${pdfCount === 1 ? "PDF" : "PDFs"} indexed` : "No PDF yet"}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Subject Filter Bar */}
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mr-1">
            <Filter className="w-3.5 h-3.5 text-cyan-600" />
            <span>Scope:</span>
          </div>

          <button
            type="button"
            onClick={() => setSelectedSubject("ALL")}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
              selectedSubject === "ALL"
                ? "bg-indigo-900 text-cyan-300 shadow-xs"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
            }`}
          >
            All Loaded Sources ({totalPdfCount} PDFs)
          </button>

          {SUBJECTS.map((subj) => {
            const pdfCount = getPdfCountForSubject(subj.code);
            const isLoaded = pdfCount > 0 || indexedSet.has(subj.code);
            const isActive = selectedSubject === subj.code;
            return (
              <button
                key={subj.code}
                type="button"
                disabled={!isLoaded}
                onClick={() => {
                  if (isLoaded) setSelectedSubject(subj.code);
                }}
                title={isLoaded ? `Focus on ${subj.name} (${pdfCount || 1} PDF)` : `${subj.name} — Coming Soon`}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors flex items-center gap-1 ${
                  isActive && isLoaded
                    ? "bg-cyan-600 text-white shadow-xs cursor-pointer"
                    : isLoaded
                    ? "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-cyan-50 dark:hover:bg-slate-700 cursor-pointer"
                    : "bg-amber-50/70 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400 border border-dashed border-amber-300 dark:border-amber-800 cursor-not-allowed opacity-80"
                }`}
              >
                <span className="font-mono text-[10px]">{subj.code}</span>
                {pdfCount > 1 && <span className="text-[9px] opacity-80">({pdfCount})</span>}
                {!isLoaded && <span className="text-[9px] font-bold uppercase">Coming Soon</span>}
              </button>
            );
          })}

          {optionalSubjects.map((subj) => {
            const pdfCount = getPdfCountForSubject(subj.code);
            const isLoaded = pdfCount > 0 || indexedSet.has(subj.code);
            const isActive = selectedSubject === subj.code;
            return (
              <button
                key={subj.code}
                type="button"
                onClick={() => setSelectedSubject(subj.code)}
                title={`Optional Subject: ${subj.name} (${pdfCount} PDFs — not required for SACAA sign-off)`}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer flex items-center gap-1 ${
                  isActive
                    ? "bg-violet-700 text-white shadow-xs"
                    : isLoaded
                    ? "bg-violet-50 dark:bg-violet-950/50 text-violet-800 dark:text-violet-300 border border-violet-200 dark:border-violet-800 hover:bg-violet-100"
                    : "bg-slate-50 dark:bg-slate-800/40 text-slate-400 border border-dashed border-slate-200 dark:border-slate-700"
                }`}
              >
                <span className="font-mono text-[10px]">{subj.code}</span>
                <span className="text-[9px] opacity-80">Opt</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Chat Panel */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 shadow-card flex flex-col h-[680px] overflow-hidden">
        {/* Chat Stream */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${m.sender === "user" ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[88%] rounded-2xl p-4 text-xs sm:text-sm leading-relaxed ${
                  m.sender === "user"
                    ? "bg-indigo-900 text-white rounded-br-none shadow-xs"
                    : m.refusal
                    ? "bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-200 border border-amber-300 dark:border-amber-700 rounded-bl-none"
                    : "bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-bl-none shadow-xs"
                }`}
              >
                {m.sender === "user" && m.subjectFilter && m.subjectFilter !== "ALL" && (
                  <div className="mb-1 text-[10px] font-mono text-cyan-300 uppercase">
                    Filtered: {m.subjectFilter}
                  </div>
                )}

                {m.refusal && (
                  <div className="flex items-center gap-1.5 text-amber-800 dark:text-amber-300 font-bold mb-2">
                    <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    <span>Syllabus Grounding Restriction</span>
                  </div>
                )}

                {m.sender === "tutor" ? (
                  <GroundedResponseView
                    text={m.text}
                    citations={m.citations}
                    sourceCitations={m.sourceCitations}
                    groundingSupports={m.groundingSupports}
                  />
                ) : (
                  <div className="whitespace-pre-line">{m.text}</div>
                )}
              </div>
            </div>
          ))}

          {/* Quick Starter Prompts on fresh chat */}
          {messages.length === 1 && !loading && (
            <div className="pt-2 space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Try asking from your uploaded SACAA textbooks:
              </div>
              <div className="grid sm:grid-cols-2 gap-2">
                {STARTER_QUESTIONS.map((q) => (
                  <button
                    key={q.label}
                    type="button"
                    onClick={() => handleSend(q.prompt, q.subject)}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 hover:border-cyan-400 hover:bg-cyan-50/40 dark:hover:bg-slate-800 text-left transition-all cursor-pointer group"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-900 text-cyan-300">
                        {q.subject}
                      </span>
                      <span className="text-[10px] font-semibold text-cyan-700 dark:text-cyan-400 opacity-0 group-hover:opacity-100 transition-opacity">
                        Ask →
                      </span>
                    </div>
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                      {q.label}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">
                      {q.prompt}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {loading && (
            <div className="flex items-center gap-2 p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 w-fit text-xs text-slate-600 dark:text-slate-300">
              <Sparkles className="w-4 h-4 text-cyan-500 animate-spin" />
              <span>
                Searching{" "}
                {selectedSubject === "ALL"
                  ? "all uploaded SACAA PPL(H) textbooks"
                  : `${selectedSubject} SACAA textbook`}{" "}
                & verifying citations...
              </span>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Input Box */}
        <div className="p-4 bg-white dark:bg-slate-900 border-t border-canvas-border dark:border-slate-800">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-3"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={
                selectedSubject === "ALL"
                  ? "Ask any question from your SACAA PPL(H) textbooks..."
                  : `Ask a question from the ${selectedSubject} SACAA textbook...`
              }
              className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-xs sm:text-sm text-slate-800 dark:text-white focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
            />
            <button
              type="submit"
              disabled={loading || !inputText.trim()}
              className="px-5 py-2.5 rounded-xl bg-indigo-900 text-cyan-400 hover:bg-indigo-800 font-bold text-xs flex items-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Ask Tutor</span>
            </button>
          </form>
          <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400">
            <span>Click any numbered badge [1] inside a response to inspect the exact textbook passage.</span>
            <span className="font-mono text-cyan-600 dark:text-cyan-400 font-semibold">
              Strict Textbook-Only Mode
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
