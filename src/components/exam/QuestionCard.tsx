"use client";

import React from "react";
import { Question, QuestionOption } from "@/types";
import { DIFFICULTY_TIER_META, normalizeQuestionDifficulty } from "@/lib/practiceProgression";
import { 
  CheckCircle2, 
  XCircle, 
  Bookmark, 
  Bot, 
  BookOpen, 
  AlertTriangle,
  HelpCircle,
  Send
} from "lucide-react";

interface QuestionCardProps {
  question: Question;
  selectedOptionId?: string | null;
  onSelectOption: (optionId: 'A' | 'B' | 'C' | 'D') => void;
  isSubmitted?: boolean;
  onSubmitAnswer?: () => void;
  onResetAnswer?: () => void;
  showImmediateFeedback?: boolean; // true in Practice Mode, false in Timed Mock Mode
  isFlaggedForReview?: boolean;
  onToggleFlag?: () => void;
  onOpenAiTutor?: () => void;
  onNextQuestion?: () => void;
  questionNumber?: number;
  totalQuestions?: number;
}

export function QuestionCard({
  question,
  selectedOptionId,
  onSelectOption,
  isSubmitted = false,
  onSubmitAnswer,
  onResetAnswer,
  showImmediateFeedback = true,
  isFlaggedForReview = false,
  onToggleFlag,
  onOpenAiTutor,
  onNextQuestion,
  questionNumber = 1,
  totalQuestions = 1,
}: QuestionCardProps) {
  const hasSelected = !!selectedOptionId;
  const showFeedback = showImmediateFeedback && isSubmitted;
  const difficultyTier = normalizeQuestionDifficulty(question);
  const difficultyMeta = DIFFICULTY_TIER_META[difficultyTier];
  const difficultyBadgeClass =
    difficultyTier === "ADVANCED"
      ? "bg-violet-100 dark:bg-violet-950/60 text-violet-900 dark:text-violet-200 border-violet-300 dark:border-violet-700"
      : difficultyTier === "STANDARD"
      ? "bg-sky-100 dark:bg-sky-950/60 text-sky-900 dark:text-sky-200 border-sky-300 dark:border-sky-700"
      : "bg-indigo-100 dark:bg-indigo-950/60 text-indigo-900 dark:text-indigo-200 border-indigo-300 dark:border-indigo-700";

  // Selected option details
  const selectedOption = question.options.find((o) => o.option_id === selectedOptionId);
  const isCorrect = selectedOption?.is_correct ?? false;

  return (
    <div className="bg-canvas-pure rounded-xl border border-canvas-border shadow-card p-4 sm:p-6 relative">
      {/* Top Meta Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-canvas-border text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono font-bold text-xs px-2.5 py-1 rounded bg-indigo-900 text-cyan-400">
            Q {questionNumber} / {totalQuestions}
          </span>
          <span className="font-mono text-slate-500 font-medium">
            {question.question_id}
          </span>
          <span className="hidden sm:inline-block text-slate-300">•</span>
          <span className="hidden sm:inline-block font-semibold text-slate-700">
            {question.subject_name}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Mark for Review / Flag Question Button */}
          {onToggleFlag && (
            <button
              type="button"
              onClick={onToggleFlag}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                isFlaggedForReview
                  ? "bg-amber-500 text-white border-amber-600 shadow-xs"
                  : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-amber-50 dark:hover:bg-amber-950/40 hover:border-amber-300"
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${isFlaggedForReview ? "fill-white" : ""}`} />
              <span>
                {isFlaggedForReview
                  ? "Flagged for Review"
                  : showFeedback
                  ? "Flag Question / Answer"
                  : "Mark for Review"}
              </span>
            </button>
          )}

          {/* Ask AI Tutor Button */}
          {onOpenAiTutor && (
            <button
              onClick={onOpenAiTutor}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-50 text-cyan-800 border border-cyan-300 hover:bg-cyan-100 transition-all shadow-xs"
            >
              <Bot className="w-3.5 h-3.5 text-cyan-600" />
              <span>Ask RAG Ground Tutor</span>
            </button>
          )}
        </div>
      </div>

      {/* Subtopic & Difficulty Tier Pills */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-indigo-900 dark:text-indigo-200 bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-100 dark:border-indigo-800 px-2.5 py-0.5 rounded-md">
          <BookOpen className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />
          {question.sub_topic_name}
        </span>
        <span
          className={`inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md border ${difficultyBadgeClass}`}
        >
          {difficultyMeta.badgeLabel}
        </span>
      </div>

      {/* Question Text */}
      <h2 className="text-base sm:text-lg font-semibold text-slate-900 leading-snug mb-6">
        {question.question_text}
      </h2>

      {/* Options List */}
      <div className="space-y-3">
        {question.options.map((option: QuestionOption) => {
          const isSelected = selectedOptionId === option.option_id;
          const isOptionCorrect = option.is_correct;

          // Styling based on submitted state vs selection state
          let containerClass = "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-900 dark:text-slate-100 cursor-pointer";
          let badgeClass = "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700";

          if (showFeedback) {
            // Evaluated state after clicking "Submit Answer"
            if (isOptionCorrect) {
              containerClass = "border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-200 font-medium";
              badgeClass = "bg-emerald-600 text-white border-emerald-600";
            } else if (isSelected && !isOptionCorrect) {
              containerClass = "border-red-500 bg-red-50/70 dark:bg-red-950/40 text-red-950 dark:text-red-200 font-medium";
              badgeClass = "bg-red-600 text-white border-red-600";
            } else {
              containerClass = "border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/40 text-slate-400 dark:text-slate-500 opacity-60";
              badgeClass = "bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 border-slate-200 dark:border-slate-800";
            }
          } else if (isSelected) {
            // Selected state before submission: allow changing freely!
            containerClass = "border-cyan-500 bg-cyan-50/50 dark:bg-cyan-950/40 text-indigo-950 dark:text-cyan-200 font-semibold shadow-xs ring-2 ring-cyan-500/30 cursor-pointer";
            badgeClass = "bg-cyan-500 text-indigo-950 border-cyan-500 font-bold";
          }

          return (
            <button
              key={option.option_id}
              onClick={() => onSelectOption(option.option_id)}
              disabled={showFeedback}
              className={`w-full text-left p-4 rounded-xl border transition-all flex items-start gap-3.5 ${containerClass}`}
            >
              <div
                className={`w-6 h-6 rounded-lg flex items-center justify-center font-mono font-bold text-xs flex-shrink-0 border mt-0.5 ${badgeClass}`}
              >
                {option.option_id}
              </div>

              <div className="flex-1 text-xs sm:text-sm leading-relaxed">
                {option.text}
              </div>

              {/* Status Icons */}
              {showFeedback ? (
                <div className="flex-shrink-0 pt-0.5">
                  {isOptionCorrect ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  ) : isSelected ? (
                    <XCircle className="w-5 h-5 text-red-600" />
                  ) : null}
                </div>
              ) : isSelected ? (
                <div className="flex-shrink-0 pt-0.5">
                  <div className="w-4 h-4 rounded-full border-2 border-cyan-500 flex items-center justify-center">
                    <div className="w-2 h-2 rounded-full bg-cyan-500"></div>
                  </div>
                </div>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Submit Answer Action Row (When NOT yet submitted) */}
      {!showFeedback && onSubmitAnswer && (
        <div className="mt-5 pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-fadeIn">
          <div className="text-xs">
            {hasSelected ? (
              <span className="flex items-center gap-1.5 text-cyan-900 font-medium">
                <span className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse"></span>
                Option <strong className="font-mono text-cyan-700">{selectedOptionId}</strong> selected. You may change your choice above before submitting.
              </span>
            ) : (
              <span className="text-slate-400">
                Click an option above to select your answer.
              </span>
            )}
          </div>

          <button
            onClick={onSubmitAnswer}
            disabled={!hasSelected}
            className={`w-full sm:w-auto px-6 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-sm ${
              hasSelected
                ? "bg-cyan-500 hover:bg-cyan-400 text-indigo-950 shadow-glow cursor-pointer"
                : "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed"
            }`}
          >
            <Send className="w-4 h-4" />
            <span>Submit Answer</span>
          </button>
        </div>
      )}

      {/* Answer Assessment Banner (Shown ONLY after submitting) */}
      {showFeedback && (
        <div className="mt-5 space-y-4 animate-fadeIn">
          {isCorrect ? (
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-950 dark:text-emerald-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs font-bold">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                <span>Correct! Option {selectedOptionId} is the correct answer.</span>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-red-500/10 dark:bg-red-950/40 border border-red-500/30 text-red-950 dark:text-red-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs font-bold">
                <XCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0" />
                <span>
                  {hasSelected 
                    ? `Incorrect selection (Option ${selectedOptionId}). Review the explanation below.`
                    : "Question Unanswered (Time expired before answer selection). Review the correct answer and explanation below."}
                </span>
              </div>
            </div>
          )}

          {/* Option-by-Option Rationale Box (Revealed only after submission) */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-950 dark:text-white flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                Option-by-Option Explanation
              </h3>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                {question.subject_name} • {question.sub_topic_name}
              </span>
            </div>

            <div className="space-y-2.5">
              {question.options.map((opt) => (
                <div
                  key={opt.option_id}
                  className={`p-3 rounded-lg text-xs leading-relaxed border ${
                    opt.is_correct
                      ? "bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-950 dark:text-emerald-200"
                      : "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200"
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span
                      className={`font-mono font-bold px-1.5 py-0.2 rounded text-[10px] ${
                        opt.is_correct
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200"
                      }`}
                    >
                      Option {opt.option_id}
                    </span>
                    <span className="font-semibold">
                      {opt.is_correct ? "Correct Answer" : "Incorrect"}
                    </span>
                  </div>
                  <p>{opt.explanation}</p>
                </div>
              ))}
            </div>

            <div className="mt-4 p-3 rounded-lg bg-indigo-900 text-white flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2">
                <Bot className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                <span className="text-xs font-medium">
                  Spot an issue with this question or answer, or need a deeper explanation?
                </span>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {onToggleFlag && (
                  <button
                    type="button"
                    onClick={onToggleFlag}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-bold text-xs transition-colors cursor-pointer ${
                      isFlaggedForReview
                        ? "bg-amber-500 text-indigo-950"
                        : "bg-indigo-800 hover:bg-amber-500 hover:text-indigo-950 text-amber-300 border border-amber-400/40"
                    }`}
                  >
                    <Bookmark className={`w-3.5 h-3.5 ${isFlaggedForReview ? "fill-indigo-950" : ""}`} />
                    <span>{isFlaggedForReview ? "Flagged (Edit)" : "Flag Question / Answer"}</span>
                  </button>
                )}
                {onOpenAiTutor && (
                  <button
                    type="button"
                    onClick={onOpenAiTutor}
                    className="px-3 py-1.5 rounded bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs transition-colors cursor-pointer"
                  >
                    Ask Ground Tutor
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
