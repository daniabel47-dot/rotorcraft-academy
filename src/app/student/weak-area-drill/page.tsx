"use client";

import React, { useState, useMemo, useEffect } from "react";
import { INITIAL_QUESTIONS } from "@/lib/data/initialQuestions";
import { QuestionBankManager } from "@/lib/questionBank";
import { QuestionCard } from "@/components/exam/QuestionCard";
import { AiTutorDrawer } from "@/components/tutor/AiTutorDrawer";
import { ExamResultModal } from "@/components/exam/ExamResultModal";
import { UnansweredWarningModal } from "@/components/exam/UnansweredWarningModal";
import { FlagQuestionModal } from "@/components/exam/FlagQuestionModal";
import { FlaggedQuestionManager } from "@/lib/flaggedQuestions";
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
  Ban,
  Bookmark,
  X
} from "lucide-react";
import { formatScoreBg, shuffleQuestionsWithOptions } from "@/lib/utils";

export default function WeakAreaDrillPage() {
  const [drillActive, setDrillActive] = useState(false);
  const [drillCompleted, setDrillCompleted] = useState(false);
  const [showResultModal, setShowResultModal] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, 'A' | 'B' | 'C' | 'D'>>({});
  const [submittedAnswers, setSubmittedAnswers] = useState<Record<string, boolean>>({});
  const [aiTutorOpen, setAiTutorOpen] = useState(false);
  const [isListExpanded, setIsListExpanded] = useState(false);
  const [showUnansweredWarning, setShowUnansweredWarning] = useState(false);
  const [isFlagModalOpen, setIsFlagModalOpen] = useState(false);
  const [flagNotification, setFlagNotification] = useState<string | null>(null);
  const [flaggedQuestions, setFlaggedQuestions] = useState<Set<string>>(() => {
    try {
      return new Set(FlaggedQuestionManager.getPendingFlags().map((f) => f.question_id));
    } catch {
      return new Set();
    }
  });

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

  const weakTopicIdsKey = weakTopics.map((w) => w.sub_topic_id).sort().join(",");
  const weakTopicIds = useMemo(
    () => new Set(weakTopics.map((w) => w.sub_topic_id)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [weakTopicIdsKey]
  );

  // Questions matching weak subtopics with randomized option choices
  const [drillQuestions, setDrillQuestions] = useState<Question[]>([]);
  const drillActiveRef = React.useRef(drillActive);
  drillActiveRef.current = drillActive;

  useEffect(() => {
    const syncDrill = () => {
      // Never reshuffle or replace questions while the student is actively taking or reviewing a drill
      if (drillActiveRef.current) return;
      const all = QuestionBankManager.getAllQuestions();
      const matched = all.filter((q) => weakTopicIds.has(q.sub_topic_id));
      const list = matched.length > 0 ? matched : all.slice(0, 5);
      setDrillQuestions(shuffleQuestionsWithOptions(list));
    };
    QuestionBankManager.fetchQuestionsFromServer().then(syncDrill);
    syncDrill();
    window.addEventListener("rotorcraft_questions_updated", syncDrill);
    return () => window.removeEventListener("rotorcraft_questions_updated", syncDrill);
  }, [weakTopicIds, drillActive]);

  const currentQuestion = drillQuestions[currentIndex] || drillQuestions[0];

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
    const unanswered = drillQuestions.filter((q) => !answers[q.question_id]).length;
    if (unanswered > 0) {
      setShowUnansweredWarning(true);
    } else {
      handleCompleteDrill();
    }
  };

  const handleReviewUnanswered = () => {
    setShowUnansweredWarning(false);
    const firstUnansweredIndex = drillQuestions.findIndex((q) => !answers[q.question_id]);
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
    setShowResultModal(true);

    // Save drill session record
    const sessionRecord: TestSession = {
      session_id: `DRILL-${Date.now().toString().slice(-6)}`,
      user_id: ProfileManager.getProfile().id || "usr_student_01",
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

  const handleConfirmFlag = (reasonText: string) => {
    if (!currentQuestion) return;
    const activeProfile = ProfileManager.getProfile();
    FlaggedQuestionManager.flagQuestion({
      question: currentQuestion,
      reason: reasonText,
      user: {
        id: activeProfile.id,
        name: activeProfile.name,
        email: activeProfile.email,
      },
      mode: "WEAK_AREA_DRILL",
    });
    setFlaggedQuestions((prev) => new Set(prev).add(currentQuestion.question_id));
    setFlagNotification(
      `Question ${currentQuestion.question_id} has been flagged for admin review.`
    );
    setTimeout(() => setFlagNotification(null), 5000);
  };

  const handleUnflagCurrentQuestion = () => {
    if (!currentQuestion) return;
    FlaggedQuestionManager.unflagQuestion(currentQuestion.question_id);
    setFlaggedQuestions((prev) => {
      const next = new Set(prev);
      next.delete(currentQuestion.question_id);
      return next;
    });
    setFlagNotification(null);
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
    const handleStartDrill = () => {
      setAnswers({});
      setSubmittedAnswers({});
      setCurrentIndex(0);
      setDrillActive(true);
      setDrillCompleted(false);
    };

    return (
      <div className="max-w-3xl mx-auto py-8 animate-fadeIn">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 shadow-card p-6 sm:p-8">
          {/* Header Tag & Title */}
          <div className="flex items-center gap-2 mb-2">
            <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded bg-amber-500 text-white uppercase">
              Targeted Algorithm
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">Sub-Topic Moving Average &lt; 75%</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-indigo-950 dark:text-white tracking-tight mt-1 mb-2">
            Targeted Weak-Area Auto-Drill
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mb-6 leading-relaxed">
            Our adaptive algorithm scans your historical test attempts, isolates the specific aerodynamic and technical sub-topics scoring below the 75% SACAA pass mark, and dynamically compiles a targeted revision set.
          </p>

          {/* Top Primary Launch Card */}
          <div className="p-5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-500/40 shadow-xs mb-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center flex-shrink-0 shadow-xs">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-amber-950 dark:text-amber-200">
                    Compiled Revision Set Ready
                  </div>
                  <div className="text-xs text-amber-800 dark:text-amber-300">
                    <strong className="font-mono font-bold text-amber-900 dark:text-amber-100">{drillQuestions.length} Questions</strong> generated from <strong className="font-bold text-amber-900 dark:text-amber-100">{weakTopics.length} Focus Units</strong>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-amber-200 dark:bg-amber-900/80 text-amber-900 dark:text-amber-200">
                  SACAA &lt; 75% REVISION
                </span>
              </div>
            </div>

            {/* Big Launch Button at Top */}
            <button
              type="button"
              onClick={handleStartDrill}
              disabled={drillQuestions.length === 0}
              className="w-full py-3.5 px-6 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.99] text-white font-black text-sm flex items-center justify-center gap-2.5 transition-all shadow-glow cursor-pointer"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>
                {drillQuestions.length > 0
                  ? `Launch Targeted Weak-Area Drill Now (${drillQuestions.length} Qs)`
                  : "No Questions Uploaded Yet (0 Qs Available)"}
              </span>
            </button>
          </div>

          {/* Collapsible Sub-Topics Container with Top Collapse Control */}
          <div className="mb-6 rounded-2xl border border-canvas-border dark:border-slate-800 bg-canvas-pure dark:bg-slate-850 overflow-hidden shadow-xs transition-all">
            {/* Top Collapsible Header Bar (Clickable) */}
            <button
              type="button"
              onClick={() => setIsListExpanded(!isListExpanded)}
              className="w-full p-4 bg-slate-50/90 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center justify-between gap-3 text-left cursor-pointer border-b border-canvas-border dark:border-slate-800"
              title={isListExpanded ? "Collapse sub-topics list from top to focus on launching drill" : "Expand all sub-topic details"}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors flex-shrink-0 ${
                  isListExpanded 
                    ? "bg-amber-500 text-white" 
                    : "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300"
                }`}>
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider truncate">
                      Identified Sub-Topics Requiring Remediation
                    </span>
                    <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-800 flex-shrink-0">
                      {weakTopics.length} Units
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {isListExpanded 
                      ? "Click to collapse list from top and streamline view" 
                      : "Units scoring below 75% • Click to expand breakdown"}
                  </p>
                </div>
              </div>

              {/* Action Pill on Right */}
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-xs font-bold shadow-2xs flex-shrink-0">
                <span>{isListExpanded ? "Collapse List" : "Expand Units"}</span>
                {isListExpanded ? (
                  <ChevronUp className="w-3.5 h-3.5 text-slate-600 dark:text-slate-400" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-600 dark:text-slate-400" />
                )}
              </div>
            </button>

            {/* List Body (Collapsible from Top) */}
            {isListExpanded ? (
              <div className="p-4 space-y-2.5 max-h-[380px] overflow-y-auto animate-fadeIn">
                {weakTopics.map((topic) => (
                  <div
                    key={topic.sub_topic_id}
                    className="p-3.5 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
                  >
                    <div className="flex items-start sm:items-center gap-3">
                      <div className="w-7 h-7 rounded-lg bg-amber-200 dark:bg-amber-900/60 text-amber-900 dark:text-amber-300 flex items-center justify-center font-bold flex-shrink-0 mt-0.5 sm:mt-0">
                        <AlertTriangle className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <div className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm">
                          {topic.sub_topic_name}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                          {topic.subject_code} • {topic.correct_count} of {topic.total_attempted} attempts correct
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-auto flex-shrink-0">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded border border-amber-300 dark:border-amber-800 bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-300">
                        {topic.percentage}% Moving Avg
                      </span>
                    </div>
                  </div>
                ))}

                {/* Bottom Quick-Collapse Strip */}
                <div className="pt-2 flex items-center justify-between border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500">
                  <span>Showing all {weakTopics.length} low-scoring syllabus units</span>
                  <button
                    type="button"
                    onClick={() => setIsListExpanded(false)}
                    className="font-bold text-amber-700 dark:text-amber-400 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <ChevronUp className="w-3.5 h-3.5" />
                    <span>Collapse List</span>
                  </button>
                </div>
              </div>
            ) : (
              /* Compact Preview Strip When Collapsed */
              <div 
                onClick={() => setIsListExpanded(true)}
                className="p-3.5 bg-slate-50/60 dark:bg-slate-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs cursor-pointer hover:bg-amber-50/40 transition-colors"
                title="Click to expand list of units"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-slate-600 dark:text-slate-400 text-xs">
                    Included Units:
                  </span>
                  {weakTopics.slice(0, 3).map((t) => (
                    <span
                      key={t.sub_topic_id}
                      className="px-2 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-[11px] text-slate-700 dark:text-slate-300"
                    >
                      {t.sub_topic_name.split("&")[0].trim()} ({t.percentage}%)
                    </span>
                  ))}
                  {weakTopics.length > 3 && (
                    <span className="text-[11px] font-bold text-amber-700 dark:text-amber-400">
                      +{weakTopics.length - 3} more
                    </span>
                  )}
                </div>

                <span className="text-cyan-700 dark:text-cyan-400 hover:underline font-bold text-xs flex items-center gap-1 flex-shrink-0">
                  <span>Show Full Unit Breakdown</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </span>
              </div>
            )}
          </div>

          {/* Secondary Bottom Launch Button */}
          <button
            type="button"
            onClick={handleStartDrill}
            className="w-full py-3 px-6 rounded-xl border border-amber-300 dark:border-amber-700/60 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/60 text-amber-900 dark:text-amber-200 font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-amber-700 dark:fill-amber-300 text-amber-700 dark:text-amber-300" />
            <span>Launch Weak-Area Drill</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn pb-12 max-w-4xl mx-auto">
      {/* Top Drill Bar */}
      <div className="bg-white rounded-2xl border border-canvas-border p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="font-mono text-xs font-bold px-2.5 py-1 rounded bg-amber-500 text-white">
            WEAK AREA DRILL
          </span>
          <div>
            <div className="text-xs font-bold text-slate-900">
              {drillCompleted ? "Drill Completed & Logged to Telemetry" : "Focusing on <75% Subtopics"}
            </div>
            <div className="text-[11px] font-mono text-slate-500">
              Question {currentIndex + 1} of {drillQuestions.length} {drillCompleted && `• Score: ${scoreResults.percentage.toFixed(0)}%`}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {drillCompleted ? (
            <>
              <button
                type="button"
                onClick={() => setShowResultModal(true)}
                className="px-3.5 py-2 rounded-lg font-bold text-xs bg-indigo-900 hover:bg-indigo-800 text-cyan-400 cursor-pointer shadow-glow"
              >
                View Score Breakdown
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowResultModal(false);
                  setDrillCompleted(false);
                  setDrillActive(false);
                }}
                className="px-3.5 py-2 rounded-lg font-bold text-xs border border-slate-300 hover:bg-slate-100 text-slate-700 cursor-pointer"
              >
                Exit Drill
              </button>
            </>
          ) : (
            <button
              onClick={handleRequestComplete}
              title="Complete and grade this drill session"
              className="px-4 py-2 rounded-lg font-bold text-xs transition-colors bg-indigo-900 text-cyan-400 hover:bg-indigo-800 cursor-pointer shadow-glow ring-2 ring-cyan-400"
            >
              Submit & Grade Drill
            </button>
          )}
        </div>
      </div>

      {/* Question Card with Free Selection & Submit Answer Button */}
      {currentQuestion && (
        <div className="space-y-4">
          {flagNotification && (
            <div className="p-3.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-950 dark:text-amber-200 text-xs font-semibold flex items-center justify-between gap-3 animate-fadeIn">
              <div className="flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-amber-600 dark:text-amber-400 fill-amber-600 flex-shrink-0" />
                <span>{flagNotification}</span>
              </div>
              <button
                type="button"
                onClick={() => setFlagNotification(null)}
                className="text-amber-700 dark:text-amber-300 hover:text-amber-950 cursor-pointer p-0.5"
                title="Dismiss"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <QuestionCard
            question={currentQuestion}
            selectedOptionId={answers[currentQuestion.question_id] || null}
            onSelectOption={handleSelectOption}
            isSubmitted={submittedAnswers[currentQuestion.question_id] || false}
            onSubmitAnswer={handleSubmitAnswer}
            onResetAnswer={handleResetAnswer}
            onNextQuestion={currentIndex < drillQuestions.length - 1 ? handleNextQuestion : undefined}
            showImmediateFeedback={true}
            isFlaggedForReview={
              flaggedQuestions.has(currentQuestion.question_id) ||
              FlaggedQuestionManager.isQuestionFlagged(currentQuestion.question_id)
            }
            onToggleFlag={() => setIsFlagModalOpen(true)}
            onOpenAiTutor={() => setAiTutorOpen(true)}
            questionNumber={currentIndex + 1}
            totalQuestions={drillQuestions.length}
          />

          <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 pt-2">
            <button
              onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
              disabled={currentIndex === 0}
              className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 disabled:opacity-40 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors shadow-xs cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            <button
              onClick={handleNextQuestion}
              disabled={currentIndex === drillQuestions.length - 1}
              className="flex-1 sm:flex-none sm:order-3 flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 disabled:opacity-40 text-cyan-400 text-xs font-bold transition-colors shadow-xs cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>

            <button
              onClick={handleRequestComplete}
              title="Complete and grade this drill session"
              className="w-full sm:w-auto sm:order-2 flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold transition-all shadow-sm bg-indigo-900 text-cyan-400 hover:bg-indigo-800 cursor-pointer shadow-glow ring-2 ring-cyan-400"
            >
              <Check className="w-4 h-4" />
              <span>Submit &amp; Grade Drill</span>
            </button>
          </div>
        </div>
      )}

      {/* Unanswered Questions Submission Warning Modal */}
      <UnansweredWarningModal
        isOpen={showUnansweredWarning}
        unansweredCount={drillQuestions.filter((q) => !answers[q.question_id]).length}
        totalQuestions={drillQuestions.length}
        onReviewUnanswered={handleReviewUnanswered}
        onSubmitAnyway={handleConfirmSubmitAnyway}
        onClose={() => setShowUnansweredWarning(false)}
      />

      {/* Flag Question Modal */}
      <FlagQuestionModal
        isOpen={isFlagModalOpen}
        question={currentQuestion || null}
        existingReason={
          currentQuestion
            ? FlaggedQuestionManager.getFlagForQuestion(currentQuestion.question_id)?.reason || ""
            : ""
        }
        isCurrentlyFlagged={
          currentQuestion
            ? flaggedQuestions.has(currentQuestion.question_id) ||
              FlaggedQuestionManager.isQuestionFlagged(currentQuestion.question_id)
            : false
        }
        onClose={() => setIsFlagModalOpen(false)}
        onSubmitFlag={handleConfirmFlag}
        onUnflag={handleUnflagCurrentQuestion}
      />

      {/* RAG AI Ground Tutor Slide-Over Drawer */}
      <AiTutorDrawer
        isOpen={aiTutorOpen}
        onClose={() => setAiTutorOpen(false)}
        activeQuestion={currentQuestion}
      />

      {/* Drill Results Modal */}
      {showResultModal && (
        <ExamResultModal
          isOpen={showResultModal}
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
            setShowResultModal(false);
          }}
          onReviewAnswers={() => {
            setShowResultModal(false);
          }}
          onClose={() => {
            setShowResultModal(false);
          }}
          onExit={() => {
            setShowResultModal(false);
            setDrillCompleted(false);
            setDrillActive(false);
          }}
        />
      )}
    </div>
  );
}
