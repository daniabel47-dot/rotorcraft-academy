"use client";

import React from "react";
import Link from "next/link";
import { INITIAL_QUESTIONS } from "@/lib/data/initialQuestions";
import { RAG_KNOWLEDGE_BASE } from "@/lib/data/ragKnowledgeBase";
import { KnowledgeBaseManager } from "@/lib/ragKnowledgeStore";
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
  DollarSign, 
  CheckCircle2, 
  ArrowRight, 
  TrendingUp, 
  Cpu, 
  PauseCircle, 
  Ban,
  Bookmark
} from "lucide-react";

export default function AdminDashboardPage() {
  const [allQuestions, setAllQuestions] = React.useState<Question[]>(INITIAL_QUESTIONS);
  const [totalChunks, setTotalChunks] = React.useState(RAG_KNOWLEDGE_BASE.length);
  const [allUsers, setAllUsers] = React.useState<UserProfile[]>([]);
  const [pendingFlags, setPendingFlags] = React.useState<FlaggedQuestionRecord[]>([]);

  React.useEffect(() => {
    const syncKnowledge = () => {
      setTotalChunks(KnowledgeBaseManager.getAllChunks().length);
    };
    const syncQuestions = () => {
      setAllQuestions(QuestionBankManager.getAllQuestions({ includeDeactivated: true }));
    };
    const syncUsers = () => {
      setAllUsers(UserManager.getAllUsers());
    };
    const syncFlags = () => {
      setPendingFlags(FlaggedQuestionManager.getPendingFlags());
    };

    syncKnowledge();
    syncQuestions();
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

        <div className="flex items-center gap-3">
          <Link
            href="/admin/questions/generator"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs transition-colors shadow-glow"
          >
            <Sparkles className="w-4 h-4 text-indigo-950" />
            <span>AI Question Drafter</span>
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

        <div className="bg-white p-5 rounded-xl border border-canvas-border shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-2">
            <span>Vector RAG Chunks</span>
            <BookMarked className="w-4 h-4 text-indigo-900" />
          </div>
          <div className="font-mono text-3xl font-black text-indigo-950">{totalChunks}</div>
          <div className="text-[11px] text-slate-400 mt-1">FAA & SACAA Embeddings</div>
        </div>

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
          href="/admin/questions?status=FLAGGED"
          className={`p-5 rounded-xl border shadow-xs transition-all group cursor-pointer block ${
            pendingFlags.length > 0
              ? "bg-amber-500/10 dark:bg-amber-950/20 border-amber-500/40 hover:border-amber-500"
              : "bg-white dark:bg-slate-900 border-canvas-border hover:border-cyan-500"
          }`}
          title="View questions flagged for review by students"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs mb-2">
            <span>Flagged for Review</span>
            <Bookmark className={`w-4 h-4 ${pendingFlags.length > 0 ? "text-amber-600 dark:text-amber-400 fill-amber-600 animate-pulse" : "text-slate-400"}`} />
          </div>
          <div className={`font-mono text-3xl font-black ${pendingFlags.length > 0 ? "text-amber-600 dark:text-amber-400" : "text-indigo-950 dark:text-white"}`}>
            {pendingFlags.length}
          </div>
          <div className="text-[11px] font-semibold mt-1 flex items-center justify-between">
            <span className={pendingFlags.length > 0 ? "text-amber-700 dark:text-amber-300 font-bold" : "text-emerald-600 dark:text-emerald-400"}>
              {pendingFlags.length > 0 ? "Requires review" : "All verified"}
            </span>
            <span className="text-xs text-slate-400 font-mono">By Cadets</span>
          </div>
        </Link>
      </div>

      {/* Cadet Question Review Alert Queue */}
      {pendingFlags.length > 0 && (
        <div className="bg-amber-500/10 dark:bg-amber-950/20 border border-amber-500/30 rounded-2xl p-6 shadow-sm animate-fadeIn">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-500 text-indigo-950 flex items-center justify-center font-bold shadow-xs">
                <Bookmark className="w-5 h-5 fill-indigo-950" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base flex items-center gap-2">
                  <span>Cadet Question Review Queue</span>
                  <span className="font-mono text-xs px-2 py-0.5 rounded-full bg-amber-200 dark:bg-amber-950 text-amber-900 dark:text-amber-300 font-bold">
                    {pendingFlags.length} Pending
                  </span>
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Cadets flagged these exam questions for syllabus accuracy or distractor ambiguity review.
                </p>
              </div>
            </div>

            <Link
              href="/admin/questions?status=FLAGGED"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-cyan-400 font-bold text-xs transition-colors self-start sm:self-auto shadow-xs"
            >
              <span>Manage in Question Bank</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {pendingFlags.map((f) => (
              <div
                key={f.id}
                className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-canvas-border dark:border-slate-800 shadow-xs space-y-3 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between text-xs mb-2">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[10px] font-bold px-1.5 py-0.2 rounded bg-indigo-900 text-cyan-400">
                        {f.subject_code}
                      </span>
                      <span className="font-mono font-bold text-slate-900 dark:text-white">
                        {f.question_id}
                      </span>
                    </div>
                    <span className="font-mono text-[10px] px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 font-semibold">
                      {f.exam_mode}
                    </span>
                  </div>

                  <p className="text-xs text-slate-700 dark:text-slate-200 line-clamp-3 leading-relaxed">
                    {f.question_text}
                  </p>
                </div>

                <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                  <span className="text-slate-500 dark:text-slate-400 truncate max-w-[150px]">
                    Flagged by {f.flagged_by_name}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => FlaggedQuestionManager.resolveFlag(f.id, "Operations Admin", "Reviewed and verified")}
                      className="text-xs font-bold text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
                    >
                      Resolve
                    </button>
                    <span>•</span>
                    <Link
                      href={`/admin/questions?search=${f.question_id}`}
                      className="font-bold text-cyan-600 dark:text-cyan-400 hover:underline flex items-center gap-0.5"
                    >
                      <span>Review</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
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

          <div className="space-y-3 text-xs">
            <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between">
              <div>
                <div className="font-bold text-slate-900">FAA Helicopter Flying Handbook (FAA-H-8083-21B)</div>
                <div className="text-[10px] text-slate-500 font-mono">Chapters 2, 3, 4, 6, 7, 10, 11, 12, 13 Indexed</div>
              </div>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                ACTIVE
              </span>
            </div>

            <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between">
              <div>
                <div className="font-bold text-slate-900">SACAA CAR & CATS Part 61 & 91 Standards</div>
                <div className="text-[10px] text-slate-500 font-mono">Rules of the Air & Personnel Licensing</div>
              </div>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                ACTIVE
              </span>
            </div>

            <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between">
              <div>
                <div className="font-bold text-slate-900">Robinson R22 & R44 Pilot's Operating Handbooks</div>
                <div className="text-[10px] text-slate-500 font-mono">Systems, Powerplant, Drivetrain & Performance</div>
              </div>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                ACTIVE
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
