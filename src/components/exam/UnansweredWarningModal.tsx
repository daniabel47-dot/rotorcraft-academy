"use client";

import React from "react";
import { AlertTriangle, BookOpen, Send, X } from "lucide-react";
import { ModalPortal } from "@/components/ui/ModalPortal";

interface UnansweredWarningModalProps {
  isOpen: boolean;
  unansweredCount: number;
  totalQuestions: number;
  onReviewUnanswered: () => void;
  onSubmitAnyway: () => void;
  onClose: () => void;
}

export function UnansweredWarningModal({
  isOpen,
  unansweredCount,
  totalQuestions,
  onReviewUnanswered,
  onSubmitAnyway,
  onClose,
}: UnansweredWarningModalProps) {
  if (!isOpen) return null;

  return (
    <ModalPortal isOpen={isOpen} onClose={onClose} maxWidth="max-w-md">
      <div className="relative p-6 sm:p-7">
        {/* Top-Right Dismiss Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 transition-colors z-10 cursor-pointer"
          title="Close Warning"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Warning Icon & Title */}
        <div className="flex items-start gap-4 mb-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 text-amber-600 dark:text-amber-400 flex items-center justify-center flex-shrink-0 shadow-xs">
            <AlertTriangle className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-300 uppercase tracking-wider">
              SACAA Exam Warning
            </span>
            <h3 className="text-lg font-black text-slate-900 dark:text-white tracking-tight mt-1">
              Unanswered Questions Detected
            </h3>
          </div>
        </div>

        {/* Descriptive Body */}
        <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-6 space-y-2 bg-slate-50 dark:bg-slate-800/50 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700">
          <p>
            You have <strong className="font-bold text-amber-700 dark:text-amber-400 font-mono text-sm">{unansweredCount}</strong> unanswered {unansweredCount === 1 ? "question" : "questions"} out of <strong className="font-mono text-slate-900 dark:text-white">{totalQuestions}</strong>.
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            In accordance with official SACAA PPL(H) theoretical examination protocols, any unanswered questions will be marked as incorrect and scored as <strong>0%</strong> upon final submission.
          </p>
        </div>

        {/* Two Choices */}
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onReviewUnanswered}
            className="w-full py-3 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-glow cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
            <span>Review Unanswered Questions</span>
          </button>

          <button
            type="button"
            onClick={onSubmitAnyway}
            className="w-full py-2.5 px-4 rounded-xl border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Submit with Unanswered Questions ({unansweredCount})</span>
          </button>
        </div>
      </div>
    </ModalPortal>
  );
}