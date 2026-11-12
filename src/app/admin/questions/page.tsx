"use client";

import React, { useState } from "react";
import Link from "next/link";
import { INITIAL_QUESTIONS } from "@/lib/data/initialQuestions";
import { SUBJECTS } from "@/lib/data/subjects";
import { Question, SubjectCode } from "@/types";
import { 
  Database, 
  Plus, 
  Search, 
  Filter, 
  CheckCircle2, 
  Clock, 
  Sparkles, 
  Trash2, 
  Edit3, 
  ChevronRight,
  BookOpen
} from "lucide-react";

export default function AdminQuestionsPage() {
  const [questions, setQuestions] = useState<Question[]>(INITIAL_QUESTIONS);
  const [selectedSubject, setSelectedSubject] = useState<SubjectCode | "ALL">("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "APPROVED" | "DRAFT">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeQuestion, setActiveQuestion] = useState<Question | null>(null);

  const filtered = questions.filter((q) => {
    if (selectedSubject !== "ALL" && q.subject_code !== selectedSubject) return false;
    if (statusFilter !== "ALL" && q.status !== statusFilter) return false;
    if (searchQuery) {
      const qLower = searchQuery.toLowerCase();
      return (
        q.question_text.toLowerCase().includes(qLower) ||
        q.question_id.toLowerCase().includes(qLower) ||
        q.sub_topic_name.toLowerCase().includes(qLower)
      );
    }
    return true;
  });

  const handleApprove = (questionId: string) => {
    setQuestions((prev) =>
      prev.map((q) => (q.question_id === questionId ? { ...q, status: "APPROVED" } : q))
    );
    if (activeQuestion?.question_id === questionId) {
      setActiveQuestion((prev) => (prev ? { ...prev, status: "APPROVED" } : null));
    }
  };

  const handleDelete = (questionId: string) => {
    if (!confirm(`Are you sure you want to delete ${questionId}?`)) return;
    setQuestions((prev) => prev.filter((q) => q.question_id !== questionId));
    if (activeQuestion?.question_id === questionId) {
      setActiveQuestion(null);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl border border-canvas-border p-6 shadow-card flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="font-mono text-xs font-bold text-cyan-600 uppercase tracking-wider block mb-1">
            Standardized Schema Database
          </span>
          <h1 className="text-2xl font-black text-indigo-950 tracking-tight">
            Question Bank Master CRUD
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage, review, edit, and approve multiple-choice exam questions conforming to PRD 5.1 specifications.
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
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl border border-canvas-border p-4 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          {/* Search */}
          <div className="relative min-w-[240px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by ID, keyword, or topic..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:border-cyan-500"
            />
          </div>

          {/* Subject Filter */}
          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value as SubjectCode | "ALL")}
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-700 bg-slate-50 focus:outline-none"
          >
            <option value="ALL">All Subjects</option>
            {SUBJECTS.map((s) => (
              <option key={s.code} value={s.code}>
                {s.code} - {s.shortName}
              </option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-700 bg-slate-50 focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="APPROVED">Approved</option>
            <option value="DRAFT">Draft</option>
          </select>
        </div>

        <div className="text-xs font-mono text-slate-500 font-semibold">
          Showing {filtered.length} of {questions.length} Questions
        </div>
      </div>

      {/* Two Column Layout: Questions List and Detail Inspector */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Questions Table */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-canvas-border shadow-card overflow-hidden">
          <div className="divide-y divide-slate-100 max-h-[680px] overflow-y-auto">
            {filtered.map((q) => {
              const isSelected = activeQuestion?.question_id === q.question_id;
              return (
                <div
                  key={q.question_id}
                  onClick={() => setActiveQuestion(q)}
                  className={`p-4 transition-all cursor-pointer ${
                    isSelected ? "bg-cyan-50/60 border-l-4 border-cyan-500" : "hover:bg-slate-50/80"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] font-bold px-1.5 py-0.2 rounded bg-indigo-900 text-cyan-400">
                        {q.question_id}
                      </span>
                      <span className="text-[10px] font-mono text-slate-500">
                        {q.subject_code}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                          q.status === "APPROVED"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {q.status}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs font-semibold text-slate-900 line-clamp-2 leading-relaxed">
                    {q.question_text}
                  </p>

                  <div className="mt-2 flex items-center justify-between text-[10px] text-slate-500">
                    <span className="truncate max-w-[280px]">{q.sub_topic_name}</span>
                    <span className="font-mono text-cyan-700 font-semibold">{q.options.length} options</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Question Detail Inspector */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-canvas-border shadow-card p-6">
          {activeQuestion ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-canvas-border">
                <div>
                  <span className="font-mono text-xs font-bold text-indigo-900">
                    {activeQuestion.question_id}
                  </span>
                  <div className="text-[11px] text-slate-500 font-medium">
                    {activeQuestion.subject_name}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {activeQuestion.status === "DRAFT" && (
                    <button
                      onClick={() => handleApprove(activeQuestion.question_id)}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1 shadow-xs"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(activeQuestion.question_id)}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                    title="Delete Question"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Sub-Topic Classification
                </span>
                <div className="text-xs font-bold text-slate-900 bg-slate-50 p-2 rounded-lg border border-slate-200">
                  {activeQuestion.sub_topic_name} ({activeQuestion.sub_topic_id})
                </div>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Question Text
                </span>
                <p className="text-xs font-semibold text-slate-900 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-200">
                  {activeQuestion.question_text}
                </p>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
                  Options & Rationales
                </span>
                <div className="space-y-2">
                  {activeQuestion.options.map((opt) => (
                    <div
                      key={opt.option_id}
                      className={`p-3 rounded-xl border text-xs leading-relaxed ${
                        opt.is_correct
                          ? "bg-emerald-50 border-emerald-300 text-emerald-950"
                          : "bg-slate-50 border-slate-200 text-slate-700"
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className={`font-mono font-bold text-[10px] px-1.5 py-0.2 rounded ${
                            opt.is_correct ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-700"
                          }`}
                        >
                          {opt.option_id}
                        </span>
                        <span className="font-bold">
                          {opt.is_correct ? "Correct Choice" : "Distractor"}
                        </span>
                      </div>
                      <p className="mb-1 font-medium">{opt.text}</p>
                      <p className="text-[11px] text-slate-500 italic">{opt.explanation}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Syllabus Reference
                </span>
                <span className="font-mono text-xs text-cyan-800 bg-cyan-50 px-2.5 py-1 rounded-md border border-cyan-200 inline-block">
                  {activeQuestion.syllabus_reference}
                </span>
              </div>
            </div>
          ) : (
            <div className="text-center py-16 text-slate-400">
              <Database className="w-10 h-10 mx-auto mb-2 opacity-50" />
              <p className="text-xs">Select any question on the left to inspect its schema and rationale.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
