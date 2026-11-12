"use client";

import React, { useState } from "react";
import Link from "next/link";
import { SUBJECTS } from "@/lib/data/subjects";
import { Question, SubjectCode } from "@/types";
import { QuestionBankManager } from "@/lib/questionBank";
import { 
  Sparkles, 
  Send, 
  CheckCircle2, 
  BookOpen, 
  ArrowLeft, 
  Database,
  Bot
} from "lucide-react";

export default function AdminQuestionGeneratorPage() {
  const [selectedSubject, setSelectedSubject] = useState<SubjectCode>("POF_H");
  const [difficulty, setDifficulty] = useState<"STANDARD" | "EXAM_STANDARD" | "ADVANCED">("EXAM_STANDARD");
  const [draftingPrompt, setDraftingPrompt] = useState("");
  const [generating, setGenerating] = useState(false);
  const [generatedQuestion, setGeneratedQuestion] = useState<Question | null>(null);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const activeSubjectObj = SUBJECTS.find((s) => s.code === selectedSubject) || SUBJECTS[0];

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    setSavedSuccess(false);

    try {
      const res = await fetch("/api/generate-question", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectCode: selectedSubject,
          topicName: activeSubjectObj.name,
          difficulty,
          prompt: draftingPrompt,
        }),
      });

      const data = await res.json();
      setGeneratedQuestion(data.question);
    } catch (err) {
      console.error(err);
    } finally {
      setGenerating(false);
    }
  };

  const handlePushToBank = () => {
    if (generatedQuestion) {
      QuestionBankManager.addQuestion(generatedQuestion);
    }
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
    }, 4000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fadeIn pb-12">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl border border-canvas-border p-6 shadow-card flex items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-cyan-100 text-cyan-900 uppercase">
              AI Drafting Pipeline
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs text-slate-500 font-semibold">Human-in-the-Loop Review</span>
          </div>
          <h1 className="text-2xl font-black text-indigo-950 tracking-tight">
            AI-Assisted Question Generator
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Draft compliant, rotary-isolated examination questions conforming strictly to the PRD 5.1 JSON schema.
          </p>
        </div>

        <Link
          href="/admin/questions"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Bank</span>
        </Link>
      </div>

      {/* Generator Configuration Form */}
      <div className="bg-white rounded-2xl border border-canvas-border p-6 shadow-card">
        <form onSubmit={handleGenerate} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Target Subject
              </label>
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value as SubjectCode)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-medium text-slate-800 bg-slate-50 focus:outline-none focus:border-cyan-500"
              >
                {SUBJECTS.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.code} - {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Difficulty Level
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as any)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-medium text-slate-800 bg-slate-50 focus:outline-none focus:border-cyan-500"
              >
                <option value="EXAM_STANDARD">Exam Standard (Official SACAA standard)</option>
                <option value="STANDARD">Standard Revision</option>
                <option value="ADVANCED">Advanced Commercial/Scenario</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Focus Aerodynamic Phenomenon or Technical Directive
            </label>
            <input
              type="text"
              value={draftingPrompt}
              onChange={(e) => setDraftingPrompt(e.target.value)}
              placeholder="e.g. Transverse flow effect roll tendency during ETL transition at 16–24 knots"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <button
            type="submit"
            disabled={generating}
            className="w-full py-3 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-glow disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4 text-indigo-950" />
            <span>{generating ? "Drafting with Helicopter Syllabi Schema..." : "Generate Compliant Question Draft"}</span>
          </button>
        </form>
      </div>

      {/* Generated Question Draft Preview */}
      {generatedQuestion && (
        <div className="bg-white rounded-2xl border border-cyan-400 p-6 sm:p-8 shadow-lg space-y-6 animate-fadeIn">
          <div className="flex items-center justify-between pb-4 border-b border-canvas-border">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-indigo-900 text-cyan-400">
                {generatedQuestion.question_id}
              </span>
              <span className="text-xs font-bold text-indigo-950">
                {generatedQuestion.sub_topic_name}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                STATUS: DRAFT
              </span>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-2">Question Text:</h3>
            <p className="text-xs sm:text-sm text-slate-800 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-200">
              {generatedQuestion.question_text}
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-3">
              Generated Options & Rationales (Schema Conforming):
            </h3>
            <div className="space-y-3">
              {generatedQuestion.options.map((opt) => (
                <div
                  key={opt.option_id}
                  className={`p-3.5 rounded-xl border text-xs leading-relaxed ${
                    opt.is_correct
                      ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-950 dark:text-emerald-200"
                      : "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200"
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span
                      className={`font-mono font-bold text-[10px] px-2 py-0.5 rounded ${
                        opt.is_correct ? "bg-emerald-600 text-white" : "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200"
                      }`}
                    >
                      Option {opt.option_id}
                    </span>
                    <span className="font-semibold">
                      {opt.is_correct ? "Aerodynamically Correct" : "Distractor"}
                    </span>
                  </div>
                  <div className="font-medium text-slate-900 dark:text-slate-100 mb-1">{opt.text}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 italic">{opt.explanation}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs">
            <span className="font-mono text-cyan-800 bg-cyan-50 px-2 py-0.5 rounded border border-cyan-200">
              {generatedQuestion.syllabus_reference}
            </span>

            <button
              onClick={handlePushToBank}
              className="px-5 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-cyan-400 font-bold text-xs flex items-center gap-2 shadow-sm transition-colors"
            >
              <Database className="w-4 h-4" />
              <span>Push to Super Admin Review Queue</span>
            </button>
          </div>

          {savedSuccess && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold flex items-center gap-2 animate-fadeIn">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Question successfully appended to database review queue (Status: DRAFT).</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
