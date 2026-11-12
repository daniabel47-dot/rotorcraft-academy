"use client";

import React, { useState, useMemo, useEffect } from "react";
import { MOCK_PERFORMANCE_HISTORY } from "@/lib/data/mockStore";
import { INITIAL_QUESTIONS } from "@/lib/data/initialQuestions";
import { QuestionBankManager } from "@/lib/questionBank";
import { QuestionCard } from "@/components/exam/QuestionCard";
import { AiTutorDrawer } from "@/components/tutor/AiTutorDrawer";
import { ExamResultModal } from "@/components/exam/ExamResultModal";
import { Question, SubTopicPerformance, TestSession } from "@/types";
import { TelemetryManager } from "@/lib/telemetry";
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
  Shuffle
} from "lucide-react";
import { formatScoreBg, shuffleQuestionsWithOptions, shuffleQuestionOptions } from "@/lib/utils";

export default function WeakAreaDrillPage() {
  const [drillActive, setDrillActive] = useState(false);
  const [drillCompleted, setDrillCompleted] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, 'A' | 'B' | 'C' | 'D'>>({});
  const [submittedAnswers, setSubmittedAnswers] = useState<Record<string, boolean>>({});
  const [aiTutorOpen, setAiTutorOpen] = useState(false);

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

  const handleShuffleCurrentQuestion = () => {
    if (!currentQuestion) return;
    setDrillQuestions((prev) =>
      prev.map((q) => (q.question_id === currentQuestion.question_id ? shuffleQuestionOptions(q) : q))
    );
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
          <p className="text-xs sm:text-sm text-slate-600 mb-8 leading-relaxed">
            Our adaptive algorithm scans your historical test attempts, isolates the specific aerodynamic and technical sub-topics scoring below the 75% SACAA pass mark, and dynamically compiles a targeted revision set. Select your choices freely, then submit to reveal detailed rationales.
          </p>

          {/* List of Detected Weak Sub-Topics */}
          <div className="mb-8">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-3">
              Identified Sub-Topics Requiring Remediation ({weakTopics.length} Units)
            </h3>
            <div className="space-y-3">
              {weakTopics.map((topic) => (
                <div
                  key={topic.sub_topic_id}
                  className="p-4 rounded-xl border border-amber-300 bg-amber-50/70 flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-amber-200 text-amber-900 flex items-center justify-center font-bold">
                      <AlertTriangle className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-slate-900 text-sm">{topic.sub_topic_name}</div>
                      <div className="text-[11px] text-slate-500 font-mono">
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
          </div>

          {/* Targeted Set Info */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs mb-8 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-600" />
              <span className="text-slate-700 font-semibold">
                Compiled Revision Set: <strong>{drillQuestions.length} Targeted Questions</strong>
              </span>
            </div>
            <span className="text-emerald-700 font-bold">Submit on Demand</span>
          </div>

          {/* Launch Button */}
          <button
            onClick={() => {
              setAnswers({});
              setSubmittedAnswers({});
              setCurrentIndex(0);
              setDrillActive(true);
              setDrillCompleted(false);
            }}
            className="w-full py-3.5 px-6 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-black text-sm flex items-center justify-center gap-2 transition-all shadow-sm"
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
          onClick={handleCompleteDrill}
          className="px-4 py-2 rounded-lg bg-indigo-900 text-cyan-400 font-bold text-xs hover:bg-indigo-800 transition-colors"
        >
          Complete Drill Session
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
            onShuffleOptions={handleShuffleCurrentQuestion}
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
      )}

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
        />
      )}
    </div>
  );
}
