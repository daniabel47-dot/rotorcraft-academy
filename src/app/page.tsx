"use client";

import React from "react";
import Link from "next/link";
import { Navbar } from "@/components/navigation/Navbar";
import { SUBJECTS } from "@/lib/data/subjects";
import { 
  RotateCw, 
  ShieldCheck, 
  Award, 
  Bot, 
  Target, 
  CheckCircle2, 
  ArrowRight, 
  BookOpen, 
  Building2, 
  Zap, 
  ChevronRight,
  Gauge,
  Sparkles,
  PlaneTakeoff,
  Users
} from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-indigo-900 text-white pt-16 pb-20 lg:pt-24 lg:pb-28 border-b border-indigo-950">
        {/* Decorative background grid and glow */}
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#06b6d4_1px,transparent_1px)] [background-size:24px_24px]"></div>
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-cyan-500/20 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            {/* Pill Badge */}
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-950/60 px-3.5 py-1 text-xs font-semibold text-cyan-300 backdrop-blur-md mb-6">
              <span className="flex h-2 w-2 rounded-full bg-cyan-400 animate-ping"></span>
              <span>Exclusively Rotary-Wing • Zero Fixed-Wing Dilution</span>
            </div>

            {/* Headline */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.1] text-white">
              The Specialized <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-cyan-300 to-sky-200">
                PPL(H) Ground School
              </span>{" "}
              Exam Platform.
            </h1>

            {/* Subheading */}
            <p className="mt-6 text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
              Generic aviation prep platforms default to fixed-wing examples, leaving helicopter students guessing. Rotorcraft Academy isolates rotary-wing dynamics across all 8 SACAA subjects—backed by an isolated, syllabus-grounded RAG AI Tutor.
            </p>

            {/* CTA Buttons */}
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href="/student/practice"
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-6 py-3.5 text-sm font-bold text-indigo-950 hover:bg-cyan-400 transition-all shadow-glow"
              >
                <Sparkles className="w-4 h-4 text-indigo-950" />
                <span>Launch Practice Engine</span>
                <ChevronRight className="w-4 h-4" />
              </Link>

              <Link
                href="/student/mock-exam"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-indigo-950/70 px-6 py-3.5 text-sm font-semibold text-white hover:bg-indigo-800 transition-all"
              >
                <Gauge className="w-4 h-4 text-cyan-400" />
                <span>SACAA Timed Mock Simulator</span>
              </Link>
            </div>

            {/* Key Regulatory Trust Metrics */}
            <div className="mt-12 pt-8 border-t border-indigo-800/60 grid grid-cols-2 sm:grid-cols-4 gap-6 text-xs">
              <div>
                <span className="block font-mono text-2xl font-bold text-cyan-400">8 / 8</span>
                <span className="text-slate-400">PPL(H) Syllabi Covered</span>
              </div>
              <div>
                <span className="block font-mono text-2xl font-bold text-cyan-400">75%</span>
                <span className="text-slate-400">Hardcoded Pass Threshold</span>
              </div>
              <div>
                <span className="block font-mono text-2xl font-bold text-cyan-400">100%</span>
                <span className="text-slate-400">Rotary Isolated Theory</span>
              </div>
              <div>
                <span className="block font-mono text-2xl font-bold text-cyan-400">RAG AI</span>
                <span className="text-slate-400">FAA & SACAA Grounded</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Why Rotorcraft Academy (The Problem vs Solution) */}
      <section className="py-16 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-600 mb-2">
            Why Generic Aviation Prep Fails Helicopter Students
          </h2>
          <h3 className="text-3xl font-black text-indigo-950 tracking-tight">
            Built From the Rotor Mast Down
          </h3>
          <p className="mt-3 text-slate-600 text-sm">
            Existing test-prep sites treat rotary wing as an afterthought. We built an environment entirely devoted to rotorcraft dynamics.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {/* Card 1 */}
          <div className="bg-canvas-pure p-8 rounded-2xl border border-canvas-border shadow-card hover:shadow-cardHover transition-all">
            <div className="w-12 h-12 rounded-xl bg-cyan-50 border border-cyan-200 text-cyan-600 flex items-center justify-center mb-6">
              <RotateCw className="w-6 h-6 animate-[spin_10s_linear_infinite]" />
            </div>
            <h4 className="text-lg font-bold text-indigo-950 mb-2">100% Pure Rotary Dynamics</h4>
            <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">
              No questions about rudder trim or fixed-wing stall strips. Every single question covers coning angles, Coriolis lead/lag hunting, gyroscopic phase lag, dissymmetry of lift, Vuichard VRS recovery, and autorotation.
            </p>
          </div>

          {/* Card 2 */}
          <div className="bg-canvas-pure p-8 rounded-2xl border border-canvas-border shadow-card hover:shadow-cardHover transition-all">
            <div className="w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-900 flex items-center justify-center mb-6">
              <Bot className="w-6 h-6 text-cyan-600" />
            </div>
            <h4 className="text-lg font-bold text-indigo-950 mb-2">Closed RAG Ground School AI</h4>
            <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">
              Our AI Ground Tutor draws strictly from verified textbooks: FAA-H-8083-21B, SACAA syllabi, and official POHs. Hallucinations and generic AI babble are strictly locked out with citation enforcement.
            </p>
          </div>

          {/* Card 3 */}
          <div className="bg-canvas-pure p-8 rounded-2xl border border-canvas-border shadow-card hover:shadow-cardHover transition-all">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mb-6">
              <Building2 className="w-6 h-6" />
            </div>
            <h4 className="text-lg font-bold text-indigo-950 mb-2">ATO Flight School Sign-Offs</h4>
            <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">
              Flight schools track cohorts in real-time. When a student averages ≥ 75% across all 8 subjects, the platform automatically generates the official SACAA Ground Theory Clearance Certificate (PDF).
            </p>
          </div>
        </div>
      </section>

      {/* 8 Core Subjects Grid */}
      <section className="py-16 bg-slate-100/70 border-y border-canvas-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-600 block mb-1">
                Full Regulatory Scope
              </span>
              <h3 className="text-3xl font-black text-indigo-950 tracking-tight">
                All 8 SACAA PPL(H) Core Subjects
              </h3>
            </div>
            <Link
              href="/syllabus"
              className="mt-4 md:mt-0 text-xs font-bold text-indigo-900 hover:text-cyan-600 flex items-center gap-1.5 transition-colors"
            >
              <span>Explore Detailed Syllabi Breakdown</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {SUBJECTS.map((s) => (
              <div
                key={s.code}
                className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs hover:border-cyan-400 transition-all group"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-indigo-900 text-cyan-400">
                    {s.code}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    {s.sacaaQuestionCount} Qs • {s.timeLimitMinutes}m
                  </span>
                </div>
                <h4 className="font-bold text-indigo-950 text-sm mb-2 group-hover:text-cyan-600 transition-colors">
                  {s.name}
                </h4>
                <p className="text-slate-600 text-xs line-clamp-2 leading-relaxed">
                  {s.description}
                </p>
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
                  <span className="text-slate-500 font-medium">{s.subTopics.length} Sub-topics</span>
                  <Link
                    href={`/student/practice?subject=${s.code}`}
                    className="text-cyan-600 font-bold hover:underline flex items-center gap-1"
                  >
                    Practice <ChevronRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3 Exam Modes Showcase */}
      <section className="py-16 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-600 mb-2">
            Engineered For Exam Mastery
          </h2>
          <h3 className="text-3xl font-black text-indigo-950 tracking-tight">
            Three Specialized Exam Modes
          </h3>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm">
            <span className="px-2.5 py-1 rounded bg-indigo-50 text-indigo-900 font-mono font-bold text-xs">
              MODE 1
            </span>
            <h4 className="text-lg font-bold text-indigo-950 mt-4 mb-2">Practice Mode</h4>
            <p className="text-xs text-slate-600 mb-4 leading-relaxed">
              Unlimited questions filtered by subject and sub-topic. Instant color-coded feedback with option-by-option rationale and one-click RAG AI Tutor integration.
            </p>
            <Link
              href="/student/practice"
              className="text-xs font-bold text-cyan-600 hover:text-cyan-700 flex items-center gap-1"
            >
              Try Practice Engine <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="p-6 rounded-2xl bg-white border border-cyan-400 shadow-md relative overflow-hidden">
            <div className="absolute top-0 right-0 bg-cyan-500 text-indigo-950 font-mono font-bold text-[10px] px-3 py-1 rounded-bl-lg uppercase tracking-wider">
              CAA Replica
            </div>
            <span className="px-2.5 py-1 rounded bg-cyan-100 text-cyan-900 font-mono font-bold text-xs">
              MODE 2
            </span>
            <h4 className="text-lg font-bold text-indigo-950 mt-4 mb-2">SACAA Timed Mock</h4>
            <p className="text-xs text-slate-600 mb-4 leading-relaxed">
              Strict countdown timers, official question volumes (30–45 Qs), Question Navigation Grid, "Mark for Review" pills, and 75% hardcoded pass benchmark.
            </p>
            <Link
              href="/student/mock-exam"
              className="text-xs font-bold text-cyan-600 hover:text-cyan-700 flex items-center gap-1"
            >
              Start Timed Mock <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm">
            <span className="px-2.5 py-1 rounded bg-amber-50 text-amber-900 font-mono font-bold text-xs">
              MODE 3
            </span>
            <h4 className="text-lg font-bold text-indigo-950 mt-4 mb-2">Weak Area Auto-Drill</h4>
            <p className="text-xs text-slate-600 mb-4 leading-relaxed">
              Identifies sub-topics where your historical moving average is &lt; 75%. Dynamically generates targeted 10–20 question drills until proficiency is restored.
            </p>
            <Link
              href="/student/weak-area-drill"
              className="text-xs font-bold text-cyan-600 hover:text-cyan-700 flex items-center gap-1"
            >
              Run Weak Area Drill <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto bg-indigo-900 text-slate-400 py-12 border-t border-indigo-950 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg bg-indigo-800 text-cyan-400 flex items-center justify-center font-bold">
              <RotateCw className="w-4 h-4" />
            </div>
            <span className="font-bold text-slate-200 text-sm">
              ROTORCRAFT<span className="text-cyan-400">ACADEMY</span>
            </span>
            <span className="text-slate-500">• SACAA PPL(H) Specialist</span>
          </div>

          <div className="flex items-center gap-6">
            <Link href="/syllabus" className="hover:text-white transition-colors">Syllabus</Link>
            <Link href="/ato-program" className="hover:text-white transition-colors">Flight Schools</Link>
            <Link href="/pricing" className="hover:text-white transition-colors">Pricing</Link>
            <Link href="/login" className="hover:text-cyan-400 font-semibold transition-colors">Portal Login</Link>
          </div>

          <p className="text-slate-500">
            © 2026 Rotorcraft Academy. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
