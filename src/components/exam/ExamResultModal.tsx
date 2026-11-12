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
  AlertTriangle
} from "lucide-react";
import { formatScoreBg } from "@/lib/utils";

interface ExamResultProps {
  scorePercentage: number;
  totalQuestions: number;
  correctCount: number;
  mode: 'PRACTICE' | 'MOCK' | 'WEAK_DRILL';
  subjectName?: string;
  subTopicBreakdown?: Record<string, { total: number; correct: number }>;
  onRetake: () => void;
  onReviewAnswers: () => void;
}

export function ExamResultModal({
  scorePercentage,
  totalQuestions,
  correctCount,
  mode,
  subjectName = "Helicopter Theoretical Ground Exam",
  subTopicBreakdown = {},
  onRetake,
  onReviewAnswers,
}: ExamResultProps) {
  const passed = scorePercentage >= 75;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full p-6 sm:p-8 overflow-y-auto max-h-[90vh]">
        {/* Outcome Header */}
        <div className="text-center pb-6 border-b border-slate-200">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full mb-3 shadow-inner">
            {passed ? (
              <div className="w-16 h-16 rounded-full bg-emerald-100 border-2 border-emerald-500 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-10 h-10" />
              </div>
            ) : (
              <div className="w-16 h-16 rounded-full bg-red-100 border-2 border-red-500 text-red-600 flex items-center justify-center">
                <XCircle className="w-10 h-10" />
              </div>
            )}
          </div>

          <h2 className="text-2xl font-black text-indigo-950 tracking-tight">
            {passed ? "SACAA Exam Standard Satisfied!" : "Below Official 75% Threshold"}
          </h2>
          <p className="text-xs text-slate-500 mt-1">{subjectName}</p>

          <div className="mt-4 flex items-center justify-center gap-6">
            <div className="text-center">
              <span className="text-[11px] uppercase tracking-wider text-slate-500 block">Final Score</span>
              <span className={`text-4xl font-black font-mono ${passed ? "text-emerald-600" : "text-red-600"}`}>
                {scorePercentage.toFixed(1)}%
              </span>
            </div>
            <div className="h-10 w-[1px] bg-slate-200"></div>
            <div className="text-center">
              <span className="text-[11px] uppercase tracking-wider text-slate-500 block">Questions Correct</span>
              <span className="text-4xl font-black font-mono text-slate-800">
                {correctCount} / {totalQuestions}
              </span>
            </div>
            <div className="h-10 w-[1px] bg-slate-200"></div>
            <div className="text-center">
              <span className="text-[11px] uppercase tracking-wider text-slate-500 block">Official Benchmark</span>
              <span className="text-4xl font-black font-mono text-indigo-900">
                75%
              </span>
            </div>
          </div>
        </div>

        {/* Subtopic Performance Breakdown */}
        {Object.keys(subTopicBreakdown).length > 0 && (
          <div className="my-6">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-3 flex items-center gap-2">
              <Award className="w-4 h-4 text-cyan-600" />
              Sub-Topic Proficiency Analysis
            </h3>
            <div className="space-y-2">
              {Object.entries(subTopicBreakdown).map(([topic, stats]) => {
                const pct = Math.round((stats.correct / stats.total) * 100);
                const isWeak = pct < 75;
                return (
                  <div
                    key={topic}
                    className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-semibold text-slate-800">{topic}</div>
                      <div className="text-[10px] text-slate-500">
                        {stats.correct} of {stats.total} correct
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-24 bg-slate-200 rounded-full h-2 overflow-hidden hidden sm:block">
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

        {/* Action Buttons */}
        <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row gap-3">
          <button
            onClick={onReviewAnswers}
            className="flex-1 py-2.5 px-4 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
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
            onClick={onRetake}
            className="flex-1 py-2.5 px-4 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-cyan-400 font-bold text-xs flex items-center justify-center gap-2 transition-colors shadow-sm"
          >
            <RotateCcw className="w-4 h-4" />
            Retake Exam Session
          </button>
        </div>
      </div>
    </div>
  );
}
