"use client";

import React from "react";
import { Bookmark, CheckCircle2, Check, X } from "lucide-react";

interface QuestionGridNavProps {
  totalQuestions: number;
  currentIndex: number;
  answers: Record<number, string>; // index -> option_id
  flaggedIndices: Set<number>;
  onSelectIndex: (index: number) => void;
  isReviewMode?: boolean;
  questionResults?: Record<number, boolean>; // index -> isCorrect
}

export function QuestionGridNav({
  totalQuestions,
  currentIndex,
  answers,
  flaggedIndices,
  onSelectIndex,
  isReviewMode = false,
  questionResults = {},
}: QuestionGridNavProps) {
  const answeredCount = Object.keys(answers).length;
  const correctCount = isReviewMode
    ? Array.from({ length: totalQuestions }).filter((_, idx) => questionResults[idx] === true).length
    : 0;
  const wrongCount = isReviewMode ? Math.max(0, totalQuestions - correctCount) : 0;

  return (
    <div className="bg-canvas-pure rounded-xl border border-canvas-border p-4 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-canvas-border text-xs">
        <h4 className="font-bold text-slate-900 dark:text-white tracking-tight">
          {isReviewMode ? "Question Review Navigation" : "Question Grid"}
        </h4>
        {isReviewMode ? (
          <span className="font-mono font-semibold text-[11px] flex items-center gap-2">
            <span className="text-emerald-600 dark:text-emerald-400">{correctCount} Right</span>
            <span className="text-slate-300 dark:text-slate-600">•</span>
            <span className="text-red-600 dark:text-red-400">{wrongCount} Wrong</span>
          </span>
        ) : (
          <span className="font-mono text-slate-500 dark:text-slate-400 font-semibold">
            {answeredCount} / {totalQuestions} Answered
          </span>
        )}
      </div>

      {/* Grid Buttons */}
      <div className="grid grid-cols-5 sm:grid-cols-6 gap-2 mb-4">
        {Array.from({ length: totalQuestions }).map((_, idx) => {
          const isCurrent = idx === currentIndex;
          const isAnswered = answers[idx] !== undefined && answers[idx] !== "";
          const isFlagged = flaggedIndices.has(idx);

          let btnClass = "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-slate-400";

          if (isReviewMode) {
            const isCorrect = questionResults[idx] === true;
            if (isCorrect) {
              btnClass = isCurrent
                ? "border-emerald-700 bg-emerald-600 text-white font-bold ring-2 ring-indigo-900 dark:ring-cyan-400 ring-offset-2 dark:ring-offset-slate-900 shadow-sm"
                : "border-emerald-600 bg-emerald-500 hover:bg-emerald-600 text-white font-bold";
            } else {
              // Incorrect or unanswered
              btnClass = isCurrent
                ? "border-red-700 bg-red-600 text-white font-bold ring-2 ring-indigo-900 dark:ring-cyan-400 ring-offset-2 dark:ring-offset-slate-900 shadow-sm"
                : "border-red-600 bg-red-500 hover:bg-red-600 text-white font-bold";
            }
          } else {
            if (isCurrent) {
              btnClass = "border-cyan-500 bg-cyan-50 dark:bg-cyan-950/50 text-cyan-900 dark:text-cyan-300 font-bold ring-2 ring-cyan-400";
            } else if (isFlagged) {
              btnClass = "border-amber-400 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 font-bold";
            } else if (isAnswered) {
              btnClass = "border-indigo-900 bg-indigo-900 text-white font-medium";
            }
          }

          return (
            <button
              key={idx}
              type="button"
              onClick={() => onSelectIndex(idx)}
              title={
                isReviewMode
                  ? `Question ${idx + 1} — ${questionResults[idx] === true ? "Correct" : "Incorrect"}`
                  : `Jump to Question ${idx + 1}`
              }
              className={`relative h-9 rounded-lg border text-xs font-mono transition-all flex items-center justify-center cursor-pointer ${btnClass}`}
            >
              <span>{idx + 1}</span>
              {isFlagged && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-500 ring-2 ring-white dark:ring-slate-900" />
              )}
            </button>
          );
        })}
      </div>

      {/* Legend */}
      {isReviewMode ? (
        <div className="pt-3 border-t border-canvas-border flex flex-wrap gap-3 text-[11px] text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded bg-emerald-500"></div>
            <span>Correct</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded bg-red-500"></div>
            <span>Incorrect / Unanswered</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded ring-2 ring-indigo-900 dark:ring-cyan-400 bg-slate-200 dark:bg-slate-700"></div>
            <span>Reviewing</span>
          </div>
        </div>
      ) : (
        <div className="pt-3 border-t border-canvas-border flex flex-wrap gap-3 text-[11px] text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded bg-indigo-900"></div>
            <span>Answered</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"></div>
            <span>Unanswered</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded bg-amber-100 dark:bg-amber-950/60 border border-amber-400"></div>
            <span>Flagged</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded border-2 border-cyan-500 bg-cyan-50 dark:bg-cyan-950/60"></div>
            <span>Current</span>
          </div>
        </div>
      )}
    </div>
  );
}
