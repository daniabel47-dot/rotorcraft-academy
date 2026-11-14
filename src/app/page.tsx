"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Navbar } from "@/components/navigation/Navbar";
import { ModalPortal } from "@/components/ui/ModalPortal";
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
  Users,
  X,
  Clock,
  Check,
  RotateCcw
} from "lucide-react";

interface MockSimulatorQuestion {
  id: string;
  subject: string;
  topic: string;
  question: string;
  options: { id: string; text: string; isCorrect: boolean }[];
  rationale: string;
}

const DEMO_QUESTIONS: MockSimulatorQuestion[] = [
  {
    id: "DEMO-001",
    subject: "Principles of Flight - Helicopter",
    topic: "Dissymmetry of Lift & Blade Flapping",
    question: "In forward flight, the advancing blade experiences a higher relative wind velocity than the retreating blade. How does the rotor system automatically eliminate this dissymmetry of lift?",
    options: [
      { id: "A", text: "The advancing blade flaps upward (decreasing angle of attack) while the retreating blade flaps downward (increasing angle of attack).", isCorrect: true },
      { id: "B", text: "The pilot must continuously push forward cyclic to mechanically cancel out advancing blade lift.", isCorrect: false },
      { id: "C", text: "The tail rotor automatically increases collective pitch to compensate for advancing blade velocity.", isCorrect: false },
      { id: "D", text: "Centrifugal force pulls both blades downward into a rigid horizontal plane.", isCorrect: false },
    ],
    rationale: "Blade flapping balances lift across the rotor disc: advancing blade flaps up, reducing induced angle of attack and lift; retreating blade flaps down, increasing induced angle of attack and lift.",
  },
  {
    id: "DEMO-002",
    subject: "Principles of Flight - Helicopter",
    topic: "Vortex Ring State (Settling with Power)",
    question: "Which combination of aerodynamic conditions is required to inadvertently enter a Vortex Ring State (VRS)?",
    options: [
      { id: "A", text: "Descent rate > 300 fpm, airspeed below ETL (< 30 kts), and engine power applied (20-100%).", isCorrect: true },
      { id: "B", text: "High forward airspeed (> 90 kts) with zero collective pitch applied.", isCorrect: false },
      { id: "C", text: "Rapid pedal turn into a quartering tailwind during high-speed cruise.", isCorrect: false },
      { id: "D", text: "Autorotation descent with the engine completely disengaged.", isCorrect: false },
    ],
    rationale: "VRS occurs when settling in one's own rotor downwash: requires descent rate > 300 fpm, slow airspeed (< ETL), and power applied.",
  },
  {
    id: "DEMO-003",
    subject: "Principles of Flight - Helicopter",
    topic: "Gyroscopic Precession & Phase Lag",
    question: "Because of gyroscopic precession, if an aerodynamic force or cyclic input increases blade pitch at the 12 o'clock position (nose of helicopter) on a counter-clockwise rotating rotor system, where does the maximum upward blade deflection occur?",
    options: [
      { id: "A", text: "At the 9 o'clock position (left side of rotor disc).", isCorrect: true },
      { id: "B", text: "At the 3 o'clock position (right side of rotor disc).", isCorrect: false },
      { id: "C", text: "At the 6 o'clock position (aft rotor disc).", isCorrect: false },
      { id: "D", text: "Directly over the 12 o'clock nose position.", isCorrect: false },
    ],
    rationale: "Gyroscopic precession causes rotating bodies to exhibit maximum deflection 90 degrees later in the direction of rotation (12 o'clock input manifests at 9 o'clock in a counter-clockwise system).",
  },
  {
    id: "DEMO-004",
    subject: "Principles of Flight - Helicopter",
    topic: "Rotor Coning Angle & Centrifugal Force",
    question: "What primary opposing forces determine the resultant coning angle of a helicopter's main rotor blades?",
    options: [
      { id: "A", text: "Aerodynamic lift force acting upward vs. centrifugal force acting outward along the blade span.", isCorrect: true },
      { id: "B", text: "Engine torque acting clockwise vs. airframe parasite drag acting aft.", isCorrect: false },
      { id: "C", text: "Tail rotor thrust acting sideways vs. main rotor collective pitch.", isCorrect: false },
      { id: "D", text: "Atmospheric density altitude vs. cyclic stick friction.", isCorrect: false },
    ],
    rationale: "Lift tends to bend the blades upward, while high RPM centrifugal force tends to keep the blades in a horizontal plane; the equilibrium balance creates the coning angle.",
  },
  {
    id: "DEMO-005",
    subject: "Aircraft Technical General (Helicopter)",
    topic: "Free-Wheeling Unit & Transmission",
    question: "What is the critical mechanical function of the free-wheeling unit (sprag clutch) located between the engine and the rotor drive system?",
    options: [
      { id: "A", text: "It allows the main and tail rotors to continue spinning freely at full RPM during engine failure or autorotation.", isCorrect: true },
      { id: "B", text: "It prevents rotor RPM from ever exceeding 100% during high-power climbs.", isCorrect: false },
      { id: "C", text: "It electronically links cyclic pitch to the engine throttle governor.", isCorrect: false },
      { id: "D", text: "It provides hydraulic power assistance to the swashplate actuators.", isCorrect: false },
    ],
    rationale: "The free-wheeling unit automatically disengages the engine from the transmission when engine RPM drops below rotor RPM, enabling autorotation without engine drag.",
  },
];

