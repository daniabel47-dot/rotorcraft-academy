"use client";

import React from "react";
import Link from "next/link";
import { SUBJECTS } from "@/lib/data/subjects";
import { MOCK_PERFORMANCE_HISTORY } from "@/lib/data/mockStore";
import { 
  BarChart3, 
  Award, 
  TrendingUp, 
  Clock, 
  Target, 
  CheckCircle2, 
  AlertTriangle,
  ArrowRight
} from "lucide-react";
import { formatScoreBg } from "@/lib/utils";

export default function StudentAnalyticsPage() {
  const subjectAverages = [
    { code: "POF_H", name: "Principles of Flight", score: 79, status: "PASSING" },
    { code: "ATG_H", name: "Aircraft Technical & General", score: 82, status: "PASSING" },
    { code: "FPP_H", name: "Flight Planning & Performance", score: 76, status: "PASSING" },
    { code: "ALW_H", name: "Air Law & Operational Proc", score: 85, status: "PASSING" },
    { code: "MET_H", name: "Meteorology", score: 77, status: "PASSING" },
    { code: "HP_H", name: "Human Performance", score: 84, status: "PASSING" },
    { code: "NAV_H", name: "Navigation", score: 75, status: "PASSING" },
    { code: "COM_H", name: "Radiotelephony / Comms", score: 88, status: "PASSING" },
  ];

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
          <span className="text-4xl font-black font-mono text-emerald-600">80.8%</span>
        </div>
      </div>

      {/* Subject Performance Bars */}
      <div className="bg-white rounded-2xl border border-canvas-border p-6 shadow-card">
        <h3 className="text-sm font-bold uppercase tracking-wider text-indigo-950 mb-6 flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-cyan-600" />
          8-Subject Moving Mastery vs 75% Benchmark
        </h3>

        <div className="space-y-4">
          {subjectAverages.map((s) => {
            const isAbove = s.score >= 75;
            return (
              <div key={s.code} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-800">
                    {s.code} • {s.name}
                  </span>
                  <span className={`font-mono font-bold px-2 py-0.5 rounded text-[11px] ${formatScoreBg(s.score)}`}>
                    {s.score}%
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-3 relative overflow-hidden">
                  {/* Benchmark 75% vertical marker */}
                  <div className="absolute left-[75%] top-0 bottom-0 w-[2px] bg-slate-400 z-10" title="75% SACAA Pass Mark"></div>
                  <div
                    className={`h-3 rounded-full transition-all ${isAbove ? "bg-cyan-500" : "bg-red-500"}`}
                    style={{ width: `${s.score}%` }}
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

      {/* Subtopics Detail */}
      <div className="bg-white rounded-2xl border border-canvas-border p-6 shadow-card">
        <h3 className="text-sm font-bold uppercase tracking-wider text-indigo-950 mb-4 flex items-center gap-2">
          <Target className="w-4 h-4 text-cyan-600" />
          Detailed Sub-Topic Competency Registry
        </h3>
        <div className="grid sm:grid-cols-2 gap-4">
          {Object.values(MOCK_PERFORMANCE_HISTORY).map((topic) => {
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
