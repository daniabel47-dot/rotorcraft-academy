"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { SUBJECTS } from "@/lib/data/subjects";
import { TelemetryManager } from "@/lib/telemetry";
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
  Play
} from "lucide-react";
import { formatScoreBg } from "@/lib/utils";

export default function StudentAnalyticsPage() {
  const [subjectScores, setSubjectScores] = useState<Record<SubjectCode, any>>({} as any);
  const [subtopics, setSubtopics] = useState<Record<string, SubTopicPerformance>>({});
  const [sessions, setSessions] = useState<TestSession[]>([]);
  const [overallAvg, setOverallAvg] = useState<number>(80.8);

  useEffect(() => {
    const loadData = () => {
      const scores = TelemetryManager.getSubjectScores();
      const perfs = TelemetryManager.getSubTopicPerformance();
      const sess = TelemetryManager.getTestSessions();
      const avg = TelemetryManager.getOverallAverage();

      setSubjectScores(scores);
      setSubtopics(perfs);
      setSessions(sess);
      if (avg > 0) setOverallAvg(avg);
    };

    loadData();
    window.addEventListener("rotorcraft_telemetry_updated", loadData);
    return () => window.removeEventListener("rotorcraft_telemetry_updated", loadData);
  }, []);

  return (
    <div className="space-y-8 animate-fadeIn pb-12">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-canvas-border p-6 sm:p-8 shadow-card flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="font-mono text-xs font-bold text-cyan-600 uppercase tracking-wider block mb-1">
            Exam Readiness Telemetry
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-indigo-950 tracking-tight">
            Comprehensive Performance Analytics
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Real-time tracking toward official SACAA Ground Theory Sign-Off certification.
          </p>
        </div>

        <div className="text-right">
          <span className="text-[11px] uppercase font-semibold text-slate-500 block">Overall Passing Average</span>
          <span className={`text-4xl font-black font-mono ${overallAvg >= 75 ? "text-emerald-600" : "text-amber-600"}`}>
            {overallAvg.toFixed(1)}%
          </span>
        </div>
      </div>

      {/* Subject Performance Bars */}
      <div className="bg-white rounded-2xl border border-canvas-border p-6 shadow-card">
        <h3 className="text-sm font-bold uppercase tracking-wider text-indigo-950 mb-6 flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-cyan-600" />
          8-Subject Moving Mastery vs 75% Benchmark
        </h3>

        <div className="space-y-4">
          {SUBJECTS.map((s) => {
            const data = subjectScores[s.code] || { score: 75, hours: 2.0 };
            const isAbove = data.score >= 75;
            return (
              <div key={s.code} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-800">
                    {s.code} • {s.name}
                  </span>
                  <span className={`font-mono font-bold px-2 py-0.5 rounded text-[11px] ${formatScoreBg(data.score)}`}>
                    {data.score}%
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-3 relative overflow-hidden">
                  {/* Benchmark 75% vertical marker */}
                  <div className="absolute left-[75%] top-0 bottom-0 w-[2px] bg-slate-400 z-10" title="75% SACAA Pass Mark"></div>
                  <div
                    className={`h-3 rounded-full transition-all ${isAbove ? "bg-cyan-500" : "bg-red-500"}`}
                    style={{ width: `${data.score}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-4 flex items-center justify-end gap-2 text-[11px] text-slate-500 font-mono">
          <div className="w-2.5 h-2.5 bg-slate-400 rounded-xs"></div>
          <span>Vertical marker denotes official 75% SACAA Pass Line</span>
        </div>
      </div>

      {/* Completed Test Sessions History (Requirement 1) */}
      <div className="bg-white rounded-2xl border border-canvas-border p-6 shadow-card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-indigo-950 flex items-center gap-2">
            <History className="w-4 h-4 text-cyan-600" />
            Saved Examination Session Records
          </h3>
          <span className="text-xs text-slate-400 font-mono font-semibold">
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
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs ${
                      passed ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"
                    }`}>
                      {passed ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                    </div>
                    <div>
                      <div className="font-bold text-slate-900 flex items-center gap-2">
                        <span>{sess.mode === "MOCK" ? "SACAA Timed Mock" : "Targeted Weak Area Drill"}</span>
                        {sess.subject_code && (
                          <span className="font-mono text-[10px] px-1.5 py-0.2 rounded bg-indigo-900 text-cyan-400">
                            {sess.subject_code}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        {dateStr} • {sess.total_questions} Questions Tested
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-auto">
                    <span className={`font-mono font-bold px-2.5 py-1 rounded border text-xs ${formatScoreBg(sess.score_percentage)}`}>
                      {sess.score_percentage.toFixed(1)}%
                    </span>
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                      passed ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"
                    }`}>
                      {passed ? "PASSED" : "FAILED"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-8 text-center text-slate-500 text-xs border border-dashed border-slate-200 rounded-xl">
            <Clock className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p>No test sessions completed yet. Take a Timed Mock or Weak Area Drill to record sessions.</p>
            <div className="mt-3 flex justify-center gap-3">
              <Link
                href="/student/mock-exam"
                className="px-3.5 py-1.5 rounded-lg bg-indigo-900 text-cyan-400 font-bold text-xs inline-flex items-center gap-1"
              >
                Take Timed Mock
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Subtopics Detail */}
      <div className="bg-white rounded-2xl border border-canvas-border p-6 shadow-card">
        <h3 className="text-sm font-bold uppercase tracking-wider text-indigo-950 mb-4 flex items-center gap-2">
          <Target className="w-4 h-4 text-cyan-600" />
          Detailed Sub-Topic Competency Registry
        </h3>
        <div className="grid sm:grid-cols-2 gap-4">
          {Object.values(subtopics).map((topic) => {
            const isWeak = topic.percentage < 75;
            return (
              <div
                key={topic.sub_topic_id}
                className={`p-4 rounded-xl border flex items-center justify-between text-xs ${
                  isWeak ? "border-amber-300 bg-amber-50/50" : "border-slate-200 bg-slate-50/50"
                }`}
              >
                <div>
                  <div className="font-bold text-slate-900">{topic.sub_topic_name}</div>
                  <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                    {topic.subject_code} • {topic.correct_count} / {topic.total_attempted} attempts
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
