"use client";

import React, { useState, useMemo, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { SUBJECTS } from "@/lib/data/subjects";
import { INITIAL_QUESTIONS } from "@/lib/data/initialQuestions";
import { QuestionBankManager } from "@/lib/questionBank";
import { QuestionCard } from "@/components/exam/QuestionCard";
import { ExamResultModal } from "@/components/exam/ExamResultModal";
import { UnansweredWarningModal } from "@/components/exam/UnansweredWarningModal";
import { AiTutorDrawer } from "@/components/tutor/AiTutorDrawer";
import { SubjectCode, Question, TestSession, UserProfile } from "@/types";
import { TelemetryManager } from "@/lib/telemetry";
import { FlaggedQuestionManager } from "@/lib/flaggedQuestions";
import { ProfileManager } from "@/lib/profileManager";
import { shuffleQuestionsWithOptions, shuffleQuestionOptions } from "@/lib/utils";
import { 
  Filter, 
  RotateCcw, 
  ChevronLeft, 
  ChevronRight, 
  BookOpen, 
  Sparkles,
  Bot,
  CheckCircle2,
  Shuffle,
  Send,
  Award,
  Check,
  Bookmark,
  X,
  Ban
} from "lucide-react";
import Link from "next/link";

function PracticeModeContent() {
  const searchParams = useSearchParams();
  const initialSubject = (searchParams.get("subject") as SubjectCode) || "ALL";

  const [allQuestions, setAllQuestions] = useState<Question[]>(INITIAL_QUESTIONS);
  const [selectedSubject, setSelectedSubject] = useState<SubjectCode | "ALL">(initialSubject);
  const [selectedSubTopic, setSelectedSubTopic] = useState<string>("ALL");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, 'A' | 'B' | 'C' | 'D'>>({});
  const [submittedAnswers, setSubmittedAnswers] = useState<Record<string, boolean>>({});
  const [flaggedQuestions, setFlaggedQuestions] = useState<Set<string>>(() => {
    try {
      const pending = FlaggedQuestionManager.getPendingFlags().map((f) => f.question_id);
      return new Set(pending);
    } catch {
      return new Set();
    }
  });
  const [flagNotification, setFlagNotification] = useState<string | null>(null);
  const [aiTutorOpen, setAiTutorOpen] = useState(false);

  // Practice Test Submission & Grading State
  const [isPracticeSubmitted, setIsPracticeSubmitted] = useState(false);
  const [isReviewMode, setIsReviewMode] = useState(false);
  const [showUnansweredWarning, setShowUnansweredWarning] = useState(false);
  const [practiceResults, setPracticeResults] = useState<{
    percentage: number;
    total: number;
    correct: number;
    breakdown: Record<string, { total: number; correct: number }>;
  } | null>(null);

  const [profile, setProfile] = useState<UserProfile>(() => ProfileManager.getProfile());

  const assignedSubjectCodes = useMemo(() => {
    return profile.assignedSubjects && profile.assignedSubjects.length > 0
      ? new Set(profile.assignedSubjects)
      : null;
  }, [profile.assignedSubjects]);

  const visibleSubjects = useMemo(() => {
    if (!assignedSubjectCodes) return SUBJECTS;
    return SUBJECTS.filter((s) => assignedSubjectCodes.has(s.code));
  }, [assignedSubjectCodes]);

  const sessionStartTimeRef = React.useRef<number>(Date.now());

  // Sync questions and flagged questions
  useEffect(() => {
    const sync = () => {
      setAllQuestions(QuestionBankManager.getAllQuestions());
    };
    const syncFlags = () => {
      const pending = FlaggedQuestionManager.getPendingFlags().map((f) => f.question_id);
      setFlaggedQuestions(new Set(pending));
    };
    const syncProfile = () => {
      setProfile(ProfileManager.getProfile());
    };

    sync();
    syncFlags();
    syncProfile();

    window.addEventListener("rotorcraft_questions_updated", sync);
    window.addEventListener("rotorcraft_flagged_questions_updated", syncFlags);
    window.addEventListener("rotorcraft_profile_updated", syncProfile);
    return () => {
      window.removeEventListener("rotorcraft_questions_updated", sync);
      window.removeEventListener("rotorcraft_flagged_questions_updated", syncFlags);
      window.removeEventListener("rotorcraft_profile_updated", syncProfile);
    };
  }, []);

  // Filter base questions based on selected subject and subtopic
  const baseQuestions = useMemo(() => {
    return allQuestions.filter((q) => {
      if (assignedSubjectCodes && !assignedSubjectCodes.has(q.subject_code)) return false;
      if (selectedSubject !== "ALL" && q.subject_code !== selectedSubject) return false;
      if (selectedSubTopic !== "ALL" && q.sub_topic_id !== selectedSubTopic) return false;
      return true;
    });
  }, [allQuestions, selectedSubject, selectedSubTopic, assignedSubjectCodes]);

  // Questions with randomized options for the session
  const [shuffledQuestions, setShuffledQuestions] = useState<Question[]>([]);

  // Randomize question options whenever base questions change
  useEffect(() => {
    setShuffledQuestions(shuffleQuestionsWithOptions(baseQuestions));
    sessionStartTimeRef.current = Date.now();
    setIsReviewMode(false);
    setIsPracticeSubmitted(false);
    setPracticeResults(null);
  }, [baseQuestions]);

  const filteredQuestions = shuffledQuestions.length > 0 ? shuffledQuestions : baseQuestions;
  const currentQuestion: Question | undefined = filteredQuestions[currentIndex] || filteredQuestions[0];
  const answeredCount = Object.keys(answers).length;

  const handleSelectOption = (optionId: 'A' | 'B' | 'C' | 'D') => {
    if (!currentQuestion) return;
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.question_id]: optionId,
    }));
  };

  const handleShuffleCurrentQuestion = () => {
    if (!currentQuestion) return;
    setShuffledQuestions((prev) =>
      prev.map((q) => (q.question_id === currentQuestion.question_id ? shuffleQuestionOptions(q) : q))
    );
    // Reset selection and submitted state for this question so user can answer with new layout
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[currentQuestion.question_id];
      return next;
    });
    setSubmittedAnswers((prev) => ({
      ...prev,
      [currentQuestion.question_id]: false,
    }));
  };

  const handleShuffleAllQuestions = () => {
    setShuffledQuestions(shuffleQuestionsWithOptions(baseQuestions));
    setAnswers({});
    setSubmittedAnswers({});
    setIsReviewMode(false);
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

    // Persist answer telemetry to local storage store
    TelemetryManager.recordQuestionAnswer({
      questionId: currentQuestion.question_id,
      subjectCode: currentQuestion.subject_code,
      subTopicId: currentQuestion.sub_topic_id,
      subTopicName: currentQuestion.sub_topic_name,
      isCorrect,
      timeSpentSeconds: 40,
    });
  };

  const handleResetAnswer = () => {
    if (!currentQuestion) return;
    setSubmittedAnswers((prev) => ({
      ...prev,
      [currentQuestion.question_id]: false,
    }));
  };

  const handleResetSession = () => {
    setAnswers({});
    setSubmittedAnswers({});
    setCurrentIndex(0);
    setIsReviewMode(false);
    setIsPracticeSubmitted(false);
    setPracticeResults(null);
    sessionStartTimeRef.current = Date.now();
    setShuffledQuestions(shuffleQuestionsWithOptions(baseQuestions));
  };

  // Complete & Submit the Practice Test Session for Analytics Tracking
  const handleFinishPracticeTest = () => {
    const total = filteredQuestions.length;
    let correct = 0;
    const breakdown: Record<string, { total: number; correct: number }> = {};
    const markAllSubmitted: Record<string, boolean> = {};

    filteredQuestions.forEach((q) => {
      const selected = answers[q.question_id];
      const isCorrect = selected ? (q.options.find((o) => o.option_id === selected)?.is_correct ?? false) : false;
      if (isCorrect) correct += 1;

      markAllSubmitted[q.question_id] = true;

      const subName = q.sub_topic_name || "General Aerodynamics";
      if (!breakdown[subName]) breakdown[subName] = { total: 0, correct: 0 };
      breakdown[subName].total += 1;
      if (isCorrect) breakdown[subName].correct += 1;

      // Telemetry record for each question
      TelemetryManager.recordQuestionAnswer({
        questionId: q.question_id,
        subjectCode: q.subject_code,
        subTopicId: q.sub_topic_id,
        subTopicName: q.sub_topic_name,
        isCorrect,
        timeSpentSeconds: selected ? 40 : 0,
      });
    });

    const scorePct = total > 0 ? parseFloat(((correct / total) * 100).toFixed(1)) : 0;
    const passed = scorePct >= 75;

    const sessionSubject = selectedSubject !== "ALL" ? selectedSubject : (filteredQuestions[0]?.subject_code || "POF_H");

    const sessionRecord: TestSession = {
      session_id: `PRAC-${Date.now().toString().slice(-6)}`,
      user_id: profile.id || "usr_student_01",
      mode: "PRACTICE",
      subject_code: sessionSubject,
      started_at: new Date(sessionStartTimeRef.current).toISOString(),
      completed_at: new Date().toISOString(),
      time_limit_seconds: total * 90,
      total_questions: total,
      score_percentage: scorePct,
      passed,
      answers: filteredQuestions.map((q) => {
        const selected = answers[q.question_id] || "";
        const isCorrect = selected ? (q.options.find((o) => o.option_id === selected)?.is_correct ?? false) : false;
        return {
          question_id: q.question_id,
          selected_option_id: selected,
          is_correct: isCorrect,
          time_spent_seconds: selected ? 40 : 0,
        };
      }),
      sub_topic_breakdown: breakdown,
    };

    TelemetryManager.saveTestSession(sessionRecord);

    setSubmittedAnswers(markAllSubmitted);
    setPracticeResults({
      percentage: scorePct,
      total,
      correct,
      breakdown,
    });
    setIsPracticeSubmitted(true);
  };

  // Check for unanswered questions before submitting (Strictly restricted to the final question)
  const handleRequestFinishPracticeTest = () => {
    if (currentIndex !== filteredQuestions.length - 1) {
      return;
    }
    const unanswered = filteredQuestions.filter((q) => !answers[q.question_id]).length;
    if (unanswered > 0) {
      setShowUnansweredWarning(true);
    } else {
      handleFinishPracticeTest();
    }
  };

  const handleReviewUnanswered = () => {
    setShowUnansweredWarning(false);
    const firstUnansweredIndex = filteredQuestions.findIndex((q) => !answers[q.question_id]);
    if (firstUnansweredIndex !== -1) {
      setCurrentIndex(firstUnansweredIndex);
    }
  };

  const handleSubmitAnyway = () => {
    setShowUnansweredWarning(false);
    handleFinishPracticeTest();
  };

  const handleNextQuestion = () => {
    setCurrentIndex((prev) => Math.min(filteredQuestions.length - 1, prev + 1));
  };

  const handleToggleFlag = () => {
    if (!currentQuestion) return;
    const isCurrentlyFlagged = flaggedQuestions.has(currentQuestion.question_id);
    if (isCurrentlyFlagged) {
      FlaggedQuestionManager.unflagQuestion(currentQuestion.question_id);
      setFlaggedQuestions((prev) => {
        const next = new Set(prev);
        next.delete(currentQuestion.question_id);
        return next;
      });
      setFlagNotification(null);
    } else {
      FlaggedQuestionManager.flagQuestion({
        question: currentQuestion,
        mode: "PRACTICE",
      });
      setFlaggedQuestions((prev) => {
        const next = new Set(prev);
        next.add(currentQuestion.question_id);
        return next;
      });
      setFlagNotification(
        `Question ${currentQuestion.question_id} has been flagged for review. Flight operations admins have been notified for content verification.`
      );
      setTimeout(() => setFlagNotification(null), 5000);
    }
  };

  const activeSubjectObj = SUBJECTS.find((s) => s.code === selectedSubject);

  if (profile.status === "REVOKED" || profile.status === "SUSPENDED") {
    return (
      <div className="max-w-xl mx-auto my-12 p-8 rounded-2xl bg-white dark:bg-slate-900 border border-canvas-border shadow-card text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-red-100 dark:bg-red-950/60 text-red-600 flex items-center justify-center mx-auto shadow-inner">
          <Ban className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-black text-indigo-950 dark:text-white">Ground School Access Revoked</h2>
        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          Your flight theory access has been revoked by flight administration.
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

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Top Engine Header & Filters */}
      <div className="bg-canvas-pure rounded-2xl border border-canvas-border p-5 shadow-card flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-100 dark:bg-cyan-950/60 text-cyan-900 dark:text-cyan-300 uppercase">
              Mode 1: Unlimited Practice
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs text-slate-500 font-medium">Select answer freely, then click Submit</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-indigo-950 dark:text-white tracking-tight">
            Helicopter Theory Practice Engine
          </h1>
        </div>

        {/* Filter Controls & Finish Practice Test Button */}
        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          {/* Subject Dropdown */}
          <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs">
            <Filter className="w-3.5 h-3.5 text-slate-500" />
            <select
              value={selectedSubject}
              onChange={(e) => {
                const nextSub = e.target.value as SubjectCode | "ALL";
                setSelectedSubject(nextSub);
                setSelectedSubTopic("ALL");
                setCurrentIndex(0);
                setAnswers({});
                setSubmittedAnswers({});
                const pool = allQuestions.filter((q) => {
                  if (nextSub !== "ALL" && q.subject_code !== nextSub) return false;
                  return true;
                });
                setShuffledQuestions(shuffleQuestionsWithOptions(pool));
              }}
              className="bg-transparent font-medium text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer"
            >
              <option value="ALL">All {visibleSubjects.length} PPL(H) Subjects</option>
              {visibleSubjects.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.shortName}
                </option>
              ))}
            </select>
          </div>

          {/* SubTopic Dropdown (if subject selected) */}
          {activeSubjectObj && (
            <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs max-w-[200px]">
              <select
                value={selectedSubTopic}
                onChange={(e) => {
                  setSelectedSubTopic(e.target.value);
                  setCurrentIndex(0);
                }}
                className="bg-transparent font-medium text-slate-700 dark:text-slate-200 focus:outline-none truncate cursor-pointer"
              >
                <option value="ALL">All Sub-Topics</option>
                {activeSubjectObj.subTopics.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Submit & Grade Practice Test Button (Only clickable on last question) */}
          <button
            onClick={handleRequestFinishPracticeTest}
            disabled={currentIndex !== filteredQuestions.length - 1}
            title={
              currentIndex === filteredQuestions.length - 1
                ? "Submit and grade this practice session"
                : `Submit & Grade Test is available on the final question (Question ${filteredQuestions.length})`
            }
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all shadow-sm ${
              currentIndex === filteredQuestions.length - 1
                ? "bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer shadow-glow ring-2 ring-emerald-400"
                : "bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed opacity-40"
            }`}
          >
            <Check className="w-3.5 h-3.5" />
            <span>Submit & Grade Test</span>
          </button>

          <button
            onClick={handleResetSession}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            title="Reset session answers"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Review Mode Banner (if viewed after submission) */}
      {isReviewMode && practiceResults && (
        <div className="p-4 rounded-xl bg-indigo-50 dark:bg-slate-800/80 border border-indigo-200 dark:border-slate-700 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs animate-fadeIn">
          <div className="flex items-center gap-3">
            <span className={`px-2.5 py-1 rounded font-bold font-mono text-xs ${practiceResults.percentage >= 75 ? "bg-emerald-600 text-white" : "bg-red-600 text-white"}`}>
              {practiceResults.percentage.toFixed(1)}% {practiceResults.percentage >= 75 ? "PASSED" : "BELOW 75%"}
            </span>
            <div>
              <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>Practice Test Completed & Logged to Analytics</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-bold border border-emerald-300 dark:border-emerald-800">
                  SESSION SAVED
                </span>
              </div>
              <div className="text-slate-500 dark:text-slate-400 text-[11px] mt-0.5">
                {practiceResults.correct} of {practiceResults.total} correct • Telemetry and weak-area tracking updated.
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              onClick={() => setIsPracticeSubmitted(true)}
              className="px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 hover:bg-white dark:hover:bg-slate-700 font-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              View Score Breakdown
            </button>
            <button
              onClick={handleResetSession}
              className="px-3.5 py-1.5 rounded-lg bg-indigo-900 hover:bg-indigo-800 text-cyan-400 font-bold transition-colors shadow-xs cursor-pointer flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>New Practice Test</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Question Interface */}
      {currentQuestion ? (
        <div className="max-w-4xl mx-auto space-y-4">
          {flagNotification && (
            <div className="p-3.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-950 dark:text-amber-200 text-xs font-semibold flex items-center justify-between gap-3 animate-fadeIn">
              <div className="flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-amber-600 dark:text-amber-400 fill-amber-600 flex-shrink-0" />
                <span>{flagNotification}</span>
              </div>
              <button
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
            onNextQuestion={currentIndex < filteredQuestions.length - 1 ? handleNextQuestion : undefined}
            showImmediateFeedback={true}
            isFlaggedForReview={flaggedQuestions.has(currentQuestion.question_id)}
            onToggleFlag={handleToggleFlag}
            onOpenAiTutor={() => setAiTutorOpen(true)}
            questionNumber={currentIndex + 1}
            totalQuestions={filteredQuestions.length}
          />

          {/* Navigation Controls & Action Row */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
            <button
              onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
              disabled={currentIndex === 0}
              className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 disabled:opacity-40 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors shadow-xs cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous Question</span>
            </button>

            <div className="flex items-center gap-3">
              <div className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400">
                Question {currentIndex + 1} of {filteredQuestions.length} • {answeredCount} Answered
              </div>

              {/* In-Line Submit Practice Test Button (Clickable only on last question) */}
              <button
                onClick={handleRequestFinishPracticeTest}
                disabled={currentIndex !== filteredQuestions.length - 1}
                title={
                  currentIndex === filteredQuestions.length - 1
                    ? "Submit and grade this practice session"
                    : `Submit & Grade Test is available on the final question (Question ${filteredQuestions.length})`
                }
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shadow-sm ${
                  currentIndex === filteredQuestions.length - 1
                    ? "bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer shadow-glow ring-2 ring-emerald-400"
                    : "bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed opacity-50"
                }`}
              >
                <Check className="w-4 h-4" />
                <span>Submit & Grade Test</span>
              </button>
            </div>

            <button
              onClick={handleNextQuestion}
              disabled={currentIndex === filteredQuestions.length - 1}
              className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 disabled:opacity-40 text-cyan-400 text-xs font-bold transition-colors shadow-xs cursor-pointer"
            >
              <span>Next Question</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-canvas-pure rounded-2xl p-12 text-center border border-canvas-border shadow-xs max-w-md mx-auto">
          <BookOpen className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800 dark:text-white">No questions match this filter</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">
            Try switching to &quot;All Sub-Topics&quot; or selecting another subject.
          </p>
          <button
            onClick={() => {
              setSelectedSubject("ALL");
              setSelectedSubTopic("ALL");
            }}
            className="px-4 py-2 rounded-lg bg-indigo-900 text-cyan-400 text-xs font-bold cursor-pointer"
          >
            Clear Filters
          </button>
        </div>
      )}

      {/* RAG AI Ground Tutor Slide-Over Drawer */}
      <AiTutorDrawer
        isOpen={aiTutorOpen}
        onClose={() => setAiTutorOpen(false)}
        activeQuestion={currentQuestion}
      />

      {/* Unanswered Questions Submission Warning Modal */}
      <UnansweredWarningModal
        isOpen={showUnansweredWarning}
        unansweredCount={filteredQuestions.filter((q) => !answers[q.question_id]).length}
        totalQuestions={filteredQuestions.length}
        onReviewUnanswered={handleReviewUnanswered}
        onSubmitAnyway={handleSubmitAnyway}
        onClose={() => setShowUnansweredWarning(false)}
      />

      {/* Results Modal for Submitted Practice Test */}
      {isPracticeSubmitted && practiceResults && (
        <ExamResultModal
          scorePercentage={practiceResults.percentage}
          totalQuestions={practiceResults.total}
          correctCount={practiceResults.correct}
          answeredCount={answeredCount}
          mode="PRACTICE"
          subjectName={activeSubjectObj ? activeSubjectObj.name : "All Subjects Theory Practice Test"}
          subTopicBreakdown={practiceResults.breakdown}
          onRetake={handleResetSession}
          onReviewAnswers={() => {
            setIsPracticeSubmitted(false);
            setIsReviewMode(true);
          }}
          onClose={() => {
            setIsPracticeSubmitted(false);
          }}
        />
      )}
    </div>
  );
}

export default function PracticeModePage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-slate-500">Loading Practice Engine...</div>}>
      <PracticeModeContent />
    </Suspense>
  );
}
