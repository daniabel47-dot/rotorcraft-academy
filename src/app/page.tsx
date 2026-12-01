"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Navbar } from "@/components/navigation/Navbar";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { SignUpModal, openSignUpModal } from "@/components/auth/SignUpModal";
import { UnansweredWarningModal } from "@/components/exam/UnansweredWarningModal";
import { SUBJECTS, isComingSoonSubjectCode } from "@/lib/data/subjects";
import { QuestionBankManager } from "@/lib/questionBank";
import { shuffleQuestionsWithOptions, selectBalancedMockQuestions, TIMED_MOCK_MAX_QUESTIONS } from "@/lib/utils";
import {
  getPracticeEligibleQuestions,
  getMockExamEligibleQuestions,
  orderQuestionsForProgressivePractice,
} from "@/lib/practiceProgression";
import { Question, SubjectCode } from "@/types";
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
  Users,
  X,
  Clock,
  Check,
  RotateCcw,
  FileText
} from "lucide-react";

const filterQuestionsForMode = (
  approvedQuestions: Question[],
  mode: "PRACTICE" | "MOCK",
  subjectCode?: SubjectCode
): Question[] => {
  const modeMatched =
    mode === "PRACTICE"
      ? getPracticeEligibleQuestions(approvedQuestions)
      : getMockExamEligibleQuestions(approvedQuestions);

  const subjectMatched = subjectCode
    ? modeMatched.filter((q) => q.subject_code === subjectCode)
    : modeMatched;

  if (mode === "MOCK") {
    return selectBalancedMockQuestions(subjectMatched, TIMED_MOCK_MAX_QUESTIONS);
  }

  return orderQuestionsForProgressivePractice(subjectMatched);
};

