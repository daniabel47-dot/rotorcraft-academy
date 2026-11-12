"use client";

import React, { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { SUBJECTS } from "@/lib/data/subjects";
import { INITIAL_QUESTIONS } from "@/lib/data/initialQuestions";
import { QuestionBankManager } from "@/lib/questionBank";
import { QuestionCard } from "@/components/exam/QuestionCard";
import { ExamTimer } from "@/components/exam/ExamTimer";
import { QuestionGridNav } from "@/components/exam/QuestionGridNav";
import { ExamResultModal } from "@/components/exam/ExamResultModal";
import { SubjectCode, Question, TestSession } from "@/types";
import { TelemetryManager } from "@/lib/telemetry";
import { shuffleQuestionsWithOptions } from "@/lib/utils";
import { 
  Clock, 
  ShieldAlert, 
  AlertTriangle, 
  Play, 
  ChevronLeft, 
  ChevronRight, 
  CheckCircle2, 
  RotateCcw 
} from "lucide-react";

function MockExamContent() {
  const searchParams = useSearchParams();
  const initialSubject = (searchParams.get("subject") as SubjectCode) || "POF_H";

  const [selectedSubject, setSelectedSubject] = useState<SubjectCode>(initialSubject);
  const [examStarted, setExamStarted] = useState(false);
  const [examSubmitted, setExamSubmitted] = useState(false);
  const [reviewMode, setReviewMode] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);

  // Exam answers & flags: index -> optionId
  const [userAnswers, setUserAnswers] = useState<Record<number, 'A' | 'B' | 'C' | 'D'>>({});
  const [flaggedIndices, setFlaggedIndices] = useState<Set<number>>(new Set());

  const activeSubjectObj = SUBJECTS.find((s) => s.code === selectedSubject) || SUBJECTS[0];

  // Prepare questions for mock exam: take from initial questions with randomized option choices
  const [examQuestions, setExamQuestions] = useState<Question[]>([]);

  const handleStartExam = () => {
    const all = QuestionBankManager.getAllQuestions();
    const subjectMatches = all.filter((q) => q.subject_code === selectedSubject);
    const pool = subjectMatches.length > 0 ? subjectMatches : all;
    const randomized = shuffleQuestionsWithOptions(pool);
    setExamQuestions(randomized);
    setUserAnswers({});
    setFlaggedIndices(new Set());
    setCurrentIndex(0);
    setExamStarted(true);
    setExamSubmitted(false);
    setReviewMode(false);
  };

  const currentQuestion = examQuestions[currentIndex] || examQuestions[0] || INITIAL_QUESTIONS[0];

  const handleSelectOption = (optionId: 'A' | 'B' | 'C' | 'D') => {
    if (examSubmitted && !reviewMode) return;
    setUserAnswers((prev) => ({
      ...prev,
      [currentIndex]: optionId,
    }));
  };

  const handleToggleFlag = () => {
    setFlaggedIndices((prev) => {
      const next = new Set(prev);
      if (next.has(currentIndex)) {
        next.delete(currentIndex);
      } else {
        next.add(currentIndex);
      }
      return next;
    });
  };

  const handleSubmitExam = () => {
    setExamSubmitted(true);

    // Save questions telemetry & overall session
    examQuestions.forEach((q, idx) => {
      const selected = userAnswers[idx];
      if (selected) {
        const isCorrect = q.options.find((o) => o.option_id === selected)?.is_correct ?? false;
        TelemetryManager.recordQuestionAnswer({
          questionId: q.question_id,
          subjectCode: q.subject_code,
          subTopicId: q.sub_topic_id,
          subTopicName: q.sub_topic_name,
          isCorrect,
          timeSpentSeconds: 60,
        });
      }
    });

    const sessionRecord: TestSession = {
      session_id: `MOCK-${Date.now().toString().slice(-6)}`,
      user_id: "usr_student_01",
      mode: "MOCK",
      subject_code: selectedSubject,
      started_at: new Date(Date.now() - 40 * 60000).toISOString(),
      completed_at: new Date().toISOString(),
      time_limit_seconds: activeSubjectObj.timeLimitMinutes * 60,
      total_questions: examQuestions.length,
      score_percentage: scoreResults.percentage,
      passed: scoreResults.percentage >= 75,
      answers: examQuestions.map((q, idx) => ({
        question_id: q.question_id,
        selected_option_id: userAnswers[idx] || "",
        is_correct: q.options.find((o) => o.option_id === userAnswers[idx])?.is_correct ?? false,
        time_spent_seconds: 60,
      })),
      sub_topic_breakdown: scoreResults.breakdown,
    };

    TelemetryManager.saveTestSession(sessionRecord);
  };

  // Calculate results
  const scoreResults = React.useMemo(() => {
    let correct = 0;
    const breakdown: Record<string, { total: number; correct: number }> = {};

    examQuestions.forEach((q, idx) => {
      const selected = userAnswers[idx];
      const isCorrect = q.options.find((o) => o.option_id === selected)?.is_correct ?? false;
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
      breakdown,
    };
  }, [examQuestions, userAnswers]);

  // Exam Launcher screen
  if (!examStarted) {
    return (
      <div className="max-w-3xl mx-auto py-8 animate-fadeIn">
        <div className="bg-white rounded-2xl border border-canvas-border shadow-card p-8">
          <div className="flex items-center gap-2 mb-2">
            <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded bg-indigo-900 text-cyan-400 uppercase">
              SACAA Exam Simulator
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs font-semibold text-emerald-600">Strict CAA Regulatory Replica</span>
          </div>

          <h1 className="text-3xl font-black text-indigo-950 tracking-tight mt-1 mb-2">
            Official Timed Mock Examination
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mb-8 leading-relaxed">
            This simulator enforces official SACAA examination timing, question volume, navigation rules, and the strict 75% pass mark threshold. Rationales and AI Tutor assistance are disabled during the test.
          </p>

          {/* Select Subject */}
          <div className="mb-8">
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
              Select Examination Subject
            </label>
            <div className="grid sm:grid-cols-2 gap-3">
              {SUBJECTS.map((s) => (
                <button
                  key={s.code}
                  onClick={() => setSelectedSubject(s.code)}
                  className={`p-4 rounded-xl border text-left transition-all ${
                    selectedSubject === s.code
                      ? "border-cyan-500 bg-cyan-50/50 ring-2 ring-cyan-500/30"
                      : "border-slate-200 bg-slate-50/50 hover:bg-slate-100/70"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-[10px] font-bold px-1.5 py-0.2 rounded bg-indigo-900 text-cyan-400">
                      {s.code}
                    </span>
                    <span className="text-[11px] font-mono text-slate-500">
                      {s.timeLimitMinutes} min
                    </span>
                  </div>
                  <div className="text-xs font-bold text-indigo-950">{s.name}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Rules Summary */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2 mb-8">
            <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px]">
              Examination Protocol Checklist:
            </h4>
            <ul className="space-y-1.5 text-slate-700">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>Time Allowed: <strong>{activeSubjectObj.timeLimitMinutes} minutes</strong> (Strict countdown)</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>Pass Mark: <strong>75.0%</strong> hardcoded regulatory standard</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>No instant answers or hints displayed until full submission</span>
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
            className="w-full py-3.5 px-6 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-black text-sm flex items-center justify-center gap-2 transition-all shadow-glow"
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
      <div className="sticky top-0 z-30 bg-white/95 backdrop-blur-md rounded-2xl border border-canvas-border p-4 shadow-sm flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="font-mono text-xs font-bold px-2.5 py-1 rounded bg-indigo-900 text-cyan-400">
            {activeSubjectObj.code}
          </span>
          <div>
            <h2 className="text-xs sm:text-sm font-bold text-slate-900 truncate">
              {activeSubjectObj.name}
            </h2>
            <div className="text-[11px] font-mono text-slate-500">
              Question {currentIndex + 1} of {examQuestions.length} • {Object.keys(userAnswers).length} Answered
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Strict Timer */}
          {!reviewMode && (
            <ExamTimer
              initialSeconds={activeSubjectObj.timeLimitMinutes * 60}
              onTimeExpired={handleSubmitExam}
            />
          )}

          {/* Finish & Submit Button */}
          {!reviewMode && (
            <button
              onClick={handleSubmitExam}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-colors"
            >
              Finish & Submit Exam
            </button>
          )}

          {reviewMode && (
            <button
              onClick={() => setExamStarted(false)}
              className="px-4 py-2 rounded-lg bg-indigo-900 hover:bg-indigo-800 text-cyan-400 font-bold text-xs transition-colors"
            >
              Exit Review
            </button>
          )}
        </div>
      </div>

      {/* Main Two-Column Exam Grid */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Question Card */}
        <div className="lg:col-span-8 space-y-4">
          <QuestionCard
            question={currentQuestion}
            selectedOptionId={userAnswers[currentIndex] || null}
            onSelectOption={handleSelectOption}
            showImmediateFeedback={reviewMode}
            isSubmitted={reviewMode}
            isFlaggedForReview={flaggedIndices.has(currentIndex)}
            onToggleFlag={!reviewMode ? handleToggleFlag : undefined}
            questionNumber={currentIndex + 1}
            totalQuestions={examQuestions.length}
          />

          {/* Navigation Controls */}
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
              onClick={() => setCurrentIndex((prev) => Math.min(examQuestions.length - 1, prev + 1))}
              disabled={currentIndex === examQuestions.length - 1}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-900 hover:bg-indigo-800 disabled:opacity-40 text-cyan-400 text-xs font-bold transition-colors shadow-xs"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Right Column: Question Grid Navigation */}
        <div className="lg:col-span-4 space-y-4">
          <QuestionGridNav
            totalQuestions={examQuestions.length}
            currentIndex={currentIndex}
            answers={userAnswers}
            flaggedIndices={flaggedIndices}
            onSelectIndex={(idx) => setCurrentIndex(idx)}
          />
        </div>
      </div>

      {/* Results Modal */}
      {examSubmitted && !reviewMode && (
        <ExamResultModal
          scorePercentage={scoreResults.percentage}
          totalQuestions={scoreResults.total}
          correctCount={scoreResults.correct}
          mode="MOCK"
          subjectName={activeSubjectObj.name}
          subTopicBreakdown={scoreResults.breakdown}
          onRetake={() => {
            setUserAnswers({});
            setFlaggedIndices(new Set());
            setCurrentIndex(0);
            setExamSubmitted(false);
          }}
          onReviewAnswers={() => {
            setReviewMode(true);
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
