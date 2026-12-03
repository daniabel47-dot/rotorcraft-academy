"use client";

import React from "react";
import Link from "next/link";
import { INITIAL_QUESTIONS } from "@/lib/data/initialQuestions";
import { QuestionBankManager } from "@/lib/questionBank";
import { UserManager } from "@/lib/userManager";
import { FlaggedQuestionManager } from "@/lib/flaggedQuestions";
import { SUBJECTS } from "@/lib/data/subjects";
import { Question, UserProfile, FlaggedQuestionRecord } from "@/types";
import { 
  ShieldCheck, 
  Database, 
  Sparkles, 
  BookMarked, 
  Users, 
  Building2,
  DollarSign, 
  CheckCircle2, 
  ArrowRight, 
  TrendingUp, 
  Cpu, 
  PauseCircle, 
  Ban,
  Bookmark,
  Check,
  Clock,
  User,
  Calendar,
  History,
  FileText,
  AlertTriangle
} from "lucide-react";

export default function AdminDashboardPage() {
  const [allQuestions, setAllQuestions] = React.useState<Question[]>(INITIAL_QUESTIONS);
  const [indexedBooks, setIndexedBooks] = React.useState<{ subjectCode: string; subjectName: string; fileName: string; fileSizeBytes: number }[]>([]);
  const [totalSubjectsCount, setTotalSubjectsCount] = React.useState(8);
  const [allUsers, setAllUsers] = React.useState<UserProfile[]>([]);
  const [pendingFlags, setPendingFlags] = React.useState<FlaggedQuestionRecord[]>([]);
  const [resolvedFlags, setResolvedFlags] = React.useState<FlaggedQuestionRecord[]>([]);
  const [allFlags, setAllFlags] = React.useState<FlaggedQuestionRecord[]>([]);
  const [flagFilterTab, setFlagFilterTab] = React.useState<"ALL" | "PENDING" | "RESOLVED">("ALL");

  const formatDateTime = (iso?: string) => {
    if (!iso) return "N/A";
    try {
      const d = new Date(iso);
      const datePart = d.toLocaleDateString("en-ZA", { day: "2-digit", month: "short", year: "numeric" });
      const timePart = d.toLocaleTimeString("en-ZA", { hour: "2-digit", minute: "2-digit", hour12: true });
      return `${datePart} at ${timePart}`;
    } catch {
      return iso;
    }
  };

  React.useEffect(() => {
    const syncKnowledge = () => {
      fetch("/api/knowledge-base")
        .then((r) => r.json())
        .then((d) => {
          if (Array.isArray(d?.textbooks)) setIndexedBooks(d.textbooks);
          if (typeof d?.totalSubjects === "number") setTotalSubjectsCount(d.totalSubjects);
        })
        .catch(() => {});
    };
    const syncQuestions = () => {
      setAllQuestions(QuestionBankManager.getAllQuestions({ includeDeactivated: true }));
    };
    const syncUsers = () => {
      setAllUsers(UserManager.getAllStoredUsers());
    };
    const syncFlags = () => {
      setPendingFlags(FlaggedQuestionManager.getPendingFlags());
      setResolvedFlags(FlaggedQuestionManager.getResolvedFlags());
      setAllFlags(FlaggedQuestionManager.getAllFlags());
    };

    syncKnowledge();
    QuestionBankManager.fetchQuestionsFromServer().then(syncQuestions);
    syncQuestions();
    UserManager.fetchUsersFromServer().then((u) => setAllUsers(u));
    syncUsers();
    syncFlags();

    window.addEventListener("rotorcraft_knowledge_updated", syncKnowledge);
    window.addEventListener("rotorcraft_questions_updated", syncQuestions);
    window.addEventListener("rotorcraft_users_updated", syncUsers);
    window.addEventListener("rotorcraft_flagged_questions_updated", syncFlags);
    return () => {
      window.removeEventListener("rotorcraft_knowledge_updated", syncKnowledge);
      window.removeEventListener("rotorcraft_questions_updated", syncQuestions);
      window.removeEventListener("rotorcraft_users_updated", syncUsers);
      window.removeEventListener("rotorcraft_flagged_questions_updated", syncFlags);
    };
  }, []);

  const displayedFlags = React.useMemo(() => {
    if (flagFilterTab === "PENDING") return pendingFlags;
    if (flagFilterTab === "RESOLVED") return resolvedFlags;
    return allFlags;
  }, [flagFilterTab, pendingFlags, resolvedFlags, allFlags]);

  const totalQuestions = allQuestions.length;
  const approvedQuestions = allQuestions.filter((q) => q.status === "APPROVED").length;
  const deactivatedQuestions = allQuestions.filter((q) => q.status === "DEACTIVATED").length;

  const activeUsersCount = allUsers.filter((u) => (u.status || "ACTIVE") === "ACTIVE").length;
  const pausedUsersCount = allUsers.filter((u) => u.status === "PAUSED").length;
  const suspendedUsersCount = allUsers.filter((u) => u.status === "SUSPENDED").length;

  return (
    <div className="space-y-8 animate-fadeIn pb-12">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl border border-canvas-border p-6 sm:p-8 shadow-card flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-900">
              SUPER ADMIN
            </span>
            <span className="text-xs text-slate-500 font-semibold">Central Architecture Control</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-indigo-950 tracking-tight">
            Platform Master Operations
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Question Bank Ingestion Pipeline, Closed Vector Store & System Subscriptions
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/admin/schools"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition-colors shadow-sm"
          >
            <Building2 className="w-4 h-4" />
            <span>Registered Schools</span>
          </Link>
          <Link
            href="/admin/questions/generator"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs transition-colors shadow-glow"
          >
            <Sparkles className="w-4 h-4 text-indigo-950" />
            <span>RAG Question Drafter</span>
          </Link>
          <Link
            href="/admin/questions"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-cyan-400 font-bold text-xs transition-colors"
          >
            <Database className="w-4 h-4" />
            <span>Manage Question Bank</span>
          </Link>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-canvas-border shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-2">
            <span>Verified Question Bank</span>
            <Database className="w-4 h-4 text-cyan-600" />
          </div>
          <div className="font-mono text-3xl font-black text-indigo-950 dark:text-white">{totalQuestions}</div>
          <div className="text-[11px] font-semibold mt-1 flex items-center justify-between">
            <span className="text-emerald-600 dark:text-emerald-400">{approvedQuestions} approved</span>
            {deactivatedQuestions > 0 && (
              <span className="text-rose-600 dark:text-rose-400 font-mono">{deactivatedQuestions} deactivated</span>
            )}
          </div>
        </div>

        <Link
          href="/admin/knowledge-base"
          className="bg-white p-5 rounded-xl border border-canvas-border shadow-xs hover:border-cyan-500 transition-all block"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs mb-2">
            <span>SACAA Textbooks</span>
            <BookMarked className="w-4 h-4 text-indigo-900" />
          </div>
          <div className="font-mono text-3xl font-black text-indigo-950">
            {indexedBooks.length} / {totalSubjectsCount}
          </div>
          <div className="text-[11px] text-emerald-600 font-semibold mt-1">
            Verified SACAA PDFs Indexed
          </div>
        </Link>

        <Link 
          href="/admin/users" 
          className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-canvas-border shadow-xs hover:border-cyan-500 transition-all group cursor-pointer block"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs mb-2">
            <span>Registered Directory</span>
            <Users className="w-4 h-4 text-cyan-500 group-hover:scale-110 transition-transform" />
          </div>
          <div className="font-mono text-3xl font-black text-indigo-950 dark:text-white">{allUsers.length} Users</div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold mt-1 flex items-center justify-between">
            <span>{activeUsersCount} active</span>
            <span className="text-amber-600 font-mono">{pausedUsersCount > 0 ? `${pausedUsersCount} paused` : ""}</span>
          </div>
        </Link>

        <Link
          href="/admin/questions?status=FLAGGED_ALL"
          className={`p-5 rounded-xl border shadow-xs transition-all group cursor-pointer block ${
            pendingFlags.length > 0
              ? "bg-amber-500/10 dark:bg-amber-950/20 border-amber-500/40 hover:border-amber-500"
              : "bg-white dark:bg-slate-900 border-canvas-border hover:border-cyan-500"
          }`}
          title="View flagged questions, student review requests, and resolution audit records"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs mb-2">
            <span>Flagged for Review</span>
            <Bookmark className={`w-4 h-4 ${pendingFlags.length > 0 ? "text-amber-600 dark:text-amber-400 fill-amber-600 animate-pulse" : "text-emerald-500"}`} />
          </div>
          <div className={`font-mono text-3xl font-black ${pendingFlags.length > 0 ? "text-amber-600 dark:text-amber-400" : "text-indigo-950 dark:text-white"}`}>
            {pendingFlags.length}
          </div>
          <div className="text-[11px] font-semibold mt-1 flex items-center justify-between">
            <span className={pendingFlags.length > 0 ? "text-amber-700 dark:text-amber-300 font-bold" : "text-emerald-600 dark:text-emerald-400"}>
              {pendingFlags.length > 0 ? `${pendingFlags.length} pending review` : `${resolvedFlags.length} resolved history`}
            </span>
            <span className="text-xs text-slate-400 font-mono">{allFlags.length} Total</span>
          </div>
        </Link>
      </div>

      {/* Student Question Review Alert Queue & Historical Audit Log */}
      {allFlags.length > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-canvas-border dark:border-slate-800 rounded-2xl p-6 shadow-card animate-fadeIn space-y-5">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-canvas-border dark:border-slate-800">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500 text-indigo-950 flex items-center justify-center font-bold shadow-xs flex-shrink-0">
                <Bookmark className="w-5 h-5 fill-indigo-950" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">
                    Student Flagged Questions & Resolution Audit Log
                  </h3>
                  {pendingFlags.length > 0 && (
                    <span className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/80 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700 font-bold">
                      {pendingFlags.length} Pending Review
                    </span>
                  )}
                  {resolvedFlags.length > 0 && (
                    <span className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-900 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700 font-bold">
                      {resolvedFlags.length} Past Resolved
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  Complete audit trail of student-flagged syllabus questions, reporting student identities, resolution personnel, and verification timestamps.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
              {/* Tab Selector */}
              <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setFlagFilterTab("ALL")}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    flagFilterTab === "ALL"
                      ? "bg-indigo-900 text-cyan-300 font-bold shadow-xs"
                      : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  All Flags ({allFlags.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFlagFilterTab("PENDING")}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    flagFilterTab === "PENDING"
                      ? "bg-indigo-900 text-cyan-300 font-bold shadow-xs"
                      : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  Pending ({pendingFlags.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFlagFilterTab("RESOLVED")}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    flagFilterTab === "RESOLVED"
                      ? "bg-indigo-900 text-cyan-300 font-bold shadow-xs"
                      : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  Past Resolved ({resolvedFlags.length})
                </button>
              </div>

              <Link
                href="/admin/questions?status=FLAGGED_ALL"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-cyan-50 dark:hover:bg-cyan-950/40 text-slate-800 dark:text-slate-100 font-bold text-xs transition-colors shadow-2xs"
              >
                <span>Manage All in Bank</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Cards Grid */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {displayedFlags.map((f) => {
              const isPending = f.status === "PENDING";
              const isResolved = f.status === "RESOLVED";
              const isDeactivated = f.status === "DEACTIVATED";

              return (
                <div
                  key={f.id}
                  className={`p-4 rounded-xl border transition-all flex flex-col justify-between space-y-3.5 ${
                    isPending
                      ? "bg-amber-50/50 dark:bg-amber-950/20 border-amber-300 dark:border-amber-800/60 shadow-xs"
                      : isResolved
                      ? "bg-slate-50/70 dark:bg-slate-850 border-slate-200 dark:border-slate-800"
                      : "bg-rose-50/50 dark:bg-rose-950/20 border-rose-300 dark:border-rose-800/60"
                  }`}
                >
                  <div>
                    {/* Card Top: Subject, ID, Exam Mode & Status Badge */}
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-900 text-cyan-400">
                          {f.subject_code}
                        </span>
                        <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                          {f.question_id}
                        </span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          {f.exam_mode === "MOCK" ? "SACAA Mock" : f.exam_mode === "PRACTICE" ? "Practice" : "Drill"}
                        </span>
                      </div>

                      <span className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-full border flex items-center gap-1 ${
                        isPending
                          ? "bg-amber-100 dark:bg-amber-900/80 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-700"
                          : isResolved
                          ? "bg-emerald-100 dark:bg-emerald-900/80 text-emerald-900 dark:text-emerald-200 border-emerald-300 dark:border-emerald-700"
                          : "bg-rose-100 dark:bg-rose-900/80 text-rose-900 dark:text-rose-200 border-rose-300 dark:border-rose-700"
                      }`}>
                        {isPending && <Bookmark className="w-2.5 h-2.5 fill-amber-600 text-amber-600" />}
                        {isResolved && <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />}
                        {isDeactivated && <Ban className="w-2.5 h-2.5 text-rose-600" />}
                        <span>{isPending ? "PENDING REVIEW" : isResolved ? "RESOLVED" : "DEACTIVATED"}</span>
                      </span>
                    </div>

                    {/* Question Text */}
                    <p className="text-xs font-medium text-slate-800 dark:text-slate-200 line-clamp-3 leading-relaxed mb-2">
                      {f.question_text}
                    </p>

                    {/* Syllabus Subtopic */}
                    {(f.sub_topic_name || f.syllabus_reference) && (
                      <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate">
                        {f.sub_topic_name || f.syllabus_reference}
                      </div>
                    )}
                  </div>

                  {/* Audit Details: Who Flagged & Who Resolved with Dates */}
                  <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800 space-y-2 text-[11px]">
                    {/* Flagged By */}
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 block">Flagged By Student:</span>
                        <div className="font-semibold text-slate-900 dark:text-slate-100 truncate max-w-[160px]">
                          {f.flagged_by_name || "Enrolled Student"}
                        </div>
                        {f.flagged_by_email && (
                          <div className="text-[10px] text-slate-400 font-mono truncate max-w-[160px]">
                            {f.flagged_by_email}
                          </div>
                        )}
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 block">Date Flagged:</span>
                        <span className="font-mono text-[10px] text-slate-600 dark:text-slate-300">
                          {formatDateTime(f.flagged_at)}
                        </span>
                      </div>
                    </div>

                    {/* Resolved By */}
                    <div className="flex items-start justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                      <div>
                        <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 block">
                          {isPending ? "Review Status:" : "Resolved By:"}
                        </span>
                        <div className={`font-semibold truncate max-w-[160px] ${isResolved ? "text-emerald-700 dark:text-emerald-300" : isDeactivated ? "text-rose-700 dark:text-rose-300" : "text-amber-700 dark:text-amber-300"}`}>
                          {isPending ? "Awaiting Review" : (f.resolved_by || "Platform Administrator")}
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 block">
                          {isPending ? "Action:" : "Date Resolved:"}
                        </span>
                        <span className="font-mono text-[10px] text-slate-600 dark:text-slate-300">
                          {isPending ? "Open" : formatDateTime(f.resolved_at)}
                        </span>
                      </div>
                    </div>

                    {/* Mandatory Student Reason Box */}
                    <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-950 dark:text-amber-200 space-y-1">
                      <div className="flex items-center gap-1 font-bold text-amber-900 dark:text-amber-300 text-[11px]">
                        <AlertTriangle className="w-3 h-3 text-amber-600 dark:text-amber-400 flex-shrink-0" />
                        <span>Student Flag Reason:</span>
                      </div>
                      <p className="italic text-[11px] font-medium leading-relaxed">
                        &ldquo;{f.reason || f.flag_reason || "No explicit reason specified."}&rdquo;
                      </p>
                    </div>

                    {/* Resolution Note if present */}
                    {f.resolution_note && (
                      <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/40 text-[10px] text-slate-700 dark:text-slate-300">
                        <span className="font-bold text-emerald-800 dark:text-emerald-300">Resolution Note: </span>
                        <span className="line-clamp-2">{f.resolution_note}</span>
                      </div>
                    )}

                    {/* Action Strip */}
                    <div className="pt-2 flex items-center justify-between">
                      <Link
                        href={`/admin/questions?search=${f.question_id}`}
                        className="text-xs font-bold text-cyan-600 dark:text-cyan-400 hover:underline flex items-center gap-1"
                      >
                        <span>{isPending ? "Review Question" : "Inspect in Bank"}</span>
                        <ArrowRight className="w-3 h-3" />
                      </Link>

                      {isPending && (
                        <button
                          type="button"
                          onClick={() => {
                            const note = prompt("Enter resolution audit note for question " + f.question_id + ":", "Content reviewed and verified against SACAA Part 61 exam specifications.");
                            if (note !== null) {
                              FlaggedQuestionManager.resolveFlag(f.id, "Operations Admin", note);
                            }
                          }}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] transition-colors cursor-pointer flex items-center gap-1 shadow-2xs"
                        >
                          <Check className="w-3 h-3" />
                          <span>Resolve Flag</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Operational Modules Strip */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Module 1: Question Bank Overview */}
        <div className="bg-white rounded-2xl border border-canvas-border p-6 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-indigo-950 text-base flex items-center gap-2">
              <Database className="w-4 h-4 text-cyan-600" />
              Syllabus Distribution Across 8 Subjects
            </h3>
            <Link
              href="/admin/questions"
              className="text-xs font-bold text-cyan-600 hover:underline flex items-center gap-1"
            >
              View Bank <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-3">
            {SUBJECTS.map((s) => {
              const count = allQuestions.filter((q) => q.subject_code === s.code).length;
              return (
                <div key={s.code} className="flex items-center justify-between text-xs py-1 border-b border-slate-100 last:border-none">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-[10px] px-1.5 py-0.2 rounded bg-indigo-900 text-cyan-400">
                      {s.code}
                    </span>
                    <span className="font-medium text-slate-800">{s.name}</span>
                  </div>
                  <span className="font-mono text-slate-500 font-semibold">{count} active Qs</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Module 2: Closed RAG Vector Ingest Status */}
        <div className="bg-white rounded-2xl border border-canvas-border p-6 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-indigo-950 text-base flex items-center gap-2">
              <Cpu className="w-4 h-4 text-cyan-600" />
              Vector Knowledge Store Ingest Status
            </h3>
            <Link
              href="/admin/knowledge-base"
              className="text-xs font-bold text-cyan-600 hover:underline flex items-center gap-1"
            >
              Manage Embeddings <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-2.5 text-xs">
            {indexedBooks.length === 0 ? (
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 text-center">
                Loading indexed SACAA PPL(H) textbooks...
              </div>
            ) : (
              indexedBooks.map((book) => (
                <div
                  key={book.subjectCode}
                  className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 truncate">
                      {book.subjectCode} — {book.subjectName}
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono truncate">
                      {book.fileName} • {(book.fileSizeBytes / (1024 * 1024)).toFixed(1)} MB
                    </div>
                  </div>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 flex-shrink-0">
                    ACTIVE
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
