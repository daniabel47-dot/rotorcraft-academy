"use client";

import React from "react";
import Link from "next/link";
import { 
  CheckCircle2, 
  XCircle, 
  Award, 
  RotateCcw, 
  Target, 
  ArrowRight, 
  ShieldCheck, 
  AlertTriangle, 
  Clock, 
  HelpCircle,
  X,
  Home
} from "lucide-react";
import { formatScoreBg } from "@/lib/utils";
import { ModalPortal } from "@/components/ui/ModalPortal";

interface ExamResultProps {
  isOpen?: boolean;
  scorePercentage: number;
  totalQuestions: number;
  correctCount: number;
  mode: 'PRACTICE' | 'MOCK' | 'WEAK_DRILL';
  subjectName?: string;
  subTopicBreakdown?: Record<string, { total: number; correct: number }>;
  questionResults?: Record<number, boolean>;
  onSelectQuestion?: (index: number) => void;
  onRetake: () => void;
  onReviewAnswers: () => void;
  onClose?: () => void;
  onExit?: () => void;
  isTimeExpired?: boolean;
  answeredCount?: number;
  nextTierAction?: {
    label: string;
    description?: string;
    onClick?: () => void;
    href?: string;
  };
}

export function ExamResultModal({
  isOpen = true,
  scorePercentage,
  totalQuestions,
  correctCount,
  mode,
  subjectName = "Helicopter Theoretical Ground Exam",
  subTopicBreakdown = {},
  questionResults,
  onSelectQuestion,
  onRetake,
  onReviewAnswers,
  onClose,
  onExit,
  isTimeExpired = false,
  answeredCount,
  nextTierAction,
}: ExamResultProps) {
  if (!isOpen) return null;

  const passed = scorePercentage >= 75;
  const actualAnswered = answeredCount !== undefined ? answeredCount : correctCount;
  const unansweredCount = Math.max(0, totalQuestions - actualAnswered);
  const handleDismiss = () => {
    if (onClose) {
      onClose();
    } else if (onReviewAnswers) {
      onReviewAnswers();
    }
  };

  return (
    <ModalPortal isOpen={isOpen} onClose={handleDismiss} maxWidth="max-w-2xl">
      <div className="relative p-6 sm:p-8">
        {/* Top-Right Dismiss Button */}
        <button
          type="button"
          onClick={handleDismiss}
          className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-slate-800 dark:hover:text-white bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors z-30 cursor-pointer shadow-xs"
          title="Close Exam Results (Esc)"
          aria-label="Close Exam Results"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Time Expiration Notice Banner (if auto-submitted due to timer expiry) */}
        {isTimeExpired && (
          <div className="mb-6 p-4 rounded-xl bg-red-500/10 dark:bg-red-950/40 border border-red-500/40 text-red-900 dark:text-red-200 flex items-start gap-3.5 animate-fadeIn">
            <div className="p-2 rounded-lg bg-red-100 dark:bg-red-900/60 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5">
              <Clock className="w-5 h-5 animate-pulse" />
            </div>
            <div className="text-xs">
              <div className="font-mono font-bold uppercase tracking-wider text-[11px] text-red-700 dark:text-red-300 flex items-center gap-2">
                <span>⏱️ Official Time Expired (00:00)</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-red-600 text-white font-sans font-bold">
                  Auto-Submitted As-Is
                </span>
              </div>
              <p className="mt-1 leading-relaxed text-slate-700 dark:text-slate-300">
                The allocated examination countdown reached zero. In strict compliance with SACAA PPL(H) theoretical examination standards, your test session was automatically submitted <strong>as-is</strong> without manual intervention.
                {unansweredCount > 0 && (
                  <span className="block mt-1 font-semibold text-red-700 dark:text-red-300">
                    {unansweredCount} unanswered {unansweredCount === 1 ? "question was" : "questions were"} marked as incorrect (0%).
                  </span>
                )}
              </p>
            </div>
          </div>
        )}

        {/* Outcome Header */}
        <div className="text-center pb-6 border-b border-slate-200 dark:border-slate-800">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full mb-3 shadow-inner">
            {passed ? (
              <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/60 border-2 border-emerald-500 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <CheckCircle2 className="w-10 h-10" />
              </div>
            ) : (
              <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-950/60 border-2 border-red-500 text-red-600 dark:text-red-400 flex items-center justify-center">
                <XCircle className="w-10 h-10" />
              </div>
            )}
          </div>

          <h2 className="text-2xl font-black text-indigo-950 dark:text-white tracking-tight">
            {passed ? "SACAA Exam Standard Satisfied!" : "Below Official 75% Threshold"}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-medium">{subjectName}</p>

          <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-center">
              <span className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold block">Final Score</span>
              <span className={`text-2xl sm:text-3xl font-black font-mono ${passed ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>
                {scorePercentage.toFixed(1)}%
              </span>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-center">
              <span className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold block">Correct</span>
              <span className="text-2xl sm:text-3xl font-black font-mono text-slate-800 dark:text-slate-100">
                {correctCount} / {totalQuestions}
              </span>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-center">
              <span className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold block">Answered</span>
              <span className="text-2xl sm:text-3xl font-black font-mono text-cyan-600 dark:text-cyan-400">
                {actualAnswered} / {totalQuestions}
              </span>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-center">
              <span className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold block">Pass Benchmark</span>
              <span className="text-2xl sm:text-3xl font-black font-mono text-indigo-900 dark:text-indigo-400">
                75%
              </span>
            </div>
          </div>
        </div>

        {/* Question Navigation Block (Click any question number to jump straight to review) */}
        {questionResults && totalQuestions > 0 && onSelectQuestion && (
          <div className="my-6 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  Question Navigation
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Click any question number to review your answer and explanation
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                  <span>{correctCount} Correct</span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-red-700 dark:text-red-400">
                  <span className="w-2.5 h-2.5 rounded-sm bg-red-500" />
                  <span>{Math.max(0, totalQuestions - correctCount)} Wrong</span>
                </span>
              </div>
            </div>

            <div className="grid grid-cols-6 sm:grid-cols-10 gap-2">
              {Array.from({ length: totalQuestions }).map((_, idx) => {
                const isRight = questionResults[idx] === true;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => onSelectQuestion(idx)}
                    title={`Review Question ${idx + 1} (${isRight ? "Correct" : "Incorrect"})`}
                    className={`h-9 rounded-lg font-mono font-bold text-xs border transition-all flex items-center justify-center cursor-pointer shadow-2xs ${
                      isRight
                        ? "bg-emerald-500 hover:bg-emerald-600 border-emerald-600 text-white"
                        : "bg-red-500 hover:bg-red-600 border-red-600 text-white"
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Subtopic Performance Breakdown */}
        {Object.keys(subTopicBreakdown).length > 0 && (
          <div className="my-6">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-2">
              <Award className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              Sub-Topic Proficiency Analysis
            </h3>
            <div className="space-y-2">
              {Object.entries(subTopicBreakdown).map(([topic, stats]) => {
                const pct = Math.round((stats.correct / stats.total) * 100);
                return (
                  <div
                    key={topic}
                    className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-semibold text-slate-800 dark:text-slate-200">{topic}</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        {stats.correct} of {stats.total} correct
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-24 bg-slate-200 dark:bg-slate-700 rounded-full h-2 overflow-hidden hidden sm:block">
                        <div
                          className={`h-2 rounded-full ${pct >= 75 ? "bg-emerald-500" : "bg-red-500"}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className={`font-mono font-bold text-xs px-2 py-0.5 rounded border ${formatScoreBg(pct)}`}>
                        {pct}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Next-Level Progression Callout (when passed) */}
        {passed && nextTierAction && (
          <div className="my-5 p-4 rounded-xl bg-gradient-to-r from-emerald-50 to-cyan-50 dark:from-emerald-950/50 dark:to-cyan-950/40 border border-emerald-300 dark:border-emerald-700 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="text-xs">
              <div className="font-bold text-emerald-950 dark:text-emerald-200 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                <span>Ready for the Next Level!</span>
              </div>
              {nextTierAction.description && (
                <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                  {nextTierAction.description}
                </p>
              )}
            </div>
            {nextTierAction.href ? (
              <Link
                href={nextTierAction.href}
                className="w-full sm:w-auto flex-shrink-0 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-sm"
              >
                <span>{nextTierAction.label}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <button
                type="button"
                onClick={nextTierAction.onClick}
                className="w-full sm:w-auto flex-shrink-0 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-sm cursor-pointer"
              >
                <span>{nextTierAction.label}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        )}

        {/* Action Buttons */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={onReviewAnswers}
            className="flex-1 py-2.5 px-4 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            Review Detailed Rationales
          </button>

          {!passed && (
            <Link
              href="/student/weak-area-drill"
              className="flex-1 py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors shadow-sm"
            >
              <Target className="w-4 h-4" />
              Auto-Target Weak Subtopics
            </Link>
          )}

          <button
            type="button"
            onClick={onRetake}
            className="flex-1 py-2.5 px-4 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-cyan-400 font-bold text-xs flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Retake Exam Session
          </button>

          <button
            type="button"
            onClick={handleDismiss}
            className="py-2.5 px-4 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5"
          >
            <X className="w-4 h-4" />
            <span>Close Results</span>
          </button>

          {onExit && (
            <button
              type="button"
              onClick={onExit}
              className="py-2.5 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Home className="w-4 h-4 text-slate-500" />
              <span>Exit to Menu</span>
            </button>
          )}
        </div>
      </div>
    </ModalPortal>
  );
}