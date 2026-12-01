"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { SUBJECTS } from "@/lib/data/subjects";
import { TelemetryManager } from "@/lib/telemetry";
import { ProfileManager } from "@/lib/profileManager";
import { SubTopicPerformance, TestSession, SubjectCode } from "@/types";
import { 
  BarChart3, 
  Award, 
  TrendingUp, 
  Clock, 
  Target, 
  CheckCircle2, 
  XCircle,
  AlertTriangle,
  ArrowRight,
  History,
  Play,
  ChevronRight
} from "lucide-react";
import { formatScoreBg } from "@/lib/utils";

export default function StudentAnalyticsPage() {
  const [subjectScores, setSubjectScores] = useState<Record<SubjectCode, any>>({} as any);
  const [subtopics, setSubtopics] = useState<Record<string, SubTopicPerformance>>({});
  const [sessions, setSessions] = useState<TestSession[]>([]);
  const [overallAvg, setOverallAvg] = useState<number>(() => {
    const p = ProfileManager.getProfile();
    return TelemetryManager.getOverallAverage(p?.id);
  });

  useEffect(() => {
    const loadData = () => {
      const uid = ProfileManager.getProfile()?.id;
      const scores = TelemetryManager.getSubjectScores(uid);
      const perfs = TelemetryManager.getSubTopicPerformance(uid);
      const sess = TelemetryManager.getTestSessions(uid);
      const avg = TelemetryManager.getOverallAverage(uid);

      setSubjectScores(scores);
      setSubtopics(perfs);
      setSessions(sess);
      setOverallAvg(avg);
    };

    loadData();
    window.addEventListener("rotorcraft_telemetry_updated", loadData);
    window.addEventListener("rotorcraft_profile_updated", loadData);
    return () => {
      window.removeEventListener("rotorcraft_telemetry_updated", loadData);
      window.removeEventListener("rotorcraft_profile_updated", loadData);
    };
  }, []);

  return (
    <div className="space-y-8 animate-fadeIn pb-12">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-6 sm:p-8 shadow-card flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="font-mono text-xs font-bold text-cyan-600 dark:text-cyan-400 uppercase tracking-wider block mb-1">
            Exam Readiness Telemetry
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-indigo-950 dark:text-white tracking-tight">
            Comprehensive Performance Analytics
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
            Real-time tracking toward official SACAA Ground Theory Sign-Off certification.
          </p>
        </div>

        <div className="text-right">
          <span className="text-[11px] uppercase font-semibold text-slate-500 dark:text-slate-400 block">Overall Passing Average</span>
          <span className={`text-4xl font-black font-mono ${overallAvg >= 75 ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"}`}>
            {overallAvg.toFixed(1)}%
          </span>
        </div>
      </div>

      {/* Subject Performance Bars */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-6 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-6">
          <h3 className="text-sm font-bold uppercase tracking-wider text-indigo-950 dark:text-white flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            8-Subject Moving Mastery vs 75% Benchmark
          </h3>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
            Click any subject name to view test history & metrics
          </span>
        </div>

        <div className="space-y-4">
          {SUBJECTS.map((s) => {
            const comingSoon = s.isComingSoon === true;
            const data = subjectScores[s.code] || { score: 0, hours: 0, totalAnswered: 0 };
            const hasStarted = (data.totalAnswered && data.totalAnswered > 0) || data.hours > 0 || data.score > 0;
            const isAbove = data.score >= 75;
            if (comingSoon) {
              return (
                <div key={s.code} className="space-y-1.5 opacity-70">
                  <div className="flex items-center justify-between text-xs">
                    <div className="font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <span className="font-mono text-slate-500 dark:text-slate-400 font-extrabold">{s.code}</span>
                      <span className="text-slate-400 dark:text-slate-500">•</span>
                      <span>{s.name}</span>
                    </div>
                    <span className="font-mono font-bold px-2 py-0.5 rounded text-[10px] uppercase bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                      Coming Soon
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800/70 rounded-full h-3 relative overflow-hidden">
                    <div className="absolute left-[75%] top-0 bottom-0 w-[2px] bg-slate-300 dark:bg-slate-600 z-10"></div>
                  </div>
                </div>
              );
            }
            return (
              <div key={s.code} className="space-y-1.5 group">
                <div className="flex items-center justify-between text-xs">
                  <Link
                    href={`/student/history/${s.code}`}
                    className="font-bold text-slate-800 dark:text-slate-200 hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors flex items-center gap-1.5 cursor-pointer"
                    title={`View record of all tests taken and metrics for ${s.name}`}
                  >
                    <span className="font-mono text-cyan-600 dark:text-cyan-400 font-extrabold">{s.code}</span>
                    <span className="text-slate-400 dark:text-slate-500">•</span>
                    <span className="group-hover:underline">{s.name}</span>
                    <ChevronRight className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all text-cyan-600 dark:text-cyan-400" />
                  </Link>
                  <div className="flex items-center gap-2">
                    <span className={`font-mono font-bold px-2 py-0.5 rounded text-[11px] ${
                      !hasStarted 
                        ? "bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700" 
                        : formatScoreBg(data.score)
                    }`}>
                      {!hasStarted ? "0% (Not Started)" : `${data.score}%`}
                    </span>
                  </div>
                </div>
                <Link
                  href={`/student/history/${s.code}`}
                  className="block w-full bg-slate-100 dark:bg-slate-800 rounded-full h-3 relative overflow-hidden group cursor-pointer"
                  title={`View test records for ${s.name}`}
                >
                  {/* Benchmark 75% vertical marker */}
                  <div className="absolute left-[75%] top-0 bottom-0 w-[2px] bg-slate-400 dark:bg-slate-500 z-10" title="75% SACAA Pass Mark"></div>
                  <div
                    className={`h-3 rounded-full transition-all group-hover:brightness-110 ${!hasStarted ? "bg-slate-300 dark:bg-slate-700" : isAbove ? "bg-cyan-500" : "bg-amber-500"}`}
                    style={{ width: `${data.score}%` }}
                  />
                </Link>
              </div>
            );
          })}
        </div>
        <div className="mt-4 flex items-center justify-end gap-2 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
          <div className="w-2.5 h-2.5 bg-slate-400 dark:bg-slate-500 rounded-xs"></div>
          <span>Vertical marker denotes official 75% SACAA Pass Line</span>
        </div>
      </div>

      {/* Completed Test Sessions History (Requirement 1) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-6 shadow-card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-indigo-950 dark:text-white flex items-center gap-2">
            <History className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            Saved Examination Session Records
          </h3>
          <span className="text-xs text-slate-400 dark:text-slate-500 font-mono font-semibold">
            {sessions.length} Saved Attempts
          </span>
        </div>

        {sessions.length > 0 ? (
          <div className="space-y-3">
            {sessions.slice(0, 8).map((sess) => {
              const passed = sess.passed;
              const dateStr = new Date(sess.completed_at || sess.started_at).toLocaleDateString("en-ZA", {
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              });

              return (
                <div
                  key={sess.session_id}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs ${
                      passed ? "bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300" : "bg-red-100 dark:bg-red-950/80 text-red-800 dark:text-red-300"
                    }`}>
                      {passed ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                    </div>
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <span>{sess.mode === "MOCK" ? "SACAA Timed Mock" : sess.mode === "PRACTICE" ? "Practice Test" : "Targeted Weak Area Drill"}</span>
                        {sess.subject_code && (
                          <Link
                            href={`/student/history/${sess.subject_code}`}
                            className="font-mono text-[10px] font-bold px-1.5 py-0.2 rounded bg-indigo-900 text-cyan-400 hover:bg-cyan-500 hover:text-indigo-950 transition-colors"
                            title={`View test attempt records for ${sess.subject_code}`}
                          >
                            {sess.subject_code}
                          </Link>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                        {dateStr} • {sess.total_questions} Questions Tested
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-auto">
                    {sess.subject_code && (
                      <Link
                        href={`/student/history/${sess.subject_code}`}
                        className="text-[11px] font-bold text-cyan-600 dark:text-cyan-400 hover:underline flex items-center gap-0.5"
                      >
                        <span>History</span>
                        <ChevronRight className="w-3 h-3" />
                      </Link>
                    )}
                    <span className={`font-mono font-bold px-2.5 py-1 rounded border text-xs ${formatScoreBg(sess.score_percentage)}`}>
                      {sess.score_percentage.toFixed(1)}%
                    </span>
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                      passed ? "bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300" : "bg-red-100 dark:bg-red-950/80 text-red-800 dark:text-red-300"
                    }`}>
                      {passed ? "PASSED" : "FAILED"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-8 text-center text-slate-500 dark:text-slate-400 text-xs border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
            <Clock className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
            <p>No test sessions completed yet. Take a Timed Mock or Weak Area Drill to record sessions.</p>
            <div className="mt-3 flex justify-center gap-3">
              <Link
                href="/student/mock-exam"
                className="px-3.5 py-1.5 rounded-lg bg-indigo-900 text-cyan-400 font-bold text-xs inline-flex items-center gap-1 hover:bg-indigo-800"
              >
                Take Timed Mock
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Subtopics Detail */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-6 shadow-card">
        <h3 className="text-sm font-bold uppercase tracking-wider text-indigo-950 dark:text-white mb-4 flex items-center gap-2">
          <Target className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
          Detailed Sub-Topic Competency Registry
        </h3>
        <div className="grid sm:grid-cols-2 gap-4">
          {Object.values(subtopics).map((topic) => {
            const isWeak = topic.percentage < 75;
            return (
              <div
                key={topic.sub_topic_id}
                className={`p-4 rounded-xl border flex items-center justify-between text-xs ${
                  isWeak 
                    ? "border-amber-300 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/20" 
                    : "border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40"
                }`}
              >
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">{topic.sub_topic_name}</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                    <Link
                      href={`/student/history/${topic.subject_code}`}
                      className="font-bold text-cyan-600 dark:text-cyan-400 hover:underline"
                      title={`View all tests for ${topic.subject_code}`}
                    >
                      {topic.subject_code}
                    </Link>
                    {" "}• {topic.correct_count} / {topic.total_attempted} attempts
                  </div>
                </div>
                <div>
                  <span className={`font-mono font-bold px-2.5 py-1 rounded border text-xs ${formatScoreBg(topic.percentage)}`}>
                    {topic.percentage}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
