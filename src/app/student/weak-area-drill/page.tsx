"use client";

import React, { useState, useMemo, useEffect } from "react";
import { MOCK_PERFORMANCE_HISTORY } from "@/lib/data/mockStore";
import { INITIAL_QUESTIONS } from "@/lib/data/initialQuestions";
import { QuestionBankManager } from "@/lib/questionBank";
import { QuestionCard } from "@/components/exam/QuestionCard";
import { AiTutorDrawer } from "@/components/tutor/AiTutorDrawer";
import { ExamResultModal } from "@/components/exam/ExamResultModal";
import { UnansweredWarningModal } from "@/components/exam/UnansweredWarningModal";
import { Question, SubTopicPerformance, TestSession } from "@/types";
import { TelemetryManager } from "@/lib/telemetry";
import { ProfileManager } from "@/lib/profileManager";
import Link from "next/link";
import { 
  Target, 
  AlertTriangle, 
  CheckCircle2, 
  Play, 
  ChevronLeft, 
  ChevronRight, 
  RotateCcw,
  Sparkles,
  TrendingUp,
  ChevronDown,
  ChevronUp,
  Check,
  Ban
} from "lucide-react";
import { formatScoreBg, shuffleQuestionsWithOptions } from "@/lib/utils";

export default function WeakAreaDrillPage() {
  const [drillActive, setDrillActive] = useState(false);
  const [drillCompleted, setDrillCompleted] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, 'A' | 'B' | 'C' | 'D'>>({});
  const [submittedAnswers, setSubmittedAnswers] = useState<Record<string, boolean>>({});
  const [aiTutorOpen, setAiTutorOpen] = useState(false);
  const [isListExpanded, setIsListExpanded] = useState(false);
  const [showUnansweredWarning, setShowUnansweredWarning] = useState(false);

  const [weakTopics, setWeakTopics] = useState<SubTopicPerformance[]>([]);

  // Load weak subtopics dynamically from telemetry store (<75%)
  React.useEffect(() => {
    const loadTelemetry = () => {
      const weaks = TelemetryManager.getWeakSubTopics();
      setWeakTopics(weaks);
    };
    loadTelemetry();

    window.addEventListener("rotorcraft_telemetry_updated", loadTelemetry);
    return () => window.removeEventListener("rotorcraft_telemetry_updated", loadTelemetry);
  }, []);

  const weakTopicIds = useMemo(() => new Set(weakTopics.map((w) => w.sub_topic_id)), [weakTopics]);

  // Questions matching weak subtopics with randomized option choices
  const [drillQuestions, setDrillQuestions] = useState<Question[]>([]);

  useEffect(() => {
    const all = QuestionBankManager.getAllQuestions();
    const matched = all.filter((q) => weakTopicIds.has(q.sub_topic_id));
    const list = matched.length > 0 ? matched : all.slice(0, 5);
    setDrillQuestions(shuffleQuestionsWithOptions(list));
  }, [weakTopicIds]);

  const currentQuestion = drillQuestions[currentIndex] || drillQuestions[0] || INITIAL_QUESTIONS[0];

  const handleSelectOption = (optionId: 'A' | 'B' | 'C' | 'D') => {
    if (!currentQuestion) return;
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.question_id]: optionId,
    }));
  };

  const handleSubmitAnswer = () => {
    if (!currentQuestion) return;
    const selectedOptionId = answers[currentQuestion.question_id];
    if (!selectedOptionId) return;

    setSubmittedAnswers((prev) => ({
      ...prev,
      [currentQuestion.question_id]: true,
    }));

    const isCorrect = currentQuestion.options.find(
      (o) => o.option_id === selectedOptionId
    )?.is_correct ?? false;

    // Immediately record to telemetry
    TelemetryManager.recordQuestionAnswer({
      questionId: currentQuestion.question_id,
      subjectCode: currentQuestion.subject_code,
      subTopicId: currentQuestion.sub_topic_id,
      subTopicName: currentQuestion.sub_topic_name,
      isCorrect,
      timeSpentSeconds: 35,
    });
  };

  const handleRequestComplete = () => {
    if (currentIndex !== drillQuestions.length - 1) {
      return;
    }
    const unanswered = drillQuestions.filter((q) => !submittedAnswers[q.question_id]).length;
    if (unanswered > 0) {
      setShowUnansweredWarning(true);
    } else {
      handleCompleteDrill();
    }
  };

  const handleReviewUnanswered = () => {
    setShowUnansweredWarning(false);
    const firstUnansweredIndex = drillQuestions.findIndex((q) => !submittedAnswers[q.question_id]);
    if (firstUnansweredIndex !== -1) {
      setCurrentIndex(firstUnansweredIndex);
    }
  };

  const handleConfirmSubmitAnyway = () => {
    setShowUnansweredWarning(false);
    handleCompleteDrill();
  };

  const handleCompleteDrill = () => {
    setDrillCompleted(true);

    // Save drill session record
    const sessionRecord: TestSession = {
      session_id: `DRILL-${Date.now().toString().slice(-6)}`,
      user_id: "usr_student_01",
      mode: "WEAK_DRILL",
      started_at: new Date(Date.now() - 15 * 60000).toISOString(),
      completed_at: new Date().toISOString(),
      total_questions: drillQuestions.length,
      score_percentage: scoreResults.percentage,
      passed: scoreResults.percentage >= 75,
      answers: drillQuestions.map((q) => ({
        question_id: q.question_id,
        selected_option_id: answers[q.question_id] || "",
        is_correct: q.options.find((o) => o.option_id === answers[q.question_id])?.is_correct ?? false,
        time_spent_seconds: 40,
      })),
      sub_topic_breakdown: scoreResults.breakdown,
    };

    TelemetryManager.saveTestSession(sessionRecord);
  };

  const handleResetAnswer = () => {
    if (!currentQuestion) return;
    setSubmittedAnswers((prev) => ({
      ...prev,
      [currentQuestion.question_id]: false,
    }));
  };

  const handleNextQuestion = () => {
    setCurrentIndex((prev) => Math.min(drillQuestions.length - 1, prev + 1));
  };

  // Score
  const scoreResults = useMemo(() => {
    let correct = 0;
    const breakdown: Record<string, { total: number; correct: number }> = {};

    drillQuestions.forEach((q) => {
      const selected = answers[q.question_id];
      const isCorrect = q.options.find((o) => o.option_id === selected)?.is_correct ?? false;
      if (isCorrect) correct += 1;

      const subName = q.sub_topic_name || "Weak Area";
      if (!breakdown[subName]) breakdown[subName] = { total: 0, correct: 0 };
      breakdown[subName].total += 1;
      if (isCorrect) breakdown[subName].correct += 1;
    });

    const percentage = drillQuestions.length > 0 ? (correct / drillQuestions.length) * 100 : 0;
    return {
      correct,
      total: drillQuestions.length,
      percentage,
      breakdown,
    };
  }, [drillQuestions, answers]);

  const profile = ProfileManager.getProfile();

  if (profile.status === "REVOKED" || profile.status === "SUSPENDED") {
    return (
      <div className="max-w-xl mx-auto my-12 p-8 rounded-2xl bg-white dark:bg-slate-900 border border-canvas-border shadow-card text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-red-100 dark:bg-red-950/60 text-red-600 flex items-center justify-center mx-auto shadow-inner">
          <Ban className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-black text-indigo-950 dark:text-white">Ground School Access Revoked</h2>
        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          Your weak-area drill engine access has been revoked by flight administration.
          {profile.statusReason && (
            <span className="block mt-2 italic font-semibold text-red-700 dark:text-red-400">
              Reason: &quot;{profile.statusReason}&quot;
            </span>
          )}
        </p>
        <p className="text-xs text-slate-500">
          Please contact your Chief Flight Instructor (CFI) or ATO flight academy to reinstate your access.
        </p>
        <div className="pt-2">
          <Link
            href="/student/account"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-850 text-white font-bold text-xs transition-colors"
          >
            Review Account Status
          </Link>
        </div>
      </div>
    );
  }

  if (!drillActive) {
    return (
      <div className="max-w-3xl mx-auto py-8 animate-fadeIn">
        <div className="bg-white rounded-2xl border border-canvas-border shadow-card p-8">
          <div className="flex items-center gap-2 mb-2">
            <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded bg-amber-500 text-white uppercase">
              Targeted Algorithm
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs font-semibold text-amber-700">Sub-Topic Moving Average &lt; 75%</span>
          </div>

          <h1 className="text-3xl font-black text-indigo-950 tracking-tight mt-1 mb-2">
            Targeted Weak-Area Auto-Drill
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mb-6 leading-relaxed">
            Our adaptive algorithm scans your historical test attempts, isolates the specific aerodynamic and technical sub-topics scoring below the 75% SACAA pass mark, and dynamically compiles a targeted revision set.
          </p>

          {/* Quick Launch & Revision Set Bar */}
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-600 flex-shrink-0" />
              <span className="text-slate-800 font-semibold">
                Compiled Revision Set: <strong className="text-amber-900">{drillQuestions.length} Targeted Questions</strong> across <strong className="text-amber-900">{weakTopics.length} Units</strong>
              </span>
            </div>
            <button
              onClick={() => {
                setAnswers({});
                setSubmittedAnswers({});
                setCurrentIndex(0);
                setDrillActive(true);
                setDrillCompleted(false);
              }}
              className="w-full sm:w-auto py-2.5 px-5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-black text-xs flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-white" />
              <span>Launch Drill Now</span>
            </button>
          </div>

          {/* Collapsible List of Detected Weak Sub-Topics */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-canvas-border">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <span>Identified Sub-Topics Requiring Remediation</span>
                <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                  {weakTopics.length} Units
                </span>
              </h3>
              <button
                type="button"
                onClick={() => setIsListExpanded(!isListExpanded)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-colors cursor-pointer shadow-xs"
                title={isListExpanded ? "Collapse unit list" : "Expand all unit details"}
              >
                <span>{isListExpanded ? "Collapse List" : `Expand All (${weakTopics.length})`}</span>
                {isListExpanded ? <ChevronUp className="w-3.5 h-3.5 text-slate-500" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-500" />}
              </button>
            </div>

            {/* List Body (Collapsible) */}
            {isListExpanded ? (
              <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1 animate-fadeIn">
                {weakTopics.map((topic) => (
                  <div
                    key={topic.sub_topic_id}
                    className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/70 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-7 h-7 rounded-lg bg-amber-200 text-amber-900 flex items-center justify-center font-bold flex-shrink-0">
                        <AlertTriangle className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <div className="font-bold text-slate-900 text-xs sm:text-sm">{topic.sub_topic_name}</div>
                        <div className="text-[10px] text-slate-500 font-mono">
                          {topic.subject_code} • {topic.correct_count} of {topic.total_attempted} attempts correct
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded border border-amber-300 bg-amber-100 text-amber-900">
                        {topic.percentage}% Moving Avg
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></div>
                  <span className="text-slate-600 font-medium">
                    List collapsed ({weakTopics.length} low-scoring units selected). Click Expand All to review individual unit percentages.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsListExpanded(true)}
                  className="text-cyan-700 hover:text-cyan-800 font-bold text-xs underline cursor-pointer"
                >
                  View Details
                </button>
              </div>
            )}
          </div>

          {/* Launch Button Bottom */}
          <button
            onClick={() => {
              setAnswers({});
              setSubmittedAnswers({});
              setCurrentIndex(0);
              setDrillActive(true);
              setDrillCompleted(false);
            }}
            className="w-full py-3.5 px-6 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-black text-sm flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer"
          >
            <Play className="w-4 h-4 fill-white" />
            <span>Launch Targeted Weak-Area Drill</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn pb-12 max-w-4xl mx-auto">
      {/* Top Drill Bar */}
      <div className="bg-white rounded-2xl border border-canvas-border p-4 shadow-sm flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="font-mono text-xs font-bold px-2.5 py-1 rounded bg-amber-500 text-white">
            WEAK AREA DRILL
          </span>
          <div>
            <div className="text-xs font-bold text-slate-900">
              Focusing on &lt;75% Subtopics
            </div>
            <div className="text-[11px] font-mono text-slate-500">
              Question {currentIndex + 1} of {drillQuestions.length}
            </div>
          </div>
        </div>

        <button
          onClick={handleRequestComplete}
          disabled={currentIndex !== drillQuestions.length - 1}
          title={
            currentIndex === drillQuestions.length - 1
              ? "Complete and grade this drill session"
              : `Submit & Grade is available on the final question (Question ${drillQuestions.length})`
          }
          className={`px-4 py-2 rounded-lg font-bold text-xs transition-colors ${
            currentIndex === drillQuestions.length - 1
              ? "bg-indigo-900 text-cyan-400 hover:bg-indigo-800 cursor-pointer shadow-glow ring-2 ring-cyan-400"
              : "bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed opacity-40"
          }`}
        >
          Submit & Grade Drill
        </button>
      </div>

      {/* Question Card with Free Selection & Submit Answer Button */}
      {currentQuestion && (
        <div className="space-y-4">
          <QuestionCard
            question={currentQuestion}
            selectedOptionId={answers[currentQuestion.question_id] || null}
            onSelectOption={handleSelectOption}
            isSubmitted={submittedAnswers[currentQuestion.question_id] || false}
            onSubmitAnswer={handleSubmitAnswer}
            onResetAnswer={handleResetAnswer}
            onNextQuestion={currentIndex < drillQuestions.length - 1 ? handleNextQuestion : undefined}
            showImmediateFeedback={true}
            onOpenAiTutor={() => setAiTutorOpen(true)}
            questionNumber={currentIndex + 1}
            totalQuestions={drillQuestions.length}
          />

          <div className="flex items-center justify-between pt-2">
            <button
              onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
              disabled={currentIndex === 0}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 text-xs font-bold text-slate-700 transition-colors shadow-xs"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                onClick={handleRequestComplete}
                disabled={currentIndex !== drillQuestions.length - 1}
                title={
                  currentIndex === drillQuestions.length - 1
                    ? "Complete and grade this drill session"
                    : `Submit & Grade is available on the final question (Question ${drillQuestions.length})`
                }
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shadow-sm ${
                  currentIndex === drillQuestions.length - 1
                    ? "bg-indigo-900 text-cyan-400 hover:bg-indigo-800 cursor-pointer shadow-glow ring-2 ring-cyan-400"
                    : "bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed opacity-40"
                }`}
              >
                <Check className="w-4 h-4" />
                <span>Submit & Grade Drill</span>
              </button>

              <button
                onClick={handleNextQuestion}
                disabled={currentIndex === drillQuestions.length - 1}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-900 hover:bg-indigo-800 disabled:opacity-40 text-cyan-400 text-xs font-bold transition-colors shadow-xs"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Unanswered Questions Submission Warning Modal */}
      <UnansweredWarningModal
        isOpen={showUnansweredWarning}
        unansweredCount={drillQuestions.filter((q) => !submittedAnswers[q.question_id]).length}
        totalQuestions={drillQuestions.length}
        onReviewUnanswered={handleReviewUnanswered}
        onSubmitAnyway={handleConfirmSubmitAnyway}
        onClose={() => setShowUnansweredWarning(false)}
      />

      {/* RAG AI Ground Tutor Slide-Over Drawer */}
      <AiTutorDrawer
        isOpen={aiTutorOpen}
        onClose={() => setAiTutorOpen(false)}
        activeQuestion={currentQuestion}
      />

      {/* Drill Results Modal */}
      {drillCompleted && (
        <ExamResultModal
          scorePercentage={scoreResults.percentage}
          totalQuestions={scoreResults.total}
          correctCount={scoreResults.correct}
          mode="WEAK_DRILL"
          subjectName="Targeted Weak Area Revision Session"
          subTopicBreakdown={scoreResults.breakdown}
          onRetake={() => {
            setAnswers({});
            setSubmittedAnswers({});
            setCurrentIndex(0);
            setDrillCompleted(false);
          }}
          onReviewAnswers={() => {
            setDrillCompleted(false);
          }}
          onClose={() => {
            setDrillCompleted(false);
          }}
        />
      )}
    </div>
  );
}
