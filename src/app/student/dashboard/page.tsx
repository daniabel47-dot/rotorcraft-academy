"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { SUBJECTS } from "@/lib/data/subjects";
import { MOCK_USERS } from "@/lib/data/mockStore";
import { TelemetryManager } from "@/lib/telemetry";
import { SubTopicPerformance } from "@/types";
import { 
  Target, 
  RotateCw, 
  Sparkles, 
  Clock, 
  Award, 
  ChevronRight, 
  BookOpen, 
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  Flame,
  CheckCircle2,
  Bot
} from "lucide-react";
import { formatScoreBg } from "@/lib/utils";

export default function StudentDashboardPage() {
  const student = MOCK_USERS.student;

  const [subjectScores, setSubjectScores] = useState<Record<string, { score: number; hours: number }>>({
    POF_H: { score: 79, hours: 14.5 },
    ATG_H: { score: 82, hours: 8.2 },
    FPP_H: { score: 76, hours: 6.0 },
    ALW_H: { score: 85, hours: 4.8 },
    MET_H: { score: 77, hours: 5.1 },
    HP_H: { score: 84, hours: 3.2 },
    NAV_H: { score: 75, hours: 7.4 },
    COM_H: { score: 88, hours: 2.8 },
  });
  const [weakTopics, setWeakTopics] = useState<SubTopicPerformance[]>([]);
  const [overallAvg, setOverallAvg] = useState<number>(79.2);

  useEffect(() => {
    const syncTelemetry = () => {
      const scores = TelemetryManager.getSubjectScores();
      const weaks = TelemetryManager.getWeakSubTopics();
      const avg = TelemetryManager.getOverallAverage();
      setSubjectScores(scores);
      setWeakTopics(weaks);
      if (avg > 0) setOverallAvg(avg);
    };

    syncTelemetry();
    window.addEventListener("rotorcraft_telemetry_updated", syncTelemetry);
    return () => window.removeEventListener("rotorcraft_telemetry_updated", syncTelemetry);
  }, []);

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Top Greetings Banner Canvas */}
      <div className="bg-white rounded-2xl border border-canvas-border shadow-card p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden">
        <div className="relative z-10 max-w-xl">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-semibold text-cyan-600 uppercase tracking-wider">
              {student.ato_name}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-indigo-950 tracking-tight">
            Welcome back, {student.name.split(" ")[0]}!
          </h1>
          <p className="mt-1 text-slate-600 text-xs sm:text-sm">
            Your SACAA PPL(H) theoretical exam preparation trajectory is currently at{" "}
            <span className={`font-bold ${overallAvg >= 75 ? "text-emerald-700" : "text-amber-700"}`}>
              {overallAvg.toFixed(1)}% overall proficiency
            </span> (Exam-Ready Threshold: ≥ 75%).
          </p>
        </div>

        {/* Prominent Active Pass Badge */}
        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="p-3.5 rounded-xl bg-indigo-900 text-white border border-indigo-950 shadow-sm flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold">
              <Flame className="w-5 h-5 animate-pulse text-cyan-400" />
            </div>
            <div>
              <div className="text-[10px] uppercase font-semibold tracking-wider text-slate-300">
                Active Access Pass
              </div>
              <div className="font-mono text-sm font-bold text-cyan-400">
                154 Days Remaining
              </div>
            </div>
          </div>

          <Link
            href="/student/practice"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs shadow-glow transition-all"
          >
            <Sparkles className="w-4 h-4 text-indigo-950" />
            <span>Resume Practice</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Top-Pinned Amber Weak-Area Alert Banner (PRD 9.5) */}
      {weakTopics.length > 0 && (
        <div className="bg-amber-50 rounded-2xl border-2 border-amber-300 p-5 sm:p-6 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-200 text-amber-900 flex items-center justify-center flex-shrink-0 mt-0.5">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm text-amber-950">
                  Targeted Performance Alert: {weakTopics.length} Sub-Topics Scoring Below 75%
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-200 text-amber-900 font-bold">
                  NEEDS REVISION
                </span>
              </div>
              <p className="text-xs text-amber-800 mt-1">
                Sub-topics requiring reinforcement:{" "}
                <span className="font-semibold">
                  {weakTopics.map((t) => `${t.sub_topic_name} (${t.percentage}%)`).join(" • ")}
                </span>
              </p>
            </div>
          </div>

          <Link
            href="/student/weak-area-drill"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex-shrink-0 transition-colors shadow-sm"
          >
            <Target className="w-4 h-4" />
            <span>Start Weak-Area Drill</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {/* Subject Progress Grid: 8 clean white cards representing the PPL(H) subjects (PRD 9.5) */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-black text-indigo-950 tracking-tight">
              8 Core PPL(H) Subject Readiness Meters
            </h2>
            <p className="text-xs text-slate-500">
              Pass benchmark: 75% • Official SACAA Question Counts & Time Limits
            </p>
          </div>
          <Link
            href="/student/analytics"
            className="text-xs font-bold text-cyan-600 hover:underline flex items-center gap-1"
          >
            Full Analytics <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {SUBJECTS.map((s) => {
            const data = subjectScores[s.code] || { score: 70, hours: 2.0 };
            const isPassing = data.score >= 75;

            return (
              <div
                key={s.code}
                className="bg-white rounded-xl border border-canvas-border p-5 shadow-card hover:border-cyan-400 transition-all flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-indigo-900 text-cyan-400">
                      {s.code}
                    </span>
                    {/* Circular Score Gauge */}
                    <div className="flex items-center gap-1 font-mono text-xs font-bold">
                      <span className={`px-2 py-0.5 rounded border text-[11px] ${formatScoreBg(data.score)}`}>
                        {data.score}%
                      </span>
                    </div>
                  </div>

                  <h3 className="font-bold text-slate-900 text-sm mb-1 group-hover:text-cyan-600 transition-colors">
                    {s.name}
                  </h3>
                  <p className="text-slate-500 text-xs mb-4 line-clamp-2">
                    {s.description}
                  </p>
                </div>

                <div>
                  {/* Progress bar in Electric Cyan */}
                  <div className="mb-2">
                    <div className="flex justify-between text-[11px] font-mono text-slate-500 mb-1">
                      <span>Moving Avg</span>
                      <span className={isPassing ? "text-emerald-600 font-bold" : "text-amber-600 font-bold"}>
                        {isPassing ? "Passing" : "Below 75%"}
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-cyan-500 h-2 rounded-full transition-all"
                        style={{ width: `${data.score}%` }}
                      ></div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-400" />
                      {data.hours} hrs studied
                    </span>

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/student/practice?subject=${s.code}`}
                        className="text-cyan-600 font-bold hover:underline"
                        title="Practice questions"
                      >
                        Practice
                      </Link>
                      <span>•</span>
                      <Link
                        href={`/student/mock-exam?subject=${s.code}`}
                        className="text-indigo-900 font-bold hover:text-cyan-600"
                        title="Timed mock"
                      >
                        Mock
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick Access Tools Strip */}
      <div className="grid md:grid-cols-3 gap-5">
        <Link
          href="/student/practice"
          className="p-5 rounded-2xl bg-white border border-slate-200 hover:border-cyan-400 shadow-xs flex items-center gap-4 transition-all group"
        >
          <div className="w-12 h-12 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-cyan-600">
              Mode 1
            </div>
            <div className="font-bold text-slate-900 text-sm">
              Unlimited Practice Engine
            </div>
            <div className="text-[11px] text-slate-500">
              Immediate option-by-option rationale & AI drawer
            </div>
          </div>
        </Link>

        <Link
          href="/student/mock-exam"
          className="p-5 rounded-2xl bg-white border border-slate-200 hover:border-cyan-400 shadow-xs flex items-center gap-4 transition-all group"
        >
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-900 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
            <Clock className="w-6 h-6 text-cyan-600" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-indigo-900">
              Mode 2
            </div>
            <div className="font-bold text-slate-900 text-sm">
              SACAA Timed Mock Simulator
            </div>
            <div className="text-[11px] text-slate-500">
              30–45 questions • 45–60 min timer • 75% pass mark
            </div>
          </div>
        </Link>

        <Link
          href="/student/ai-tutor"
          className="p-5 rounded-2xl bg-white border border-slate-200 hover:border-cyan-400 shadow-xs flex items-center gap-4 transition-all group"
        >
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
            <Bot className="w-6 h-6 text-emerald-600" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Closed RAG
            </div>
            <div className="font-bold text-slate-900 text-sm">
              Grounded AI Ground Tutor
            </div>
            <div className="text-[11px] text-slate-500">
              FAA-H-8083-21B & SACAA syllabi citations
            </div>
          </div>
        </Link>
      </div>
    </div>
  );
}
