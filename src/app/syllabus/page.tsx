"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/navigation/Navbar";
import { SUBJECTS, DEFAULT_ACTIVE_SUBJECT_CODE, isComingSoonSubjectCode } from "@/lib/data/subjects";
import { SubjectCode } from "@/types";
import { BookOpen, Clock, FileCheck, CheckCircle2, ChevronRight, Sparkles } from "lucide-react";

export default function SyllabusPage() {
  const [selectedSubject, setSelectedSubject] = useState<SubjectCode>(DEFAULT_ACTIVE_SUBJECT_CODE);
  const activeSubj = SUBJECTS.find((s) => s.code === selectedSubject) || SUBJECTS[0];
  const isActiveComingSoon = isComingSoonSubjectCode(activeSubj.code);

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full">
        <div className="mb-8">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-100 text-cyan-800 text-xs font-semibold mb-3">
            <BookOpen className="w-3.5 h-3.5 text-cyan-600" />
            <span>Official SACAA Theoretical Taxonomy</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-indigo-950 tracking-tight">
            PPL(H) 8-Subject Ground Syllabus
          </h1>
          <p className="mt-2 text-slate-600 text-sm max-w-3xl">
            Explore the exact curriculum benchmarks required by the South African Civil Aviation Authority (SACAA) for Private Pilot Helicopter licensing. Every subject is 100% isolated to rotary dynamics.
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Subject Navigation Tabs */}
          <div className="lg:col-span-4 space-y-2 bg-white p-3 rounded-2xl border border-canvas-border shadow-xs">
            {SUBJECTS.map((s) => {
              const isSelected = s.code === selectedSubject;
              const comingSoon = isComingSoonSubjectCode(s.code);
              return (
                <button
                  key={s.code}
                  onClick={() => setSelectedSubject(s.code)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-center justify-between ${
                    isSelected
                      ? "bg-indigo-900 text-white border-indigo-950 shadow-sm"
                      : comingSoon
                      ? "bg-slate-50/70 text-slate-500 border-slate-200/70 hover:bg-slate-100/70"
                      : "bg-white text-slate-800 border-transparent hover:bg-slate-50"
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`font-mono text-[10px] font-bold px-1.5 py-0.2 rounded ${
                        isSelected ? "bg-cyan-500 text-indigo-950" : "bg-slate-100 text-slate-700"
                      }`}>
                        {s.code}
                      </span>
                      {comingSoon && (
                        <span className="font-mono text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 uppercase">
                          Coming Soon
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-bold">{s.name}</div>
                  </div>
                  <ChevronRight className={`w-4 h-4 ${isSelected ? "text-cyan-400" : "text-slate-400"}`} />
                </button>
              );
            })}
          </div>

          {/* Subject Detail Panel */}
          <div className="lg:col-span-8 bg-white p-6 sm:p-8 rounded-2xl border border-canvas-border shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-6 border-b border-canvas-border">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-cyan-600 uppercase tracking-wider">
                    SACAA Exam Specification
                  </span>
                  {isActiveComingSoon && (
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-300 uppercase">
                      <Clock className="w-3 h-3" />
                      Coming Soon
                    </span>
                  )}
                </div>
                <h2 className="text-2xl font-black text-indigo-950 tracking-tight mt-0.5">
                  {activeSubj.name}
                </h2>
              </div>
              <div className="flex items-center gap-3">
                <div className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-mono font-semibold text-slate-700">
                  {activeSubj.sacaaQuestionCount} Questions
                </div>
                <div className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-mono font-semibold text-slate-700">
                  {activeSubj.timeLimitMinutes} Mins
                </div>
              </div>
            </div>

            {isActiveComingSoon && (
              <div className="mt-4 p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold">Coming Soon — Resources Under Preparation</div>
                  <p className="mt-0.5 text-amber-900/90 leading-relaxed">
                    Approved SACAA PPL(H) study materials, practice questions, mock exams, and RAG Ground Tutor resources for {activeSubj.name} are coming soon.
                  </p>
                </div>
              </div>
            )}

            <p className="mt-4 text-xs sm:text-sm text-slate-600 leading-relaxed">
              {activeSubj.description}
            </p>

            <div className="mt-8">
              <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-950 mb-4">
                Sub-Topic Coverage ({activeSubj.subTopics.length} Units)
              </h3>
              <div className="space-y-3">
                {activeSubj.subTopics.map((sub, idx) => (
                  <div
                    key={sub.id}
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 hover:border-cyan-400 transition-colors"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold text-slate-900">
                        {idx + 1}. {sub.name}
                      </span>
                      <span className="text-[10px] font-mono text-cyan-700 font-semibold bg-cyan-50 px-2 py-0.5 rounded border border-cyan-200">
                        {sub.id}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {sub.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-canvas-border flex flex-wrap gap-3 items-center justify-between">
              {isActiveComingSoon ? (
                <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 font-bold text-xs">
                  <Clock className="w-4 h-4 text-amber-600" />
                  <span>{activeSubj.shortName} Practice &amp; Timed Mock — Coming Soon</span>
                </div>
              ) : (
                <>
                  <Link
                    href={`/student/practice?subject=${activeSubj.code}`}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs shadow-sm transition-all"
                  >
                    <Sparkles className="w-4 h-4 text-indigo-950" />
                    <span>Launch Practice for {activeSubj.shortName}</span>
                  </Link>
                  <Link
                    href={`/student/mock-exam?subject=${activeSubj.code}`}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-cyan-400 font-semibold text-xs transition-all"
                  >
                    <span>Take {activeSubj.shortName} Timed Mock</span>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
