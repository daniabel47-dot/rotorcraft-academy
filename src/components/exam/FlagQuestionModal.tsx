"use client";

import React, { useState, useEffect } from "react";
import { Question } from "@/types";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { Bookmark, AlertTriangle, X, Check, Trash2, HelpCircle } from "lucide-react";

interface FlagQuestionModalProps {
  isOpen: boolean;
  question: Question | null;
  existingReason?: string;
  isCurrentlyFlagged?: boolean;
  onClose: () => void;
  onSubmitFlag: (reason: string) => void;
  onUnflag?: () => void;
}

const PREDEFINED_REASONS = [
  "Ambiguous phrasing or unclear wording",
  "Incorrect answer key indicated",
  "Contradicts official SACAA CAR/CATS or FAA textbook",
  "Typo or grammatical error in question/options",
  "Distractor option seems invalid or duplicated",
  "Outdated regulatory, airspace, or technical reference",
];

export function FlagQuestionModal({
  isOpen,
  question,
  existingReason = "",
  isCurrentlyFlagged = false,
  onClose,
  onSubmitFlag,
  onUnflag,
}: FlagQuestionModalProps) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setReason(existingReason || "");
      setError(null);
    }
  }, [isOpen, existingReason]);

  if (!isOpen || !question) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = reason.trim();
    if (!clean) {
      setError("Please provide a reason why this question is being flagged. This is mandatory for admin review.");
      return;
    }
    onSubmitFlag(clean);
    onClose();
  };

  const handleSelectPredefined = (text: string) => {
    setError(null);
    if (!reason.trim()) {
      setReason(text);
    } else if (!reason.includes(text)) {
      setReason(`${reason}; ${text}`);
    }
  };

  return (
    <ModalPortal>
      <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
        <div className="bg-white dark:bg-slate-900 border border-canvas-border dark:border-slate-800 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col my-auto">
          {/* Header */}
          <div className="p-6 border-b border-canvas-border dark:border-slate-800 flex items-center justify-between bg-amber-50/50 dark:bg-amber-950/20">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-500/20">
                <Bookmark className="w-5 h-5 fill-amber-500 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  {isCurrentlyFlagged ? "Review Flagged Question" : "Flag Question for Review"}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Question ID: <span className="font-mono font-bold text-amber-700 dark:text-amber-400">{question.question_id}</span> • {question.subject_name || question.subject_code}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {/* Question excerpt */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 text-xs text-slate-700 dark:text-slate-300">
              <span className="font-bold text-slate-500 uppercase text-[10px] block mb-1">
                Question Excerpt
              </span>
              <p className="line-clamp-2 italic font-serif">
                &ldquo;{question.question_text}&rdquo;
              </p>
            </div>

            {/* Quick Reason Chips */}
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                <HelpCircle className="w-3.5 h-3.5 text-cyan-600" />
                <span>Select Common Reason (or type below):</span>
              </label>
              <div className="flex flex-wrap gap-1.5">
                {PREDEFINED_REASONS.map((pReason) => (
                  <button
                    key={pReason}
                    type="button"
                    onClick={() => handleSelectPredefined(pReason)}
                    className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-cyan-50 dark:hover:bg-cyan-950 hover:text-cyan-800 dark:hover:text-cyan-300 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 transition-colors text-left cursor-pointer"
                  >
                    + {pReason}
                  </button>
                ))}
              </div>
            </div>

            {/* Mandatory Reason Textarea */}
            <div>
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                Reason for Flagging <span className="text-rose-500">*</span>
              </label>
              <textarea
                required
                rows={4}
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  if (error && e.target.value.trim()) setError(null);
                }}
                placeholder="Explain in detail what is incorrect, ambiguous, or why this question requires review by flight school operations admins (Required)..."
                className={`w-full p-3 rounded-xl border text-xs font-medium text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800 focus:outline-none transition-colors ${
                  error
                    ? "border-rose-400 focus:border-rose-500 bg-rose-50/20"
                    : "border-slate-300 dark:border-slate-700 focus:border-cyan-500"
                }`}
              />
              {error ? (
                <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1 font-semibold flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{error}</span>
                </p>
              ) : (
                <p className="text-[11px] text-slate-400 mt-1">
                  This explanation is saved in the audit log and reviewed directly by Super Admins and CFIs.
                </p>
              )}
            </div>

            {/* Modal Actions */}
            <div className="pt-3 border-t border-canvas-border dark:border-slate-800 flex items-center justify-between gap-3">
              <div>
                {isCurrentlyFlagged && onUnflag && (
                  <button
                    type="button"
                    onClick={() => {
                      onUnflag();
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove Flag</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!reason.trim()}
                  className={`inline-flex items-center gap-1.5 px-5 py-2 rounded-xl font-black text-xs transition-all shadow-glow cursor-pointer ${
                    reason.trim()
                      ? "bg-amber-500 hover:bg-amber-400 text-slate-950"
                      : "bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed border border-slate-300 dark:border-slate-700"
                  }`}
                >
                  <Check className="w-4 h-4" />
                  <span>{isCurrentlyFlagged ? "Update Flag Reason" : "Submit Flag & Notify Admins"}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </ModalPortal>
  );
}
