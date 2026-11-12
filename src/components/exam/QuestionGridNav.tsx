"use client";

import React from "react";
import { Bookmark, CheckCircle2 } from "lucide-react";

interface QuestionGridNavProps {
  totalQuestions: number;
  currentIndex: number;
  answers: Record<number, string>; // index -> option_id
  flaggedIndices: Set<number>;
  onSelectIndex: (index: number) => void;
}

export function QuestionGridNav({
  totalQuestions,
  currentIndex,
  answers,
  flaggedIndices,
  onSelectIndex,
}: QuestionGridNavProps) {
  const answeredCount = Object.keys(answers).length;
  const flaggedCount = flaggedIndices.size;

  return (
    <div className="bg-canvas-pure rounded-xl border border-canvas-border p-4 shadow-card">
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-canvas-border text-xs">
        <h4 className="font-bold text-slate-900 tracking-tight">Question Grid</h4>
        <span className="font-mono text-slate-500 font-semibold">
          {answeredCount} / {totalQuestions} Answered
        </span>
      </div>

      {/* Grid Buttons */}
      <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-8 gap-2 mb-4">
        {Array.from({ length: totalQuestions }).map((_, idx) => {
          const isCurrent = idx === currentIndex;
          const isAnswered = answers[idx] !== undefined;
          const isFlagged = flaggedIndices.has(idx);

          let btnClass = "border-slate-200 bg-white text-slate-700 hover:border-slate-400";

          if (isCurrent) {
            btnClass = "border-cyan-500 bg-cyan-50 text-cyan-900 font-bold ring-2 ring-cyan-400";
          } else if (isFlagged) {
            btnClass = "border-amber-400 bg-amber-50 text-amber-800 font-bold";
          } else if (isAnswered) {
            btnClass = "border-indigo-900 bg-indigo-900 text-white font-medium";
          }

          return (
            <button
              key={idx}
              onClick={() => onSelectIndex(idx)}
              className={`relative h-9 rounded-lg border text-xs font-mono transition-all flex items-center justify-center ${btnClass}`}
            >
              <span>{idx + 1}</span>
              {isFlagged && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-500 ring-2 ring-white" />
              )}
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="pt-3 border-t border-canvas-border flex flex-wrap gap-3 text-[11px] text-slate-600">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-indigo-900"></div>
          <span>Answered</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded border border-slate-300 bg-white"></div>
          <span>Unanswered</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-amber-100 border border-amber-400"></div>
          <span>Flagged</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded border-2 border-cyan-500 bg-cyan-50"></div>
          <span>Current</span>
        </div>
      </div>
    </div>
  );
}
