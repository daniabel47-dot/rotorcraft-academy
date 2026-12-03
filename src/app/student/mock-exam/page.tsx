"use client";

import React, { useState, useRef, Suspense, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { SUBJECTS, DEFAULT_ACTIVE_SUBJECT_CODE, isComingSoonSubjectCode } from "@/lib/data/subjects";
import { INITIAL_QUESTIONS } from "@/lib/data/initialQuestions";
import { QuestionBankManager } from "@/lib/questionBank";
import { QuestionCard } from "@/components/exam/QuestionCard";
import { ExamTimer } from "@/components/exam/ExamTimer";
import { QuestionGridNav } from "@/components/exam/QuestionGridNav";
import { ExamResultModal } from "@/components/exam/ExamResultModal";
import { UnansweredWarningModal } from "@/components/exam/UnansweredWarningModal";
import { FlagQuestionModal } from "@/components/exam/FlagQuestionModal";
import { SubjectCode, Question, TestSession, UserProfile } from "@/types";
import { TelemetryManager } from "@/lib/telemetry";
import { FlaggedQuestionManager } from "@/lib/flaggedQuestions";
import { ProfileManager } from "@/lib/profileManager";
import { selectBalancedMockQuestions, TIMED_MOCK_MAX_QUESTIONS } from "@/lib/utils";
import { getMockExamEligibleQuestions } from "@/lib/practiceProgression";
import { 
  Clock, 
  ShieldAlert, 
  AlertTriangle, 
  Play, 
  ChevronLeft, 
  ChevronRight, 
  CheckCircle2, 
  RotateCcw,
  BookOpen,
  Award,
  Zap,
  Check,
  Ban,
  Bookmark,
  X
} from "lucide-react";
import Link from "next/link";

interface FinalResults {
  percentage: number;
  total: number;
  correct: number;
  answeredCount: number;
  breakdown: Record<string, { total: number; correct: number }>;
  questionResults: Record<number, boolean>;
}

function MockExamContent() {
  const searchParams = useSearchParams();
  const paramSubj = searchParams.get("subject") as SubjectCode | null;
  const initialSubject: SubjectCode =
    paramSubj && SUBJECTS.some((s) => s.code === paramSubj) && !isComingSoonSubjectCode(paramSubj)
      ? paramSubj
      : DEFAULT_ACTIVE_SUBJECT_CODE;

  const [selectedSubject, setSelectedSubject] = useState<SubjectCode>(initialSubject);
  const [examStarted, setExamStarted] = useState(false);
  const [examSubmitted, setExamSubmitted] = useState(false);
  const [showResultModal, setShowResultModal] = useState(false);
  const [isTimeExpired, setIsTimeExpired] = useState(false);
  const [showUnansweredWarning, setShowUnansweredWarning] = useState(false);
  const [isFlagModalOpen, setIsFlagModalOpen] = useState(false);
  const [flagNotification, setFlagNotification] = useState<string | null>(null);
  const [reviewMode, setReviewMode] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [examSessionKey, setExamSessionKey] = useState(0);

  const [profile, setProfile] = useState<UserProfile>(() => ProfileManager.getProfile());

  const assignedSubjectCodes = React.useMemo(() => {
    return profile.assignedSubjects && profile.assignedSubjects.length > 0
      ? new Set(profile.assignedSubjects)
      : null;
  }, [profile.assignedSubjects]);

  const visibleSubjects = React.useMemo(() => {
    if (!assignedSubjectCodes) return SUBJECTS;
    return SUBJECTS.filter((s) => assignedSubjectCodes.has(s.code));
  }, [assignedSubjectCodes]);

  // Exam answers & flags: index -> optionId
  const [userAnswers, setUserAnswers] = useState<Record<number, 'A' | 'B' | 'C' | 'D'>>({});
  const [flaggedIndices, setFlaggedIndices] = useState<Set<number>>(new Set());
  const [finalResults, setFinalResults] = useState<FinalResults | null>(null);

  const firstActiveVisibleSubject =
    visibleSubjects.find((s) => !isComingSoonSubjectCode(s.code)) || visibleSubjects[0] || SUBJECTS[0];
  const activeSubjectObj =
    visibleSubjects.find((s) => s.code === selectedSubject && !isComingSoonSubjectCode(s.code)) ||
    firstActiveVisibleSubject;

  // Questions for mock exam (STRICTLY Advanced-level SACAA questions only)
  const [examQuestions, setExamQuestions] = useState<Question[]>([]);
  const [approvedMockQuestions, setApprovedMockQuestions] = useState<Question[]>([]);

  React.useEffect(() => {
    const sync = () => {
      const approved = getMockExamEligibleQuestions(QuestionBankManager.getAllQuestions());
      setApprovedMockQuestions(approved);
    };
    QuestionBankManager.fetchQuestionsFromServer().then(sync);
    sync();
    window.addEventListener("rotorcraft_questions_updated", sync);
    return () => window.removeEventListener("rotorcraft_questions_updated", sync);
  }, []);

  // Stable refs to prevent any closure drift during async time-out submissions
  const userAnswersRef = useRef(userAnswers);
  userAnswersRef.current = userAnswers;

  const examQuestionsRef = useRef(examQuestions);
  examQuestionsRef.current = examQuestions;

  const sessionStartRef = useRef<number>(Date.now());
  const isSubmittingRef = useRef<boolean>(false);

  const handleStartExam = () => {
    if (isComingSoonSubjectCode(activeSubjectObj.code)) {
      alert(`${activeSubjectObj.name} is Coming Soon. Please select one of the available SACAA subjects.`);
      return;
    }
    const all = getMockExamEligibleQuestions(QuestionBankManager.getAllQuestions());
    const subjectMatches = all.filter((q) => q.subject_code === activeSubjectObj.code);
    if (subjectMatches.length === 0) {
      alert(
        `No approved Advanced-level (SACAA Level) questions have been published for ${activeSubjectObj.name} yet. Mock Exams exclusively include Advanced-level questions — please check back once your administrator approves and publishes Advanced questions for this subject.`
      );
      return;
    }
    const randomized = selectBalancedMockQuestions(subjectMatches, TIMED_MOCK_MAX_QUESTIONS);
    setExamQuestions(randomized);
    setUserAnswers({});
    setFlaggedIndices(new Set());
    setCurrentIndex(0);
    setFinalResults(null);
    setIsTimeExpired(false);
    isSubmittingRef.current = false;
    sessionStartRef.current = Date.now();
    setExamSessionKey((prev) => prev + 1);
    setExamStarted(true);
    setExamSubmitted(false);
    setReviewMode(false);
    setShowResultModal(false);
  };

  const currentQuestion = examQuestions[currentIndex] || examQuestions[0];

  const handleSelectOption = (optionId: 'A' | 'B' | 'C' | 'D') => {
    if (examSubmitted && !reviewMode) return;
    setUserAnswers((prev) => {
      const next = { ...prev, [currentIndex]: optionId };
      userAnswersRef.current = next;
      return next;
    });
  };

  const handleToggleFlag = () => {
    setIsFlagModalOpen(true);
  };

  const handleConfirmFlag = (reasonText: string) => {
    const currentQ = examQuestions[currentIndex];
    if (!currentQ) return;
    FlaggedQuestionManager.flagQuestion({
      question: currentQ,
      reason: reasonText,
      user: {
        id: profile.id,
        name: profile.name,
        email: profile.email,
      },
      mode: "MOCK",
    });
    setFlaggedIndices((prev) => new Set(prev).add(currentIndex));
    setFlagNotification(
      `Question ${currentQ.question_id} has been flagged for admin review.`
    );
    setTimeout(() => setFlagNotification(null), 5000);
  };

  const handleUnflagCurrentQuestion = () => {
    const currentQ = examQuestions[currentIndex];
    if (!currentQ) return;
    FlaggedQuestionManager.unflagQuestion(currentQ.question_id);
    setFlaggedIndices((prev) => {
      const next = new Set(prev);
      next.delete(currentIndex);
      return next;
    });
    setFlagNotification(null);
  };

  // Submission handler supporting both user manual click and automatic time expiration
  const handleSubmitExam = useCallback((isTimeOut = false) => {
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;

    const currentAnswers = userAnswersRef.current;
    const currentQuestions = examQuestionsRef.current;
    const total = currentQuestions.length;

    let correctCount = 0;
    const breakdown: Record<string, { total: number; correct: number }> = {};
    const questionResultsMap: Record<number, boolean> = {};

    currentQuestions.forEach((q, idx) => {
      const selected = currentAnswers[idx];
      const isCorrect = selected ? (q.options.find((o) => o.option_id === selected)?.is_correct ?? false) : false;
      questionResultsMap[idx] = isCorrect;
      if (isCorrect) correctCount += 1;

      const subName = q.sub_topic_name || "General Aerodynamics";
      if (!breakdown[subName]) breakdown[subName] = { total: 0, correct: 0 };
      breakdown[subName].total += 1;
      if (isCorrect) breakdown[subName].correct += 1;

      // Telemetry: record all questions. If unanswered due to timeout, records isCorrect: false
      TelemetryManager.recordQuestionAnswer({
        questionId: q.question_id,
        subjectCode: q.subject_code,
        subTopicId: q.sub_topic_id,
        subTopicName: q.sub_topic_name,
        isCorrect,
        timeSpentSeconds: selected ? 60 : 0,
        userId: profile.id,
      });
    });

    const scorePct = total > 0 ? (correctCount / total) * 100 : 0;
    const passed = scorePct >= 75;
    const answeredCount = Object.keys(currentAnswers).length;

    const results: FinalResults = {
      percentage: scorePct,
      total,
      correct: correctCount,
      answeredCount,
      breakdown,
      questionResults: questionResultsMap,
    };

    setFinalResults(results);
    setIsTimeExpired(isTimeOut);
    setExamSubmitted(true);
    setShowResultModal(true);

    const sessionRecord: TestSession = {
      session_id: `MOCK-${Date.now().toString().slice(-6)}`,
      user_id: profile.id || "usr_student_01",
      mode: "MOCK",
      subject_code: selectedSubject,
      started_at: new Date(sessionStartRef.current).toISOString(),
      completed_at: new Date().toISOString(),
      time_limit_seconds: activeSubjectObj.timeLimitMinutes * 60,
      total_questions: total,
      score_percentage: scorePct,
      passed,
      answers: currentQuestions.map((q, idx) => ({
        question_id: q.question_id,
        selected_option_id: currentAnswers[idx] || "",
        is_correct: questionResultsMap[idx] ?? false,
        time_spent_seconds: currentAnswers[idx] ? 60 : 0,
      })),
      sub_topic_breakdown: breakdown,
    };

    TelemetryManager.saveTestSession(sessionRecord);
  }, [selectedSubject, activeSubjectObj, profile.id]);

  const handleRequestSubmitExam = useCallback(() => {
    const total = examQuestionsRef.current.length;
    const currentAnswers = userAnswersRef.current;
    const unanswered = examQuestionsRef.current.filter((_, idx) => !currentAnswers[idx]).length;
    if (unanswered > 0) {
      setShowUnansweredWarning(true);
    } else {
      handleSubmitExam(false);
    }
  }, [handleSubmitExam]);

  const handleReviewUnanswered = useCallback(() => {
    setShowUnansweredWarning(false);
    const currentAnswers = userAnswersRef.current;
    const firstUnansweredIndex = examQuestionsRef.current.findIndex((_, idx) => !currentAnswers[idx]);
    if (firstUnansweredIndex !== -1) {
      setCurrentIndex(firstUnansweredIndex);
    }
  }, []);

  const handleSubmitAnyway = useCallback(() => {
    setShowUnansweredWarning(false);
    handleSubmitExam(false);
  }, [handleSubmitExam]);

  // Fallback calculation for live UI stats
  const scoreResults = React.useMemo(() => {
    if (finalResults) return finalResults;
    let correct = 0;
    const breakdown: Record<string, { total: number; correct: number }> = {};
    const questionResultsMap: Record<number, boolean> = {};

    examQuestions.forEach((q, idx) => {
      const selected = userAnswers[idx];
      const isCorrect = q.options.find((o) => o.option_id === selected)?.is_correct ?? false;
      questionResultsMap[idx] = isCorrect;
      if (isCorrect) correct += 1;

      const subName = q.sub_topic_name || "General Aerodynamics";
      if (!breakdown[subName]) breakdown[subName] = { total: 0, correct: 0 };
      breakdown[subName].total += 1;
      if (isCorrect) breakdown[subName].correct += 1;
    });

    const percentage = examQuestions.length > 0 ? (correct / examQuestions.length) * 100 : 0;
    return {
      correct,
      total: examQuestions.length,
      percentage,
      answeredCount: Object.keys(userAnswers).length,
      breakdown,
      questionResults: questionResultsMap,
    };
  }, [examQuestions, userAnswers, finalResults]);

  // Access Revocation Guard
  if (profile.status === "REVOKED" || profile.status === "SUSPENDED") {
    return (
      <div className="max-w-xl mx-auto my-12 p-8 rounded-2xl bg-white dark:bg-slate-900 border border-canvas-border shadow-card text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-red-100 dark:bg-red-950/60 text-red-600 flex items-center justify-center mx-auto shadow-inner">
          <Ban className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-black text-indigo-950 dark:text-white">Ground School Access Revoked</h2>
        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          Your flight theory exam simulator access has been revoked by flight administration.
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

  // Exam Launcher screen
  if (!examStarted) {
    return (
      <div className="max-w-3xl mx-auto py-8 animate-fadeIn">
        <div className="bg-canvas-pure rounded-2xl border border-canvas-border shadow-card p-8">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded bg-indigo-900 text-cyan-400 uppercase">
              SACAA Exam Simulator
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs font-semibold text-violet-700 dark:text-violet-300">
              Advanced-Level Questions Only
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs font-semibold text-emerald-600">Strict CAA Regulatory Replica</span>
          </div>

          <h1 className="text-3xl font-black text-indigo-950 dark:text-white tracking-tight mt-1 mb-2">
            Official Timed Mock Examination
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mb-8 leading-relaxed">
            This simulator draws exclusively from approved <strong>Advanced (SACAA Level)</strong> questions and enforces official SACAA examination timing, question volume, navigation rules, and the strict 75% pass mark threshold. Rationales and RAG Ground Tutor assistance are disabled during the test.
          </p>

          {/* Select Subject */}
          <div className="mb-8">
            <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-2">
              Select Examination Subject
            </label>
            <div className="grid sm:grid-cols-2 gap-3">
              {visibleSubjects.map((s) => {
                const comingSoon = isComingSoonSubjectCode(s.code);
                const liveCount = approvedMockQuestions.filter((q) => q.subject_code === s.code).length;
                return (
                  <button
                    key={s.code}
                    type="button"
                    disabled={comingSoon}
                    onClick={() => {
                      if (!comingSoon) setSelectedSubject(s.code);
                    }}
                    className={`p-4 rounded-xl border text-left transition-all ${
                      comingSoon
                        ? "border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/50 opacity-75 cursor-not-allowed"
                        : activeSubjectObj.code === s.code
                        ? "border-cyan-500 bg-cyan-50/50 dark:bg-cyan-950/40 ring-2 ring-cyan-500/30 cursor-pointer"
                        : "border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850 hover:bg-slate-100/70 dark:hover:bg-slate-800 cursor-pointer"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono text-[10px] font-bold px-1.5 py-0.2 rounded bg-indigo-900 text-cyan-400">
                        {s.code}
                      </span>
                      {comingSoon ? (
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 uppercase">
                          <Clock className="w-3 h-3" />
                          Coming Soon
                        </span>
                      ) : (
                        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                          {liveCount} Advanced Qs • {s.timeLimitMinutes} min
                        </span>
                      )}
                    </div>
                    <div className={`text-xs font-bold ${comingSoon ? "text-slate-500 dark:text-slate-400" : "text-indigo-950 dark:text-white"}`}>{s.name}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Rules Summary */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 text-xs space-y-2 mb-8">
            <h4 className="font-bold text-slate-900 dark:text-white uppercase tracking-wider text-[11px]">
              Examination Protocol Checklist:
            </h4>
            <ul className="space-y-1.5 text-slate-700 dark:text-slate-300">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>Difficulty Standard: <strong>Advanced (SACAA Level) questions only</strong> — Standard &amp; Exam Standard questions are reserved for Practice Mode</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>Exam Size: <strong>{TIMED_MOCK_MAX_QUESTIONS} questions maximum</strong>, evenly spread across all chapters &amp; subtopics and freshly shuffled every attempt</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>Time Allowed: <strong>{activeSubjectObj.timeLimitMinutes} minutes</strong> (Strict countdown with automatic submission at 00:00)</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>Auto-Submit As-Is: When time expires, answers are finalized and unanswered questions are scored as 0%</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>Pass Mark: <strong>75.0%</strong> hardcoded regulatory standard</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>Question Navigation Grid with "Mark for Review" bookmarks active</span>
              </li>
            </ul>
          </div>

          {/* Launch Button */}
          <button
            onClick={handleStartExam}
            className="w-full py-3.5 px-6 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-black text-sm flex items-center justify-center gap-2 transition-all shadow-glow cursor-pointer"
          >
            <Play className="w-4 h-4 fill-indigo-950" />
            <span>Start {activeSubjectObj.shortName} Timed Mock</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Active Exam Sticky Header Bar */}
      <div className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl border border-canvas-border p-3.5 sm:p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="font-mono text-xs font-bold px-2.5 py-1 rounded bg-indigo-900 text-cyan-400 flex-shrink-0">
            {activeSubjectObj.code}
          </span>
          <div className="min-w-0">
            <h2 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
              {activeSubjectObj.name}
            </h2>
            <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
              Question {currentIndex + 1} of {examQuestions.length} • {Object.keys(userAnswers).length} Answered
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 sm:gap-3 flex-shrink-0">
          {/* Strict Timer with Auto-Submit Callback */}
          {!reviewMode && !examSubmitted && (
            <ExamTimer
              key={examSessionKey}
              initialSeconds={activeSubjectObj.timeLimitMinutes * 60}
              onTimeExpired={() => handleSubmitExam(true)}
            />
          )}

          {/* Submit & Grade Exam Button */}
          {!reviewMode && !examSubmitted && (
            <button
              onClick={handleRequestSubmitExam}
              title="Submit and grade this examination"
              className="px-3.5 sm:px-4 py-2 rounded-lg font-bold text-xs shadow-sm transition-colors bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer shadow-glow ring-2 ring-emerald-400 whitespace-nowrap"
            >
              Submit &amp; Grade Exam
            </button>
          )}

          {reviewMode && (
            <button
              onClick={() => {
                setExamStarted(false);
                setExamSubmitted(false);
                setReviewMode(false);
                setShowResultModal(false);
              }}
              className="px-4 py-2 rounded-lg bg-indigo-900 hover:bg-indigo-800 text-cyan-400 font-bold text-xs transition-colors cursor-pointer"
            >
              Exit Review
            </button>
          )}
        </div>
      </div>

      {/* Review Mode Banner */}
      {reviewMode && (
        <div className="p-4 rounded-xl bg-indigo-50 dark:bg-slate-800/80 border border-indigo-200 dark:border-slate-700 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs animate-fadeIn">
          <div className="flex items-center gap-3">
            <span className={`px-2.5 py-1 rounded font-bold font-mono text-xs ${scoreResults.percentage >= 75 ? "bg-emerald-600 text-white" : "bg-red-600 text-white"}`}>
              {scoreResults.percentage.toFixed(1)}% {scoreResults.percentage >= 75 ? "PASSED" : "FAILED"}
            </span>
            <div>
              <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>SACAA Exam Review Mode</span>
                {isTimeExpired && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 font-bold border border-red-300 dark:border-red-800 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-red-600" />
                    Auto-Submitted on 00:00 Time Expiry
                  </span>
                )}
              </div>
              <div className="text-slate-500 dark:text-slate-400 text-[11px] mt-0.5">
                {scoreResults.correct} of {scoreResults.total} correct • {scoreResults.answeredCount} answered • {Math.max(0, scoreResults.total - scoreResults.answeredCount)} left blank (0%)
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              onClick={() => setShowResultModal(true)}
              className="px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 hover:bg-white dark:hover:bg-slate-700 font-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              View Score Breakdown
            </button>
            <button
              onClick={handleStartExam}
              className="px-3.5 py-1.5 rounded-lg bg-indigo-900 hover:bg-indigo-800 text-cyan-400 font-bold transition-colors shadow-xs cursor-pointer flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retake Exam</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Two-Column Exam Grid */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Question Card */}
        <div className="lg:col-span-8 space-y-4">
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

          {currentQuestion ? (
            <QuestionCard
              question={currentQuestion}
              selectedOptionId={userAnswers[currentIndex] || null}
              onSelectOption={handleSelectOption}
              showImmediateFeedback={reviewMode}
              isSubmitted={reviewMode}
              isFlaggedForReview={
                flaggedIndices.has(currentIndex) ||
                FlaggedQuestionManager.isQuestionFlagged(currentQuestion.question_id)
              }
              onToggleFlag={handleToggleFlag}
              questionNumber={currentIndex + 1}
              totalQuestions={examQuestions.length}
            />
          ) : (
            <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border text-xs text-slate-500">
              No questions are currently available in this examination bank.
            </div>
          )}

          {/* Navigation Controls */}
          <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 pt-2">
            <button
              onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
              disabled={currentIndex === 0}
              className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 disabled:opacity-40 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors shadow-xs cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            <button
              onClick={() => setCurrentIndex((prev) => Math.min(examQuestions.length - 1, prev + 1))}
              disabled={currentIndex === examQuestions.length - 1}
              className="flex-1 sm:flex-none sm:order-3 flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 disabled:opacity-40 text-cyan-400 text-xs font-bold transition-colors shadow-xs cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>

            {!reviewMode && !examSubmitted && (
              <button
                onClick={handleRequestSubmitExam}
                title="Submit and grade this examination"
                className="w-full sm:w-auto sm:order-2 flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold transition-all shadow-sm bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer shadow-glow ring-2 ring-emerald-400"
              >
                <Check className="w-4 h-4" />
                <span>Submit &amp; Grade Exam</span>
              </button>
            )}
          </div>
        </div>

        {/* Right Column: Question Grid Navigation */}
        <div
          className={`lg:col-span-4 space-y-4 lg:sticky lg:top-6 ${
            reviewMode || examSubmitted ? "order-first lg:order-none" : ""
          }`}
        >
          <QuestionGridNav
            totalQuestions={examQuestions.length}
            currentIndex={currentIndex}
            answers={userAnswers}
            flaggedIndices={flaggedIndices}
            onSelectIndex={(idx) => setCurrentIndex(idx)}
            isReviewMode={reviewMode || examSubmitted}
            questionResults={scoreResults.questionResults}
          />
        </div>
      </div>

      {/* Unanswered Questions Submission Warning Modal */}
      <UnansweredWarningModal
        isOpen={showUnansweredWarning}
        unansweredCount={examQuestions.filter((_, idx) => !userAnswers[idx]).length}
        totalQuestions={examQuestions.length}
        onReviewUnanswered={handleReviewUnanswered}
        onSubmitAnyway={handleSubmitAnyway}
        onClose={() => setShowUnansweredWarning(false)}
      />

      {/* Flag Question Modal with Mandatory Reason */}
      <FlagQuestionModal
        isOpen={isFlagModalOpen}
        question={currentQuestion}
        existingReason={
          currentQuestion
            ? FlaggedQuestionManager.getFlagForQuestion(currentQuestion.question_id)?.reason || ""
            : ""
        }
        isCurrentlyFlagged={
          flaggedIndices.has(currentIndex) ||
          (currentQuestion ? FlaggedQuestionManager.isQuestionFlagged(currentQuestion.question_id) : false)
        }
        onClose={() => setIsFlagModalOpen(false)}
        onSubmitFlag={handleConfirmFlag}
        onUnflag={handleUnflagCurrentQuestion}
      />

      {/* Results Modal */}
      {showResultModal && (
        <ExamResultModal
          isOpen={showResultModal}
          scorePercentage={scoreResults.percentage}
          totalQuestions={scoreResults.total}
          correctCount={scoreResults.correct}
          answeredCount={scoreResults.answeredCount}
          mode="MOCK"
          subjectName={activeSubjectObj.name}
          subTopicBreakdown={scoreResults.breakdown}
          questionResults={scoreResults.questionResults}
          onSelectQuestion={(idx) => {
            setShowResultModal(false);
            setReviewMode(true);
            setCurrentIndex(idx);
          }}
          isTimeExpired={isTimeExpired}
          onRetake={handleStartExam}
          onReviewAnswers={() => {
            setShowResultModal(false);
            setReviewMode(true);
          }}
          onClose={() => {
            setShowResultModal(false);
            setReviewMode(true);
          }}
          onExit={() => {
            setShowResultModal(false);
            setExamStarted(false);
            setExamSubmitted(false);
            setReviewMode(false);
          }}
        />
      )}
    </div>
  );
}

export default function MockExamPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-slate-500">Initializing Exam Simulator...</div>}>
      <MockExamContent />
    </Suspense>
  );
}