export default function HomePage() {
  const [approvedQuestions, setApprovedQuestions] = useState<Question[]>([]);
  const [simulatorMode, setSimulatorMode] = useState<"PRACTICE" | "MOCK" | null>(null);
  const [simulatorSubjectCode, setSimulatorSubjectCode] = useState<SubjectCode | undefined>(undefined);
  const [activeQuestions, setActiveQuestions] = useState<Question[]>([]);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [selectedOptions, setSelectedOptions] = useState<Record<number, string>>({});
  const [isAnswerSubmitted, setIsAnswerSubmitted] = useState<Record<number, boolean>>({});
  const [mockTimeRemaining, setMockTimeRemaining] = useState(900); // 15 mins default
  const [isCompleted, setIsCompleted] = useState(false);
  const [showUnansweredWarning, setShowUnansweredWarning] = useState(false);

  // Sync live approved questions from the exact same QuestionBankManager & server API used by the app
  useEffect(() => {
    const sync = () => {
      setApprovedQuestions(QuestionBankManager.getAllQuestions());
    };
    QuestionBankManager.fetchQuestionsFromServer().then(sync);
    sync();
    window.addEventListener("rotorcraft_questions_updated", sync);
    return () => window.removeEventListener("rotorcraft_questions_updated", sync);
  }, []);

  // Countdown timer for Mock Mode
  useEffect(() => {
    if (simulatorMode !== "MOCK" || isCompleted || activeQuestions.length === 0) return;
    const timer = setInterval(() => {
      setMockTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleFinishSimulator();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [simulatorMode, isCompleted, activeQuestions.length]);

  const handleStartSimulator = (mode: "PRACTICE" | "MOCK", subjectCode?: SubjectCode) => {
    const latestApproved = QuestionBankManager.getAllQuestions();
    setApprovedQuestions(latestApproved);
    const freshQuestions = filterQuestionsForMode(latestApproved, mode, subjectCode);
    const subjectSpec = subjectCode ? SUBJECTS.find((s) => s.code === subjectCode) : undefined;
    const initialSeconds = mode === "MOCK" && subjectSpec ? subjectSpec.timeLimitMinutes * 60 : 900;

    setSimulatorSubjectCode(subjectCode);
    setActiveQuestions(freshQuestions);
    setSimulatorMode(mode);
    setCurrentQIndex(0);
    setSelectedOptions({});
    setIsAnswerSubmitted({});
    setMockTimeRemaining(initialSeconds);
    setIsCompleted(false);
    setShowUnansweredWarning(false);
  };

  const handleCloseSimulator = () => {
    // Complete reset of in-memory guest simulator: zero persistent student telemetry
    setSimulatorMode(null);
    setSimulatorSubjectCode(undefined);
    setActiveQuestions([]);
    setCurrentQIndex(0);
    setSelectedOptions({});
    setIsAnswerSubmitted({});
    setMockTimeRemaining(900);
    setIsCompleted(false);
    setShowUnansweredWarning(false);
  };

  const handleSelectOption = (optionId: string) => {
    if (isCompleted) return;
    setSelectedOptions((prev) => ({
      ...prev,
      [currentQIndex]: optionId,
    }));
  };

  const handleSubmitPracticeAnswer = () => {
    setIsAnswerSubmitted((prev) => ({
      ...prev,
      [currentQIndex]: true,
    }));
  };

  const handleFinishSimulator = () => {
    setIsCompleted(true);
  };

  const handleRequestFinishSimulator = () => {
    const unanswered = activeQuestions.filter((_, idx) => !selectedOptions[idx]).length;
    if (unanswered > 0) {
      setShowUnansweredWarning(true);
    } else {
      handleFinishSimulator();
    }
  };

  const handleReviewUnanswered = () => {
    setShowUnansweredWarning(false);
    const firstUnansweredIndex = activeQuestions.findIndex((_, idx) => !selectedOptions[idx]);
    if (firstUnansweredIndex !== -1) {
      setCurrentQIndex(firstUnansweredIndex);
    }
  };

  const handleSubmitAnyway = () => {
    setShowUnansweredWarning(false);
    handleFinishSimulator();
  };

  const currentQ = activeQuestions[currentQIndex] || activeQuestions[0];
  const totalQuestions = activeQuestions.length;

  // Results calculation (pure in-memory, zero persistent guest telemetry)
  let correctCount = 0;
  activeQuestions.forEach((q, idx) => {
    const chosen = selectedOptions[idx];
    const correctOpt = q.options.find((o) => o.is_correct);
    if (chosen && correctOpt && chosen === correctOpt.option_id) {
      correctCount++;
    }
  });
  const scorePercentage = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const practicePoolTotal = getPracticeEligibleQuestions(approvedQuestions).length;
  const mockPoolTotal = getMockExamEligibleQuestions(approvedQuestions).length;

  const getSubjectName = (code?: SubjectCode) =>
    SUBJECTS.find((s) => s.code === code)?.name || code || "SACAA PPL(H)";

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
              <span className="text-white">The Specialized</span> <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-cyan-300 to-sky-200">
                PPL(H) Ground School
              </span>{" "}
              <span className="text-white">Exam Platform.</span>
            </h1>

            {/* Subheading */}
            <p className="mt-6 text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
              Generic aviation prep platforms default to fixed-wing examples, leaving helicopter students guessing. Rotorcraft Academy isolates rotary-wing dynamics across all 8 SACAA subjects—backed by an isolated, syllabus-grounded RAG Ground Tutor.
            </p>

            {/* CTA Buttons - Open Screen-Centered Demo Simulators */}
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => handleStartSimulator("PRACTICE")}
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-6 py-3.5 text-sm font-bold text-indigo-950 hover:bg-cyan-400 transition-all shadow-glow cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-indigo-950" />
                <span>Launch Practice Engine</span>
                <ChevronRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => handleStartSimulator("MOCK")}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-indigo-950/70 px-6 py-3.5 text-sm font-semibold text-white hover:bg-indigo-800 transition-all cursor-pointer"
              >
                <Gauge className="w-4 h-4 text-cyan-400" />
                <span>SACAA Timed Mock Simulator</span>
              </button>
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
                <span className="block font-mono text-2xl font-bold text-cyan-400">RAG Tutor</span>
                <span className="text-slate-400">SACAA Textbook Grounded</span>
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
            <h4 className="text-lg font-bold text-indigo-950 mb-2">Closed RAG Ground Tutor</h4>
            <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">
              Our RAG Ground Tutor draws strictly from your uploaded SACAA-approved PPL(H) ground school textbooks. Hallucinations and external unverified responses are strictly locked out with inline page citations.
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
            {SUBJECTS.map((s) => {
              const comingSoon = isComingSoonSubjectCode(s.code);
              const liveSubjectCount = approvedQuestions.filter(
                (q) => q.subject_code === s.code
              ).length;
              return (
                <div
                  key={s.code}
                  className={`p-5 rounded-xl border transition-all group ${
                    comingSoon
                      ? "bg-slate-50/90 border-slate-200/80 opacity-85"
                      : "bg-white border-slate-200 shadow-xs hover:border-cyan-400"
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-indigo-900 text-cyan-400">
                      {s.code}
                    </span>
                    {comingSoon ? (
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200 uppercase">
                        <Clock className="w-3 h-3" />
                        Coming Soon
                      </span>
                    ) : (
                      <span className="text-[11px] font-mono text-slate-400">
                        {s.sacaaQuestionCount} Qs • {s.timeLimitMinutes}m
                      </span>
                    )}
                  </div>
                  <h4 className={`font-bold text-sm mb-2 transition-colors ${comingSoon ? "text-slate-700" : "text-indigo-950 group-hover:text-cyan-600"}`}>
                    {s.name}
                  </h4>
                  <p className="text-slate-600 text-xs line-clamp-2 leading-relaxed">
                    {s.description}
                  </p>
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
                    {comingSoon ? (
                      <>
                        <span className="text-slate-400 font-medium">Resources in progress</span>
                        <span className="font-mono text-[10px] font-bold text-amber-700 uppercase">
                          Coming Soon
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="text-slate-500 font-medium">
                          {s.subTopics.length} Sub-topics{liveSubjectCount > 0 ? ` • ${liveSubjectCount} Live` : ""}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleStartSimulator("PRACTICE", s.code)}
                          className="text-cyan-600 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          Practice <ChevronRight className="w-3 h-3" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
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
              Unlimited questions filtered by subject and sub-topic. Instant color-coded feedback with option-by-option rationale and one-click RAG Ground Tutor integration.
            </p>
            <button
              type="button"
              onClick={() => handleStartSimulator("PRACTICE")}
              className="text-xs font-bold text-cyan-600 hover:text-cyan-700 flex items-center gap-1 cursor-pointer"
            >
              Try Practice Engine <ArrowRight className="w-3.5 h-3.5" />
            </button>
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
            <button
              type="button"
              onClick={() => handleStartSimulator("MOCK")}
              className="text-xs font-bold text-cyan-600 hover:text-cyan-700 flex items-center gap-1 cursor-pointer"
            >
              Start Timed Mock <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm">
            <span className="px-2.5 py-1 rounded bg-amber-50 text-amber-900 font-mono font-bold text-xs">
              MODE 3
            </span>
            <h4 className="text-lg font-bold text-indigo-950 mt-4 mb-2">Weak Area Auto-Drill</h4>
            <p className="text-xs text-slate-600 mb-4 leading-relaxed">
              Identifies sub-topics where your historical moving average is &lt; 75%. Dynamically generates targeted 10–20 question drills until proficiency is restored.
            </p>
            <button
              type="button"
              onClick={() => handleStartSimulator("PRACTICE")}
              className="text-xs font-bold text-cyan-600 hover:text-cyan-700 flex items-center gap-1 cursor-pointer"
            >
              Launch Practice Drill <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* POPUP SIMULATOR MODAL (Aligned Live with App QuestionBankManager, Non-Persistent Guest Session) */}
      {simulatorMode && (
        <ModalPortal isOpen={!!simulatorMode} onClose={handleCloseSimulator} maxWidth="max-w-2xl">
          <div className="relative p-6 sm:p-7">
            {/* Header */}
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-cyan-100 dark:bg-cyan-950/80 text-cyan-700 dark:text-cyan-300 flex items-center justify-center font-bold">
                  {simulatorMode === "PRACTICE" ? <Sparkles className="w-5 h-5" /> : <Gauge className="w-5 h-5" />}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-100 dark:bg-cyan-950/80 text-cyan-800 dark:text-cyan-300">
                      {simulatorMode === "PRACTICE" ? "LIVE PRACTICE ENGINE" : "SACAA TIMED MOCK SIMULATOR"}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      Synced with Live Question Bank • Guest Session
                    </span>
                  </div>
                  <h3 className="font-bold text-base text-slate-900 dark:text-white">
                    {simulatorSubjectCode
                      ? `${getSubjectName(simulatorSubjectCode)} — ${simulatorMode === "PRACTICE" ? "Practice" : "Timed Mock"}`
                      : simulatorMode === "PRACTICE"
                      ? "Rotary Helicopter Theory Practice"
                      : "SACAA Timed Mock Exam Simulation"}
                  </h3>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {simulatorMode === "MOCK" && !isCompleted && totalQuestions > 0 && (
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-indigo-950 text-cyan-400 font-mono text-xs font-bold border border-indigo-900">
                    <Clock className="w-3.5 h-3.5 animate-pulse" />
                    <span>{formatTimer(mockTimeRemaining)}</span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleCloseSimulator}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
                  title="Close and Reset Simulator"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            {totalQuestions === 0 || !currentQ ? (
              <div className="py-8 text-center space-y-4 animate-fadeIn">
                <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-500 flex items-center justify-center mx-auto">
                  <FileText className="w-7 h-7" />
                </div>
                <div className="max-w-md mx-auto space-y-2">
                  <h4 className="font-bold text-base text-slate-900 dark:text-white">
                    {simulatorSubjectCode
                      ? `No Approved ${simulatorMode === "PRACTICE" ? "Practice" : "Timed Mock"} Questions for ${getSubjectName(simulatorSubjectCode)} Yet`
                      : `No Approved ${simulatorMode === "PRACTICE" ? "Practice" : "Timed SACAA Mock"} Questions Published Yet`}
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    This simulator draws directly from the same live, admin-approved SACAA question bank as the student portal. As soon as approved {simulatorMode === "PRACTICE" ? "Practice" : "Timed Mock"} questions are uploaded or published via the Admin Question Bank, they will appear here automatically.
                  </p>
                </div>

                <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
                  {simulatorSubjectCode && (simulatorMode === "PRACTICE" ? practicePoolTotal : mockPoolTotal) > 0 && (
                    <button
                      type="button"
                      onClick={() => handleStartSimulator(simulatorMode)}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs cursor-pointer transition-all"
                    >
                      <span>Try All Published Subjects ({simulatorMode === "PRACTICE" ? practicePoolTotal : mockPoolTotal} Qs)</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {!simulatorSubjectCode && simulatorMode === "MOCK" && practicePoolTotal > 0 && (
                    <button
                      type="button"
                      onClick={() => handleStartSimulator("PRACTICE")}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs cursor-pointer transition-all"
                    >
                      <span>Try Published Practice Questions ({practicePoolTotal} Qs)</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {!simulatorSubjectCode && simulatorMode === "PRACTICE" && mockPoolTotal > 0 && (
                    <button
                      type="button"
                      onClick={() => handleStartSimulator("MOCK")}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs cursor-pointer transition-all"
                    >
                      <span>Try Published Timed Mock Questions ({mockPoolTotal} Qs)</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}

                  <Link
                    href="/login"
                    onClick={handleCloseSimulator}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-cyan-400 font-bold text-xs transition-all"
                  >
                    <span>Portal Sign In</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>

                  <button
                    type="button"
                    onClick={handleCloseSimulator}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer transition-all"
                  >
                    <span>Close</span>
                  </button>
                </div>
              </div>
            ) : isCompleted ? (
              <div className="py-6 text-center space-y-4 animate-fadeIn">
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto ${
                  scorePercentage >= 75 ? "bg-emerald-100 text-emerald-600" : "bg-amber-100 text-amber-600"
                }`}>
                  <Award className="w-9 h-9" />
                </div>
                <div>
                  <span className="font-mono text-3xl font-black text-slate-900 dark:text-white">
                    {scorePercentage}%
                  </span>
                  <div className={`text-xs font-bold font-mono uppercase mt-1 ${scorePercentage >= 75 ? "text-emerald-600" : "text-amber-600"}`}>
                    {scorePercentage >= 75 ? "PASSED (≥ 75% Benchmark Met)" : "BELOW 75% PASS BENCHMARK"}
                  </div>
                  <div className="text-xs text-slate-500 font-mono mt-0.5">
                    {correctCount} of {totalQuestions} Questions Correct
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 max-w-md mx-auto leading-relaxed">
                  <strong>Guest Simulator Notice:</strong> These questions were loaded directly from the live SACAA-approved Rotorcraft Academy question bank. Guest session results run in browser memory only and are not saved to a student profile.
                </div>

                <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleStartSimulator(simulatorMode, simulatorSubjectCode)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer transition-all"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Try Again (Reshuffle)</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCloseSimulator}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer transition-all"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Done (Close)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      handleCloseSimulator();
                      openSignUpModal({ planId: "student-6m", category: "STUDENT" });
                    }}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs shadow-glow transition-all cursor-pointer"
                  >
                    <span>Sign Up for Full 8-Subject Access</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4 text-xs">
                {/* Question Info Bar */}
                <div className="flex items-center justify-between gap-2 text-xs flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-bold px-2 py-0.5 rounded bg-indigo-900 text-cyan-400">
                      Q {currentQIndex + 1} / {totalQuestions}
                    </span>
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                      {currentQ.question_id}
                    </span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">{currentQ.sub_topic_name}</span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-mono hidden sm:inline">
                    {getSubjectName(currentQ.subject_code)}
                  </span>
                </div>

                {/* Prompt */}
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white leading-relaxed">
                  {currentQ.question_text}
                </div>

                {/* Options List */}
                <div className="space-y-2">
                  {currentQ.options.map((opt) => {
                    const isSelected = selectedOptions[currentQIndex] === opt.option_id;
                    const showFeedback = simulatorMode === "PRACTICE" && isAnswerSubmitted[currentQIndex];

                    let optionStyle = "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 hover:border-slate-300";

                    if (showFeedback) {
                      if (opt.is_correct) {
                        optionStyle = "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-950 dark:text-emerald-100 font-bold";
                      } else if (isSelected) {
                        optionStyle = "border-red-500 bg-red-50 dark:bg-red-950/60 text-red-950 dark:text-red-100";
                      } else {
                        optionStyle = "opacity-50 border-slate-200 dark:border-slate-800";
                      }
                    } else if (isSelected) {
                      optionStyle = "border-cyan-500 bg-cyan-50 dark:bg-cyan-950/60 text-indigo-950 dark:text-cyan-200 font-bold ring-1 ring-cyan-500";
                    }

                    return (
                      <button
                        key={opt.option_id}
                        type="button"
                        onClick={() => handleSelectOption(opt.option_id)}
                        className={`w-full text-left p-3 rounded-xl border text-xs flex items-start gap-3 transition-all cursor-pointer ${optionStyle}`}
                      >
                        <span className={`w-6 h-6 rounded-lg flex items-center justify-center font-mono font-bold text-xs flex-shrink-0 border ${
                          isSelected
                            ? "bg-cyan-500 text-indigo-950 border-cyan-500"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                        }`}>
                          {opt.option_id}
                        </span>
                        <span className="flex-1 mt-0.5">{opt.text}</span>
                        {showFeedback && opt.is_correct && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Practice Mode Explanation Display */}
                {simulatorMode === "PRACTICE" && isAnswerSubmitted[currentQIndex] && (() => {
                  const correctOpt = currentQ.options.find((o) => o.is_correct);
                  const chosenOpt = currentQ.options.find((o) => o.option_id === selectedOptions[currentQIndex]);
                  const showChosenMismatch = chosenOpt && !chosenOpt.is_correct && chosenOpt.explanation;
                  return (
                    <div className="p-3.5 rounded-xl bg-cyan-50/80 dark:bg-cyan-950/40 border border-cyan-200 dark:border-cyan-800 text-xs text-cyan-950 dark:text-cyan-200 animate-fadeIn space-y-2">
                      <div>
                        <strong className="block mb-1 text-[11px] uppercase tracking-wider text-cyan-800 dark:text-cyan-300">
                          Verified Explanation:
                        </strong>
                        <p className="leading-relaxed">
                          {correctOpt?.explanation || "Review the correct option above."}
                        </p>
                      </div>
                      {showChosenMismatch && (
                        <p className="text-[11px] text-red-800 dark:text-red-300 leading-relaxed pt-1.5 border-t border-cyan-200/70 dark:border-cyan-800/70">
                          <strong>Why Option {chosenOpt.option_id} is incorrect:</strong> {chosenOpt.explanation}
                        </p>
                      )}
                    </div>
                  );
                })()}

                {/* Mock Mode Question Grid Navigation */}
                {simulatorMode === "MOCK" && (
                  <div className="flex items-center gap-2 pt-2">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Jump To:</span>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {activeQuestions.map((_, qIdx) => (
                        <button
                          key={qIdx}
                          type="button"
                          onClick={() => setCurrentQIndex(qIdx)}
                          className={`w-7 h-7 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                            currentQIndex === qIdx
                              ? "bg-cyan-500 text-indigo-950 ring-2 ring-cyan-400"
                              : selectedOptions[qIdx]
                              ? "bg-indigo-900 text-cyan-400"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                          }`}
                        >
                          {qIdx + 1}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Bottom Navigation & Submission */}
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setCurrentQIndex((prev) => Math.max(0, prev - 1))}
                    disabled={currentQIndex === 0}
                    className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 disabled:opacity-40 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    Previous
                  </button>

                  <div className="flex items-center gap-2">
                    {simulatorMode === "PRACTICE" && !isAnswerSubmitted[currentQIndex] && (
                      <button
                        type="button"
                        onClick={handleSubmitPracticeAnswer}
                        disabled={!selectedOptions[currentQIndex]}
                        className="px-4 py-2 rounded-xl bg-cyan-500 text-indigo-950 font-bold text-xs disabled:opacity-40 cursor-pointer shadow-sm"
                      >
                        Submit Choice
                      </button>
                    )}

                    {currentQIndex < totalQuestions - 1 ? (
                      <button
                        type="button"
                        onClick={() => setCurrentQIndex((prev) => prev + 1)}
                        className="px-4 py-2 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-cyan-400 font-bold text-xs cursor-pointer"
                      >
                        Next Question
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleRequestFinishSimulator}
                        className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer shadow-glow"
                      >
                        {simulatorMode === "MOCK" ? "Submit & Grade Exam" : "Finish & Grade Session"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </ModalPortal>
      )}

      {/* Unanswered Questions Submission Warning Modal */}
      {simulatorMode && (
        <UnansweredWarningModal
          isOpen={showUnansweredWarning}
          unansweredCount={activeQuestions.filter((_, idx) => !selectedOptions[idx]).length}
          totalQuestions={activeQuestions.length}
          onReviewUnanswered={handleReviewUnanswered}
          onSubmitAnyway={handleSubmitAnyway}
          onClose={() => setShowUnansweredWarning(false)}
        />
      )}
    </div>
  );
}