export default function HomePage() {
  const [simulatorMode, setSimulatorMode] = useState<"PRACTICE" | "MOCK" | null>(null);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [selectedOptions, setSelectedOptions] = useState<Record<number, string>>({});
  const [isAnswerSubmitted, setIsAnswerSubmitted] = useState<Record<number, boolean>>({});
  const [mockTimeRemaining, setMockTimeRemaining] = useState(900); // 15 mins
  const [isCompleted, setIsCompleted] = useState(false);

  // Countdown timer for Mock Mode
  useEffect(() => {
    if (simulatorMode !== "MOCK" || isCompleted) return;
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
  }, [simulatorMode, isCompleted]);

  const handleStartSimulator = (mode: "PRACTICE" | "MOCK") => {
    setSimulatorMode(mode);
    setCurrentQIndex(0);
    setSelectedOptions({});
    setIsAnswerSubmitted({});
    setMockTimeRemaining(900);
    setIsCompleted(false);
  };

  const handleCloseSimulator = () => {
    setSimulatorMode(null);
    setSelectedOptions({});
    setIsAnswerSubmitted({});
    setIsCompleted(false);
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

  const currentQ = DEMO_QUESTIONS[currentQIndex];

  // Results calculation
  const totalQuestions = DEMO_QUESTIONS.length;
  let correctCount = 0;
  DEMO_QUESTIONS.forEach((q, idx) => {
    const chosen = selectedOptions[idx];
    const correctOpt = q.options.find((o) => o.isCorrect);
    if (chosen && correctOpt && chosen === correctOpt.id) {
      correctCount++;
    }
  });
  const scorePercentage = Math.round((correctCount / totalQuestions) * 100);

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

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

      {/* POPUP SIMULATOR MODAL (Screen-Centered via ModalPortal, Resets Completely, Non-Persistent) */}
      {simulatorMode && (
        <ModalPortal>
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-2xl w-full p-6 sm:p-7 max-h-[92vh] overflow-y-auto animate-fadeIn">
            {/* Header */}
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-cyan-100 dark:bg-cyan-950/80 text-cyan-700 dark:text-cyan-300 flex items-center justify-center font-bold">
                  {simulatorMode === "PRACTICE" ? <Sparkles className="w-5 h-5" /> : <Gauge className="w-5 h-5" />}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-100 dark:bg-cyan-950/80 text-cyan-800 dark:text-cyan-300">
                      {simulatorMode === "PRACTICE" ? "GUEST PRACTICE ENGINE" : "TIMED MOCK SIMULATOR"}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">Demo Mode • Temporary Data Only</span>
                  </div>
                  <h3 className="font-bold text-base text-slate-900 dark:text-white">
                    {simulatorMode === "PRACTICE" ? "Rotary Helicopter Theory Practice" : "SACAA Timed Mock Exam Simulation"}
                  </h3>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {simulatorMode === "MOCK" && !isCompleted && (
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-indigo-950 text-cyan-400 font-mono text-xs font-bold border border-indigo-900">
                    <Clock className="w-3.5 h-3.5 animate-pulse" />
                    <span>{formatTimer(mockTimeRemaining)}</span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleCloseSimulator}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            {isCompleted ? (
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
                  <strong>Temporary Simulator Notice:</strong> This guest simulator runs purely with mock data in memory. No questions, scores, or telemetry are stored to any permanent database, and everything resets when exited.
                </div>

                <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleStartSimulator(simulatorMode)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Try Again (Reset)</span>
                  </button>

                  <Link
                    href="/pricing"
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs shadow-glow transition-all"
                  >
                    <span>Sign Up for Full 8-Subject Access</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-4 text-xs">
                {/* Question Info Bar */}
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold px-2 py-0.5 rounded bg-indigo-900 text-cyan-400">
                      Q {currentQIndex + 1} / {totalQuestions}
                    </span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">{currentQ.topic}</span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-mono hidden sm:inline">{currentQ.subject}</span>
                </div>

                {/* Prompt */}
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white leading-relaxed">
                  {currentQ.question}
                </div>

                {/* Options List */}
                <div className="space-y-2">
                  {currentQ.options.map((opt) => {
                    const isSelected = selectedOptions[currentQIndex] === opt.id;
                    const showFeedback = simulatorMode === "PRACTICE" && isAnswerSubmitted[currentQIndex];

                    let optionStyle = "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 hover:border-slate-300";

                    if (showFeedback) {
                      if (opt.isCorrect) {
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
                        key={opt.id}
                        type="button"
                        onClick={() => handleSelectOption(opt.id)}
                        className={`w-full text-left p-3 rounded-xl border text-xs flex items-start gap-3 transition-all cursor-pointer ${optionStyle}`}
                      >
                        <span className={`w-6 h-6 rounded-lg flex items-center justify-center font-mono font-bold text-xs flex-shrink-0 border ${
                          isSelected
                            ? "bg-cyan-500 text-indigo-950 border-cyan-500"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                        }`}>
                          {opt.id}
                        </span>
                        <span className="flex-1 mt-0.5">{opt.text}</span>
                        {showFeedback && opt.isCorrect && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Practice Mode Rationale Display */}
                {simulatorMode === "PRACTICE" && isAnswerSubmitted[currentQIndex] && (
                  <div className="p-3.5 rounded-xl bg-cyan-50/80 dark:bg-cyan-950/40 border border-cyan-200 dark:border-cyan-800 text-xs text-cyan-950 dark:text-cyan-200 animate-fadeIn">
                    <strong className="block mb-1 text-[11px] uppercase tracking-wider text-cyan-800 dark:text-cyan-300">
                      Aerodynamic Theory Rationale:
                    </strong>
                    <p className="leading-relaxed">{currentQ.rationale}</p>
                  </div>
                )}

                {/* Mock Mode Question Grid Navigation */}
                {simulatorMode === "MOCK" && (
                  <div className="flex items-center gap-2 pt-2">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Jump To:</span>
                    <div className="flex items-center gap-1.5">
                      {DEMO_QUESTIONS.map((_, qIdx) => (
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
                        onClick={handleFinishSimulator}
                        className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer shadow-glow"
                      >
                        Finish & Grade Demo
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
