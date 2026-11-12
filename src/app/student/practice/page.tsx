"use client";

import React, { useState, useMemo, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { SUBJECTS } from "@/lib/data/subjects";
import { INITIAL_QUESTIONS } from "@/lib/data/initialQuestions";
import { QuestionBankManager } from "@/lib/questionBank";
import { QuestionCard } from "@/components/exam/QuestionCard";
import { AiTutorDrawer } from "@/components/tutor/AiTutorDrawer";
import { SubjectCode, Question } from "@/types";
import { TelemetryManager } from "@/lib/telemetry";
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
  Shuffle
} from "lucide-react";

function PracticeModeContent() {
  const searchParams = useSearchParams();
  const initialSubject = (searchParams.get("subject") as SubjectCode) || "ALL";

  const [allQuestions, setAllQuestions] = useState<Question[]>(INITIAL_QUESTIONS);
  const [selectedSubject, setSelectedSubject] = useState<SubjectCode | "ALL">(initialSubject);
  const [selectedSubTopic, setSelectedSubTopic] = useState<string>("ALL");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, 'A' | 'B' | 'C' | 'D'>>({});
  const [submittedAnswers, setSubmittedAnswers] = useState<Record<string, boolean>>({});
  const [flaggedQuestions, setFlaggedQuestions] = useState<Set<string>>(new Set());
  const [aiTutorOpen, setAiTutorOpen] = useState(false);

  // Sync questions with QuestionBankManager
  useEffect(() => {
    const sync = () => {
      setAllQuestions(QuestionBankManager.getAllQuestions());
    };
    sync();
    window.addEventListener("rotorcraft_questions_updated", sync);
    return () => window.removeEventListener("rotorcraft_questions_updated", sync);
  }, []);

  // Filter base questions based on selected subject and subtopic
  const baseQuestions = useMemo(() => {
    return allQuestions.filter((q) => {
      if (selectedSubject !== "ALL" && q.subject_code !== selectedSubject) return false;
      if (selectedSubTopic !== "ALL" && q.sub_topic_id !== selectedSubTopic) return false;
      return true;
    });
  }, [allQuestions, selectedSubject, selectedSubTopic]);

  // Questions with randomized options for the session
  const [shuffledQuestions, setShuffledQuestions] = useState<Question[]>([]);

  // Randomize question options whenever base questions change
  useEffect(() => {
    setShuffledQuestions(shuffleQuestionsWithOptions(baseQuestions));
  }, [baseQuestions]);

  const filteredQuestions = shuffledQuestions.length > 0 ? shuffledQuestions : baseQuestions;
  const currentQuestion: Question | undefined = filteredQuestions[currentIndex] || filteredQuestions[0];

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
    setShuffledQuestions(shuffleQuestionsWithOptions(baseQuestions));
  };

  const handleNextQuestion = () => {
    setCurrentIndex((prev) => Math.min(filteredQuestions.length - 1, prev + 1));
  };

  const handleToggleFlag = () => {
    if (!currentQuestion) return;
    setFlaggedQuestions((prev) => {
      const next = new Set(prev);
      if (next.has(currentQuestion.question_id)) {
        next.delete(currentQuestion.question_id);
      } else {
        next.add(currentQuestion.question_id);
      }
      return next;
    });
  };

  const activeSubjectObj = SUBJECTS.find((s) => s.code === selectedSubject);

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Top Engine Header & Filters */}
      <div className="bg-white rounded-2xl border border-canvas-border p-5 shadow-card flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-100 text-cyan-900 uppercase">
              Mode 1: Unlimited Practice
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs text-slate-500 font-medium">Select answer freely, then click Submit</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-indigo-950 tracking-tight">
            Helicopter Theory Practice Engine
          </h1>
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Subject Dropdown */}
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs">
            <Filter className="w-3.5 h-3.5 text-slate-500" />
            <select
              value={selectedSubject}
              onChange={(e) => {
                setSelectedSubject(e.target.value as SubjectCode | "ALL");
                setSelectedSubTopic("ALL");
                setCurrentIndex(0);
              }}
              className="bg-transparent font-medium text-slate-700 focus:outline-none cursor-pointer"
            >
              <option value="ALL">All 8 PPL(H) Subjects</option>
              {SUBJECTS.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.shortName}
                </option>
              ))}
            </select>
          </div>

          {/* SubTopic Dropdown (if subject selected) */}
          {activeSubjectObj && (
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs max-w-[200px]">
              <select
                value={selectedSubTopic}
                onChange={(e) => {
                  setSelectedSubTopic(e.target.value);
                  setCurrentIndex(0);
                }}
                className="bg-transparent font-medium text-slate-700 focus:outline-none truncate cursor-pointer"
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

          <button
            onClick={handleShuffleAllQuestions}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 bg-white hover:bg-cyan-50 hover:border-cyan-300 hover:text-cyan-900 transition-colors shadow-xs"
            title="Randomize choice order (A-D) for all questions in this session"
          >
            <Shuffle className="w-3.5 h-3.5 text-cyan-600" />
            <span>Shuffle All Choices</span>
          </button>

          <button
            onClick={handleResetSession}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
            title="Reset session answers"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Main Question Interface */}
      {currentQuestion ? (
        <div className="max-w-4xl mx-auto space-y-4">
          <QuestionCard
            question={currentQuestion}
            selectedOptionId={answers[currentQuestion.question_id] || null}
            onSelectOption={handleSelectOption}
            isSubmitted={submittedAnswers[currentQuestion.question_id] || false}
            onSubmitAnswer={handleSubmitAnswer}
            onResetAnswer={handleResetAnswer}
            onShuffleOptions={handleShuffleCurrentQuestion}
            onNextQuestion={currentIndex < filteredQuestions.length - 1 ? handleNextQuestion : undefined}
            showImmediateFeedback={true}
            isFlaggedForReview={flaggedQuestions.has(currentQuestion.question_id)}
            onToggleFlag={handleToggleFlag}
            onOpenAiTutor={() => setAiTutorOpen(true)}
            questionNumber={currentIndex + 1}
            totalQuestions={filteredQuestions.length}
          />

          {/* Navigation Controls */}
          <div className="flex items-center justify-between pt-2">
            <button
              onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
              disabled={currentIndex === 0}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 text-xs font-bold text-slate-700 transition-colors shadow-xs"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous Question</span>
            </button>

            <div className="text-xs font-mono font-semibold text-slate-500">
              Question {currentIndex + 1} of {filteredQuestions.length}
            </div>

            <button
              onClick={handleNextQuestion}
              disabled={currentIndex === filteredQuestions.length - 1}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 disabled:opacity-40 text-cyan-400 text-xs font-bold transition-colors shadow-xs"
            >
              <span>Next Question</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl p-12 text-center border border-canvas-border shadow-xs max-w-md mx-auto">
          <BookOpen className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No questions match this filter</h3>
          <p className="text-xs text-slate-500 mt-1 mb-4">
            Try switching to "All Sub-Topics" or selecting another subject.
          </p>
          <button
            onClick={() => {
              setSelectedSubject("ALL");
              setSelectedSubTopic("ALL");
            }}
            className="px-4 py-2 rounded-lg bg-indigo-900 text-cyan-400 text-xs font-bold"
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
