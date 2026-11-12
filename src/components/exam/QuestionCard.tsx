"use client";

import React from "react";
import { Question, QuestionOption } from "@/types";
import { 
  CheckCircle2, 
  XCircle, 
  Bookmark, 
  Bot, 
  BookOpen, 
  AlertTriangle,
  HelpCircle
} from "lucide-react";

interface QuestionCardProps {
  question: Question;
  selectedOptionId?: string | null;
  onSelectOption: (optionId: 'A' | 'B' | 'C' | 'D') => void;
  showImmediateFeedback?: boolean; // true in Practice Mode, false in Timed Mock Mode
  isFlaggedForReview?: boolean;
  onToggleFlag?: () => void;
  onOpenAiTutor?: () => void;
  questionNumber?: number;
  totalQuestions?: number;
}

export function QuestionCard({
  question,
  selectedOptionId,
  onSelectOption,
  showImmediateFeedback = true,
  isFlaggedForReview = false,
  onToggleFlag,
  onOpenAiTutor,
  questionNumber = 1,
  totalQuestions = 1,
}: QuestionCardProps) {
  const hasAnswered = !!selectedOptionId;

  return (
    <div className="bg-canvas-pure rounded-xl border border-canvas-border shadow-card p-6 relative">
      {/* Top Meta Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-canvas-border text-xs">
        <div className="flex items-center gap-2">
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

        <div className="flex items-center gap-2">
          {/* Mark for Review Button */}
          {onToggleFlag && (
            <button
              onClick={onToggleFlag}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                isFlaggedForReview
                  ? "bg-amber-500 text-white border-amber-600 shadow-xs"
                  : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${isFlaggedForReview ? "fill-white" : ""}`} />
              <span>{isFlaggedForReview ? "Flagged for Review" : "Mark for Review"}</span>
            </button>
          )}

          {/* Ask AI Tutor Button */}
          {onOpenAiTutor && (
            <button
              onClick={onOpenAiTutor}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-50 text-cyan-800 border border-cyan-300 hover:bg-cyan-100 transition-all shadow-xs"
            >
              <Bot className="w-3.5 h-3.5 text-cyan-600" />
              <span>Ask AI Tutor</span>
            </button>
          )}
        </div>
      </div>

      {/* Subtopic Pill */}
      <div className="mb-3">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-indigo-900 bg-indigo-50 border border-indigo-100 px-2.5 py-0.5 rounded-md">
          <BookOpen className="w-3 h-3 text-cyan-600" />
          {question.sub_topic_name}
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
          const isCorrect = option.is_correct;

          // Styling based on feedback mode
          let containerClass = "border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50";
          let badgeClass = "bg-slate-100 text-slate-700 border-slate-300";

          if (showImmediateFeedback && hasAnswered) {
            if (isCorrect) {
              containerClass = "border-emerald-500 bg-emerald-50/70 text-emerald-950 font-medium";
              badgeClass = "bg-emerald-600 text-white border-emerald-600";
            } else if (isSelected && !isCorrect) {
              containerClass = "border-red-500 bg-red-50/70 text-red-950 font-medium";
              badgeClass = "bg-red-600 text-white border-red-600";
            } else {
              containerClass = "border-slate-200 bg-slate-50/40 text-slate-400 opacity-60";
              badgeClass = "bg-slate-100 text-slate-400 border-slate-200";
            }
          } else if (isSelected) {
            containerClass = "border-cyan-500 bg-cyan-50/40 text-indigo-950 font-medium shadow-xs";
            badgeClass = "bg-cyan-500 text-indigo-950 border-cyan-500";
          }

          return (
            <button
              key={option.option_id}
              onClick={() => onSelectOption(option.option_id)}
              disabled={showImmediateFeedback && hasAnswered}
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

              {showImmediateFeedback && hasAnswered && (
                <div className="flex-shrink-0 pt-0.5">
                  {isCorrect ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  ) : isSelected ? (
                    <XCircle className="w-5 h-5 text-red-600" />
                  ) : null}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Option-by-Option Rationale Box (PRD 4.1 & 5.1: Immediately displayed below question upon answer in Practice Mode) */}
      {showImmediateFeedback && hasAnswered && (
        <div className="mt-6 pt-5 border-t border-slate-200 animate-fadeIn">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-950 flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-cyan-600" />
              Option-by-Option Rationale & Helicopter Syllabi Proof
            </h3>
            <span className="text-[11px] font-mono text-slate-500">
              {question.syllabus_reference}
            </span>
          </div>

          <div className="space-y-2.5">
            {question.options.map((opt) => (
              <div
                key={opt.option_id}
                className={`p-3 rounded-lg text-xs leading-relaxed border ${
                  opt.is_correct
                    ? "bg-emerald-50/80 border-emerald-300 text-emerald-950"
                    : "bg-slate-50 border-slate-200 text-slate-700"
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <span
                    className={`font-mono font-bold px-1.5 py-0.2 rounded text-[10px] ${
                      opt.is_correct
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    Option {opt.option_id}
                  </span>
                  <span className="font-semibold">
                    {opt.is_correct ? "Aerodynamically Correct" : "Distractor"}
                  </span>
                </div>
                <p>{opt.explanation}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 p-3 rounded-lg bg-indigo-900 text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bot className="w-4 h-4 text-cyan-400" />
              <span className="text-xs font-medium">Need deeper rotary explanation from the flight manual?</span>
            </div>
            {onOpenAiTutor && (
              <button
                onClick={onOpenAiTutor}
                className="px-3 py-1 rounded bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs transition-colors"
              >
                Ask Ground Tutor
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
