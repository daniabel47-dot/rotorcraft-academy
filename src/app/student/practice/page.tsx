"use client";

import React, { useState, useMemo, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { SUBJECTS, isMandatorySubjectCode, isComingSoonSubjectCode } from "@/lib/data/subjects";
import { OptionalSubjectManager } from "@/lib/optionalSubjects";
import { INITIAL_QUESTIONS } from "@/lib/data/initialQuestions";
import { QuestionBankManager } from "@/lib/questionBank";
import { QuestionCard } from "@/components/exam/QuestionCard";
import { ExamResultModal } from "@/components/exam/ExamResultModal";
import { UnansweredWarningModal } from "@/components/exam/UnansweredWarningModal";
import { FlagQuestionModal } from "@/components/exam/FlagQuestionModal";
import { AiTutorDrawer } from "@/components/tutor/AiTutorDrawer";
import { Subject, SubjectCode, Question, TestSession, UserProfile } from "@/types";
import { TelemetryManager } from "@/lib/telemetry";
import { FlaggedQuestionManager } from "@/lib/flaggedQuestions";
import { ProfileManager } from "@/lib/profileManager";
import { shuffleQuestionsWithOptions } from "@/lib/utils";
import {
  DifficultyTier,
  DIFFICULTY_TIER_ORDER,
  DIFFICULTY_TIER_META,
  PROMOTION_MIN_ANSWERED,
  PROMOTION_MIN_STREAK,
  PROMOTION_PASS_THRESHOLD,
  getPracticeEligibleQuestions,
  getQuestionsForPracticeTier,
  getTierCounts,
  getStartingPracticeTier,
  getNextAvailableTier,
  evaluateTierPromotion,
} from "@/lib/practiceProgression";
import {
  Filter,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Sparkles,
  Check,
  Bookmark,
  X,
  Ban,
  TrendingUp,
  ArrowRight,
  ShieldCheck,
  Layers,
  Info,
  Clock,
} from "lucide-react";
import Link from "next/link";

function PracticeModeContent() {
  const searchParams = useSearchParams();
  const paramSubject = searchParams.get("subject");
  const validParamSubject =
    SUBJECTS.some((s) => s.code === paramSubject) && !isComingSoonSubjectCode(paramSubject)
      ? (paramSubject as SubjectCode)
      : null;

  const [allQuestions, setAllQuestions] = useState<Question[]>(INITIAL_QUESTIONS);
  const [optionalSubjects, setOptionalSubjects] = useState<Subject[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<SubjectCode | null>(validParamSubject);
  const [selectedSubTopic, setSelectedSubTopic] = useState<string>("ALL");

  // Adaptive Practice Difficulty Tier State (Standard -> Exam Standard -> SACAA Level / Advanced)
  const [activeTier, setActiveTier] = useState<DifficultyTier>("STANDARD");
  const [adaptiveMode, setAdaptiveMode] = useState<boolean>(true);
  const [tierStats, setTierStats] = useState<{
    answered: number;
    correct: number;
    consecutiveCorrect: number;
  }>({ answered: 0, correct: 0, consecutiveCorrect: 0 });
  const [dismissedPromotionForTier, setDismissedPromotionForTier] = useState<DifficultyTier | null>(null);
  const [dismissedStepDownForTier, setDismissedStepDownForTier] = useState<DifficultyTier | null>(null);
  const [tierTransitionNotice, setTierTransitionNotice] = useState<string | null>(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, "A" | "B" | "C" | "D">>({});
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
  const [isFlagModalOpen, setIsFlagModalOpen] = useState(false);
  const [aiTutorOpen, setAiTutorOpen] = useState(false);

  // Practice Test Submission & Grading State
  const [isPracticeSubmitted, setIsPracticeSubmitted] = useState(false);
  const [isReviewMode, setIsReviewMode] = useState(false);
  const [showResultModal, setShowResultModal] = useState(false);
  const [showUnansweredWarning, setShowUnansweredWarning] = useState(false);
  const [practiceResults, setPracticeResults] = useState<{
    percentage: number;
    total: number;
    correct: number;
    breakdown: Record<string, { total: number; correct: number }>;
  } | null>(null);

  const [profile, setProfile] = useState<UserProfile>(() => ProfileManager.getProfile());

  const assignedSubjectsKey = (profile.assignedSubjects || []).join(",");
  const assignedSubjectCodes = useMemo(() => {
    return profile.assignedSubjects && profile.assignedSubjects.length > 0
      ? new Set(profile.assignedSubjects)
      : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assignedSubjectsKey]);

  const visibleSubjects = useMemo(() => {
    if (!assignedSubjectCodes) return SUBJECTS;
    return SUBJECTS.filter((s) => assignedSubjectCodes.has(s.code));
  }, [assignedSubjectCodes]);

  const sessionStartTimeRef = React.useRef<number>(Date.now());
  const initializedTierKeyRef = React.useRef<string>("");
  const activeSessionKeyRef = React.useRef<string>("");
  const sessionHasQuestionsRef = React.useRef<boolean>(false);

  // Sync ALL approved questions (Standard, Exam Standard, and SACAA Level / Advanced)
  useEffect(() => {
    const sync = () => {
      const approved = QuestionBankManager.getAllQuestions();
      setAllQuestions(getPracticeEligibleQuestions(approved));
    };
    const syncFlags = () => {
      const pending = FlaggedQuestionManager.getPendingFlags().map((f) => f.question_id);
      setFlaggedQuestions(new Set(pending));
    };
    const syncProfile = () => {
      setProfile(ProfileManager.getProfile());
    };

    QuestionBankManager.fetchQuestionsFromServer().then(sync);
    OptionalSubjectManager.fetchFromServer().then((opts) => {
      setOptionalSubjects(opts);
      if (paramSubject && opts.some((s) => s.code === paramSubject)) {
        setSelectedSubject(paramSubject as SubjectCode);
      }
    });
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
  }, [paramSubject]);

  // All approved questions for the chosen subject + optional subtopic (across all 3 difficulty tiers)
  const subjectSubtopicQuestions = useMemo(() => {
    if (!selectedSubject) return [];
    return allQuestions.filter((q) => {
      if (assignedSubjectCodes && !assignedSubjectCodes.has(q.subject_code)) return false;
      if (q.subject_code !== selectedSubject) return false;
      if (selectedSubTopic !== "ALL" && q.sub_topic_id !== selectedSubTopic) return false;
      return true;
    });
  }, [allQuestions, selectedSubject, selectedSubTopic, assignedSubjectCodes]);

  const tierCounts = useMemo(
    () => getTierCounts(subjectSubtopicQuestions),
    [subjectSubtopicQuestions]
  );

  // Initialize starting tier (always STANDARD first; falls back only if STANDARD has 0 questions)
  useEffect(() => {
    if (!selectedSubject) {
      initializedTierKeyRef.current = "";
      return;
    }
    if (subjectSubtopicQuestions.length === 0) return;

    const contextKey = `${selectedSubject}::${selectedSubTopic}`;
    const isNewContext = initializedTierKeyRef.current !== contextKey;
    const activeTierEmpty = tierCounts[activeTier] === 0;

    if (isNewContext || (!sessionHasQuestionsRef.current && activeTierEmpty)) {
      initializedTierKeyRef.current = contextKey;
      const start = getStartingPracticeTier(subjectSubtopicQuestions);
      if (start.tier !== activeTier) {
        setActiveTier(start.tier);
      }
      if (start.fellBackFromStandard) {
        setTierTransitionNotice(
          `No Standard questions are published for this filter yet — starting at ${DIFFICULTY_TIER_META[start.tier].label}.`
        );
      } else if (isNewContext) {
        setTierTransitionNotice(null);
      }
    }
  }, [selectedSubject, selectedSubTopic, subjectSubtopicQuestions, tierCounts, activeTier]);

  // Questions filtered strictly for the active difficulty tier
  const baseQuestions = useMemo(() => {
    if (!selectedSubject) return [];
    return getQuestionsForPracticeTier(subjectSubtopicQuestions, activeTier);
  }, [selectedSubject, subjectSubtopicQuestions, activeTier]);

  // Questions with randomized options for the current tier session
  const [shuffledQuestions, setShuffledQuestions] = useState<Question[]>([]);

  // Randomize question order & options ONLY when the student changes subject, sub-topic,
  // or difficulty tier (or when an initially empty session receives its first hydrated questions).
  // Background 30s server syncs, window focus refreshes, and profile updates must NEVER reshuffle
  // or wipe an active practice session.
  useEffect(() => {
    if (!selectedSubject) {
      activeSessionKeyRef.current = "";
      sessionHasQuestionsRef.current = false;
      setShuffledQuestions([]);
      return;
    }

    const sessionKey = `${selectedSubject}::${selectedSubTopic}::${activeTier}`;
    const isSameSession = activeSessionKeyRef.current === sessionKey;

    if (isSameSession && sessionHasQuestionsRef.current) {
      return;
    }

    if (isSameSession && baseQuestions.length === 0) {
      return;
    }

    activeSessionKeyRef.current = sessionKey;
    sessionHasQuestionsRef.current = baseQuestions.length > 0;

    setShuffledQuestions(shuffleQuestionsWithOptions(baseQuestions));
    setCurrentIndex(0);
    setAnswers({});
    setSubmittedAnswers({});
    setTierStats({ answered: 0, correct: 0, consecutiveCorrect: 0 });
    setDismissedPromotionForTier(null);
    setDismissedStepDownForTier(null);
    sessionStartTimeRef.current = Date.now();
    setIsReviewMode(false);
    setIsPracticeSubmitted(false);
    setPracticeResults(null);
  }, [selectedSubject, selectedSubTopic, activeTier, baseQuestions]);

  const filteredQuestions = shuffledQuestions.length > 0 ? shuffledQuestions : baseQuestions;
  const currentQuestion: Question | undefined = filteredQuestions[currentIndex] || filteredQuestions[0];
  const answeredCount = Object.keys(answers).length;

  // Live adaptive promotion evaluation
  const promotionEval = useMemo(
    () =>
      evaluateTierPromotion({
        currentTier: activeTier,
        answeredInTier: tierStats.answered,
        correctInTier: tierStats.correct,
        consecutiveCorrectInTier: tierStats.consecutiveCorrect,
        totalQuestionsInTier: filteredQuestions.length,
        tierCounts,
      }),
    [activeTier, tierStats, filteredQuestions.length, tierCounts]
  );

  const showPromotionBanner =
    promotionEval.shouldPromote &&
    promotionEval.nextTier !== null &&
    dismissedPromotionForTier !== activeTier &&
    !isPracticeSubmitted;

  const showStepDownBanner =
    promotionEval.shouldSuggestStepDown &&
    promotionEval.previousTier !== null &&
    dismissedStepDownForTier !== activeTier &&
    !isPracticeSubmitted;

  const handleSwitchTier = (targetTier: DifficultyTier, notice?: string) => {
    if (tierCounts[targetTier] === 0 && targetTier !== activeTier) return;
    setActiveTier(targetTier);
    setCurrentIndex(0);
    setAnswers({});
    setSubmittedAnswers({});
    setTierStats({ answered: 0, correct: 0, consecutiveCorrect: 0 });
    setDismissedPromotionForTier(null);
    setDismissedStepDownForTier(null);
    setIsReviewMode(false);
    setIsPracticeSubmitted(false);
    setShowResultModal(false);
    setPracticeResults(null);
    sessionStartTimeRef.current = Date.now();
    setTierTransitionNotice(notice || null);
    if (targetTier === activeTier) {
      setShuffledQuestions(shuffleQuestionsWithOptions(baseQuestions));
    }
  };

  const handleSelectOption = (optionId: "A" | "B" | "C" | "D") => {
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

    const alreadySubmitted = Boolean(submittedAnswers[currentQuestion.question_id]);

    setSubmittedAnswers((prev) => ({
      ...prev,
      [currentQuestion.question_id]: true,
    }));

    const isCorrect =
      currentQuestion.options.find((o) => o.option_id === selectedOptionId)?.is_correct ?? false;

    if (!alreadySubmitted) {
      setTierStats((prev) => ({
        answered: prev.answered + 1,
        correct: prev.correct + (isCorrect ? 1 : 0),
        consecutiveCorrect: isCorrect ? prev.consecutiveCorrect + 1 : 0,
      }));
    }

    // Persist answer telemetry to local storage & server store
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
    setTierStats({ answered: 0, correct: 0, consecutiveCorrect: 0 });
    setDismissedPromotionForTier(null);
    setDismissedStepDownForTier(null);
    setIsReviewMode(false);
    setIsPracticeSubmitted(false);
    setShowResultModal(false);
    setPracticeResults(null);
    setTierTransitionNotice(null);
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
      const isCorrect = selected
        ? q.options.find((o) => o.option_id === selected)?.is_correct ?? false
        : false;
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
        userId: profile.id,
      });
    });

    const scorePct = total > 0 ? parseFloat(((correct / total) * 100).toFixed(1)) : 0;
    const passed = scorePct >= 75;

    const sessionSubject = selectedSubject || filteredQuestions[0]?.subject_code || "POF_H";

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
        const isCorrect = selected
          ? q.options.find((o) => o.option_id === selected)?.is_correct ?? false
          : false;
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
    setIsReviewMode(true);
    setShowResultModal(true);
  };

  // Check for unanswered questions before submitting
  const handleRequestFinishPracticeTest = () => {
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

  const willAutoAdvanceOnNext =
    adaptiveMode && showPromotionBanner && promotionEval.nextTier !== null;

  const handleNextQuestion = () => {
    if (willAutoAdvanceOnNext && promotionEval.nextTier) {
      const target = promotionEval.nextTier;
      const fromLabel = DIFFICULTY_TIER_META[activeTier].label;
      const toLabel = DIFFICULTY_TIER_META[target].label;
      handleSwitchTier(
        target,
        `Well done! Based on your strong ${fromLabel} performance (${promotionEval.accuracyPct}%), you've moved up to ${toLabel}.`
      );
      return;
    }
    setCurrentIndex((prev) => Math.min(filteredQuestions.length - 1, prev + 1));
  };

  const handleToggleFlag = () => {
    if (!currentQuestion) return;
    setIsFlagModalOpen(true);
  };

  const handleConfirmFlag = (reasonText: string) => {
    if (!currentQuestion) return;
    FlaggedQuestionManager.flagQuestion({
      question: currentQuestion,
      reason: reasonText,
      user: {
        id: profile.id,
        name: profile.name,
        email: profile.email,
      },
      mode: "PRACTICE",
    });
    setFlaggedQuestions((prev) => new Set(prev).add(currentQuestion.question_id));
    setFlagNotification(
      `Question ${currentQuestion.question_id} has been flagged for review. Flight operations admins have been notified.`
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

  const activeSubjectObj = selectedSubject
    ? SUBJECTS.find((s) => s.code === selectedSubject) ||
      optionalSubjects.find((s) => s.code === selectedSubject)
    : undefined;
  const isSelectedSubjectOptional = Boolean(
    selectedSubject && !isMandatorySubjectCode(selectedSubject)
  );

  const handleSelectPracticeSubject = (subjectCode: SubjectCode) => {
    const subjectPool = allQuestions.filter((q) => q.subject_code === subjectCode);
    const start = getStartingPracticeTier(subjectPool);

    initializedTierKeyRef.current = `${subjectCode}::ALL`;
    setSelectedSubject(subjectCode);
    setSelectedSubTopic("ALL");
    setActiveTier(start.tier);
    setCurrentIndex(0);
    setAnswers({});
    setSubmittedAnswers({});
    setTierStats({ answered: 0, correct: 0, consecutiveCorrect: 0 });
    setDismissedPromotionForTier(null);
    setDismissedStepDownForTier(null);
    setIsReviewMode(false);
    setIsPracticeSubmitted(false);
    setShowResultModal(false);
    setPracticeResults(null);
    setTierTransitionNotice(
      start.fellBackFromStandard
        ? `No Standard questions are published for this subject yet — starting at ${DIFFICULTY_TIER_META[start.tier].label}.`
        : null
    );
    sessionStartTimeRef.current = Date.now();
  };

  // Next-tier action for Results Modal & Review Mode Banner after passing a practice session
  const nextAvailableTierForModal = getNextAvailableTier(activeTier, tierCounts);
  const resultsNextTierAction = useMemo(() => {
    if (!practiceResults || practiceResults.percentage < 75) return undefined;
    if (nextAvailableTierForModal) {
      const nextMeta = DIFFICULTY_TIER_META[nextAvailableTierForModal];
      return {
        label: `Advance to ${nextMeta.label}`,
        description: `You passed ${DIFFICULTY_TIER_META[activeTier].label} with ${practiceResults.percentage.toFixed(1)}%. Step up to ${nextMeta.label} (${tierCounts[nextAvailableTierForModal]} questions ready).`,
        onClick: () =>
          handleSwitchTier(
            nextAvailableTierForModal,
            `Great score (${practiceResults.percentage.toFixed(1)}%)! Advanced from ${DIFFICULTY_TIER_META[activeTier].label} to ${nextMeta.label}.`
          ),
      };
    }
    if (activeTier === "ADVANCED" && selectedSubject && !isSelectedSubjectOptional) {
      return {
        label: "Take Official Timed Mock Exam",
        description:
          "You mastered SACAA Level (Advanced) practice! Challenge yourself under strict timed SACAA Mock Exam conditions.",
        href: `/student/mock-exam?subject=${encodeURIComponent(selectedSubject)}`,
      };
    }
    return undefined;
  }, [
    practiceResults,
    nextAvailableTierForModal,
    activeTier,
    tierCounts,
    selectedSubject,
    isSelectedSubjectOptional,
  ]);

  if (profile.status === "REVOKED" || profile.status === "SUSPENDED") {
    return (
      <div className="max-w-xl mx-auto my-12 p-8 rounded-2xl bg-white dark:bg-slate-900 border border-canvas-border shadow-card text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-red-100 dark:bg-red-950/60 text-red-600 flex items-center justify-center mx-auto shadow-inner">
          <Ban className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-black text-indigo-950 dark:text-white">
          Ground School Access Revoked
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          Your flight theory access has been revoked by flight administration.
          {profile.statusReason && (
            <span className="block mt-2 italic font-semibold text-red-700 dark:text-red-400">
              Reason: &quot;{profile.statusReason}&quot;
            </span>
          )}
        </p>
        <p className="text-xs text-slate-500">
          Please contact your Chief Flight Instructor (CFI) or ATO flight academy to reinstate your
          access.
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

  // Subject Selection Gate: student must select a subject before practice questions are shown
  if (!selectedSubject) {
    return (
      <div className="max-w-4xl mx-auto py-6 animate-fadeIn pb-12">
        <div className="bg-canvas-pure rounded-2xl border border-canvas-border shadow-card p-6 sm:p-8 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="font-mono text-[10px] font-bold px-2.5 py-0.5 rounded bg-cyan-100 dark:bg-cyan-950/60 text-cyan-900 dark:text-cyan-300 uppercase">
                Mode 1: Progressive Practice
              </span>
              <span className="text-xs text-slate-400">•</span>
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                Standard → Exam Standard → SACAA Level (Advanced)
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-indigo-950 dark:text-white tracking-tight">
              Select a Subject to Start Practicing
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
              Practice begins with <strong>Standard</strong> foundational questions. When you perform
              well ({PROMOTION_MIN_STREAK} in a row or ≥ {PROMOTION_PASS_THRESHOLD}%), you
              automatically step up to <strong>Exam Standard</strong> and{" "}
              <strong>SACAA Level (Advanced)</strong>—or you can switch levels at any time.
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-indigo-900 dark:text-cyan-300">
                Mandatory SACAA PPL(H) Exam Subjects
              </h2>
              <span className="text-[11px] text-slate-500">
                Counts toward Readiness % &amp; SACAA Sign-Off
              </span>
            </div>
            <div className="grid sm:grid-cols-2 gap-3.5">
              {visibleSubjects.map((s) => {
                const comingSoon = isComingSoonSubjectCode(s.code);
                const subjectQs = allQuestions.filter((q) => q.subject_code === s.code);
                const counts = getTierCounts(subjectQs);
                const liveCount = subjectQs.length;
                return (
                  <button
                    key={s.code}
                    type="button"
                    disabled={comingSoon}
                    onClick={() => {
                      if (!comingSoon) handleSelectPracticeSubject(s.code);
                    }}
                    className={`p-4 rounded-xl border text-left transition-all flex flex-col justify-between gap-2.5 ${
                      comingSoon
                        ? "border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/50 opacity-75 cursor-not-allowed"
                        : "border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-850 hover:border-cyan-500 hover:bg-cyan-50/40 dark:hover:bg-cyan-950/30 cursor-pointer group"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-900 text-cyan-400">
                          {s.code}
                        </span>
                        {comingSoon ? (
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 uppercase">
                            <Clock className="w-3 h-3" />
                            Coming Soon
                          </span>
                        ) : (
                          <span
                            className={`text-[11px] font-mono font-semibold ${
                              liveCount > 0
                                ? "text-emerald-700 dark:text-emerald-400"
                                : "text-slate-400 dark:text-slate-500"
                            }`}
                          >
                            {liveCount} {liveCount === 1 ? "Question" : "Questions"} Ready
                          </span>
                        )}
                      </div>
                      <h3 className={`text-sm font-bold transition-colors ${comingSoon ? "text-slate-600 dark:text-slate-400" : "text-indigo-950 dark:text-white group-hover:text-cyan-700 dark:group-hover:text-cyan-300"}`}>
                        {s.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-1 leading-relaxed">
                        {s.description}
                      </p>

                      {!comingSoon && (
                        /* Per-Tier Question Availability Breakdown */
                        <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                          <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-sky-100/80 dark:bg-sky-950/60 text-sky-900 dark:text-sky-300">
                            Std: {counts.STANDARD}
                          </span>
                          <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-indigo-100/80 dark:bg-indigo-950/60 text-indigo-900 dark:text-indigo-300">
                            Exam: {counts.EXAM_STANDARD}
                          </span>
                          <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-violet-100/80 dark:bg-violet-950/60 text-violet-900 dark:text-violet-300">
                            SACAA: {counts.ADVANCED}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between text-[11px]">
                      {comingSoon ? (
                        <>
                          <span className="text-slate-400 font-medium">Resources in preparation</span>
                          <span className="font-mono text-[10px] font-bold text-amber-700 dark:text-amber-400 uppercase">
                            Coming Soon
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="text-slate-500 font-medium">
                            {s.subTopics.length} Chapters / Sub-Topics
                          </span>
                          <span className="text-cyan-600 dark:text-cyan-400 font-bold flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                            <span>Start Practice</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {optionalSubjects.length > 0 && (
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-violet-800 dark:text-violet-300">
                  Additional / Optional Study Knowledge
                </h2>
                <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-violet-100 dark:bg-violet-950/60 text-violet-800 dark:text-violet-300">
                  Optional • Excluded from Readiness % &amp; SACAA Sign-Off
                </span>
              </div>
              <div className="grid sm:grid-cols-2 gap-3.5">
                {optionalSubjects.map((s) => {
                  const subjectQs = allQuestions.filter((q) => q.subject_code === s.code);
                  const counts = getTierCounts(subjectQs);
                  const liveCount = subjectQs.length;
                  return (
                    <button
                      key={s.code}
                      type="button"
                      onClick={() => handleSelectPracticeSubject(s.code)}
                      className="p-4 rounded-xl border border-violet-200 dark:border-violet-800/70 bg-violet-50/40 dark:bg-violet-950/20 hover:border-violet-500 hover:bg-violet-50 dark:hover:bg-violet-950/40 text-left transition-all cursor-pointer group flex flex-col justify-between gap-2.5"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-violet-900 text-violet-200">
                              {s.code}
                            </span>
                            <span className="font-mono text-[9px] font-bold px-1.5 py-0.5 rounded bg-violet-200/70 dark:bg-violet-900 text-violet-900 dark:text-violet-200 uppercase">
                              Optional
                            </span>
                          </div>
                          <span
                            className={`text-[11px] font-mono font-semibold ${
                              liveCount > 0
                                ? "text-emerald-700 dark:text-emerald-400"
                                : "text-slate-400 dark:text-slate-500"
                            }`}
                          >
                            {liveCount} {liveCount === 1 ? "Question" : "Questions"} Ready
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-indigo-950 dark:text-white group-hover:text-violet-700 dark:group-hover:text-violet-300 transition-colors">
                          {s.name}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-1 leading-relaxed">
                          {s.description}
                        </p>

                        <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                          <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-sky-100/80 dark:bg-sky-950/60 text-sky-900 dark:text-sky-300">
                            Std: {counts.STANDARD}
                          </span>
                          <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-indigo-100/80 dark:bg-indigo-950/60 text-indigo-900 dark:text-indigo-300">
                            Exam: {counts.EXAM_STANDARD}
                          </span>
                          <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-violet-100/80 dark:bg-violet-950/60 text-violet-900 dark:text-violet-300">
                            SACAA: {counts.ADVANCED}
                          </span>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-violet-200/60 dark:border-violet-800/60 flex items-center justify-between text-[11px]">
                        <span className="text-slate-500 font-medium">
                          {s.subTopics.length} Topics
                        </span>
                        <span className="text-violet-700 dark:text-violet-300 font-bold flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                          <span>Start Optional Study</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  const activeTierMeta = DIFFICULTY_TIER_META[activeTier];

  return (
    <div className="space-y-5 animate-fadeIn pb-12">
      {/* Top Engine Header & Filters */}
      <div className="bg-canvas-pure rounded-2xl border border-canvas-border p-5 shadow-card flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-100 dark:bg-cyan-950/60 text-cyan-900 dark:text-cyan-300 uppercase">
              Mode 1: Progressive Practice
            </span>
            {isSelectedSubjectOptional && (
              <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-violet-100 dark:bg-violet-950/60 text-violet-800 dark:text-violet-300 uppercase">
                Optional Study • Not Required for Sign-Off
              </span>
            )}
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs text-slate-500 font-medium">
              Select answer freely, then click Submit
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-indigo-950 dark:text-white tracking-tight">
            {activeSubjectObj ? activeSubjectObj.name : "Helicopter Theory Practice Engine"}
          </h1>
        </div>

        {/* Filter Controls & Finish Practice Test Button */}
        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          <button
            type="button"
            onClick={() => {
              setSelectedSubject(null);
              setSelectedSubTopic("ALL");
              setTierTransitionNotice(null);
            }}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Change Subject</span>
          </button>

          {/* Subject Dropdown */}
          <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs">
            <Filter className="w-3.5 h-3.5 text-slate-500" />
            <select
              value={selectedSubject}
              onChange={(e) => {
                handleSelectPracticeSubject(e.target.value as SubjectCode);
              }}
              className="bg-transparent font-medium text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer"
            >
              <optgroup label="Mandatory SACAA Subjects">
                {visibleSubjects.map((s) => {
                  const comingSoon = isComingSoonSubjectCode(s.code);
                  return (
                    <option key={s.code} value={s.code} disabled={comingSoon}>
                      {s.shortName}
                      {comingSoon ? " (Coming Soon)" : ""}
                    </option>
                  );
                })}
              </optgroup>
              {optionalSubjects.length > 0 && (
                <optgroup label="Optional / Additional Knowledge">
                  {optionalSubjects.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.shortName} (Optional)
                    </option>
                  ))}
                </optgroup>
              )}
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

          {/* Submit & Grade Practice Test Button */}
          <button
            onClick={handleRequestFinishPracticeTest}
            title="Submit and grade this practice session"
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all shadow-sm bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer shadow-glow ring-2 ring-emerald-400"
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

      {/* Progressive Difficulty Ladder & Level Switcher */}
      <div className="bg-canvas-pure rounded-2xl border border-canvas-border p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs">
            <Layers className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <span className="font-bold text-indigo-950 dark:text-white">
              Practice Difficulty Ladder
            </span>
            <span className="hidden sm:inline text-slate-400">•</span>
            <span className="hidden sm:inline text-[11px] text-slate-500 dark:text-slate-400">
              Starts on Standard, steps up automatically as you excel, or pick any level below
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Live Tier Accuracy / Streak Indicator */}
            {tierStats.answered > 0 && (
              <span className="font-mono text-[11px] font-bold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                {activeTierMeta.shortLabel}: {tierStats.correct}/{tierStats.answered} (
                {promotionEval.accuracyPct}%)
                {tierStats.consecutiveCorrect >= 2 && (
                  <span className="text-emerald-600 dark:text-emerald-400 ml-1.5">
                    • {tierStats.consecutiveCorrect} streak
                  </span>
                )}
              </span>
            )}

            {/* Adaptive Auto-Step-Up Toggle */}
            <button
              type="button"
              onClick={() => setAdaptiveMode((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                adaptiveMode
                  ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700"
              }`}
              title="When ON, strong performance automatically steps you up from Standard → Exam Standard → SACAA Level"
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Adaptive Step-Up: {adaptiveMode ? "ON" : "OFF"}</span>
            </button>
          </div>
        </div>

        {/* 3 Clickable Difficulty Tier Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {DIFFICULTY_TIER_ORDER.map((tier) => {
            const meta = DIFFICULTY_TIER_META[tier];
            const count = tierCounts[tier];
            const isActive = activeTier === tier;
            const isDisabled = count === 0;

            const activeBorder =
              tier === "STANDARD"
                ? "border-sky-500 bg-sky-50/70 dark:bg-sky-950/40 ring-2 ring-sky-500/20"
                : tier === "EXAM_STANDARD"
                ? "border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40 ring-2 ring-indigo-500/20"
                : "border-violet-500 bg-violet-50/70 dark:bg-violet-950/40 ring-2 ring-violet-500/20";

            const stepBadgeColor =
              tier === "STANDARD"
                ? "bg-sky-600 text-white"
                : tier === "EXAM_STANDARD"
                ? "bg-indigo-700 text-white"
                : "bg-violet-700 text-white";

            return (
              <button
                key={tier}
                type="button"
                disabled={isDisabled}
                onClick={() => handleSwitchTier(tier)}
                className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between gap-2 ${
                  isDisabled
                    ? "border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/40 opacity-50 cursor-not-allowed"
                    : isActive
                    ? `${activeBorder} cursor-pointer`
                    : "border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-850 hover:border-cyan-400 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`w-4 h-4 rounded-full font-mono text-[10px] font-black flex items-center justify-center flex-shrink-0 ${stepBadgeColor}`}
                    >
                      {meta.step}
                    </span>
                    <span className="text-xs font-extrabold text-indigo-950 dark:text-white truncate">
                      {meta.label}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    {meta.subtitle}
                  </div>
                </div>

                <div className="flex flex-col items-end flex-shrink-0">
                  <span
                    className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded-md ${
                      count > 0
                        ? isActive
                          ? "bg-indigo-900 text-cyan-400"
                          : "bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-400"
                    }`}
                  >
                    {count} {count === 1 ? "Q" : "Qs"}
                  </span>
                  {isActive && (
                    <span className="text-[9px] font-mono font-bold uppercase text-emerald-600 dark:text-emerald-400 mt-0.5">
                      Active
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tier Transition Info / Confirmation Notice */}
      {tierTransitionNotice && (
        <div className="max-w-4xl mx-auto p-3.5 rounded-xl bg-cyan-50 dark:bg-cyan-950/40 border border-cyan-300 dark:border-cyan-800 text-cyan-950 dark:text-cyan-200 text-xs font-semibold flex items-center justify-between gap-3 animate-fadeIn">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-cyan-600 dark:text-cyan-400 flex-shrink-0" />
            <span>{tierTransitionNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setTierTransitionNotice(null)}
            className="text-cyan-700 dark:text-cyan-300 hover:text-cyan-950 cursor-pointer p-0.5"
            title="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Live Adaptive Promotion Banner (when doing well in current tier) */}
      {showPromotionBanner && promotionEval.nextTier && (
        <div className="max-w-4xl mx-auto p-4 rounded-xl bg-gradient-to-r from-emerald-50 to-cyan-50 dark:from-emerald-950/60 dark:to-cyan-950/50 border-2 border-emerald-400 dark:border-emerald-600 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-fadeIn">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-emerald-600 text-white flex-shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="text-xs">
              <div className="font-black text-emerald-950 dark:text-emerald-200 flex flex-wrap items-center gap-2">
                <span>
                  Strong {activeTierMeta.label} Performance ({promotionEval.accuracyPct}%
                  {promotionEval.reason === "STREAK"
                    ? ` • ${tierStats.consecutiveCorrect} in a row`
                    : ""}
                  )!
                </span>
                <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-600 text-white uppercase">
                  Level Up Ready
                </span>
              </div>
              <p className="text-[11px] text-slate-700 dark:text-slate-300 mt-0.5 leading-relaxed">
                {adaptiveMode
                  ? `You're ready to step up to ${DIFFICULTY_TIER_META[promotionEval.nextTier].label}. Click below or press Next Question to advance.`
                  : `You've met the benchmark to move up to ${DIFFICULTY_TIER_META[promotionEval.nextTier].label} whenever you're ready.`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto flex-shrink-0">
            <button
              type="button"
              onClick={() => setDismissedPromotionForTier(activeTier)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white/80 dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs transition-colors cursor-pointer"
            >
              Stay on {activeTierMeta.shortLabel}
            </button>
            <button
              type="button"
              onClick={() => {
                const target = promotionEval.nextTier!;
                handleSwitchTier(
                  target,
                  `Moved up from ${activeTierMeta.label} to ${DIFFICULTY_TIER_META[target].label} after scoring ${promotionEval.accuracyPct}%!`
                );
              }}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            >
              <span>Move to {DIFFICULTY_TIER_META[promotionEval.nextTier].shortLabel}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Gentle Step-Down Suggestion Banner (optional, never forced) */}
      {showStepDownBanner && promotionEval.previousTier && (
        <div className="max-w-4xl mx-auto p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs animate-fadeIn">
          <div className="text-amber-950 dark:text-amber-200">
            <span className="font-bold">
              Finding {activeTierMeta.label} challenging ({promotionEval.accuracyPct}% so far)?
            </span>{" "}
            You can reinforce fundamentals on{" "}
            <strong>{DIFFICULTY_TIER_META[promotionEval.previousTier].label}</strong> and step back
            up anytime.
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={() => setDismissedStepDownForTier(activeTier)}
              className="px-2.5 py-1 rounded-lg text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/40 font-semibold cursor-pointer"
            >
              Dismiss
            </button>
            <button
              type="button"
              onClick={() => {
                const prev = promotionEval.previousTier!;
                handleSwitchTier(
                  prev,
                  `Switched to ${DIFFICULTY_TIER_META[prev].label} to reinforce fundamentals before stepping back up.`
                );
              }}
              className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer"
            >
              Practice {DIFFICULTY_TIER_META[promotionEval.previousTier].shortLabel}
            </button>
          </div>
        </div>
      )}

      {/* Review Mode Banner (if viewed after submission) */}
      {isReviewMode && practiceResults && (
        <div className="p-4 rounded-xl bg-indigo-50 dark:bg-slate-800/80 border border-indigo-200 dark:border-slate-700 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs animate-fadeIn">
          <div className="flex items-center gap-3">
            <span
              className={`px-2.5 py-1 rounded font-bold font-mono text-xs ${
                practiceResults.percentage >= 75
                  ? "bg-emerald-600 text-white"
                  : "bg-red-600 text-white"
              }`}
            >
              {practiceResults.percentage.toFixed(1)}%{" "}
              {practiceResults.percentage >= 75 ? "PASSED" : "BELOW 75%"}
            </span>
            <div>
              <div className="font-bold text-slate-900 dark:text-white flex flex-wrap items-center gap-2">
                <span>
                  {activeTierMeta.label} Practice Completed &amp; Logged to Analytics
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-bold border border-emerald-300 dark:border-emerald-800">
                  SESSION SAVED
                </span>
              </div>
              <div className="text-slate-500 dark:text-slate-400 text-[11px] mt-0.5">
                {practiceResults.correct} of {practiceResults.total} correct • Telemetry and
                weak-area tracking updated.
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-end sm:self-auto">
            {resultsNextTierAction &&
              (resultsNextTierAction.href ? (
                <Link
                  href={resultsNextTierAction.href}
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition-colors shadow-xs flex items-center gap-1"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{resultsNextTierAction.label}</span>
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={resultsNextTierAction.onClick}
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition-colors shadow-xs cursor-pointer flex items-center gap-1"
                >
                  <span>{resultsNextTierAction.label}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ))}
            <button
              onClick={() => setShowResultModal(true)}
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
            onNextQuestion={
              willAutoAdvanceOnNext || currentIndex < filteredQuestions.length - 1
                ? handleNextQuestion
                : undefined
            }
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

            <div className="w-full sm:w-auto flex flex-col sm:flex-row items-center justify-center gap-2.5 sm:gap-3">
              <div className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400 text-center">
                {activeTierMeta.shortLabel} • Q {currentIndex + 1} / {filteredQuestions.length} •{" "}
                {answeredCount} Answered
              </div>

              {/* In-Line Submit Practice Test Button */}
              <button
                onClick={handleRequestFinishPracticeTest}
                title="Submit and grade this practice session"
                className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 rounded-xl text-xs font-bold transition-all shadow-sm bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer shadow-glow ring-2 ring-emerald-400"
              >
                <Check className="w-4 h-4" />
                <span>Submit &amp; Grade Test</span>
              </button>
            </div>

            <button
              onClick={handleNextQuestion}
              disabled={!willAutoAdvanceOnNext && currentIndex === filteredQuestions.length - 1}
              className={`w-full sm:w-auto flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl disabled:opacity-40 text-xs font-bold transition-colors shadow-xs cursor-pointer ${
                willAutoAdvanceOnNext && promotionEval.nextTier
                  ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                  : "bg-indigo-900 hover:bg-indigo-800 text-cyan-400"
              }`}
            >
              <span>
                {willAutoAdvanceOnNext && promotionEval.nextTier
                  ? `Continue to ${DIFFICULTY_TIER_META[promotionEval.nextTier].shortLabel}`
                  : "Next Question"}
              </span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Subtle Adaptive Progress Footnote */}
          {adaptiveMode && !showPromotionBanner && promotionEval.nextTier && (
            <div className="text-center text-[11px] text-slate-500 dark:text-slate-400 pt-1">
              Answer <strong>{PROMOTION_MIN_STREAK} in a row</strong> correctly or achieve{" "}
              <strong>≥ {PROMOTION_PASS_THRESHOLD}%</strong> across {PROMOTION_MIN_ANSWERED}+
              questions to automatically advance to{" "}
              <strong>{DIFFICULTY_TIER_META[promotionEval.nextTier].label}</strong>.
            </div>
          )}
        </div>
      ) : (
        <div className="bg-canvas-pure rounded-2xl p-12 text-center border border-canvas-border shadow-xs max-w-md mx-auto">
          <BookOpen className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800 dark:text-white">
            No {activeTierMeta.label} questions match this filter
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">
            Try switching to another difficulty level above, selecting &quot;All Sub-Topics&quot;,
            or choosing another subject.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {selectedSubTopic !== "ALL" && (
              <button
                onClick={() => setSelectedSubTopic("ALL")}
                className="px-4 py-2 rounded-lg bg-cyan-500 text-indigo-950 text-xs font-bold cursor-pointer"
              >
                Show All Sub-Topics
              </button>
            )}
            <button
              onClick={() => {
                setSelectedSubject(null);
                setSelectedSubTopic("ALL");
              }}
              className="px-4 py-2 rounded-lg bg-indigo-900 text-cyan-400 text-xs font-bold cursor-pointer"
            >
              Choose Another Subject
            </button>
          </div>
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
          currentQuestion ? flaggedQuestions.has(currentQuestion.question_id) : false
        }
        onClose={() => setIsFlagModalOpen(false)}
        onSubmitFlag={handleConfirmFlag}
        onUnflag={handleUnflagCurrentQuestion}
      />

      {/* Results Modal for Submitted Practice Test */}
      {showResultModal && practiceResults && (
        <ExamResultModal
          isOpen={showResultModal}
          scorePercentage={practiceResults.percentage}
          totalQuestions={practiceResults.total}
          correctCount={practiceResults.correct}
          answeredCount={answeredCount}
          mode="PRACTICE"
          subjectName={
            activeSubjectObj
              ? `${activeSubjectObj.name} (${activeTierMeta.label})`
              : `Theory Practice (${activeTierMeta.label})`
          }
          subTopicBreakdown={practiceResults.breakdown}
          nextTierAction={resultsNextTierAction}
          onRetake={handleResetSession}
          onReviewAnswers={() => {
            setShowResultModal(false);
            setIsReviewMode(true);
          }}
          onClose={() => {
            setShowResultModal(false);
          }}
          onExit={handleResetSession}
        />
      )}
    </div>
  );
}

export default function PracticeModePage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-xs text-slate-500">Loading Practice Engine...</div>
      }
    >
      <PracticeModeContent />
    </Suspense>
  );
}
