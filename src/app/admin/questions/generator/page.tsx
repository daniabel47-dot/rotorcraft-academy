"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { SUBJECTS, isMandatorySubjectCode } from "@/lib/data/subjects";
import bundledCatalog from "@/lib/data/textbookCatalog.json";
import { Question, QuestionModeType, Subject, SubjectCode, SubTopic } from "@/types";
import { QuestionBankManager } from "@/lib/questionBank";
import { UserManager } from "@/lib/userManager";
import {
  Sparkles,
  CheckCircle2,
  BookOpen,
  ArrowLeft,
  Database,
  AlertCircle,
  Edit3,
  Trash2,
  Check,
  Clock,
  ShieldCheck,
  FileText,
  Quote,
  ChevronDown,
  ChevronUp,
  Layers,
  Target,
  GraduationCap,
  RefreshCw,
  Plus,
  Search,
  ListChecks,
  X,
} from "lucide-react";

interface GeneratedReviewItem {
  question: Question;
  reviewStatus: "PENDING" | "PUBLISHED" | "SAVED_DRAFT";
  isEditing: boolean;
  showSourceQuote: boolean;
}

interface CorpusStatus {
  configured: boolean;
  indexedSubjects: string[];
  indexedMandatorySubjects?: string[];
  missingSubjects: string[];
  textbooks: { subjectCode: string; displayName: string; fileName: string }[];
  optionalSubjects?: Subject[];
}

function buildInitialChaptersMap(): Record<SubjectCode, SubTopic[]> {
  const map = {} as Record<SubjectCode, SubTopic[]>;
  for (const s of SUBJECTS) {
    map[s.code] = s.subTopics;
  }
  return map;
}

export default function AdminQuestionGeneratorPage() {
  const [corpus, setCorpus] = useState<CorpusStatus>({
    configured: true,
    indexedSubjects: bundledCatalog.indexedSubjects,
    missingSubjects: bundledCatalog.missingSubjects,
    textbooks: bundledCatalog.textbooks,
  });

  const [chaptersBySubject, setChaptersBySubject] = useState<Record<SubjectCode, SubTopic[]>>(
    buildInitialChaptersMap
  );
  const [syncedSubjects, setSyncedSubjects] = useState<string[]>([]);
  const [syncingChapters, setSyncingChapters] = useState(false);
  const [chapterSearch, setChapterSearch] = useState("");
  const [showAddChapter, setShowAddChapter] = useState(false);
  const [newChapterName, setNewChapterName] = useState("");
  const [newChapterDesc, setNewChapterDesc] = useState("");
  const [addingChapter, setAddingChapter] = useState(false);

  // Default to first indexed subject (ALW_H)
  const [selectedSubject, setSelectedSubject] = useState<SubjectCode>("ALW_H");
  // Empty array = "All Textbook Chapters (Auto-Align)"; 1+ IDs = specific chapter(s)
  const [selectedSubTopicIds, setSelectedSubTopicIds] = useState<string[]>([]);
  const [difficulty, setDifficulty] = useState<"STANDARD" | "EXAM_STANDARD" | "ADVANCED">("EXAM_STANDARD");
  const [questionType, setQuestionType] = useState<"PRACTICE" | "MOCK">("PRACTICE");
  const [batchCount, setBatchCount] = useState<number>(3);
  const [focusTopic, setFocusTopic] = useState("");

  const [generating, setGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reviewQueue, setReviewQueue] = useState<GeneratedReviewItem[]>([]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [isSuperAdmin, setIsSuperAdmin] = useState<boolean>(true);

  useEffect(() => {
    const activeAdmin = UserManager.getActiveAdminUser();
    setIsSuperAdmin(activeAdmin?.role === "ADMIN" || activeAdmin?.isSuperAto === true);
    QuestionBankManager.fetchQuestionsFromServer();
    fetch("/api/knowledge-base")
      .then((r) => r.json())
      .then((d) => {
        if (d && Array.isArray(d.indexedSubjects)) {
          setCorpus(d);
        }
      })
      .catch(() => {});
    fetch("/api/knowledge-base/chapters", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d && d.chaptersBySubject) {
          setChaptersBySubject((prev) => ({ ...prev, ...d.chaptersBySubject }));
          if (Array.isArray(d.syncedSubjects)) {
            setSyncedSubjects(d.syncedSubjects);
          }
        }
      })
      .catch(() => {});
  }, []);

  const optionalSubjects = corpus.optionalSubjects || [];
  const allAvailableSubjects: Subject[] = [...SUBJECTS, ...optionalSubjects];
  const activeSubjectObj =
    allAvailableSubjects.find((s) => s.code === selectedSubject) || SUBJECTS[0];
  const isSelectedOptional = !isMandatorySubjectCode(selectedSubject);
  const activeSubjectPdfCount = (corpus.textbooks || []).filter(
    (t) => t.subjectCode === selectedSubject
  ).length;
  const activeChapters: SubTopic[] =
    chaptersBySubject[selectedSubject] || activeSubjectObj.subTopics;
  const filteredChapters = chapterSearch.trim()
    ? activeChapters.filter((ch) => {
        const q = chapterSearch.toLowerCase();
        return (
          ch.name.toLowerCase().includes(q) ||
          (ch.description || "").toLowerCase().includes(q)
        );
      })
    : activeChapters;

  const indexedSet = new Set(corpus.indexedSubjects || []);
  const isSelectedSubjectIndexed = indexedSet.has(selectedSubject);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4500);
  };

  const handleSubjectChange = (code: SubjectCode) => {
    setSelectedSubject(code);
    setSelectedSubTopicIds([]);
    setChapterSearch("");
    setShowAddChapter(false);
    setErrorMsg(null);
    // Optional (non-mandatory) subjects are Practice & RAG Ground Tutor only (no Timed SACAA Mock Exams)
    if (!isMandatorySubjectCode(code)) {
      setQuestionType("PRACTICE");
    }
  };

  const toggleChapterSelection = (chapterId: string) => {
    setSelectedSubTopicIds((prev) =>
      prev.includes(chapterId)
        ? prev.filter((id) => id !== chapterId)
        : [...prev, chapterId]
    );
  };

  const handleSyncChaptersFromPdf = async () => {
    if (!isSelectedSubjectIndexed || syncingChapters) return;
    setSyncingChapters(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/knowledge-base/chapters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "EXTRACT_FROM_TEXTBOOK",
          subjectCode: selectedSubject,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        setErrorMsg(data.error || "Could not extract chapters from uploaded PDF.");
        return;
      }
      if (data.chaptersBySubject) {
        setChaptersBySubject((prev) => ({ ...prev, ...data.chaptersBySubject }));
      }
      if (Array.isArray(data.syncedSubjects)) {
        setSyncedSubjects(data.syncedSubjects);
      }
      const syncedCount =
        data.chaptersBySubject?.[selectedSubject]?.length || activeChapters.length;
      showToast(
        `Synced ${syncedCount} helicopter textbook chapters for ${selectedSubject} directly from the uploaded PDF.`
      );
    } catch (err: any) {
      setErrorMsg(err?.message || "Network error while syncing chapters from PDF.");
    } finally {
      setSyncingChapters(false);
    }
  };

  const handleAddCustomChapter = async () => {
    const cleanName = newChapterName.trim();
    if (!cleanName || addingChapter) return;
    setAddingChapter(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/knowledge-base/chapters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ADD_CUSTOM_CHAPTER",
          subjectCode: selectedSubject,
          name: cleanName,
          description: newChapterDesc.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        setErrorMsg(data.error || "Could not add custom chapter.");
        return;
      }
      if (data.chaptersBySubject) {
        setChaptersBySubject((prev) => ({ ...prev, ...data.chaptersBySubject }));
      }
      if (data.addedChapter?.id) {
        setSelectedSubTopicIds((prev) =>
          prev.includes(data.addedChapter.id) ? prev : [...prev, data.addedChapter.id]
        );
      }
      setNewChapterName("");
      setNewChapterDesc("");
      setShowAddChapter(false);
      showToast(`Permanently added "${cleanName}" to ${selectedSubject} chapters.`);
    } catch (err: any) {
      setErrorMsg(err?.message || "Network error while adding custom chapter.");
    } finally {
      setAddingChapter(false);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!isSelectedSubjectIndexed) {
      setErrorMsg(
        `The textbook PDF for ${selectedSubject} (${activeSubjectObj.name}) has not been uploaded yet. Please select one of the ${corpus.indexedSubjects.length} indexed SACAA textbooks.`
      );
      return;
    }

    setGenerating(true);

    try {
      const allInBank = QuestionBankManager.getAllQuestions({
        includeDeactivated: true,
        includeDrafts: true,
      });
      const existingInBank = allInBank.map((q) => q.question_id);
      const existingInQueue = reviewQueue.map((item) => item.question.question_id);
      const targetSubSet =
        selectedSubTopicIds.length > 0 ? new Set(selectedSubTopicIds) : null;
      const existingChapterStems = [
        ...allInBank.filter(
          (q) =>
            q.subject_code === selectedSubject &&
            (!targetSubSet || targetSubSet.has(q.sub_topic_id))
        ),
        ...reviewQueue
          .map((item) => item.question)
          .filter(
            (q) =>
              q.subject_code === selectedSubject &&
              (!targetSubSet || targetSubSet.has(q.sub_topic_id))
          ),
      ].map((q) => q.question_text);

      const res = await fetch("/api/generate-question", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectCode: selectedSubject,
          subTopicId:
            selectedSubTopicIds.length === 1 ? selectedSubTopicIds[0] : "ALL",
          subTopicIds:
            selectedSubTopicIds.length > 0 ? selectedSubTopicIds : undefined,
          difficulty,
          questionType,
          count: batchCount,
          focusTopic,
          existingQuestionIds: [...existingInBank, ...existingInQueue],
          existingQuestionStems: existingChapterStems,
        }),
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        setErrorMsg(data.error || "Failed to generate textbook-grounded questions.");
        return;
      }

      const incoming: Question[] = Array.isArray(data.questions)
        ? data.questions
        : data.question
        ? [data.question]
        : [];

      if (incoming.length === 0) {
        setErrorMsg("No questions were generated from the textbook passages. Please try a broader subtopic or focus directive.");
        return;
      }

      // Filter out any duplicate questions already in the live Question Bank (Practice or Mock) or current review queue
      const queuePool = reviewQueue.map((item) => item.question);
      const seenBatchNorms = new Set<string>();
      const uniqueIncoming: Question[] = [];
      let blockedDupCount = 0;

      for (const q of incoming) {
        const norm = QuestionBankManager.normalizeQuestionText(q.question_text);
        const existingDup = QuestionBankManager.findDuplicate(q, { extraPool: queuePool });
        if (!norm || existingDup || seenBatchNorms.has(norm)) {
          blockedDupCount++;
          continue;
        }
        seenBatchNorms.add(norm);
        uniqueIncoming.push(q);
      }

      if (uniqueIncoming.length === 0) {
        setErrorMsg(
          `Blocked ${blockedDupCount} duplicate question(s) that already exist in Practice or Timed Mock modes. Try specifying a different subtopic or regulation focus.`
        );
        return;
      }

      const newReviewItems: GeneratedReviewItem[] = uniqueIncoming.map((q) => ({
        question: q,
        reviewStatus: "PENDING",
        isEditing: false,
        showSourceQuote: true,
      }));

      setReviewQueue((prev) => [...newReviewItems, ...prev]);
      showToast(
        `Generated ${uniqueIncoming.length} unique ${questionType === "MOCK" ? "SACAA Timed Mock" : "Practice Study"} question(s)${
          blockedDupCount > 0 ? ` (${blockedDupCount} duplicate(s) filtered out)` : ""
        }.`
      );
    } catch (err: any) {
      setErrorMsg(err?.message || "Network error communicating with the RAG Question Generator.");
    } finally {
      setGenerating(false);
    }
  };

  const updateQueueItem = (
    questionId: string,
    updater: (item: GeneratedReviewItem) => GeneratedReviewItem
  ) => {
    setReviewQueue((prev) =>
      prev.map((item) => (item.question.question_id === questionId ? updater(item) : item))
    );
  };

  const handleApproveAndPublish = async (questionId: string) => {
    const item = reviewQueue.find((r) => r.question.question_id === questionId);
    if (!item) return;

    const approvedQuestion: Question = {
      ...item.question,
      status: "APPROVED",
      is_active: true,
    };

    const res = await QuestionBankManager.addQuestionAsync(approvedQuestion, {
      allowOverwriteSameId: item.reviewStatus === "PUBLISHED",
    });
    if (!res.added && res.duplicateOf) {
      setErrorMsg(
        `Duplicate question blocked: "${approvedQuestion.question_id}" matches existing question ${res.duplicateOf.question_id} (${res.duplicateOf.question_type || "Practice / Mock"}). Edit the wording or discard it.`
      );
      return;
    }
    if (!res.added) {
      setErrorMsg(res.error || "Failed to publish question to the server database.");
      return;
    }

    setErrorMsg(null);
    updateQueueItem(questionId, (prev) => ({
      ...prev,
      question: approvedQuestion,
      reviewStatus: "PUBLISHED",
      isEditing: false,
    }));
    showToast(`Permanently pushed ${approvedQuestion.question_id} to the live Question Bank.`);
  };

  const handleSaveAsDraft = async (questionId: string) => {
    const item = reviewQueue.find((r) => r.question.question_id === questionId);
    if (!item) return;

    const draftQuestion: Question = {
      ...item.question,
      status: "DRAFT",
      is_active: true,
    };

    const res = await QuestionBankManager.addQuestionAsync(draftQuestion, {
      allowOverwriteSameId: item.reviewStatus === "SAVED_DRAFT",
    });
    if (!res.added && res.duplicateOf) {
      setErrorMsg(
        `Duplicate question blocked: "${draftQuestion.question_id}" matches existing question ${res.duplicateOf.question_id} (${res.duplicateOf.question_type || "Practice / Mock"}).`
      );
      return;
    }
    if (!res.added) {
      setErrorMsg(res.error || "Failed to save draft question to the server database.");
      return;
    }

    setErrorMsg(null);
    updateQueueItem(questionId, (prev) => ({
      ...prev,
      question: draftQuestion,
      reviewStatus: "SAVED_DRAFT",
      isEditing: false,
    }));
    showToast(`Submitted ${draftQuestion.question_id} permanently for Super Admin review.`);
  };

  const handleDiscard = (questionId: string) => {
    setReviewQueue((prev) => prev.filter((item) => item.question.question_id !== questionId));
  };

  const pendingItems = reviewQueue.filter((i) => i.reviewStatus === "PENDING");

  const handlePublishAllPending = async () => {
    if (pendingItems.length === 0) return;
    const toPublish: Question[] = pendingItems.map((i) => ({
      ...i.question,
      status: "APPROVED",
      is_active: true,
    }));
    const result = await QuestionBankManager.addQuestionsAsync(toPublish);
    if (result.error) {
      setErrorMsg(result.error);
      return;
    }
    const publishedIds = new Set(result.addedQuestions.map((q) => q.question_id));

    if (result.addedCount === 0) {
      setErrorMsg(
        `Push blocked: All ${result.skippedDuplicates.length} pending question(s) are duplicates of existing questions in Practice or Timed Mock modes.`
      );
      return;
    }

    setReviewQueue((prev) =>
      prev.map((item) =>
        publishedIds.has(item.question.question_id)
          ? {
              ...item,
              question: { ...item.question, status: "APPROVED", is_active: true },
              reviewStatus: "PUBLISHED",
              isEditing: false,
            }
          : item
      )
    );
    if (result.skippedDuplicates.length > 0) {
      setErrorMsg(
        `Blocked ${result.skippedDuplicates.length} duplicate question(s) already in Practice or Timed Mock modes.`
      );
    } else {
      setErrorMsg(null);
    }
    showToast(`Permanently pushed ${result.addedCount} unique question(s) to the live database!`);
  };

  const handleSaveAllAsDrafts = async () => {
    if (pendingItems.length === 0) return;
    const toSave: Question[] = pendingItems.map((i) => ({
      ...i.question,
      status: "DRAFT",
      is_active: true,
    }));
    const result = await QuestionBankManager.addQuestionsAsync(toSave);
    if (result.error) {
      setErrorMsg(result.error);
      return;
    }
    const savedIds = new Set(result.addedQuestions.map((q) => q.question_id));

    if (result.addedCount === 0) {
      setErrorMsg(
        `Submission blocked: All ${result.skippedDuplicates.length} pending question(s) are duplicates of existing questions in Practice or Timed Mock modes.`
      );
      return;
    }

    setReviewQueue((prev) =>
      prev.map((item) =>
        savedIds.has(item.question.question_id)
          ? {
              ...item,
              question: { ...item.question, status: "DRAFT", is_active: true },
              reviewStatus: "SAVED_DRAFT",
              isEditing: false,
            }
          : item
      )
    );
    showToast(
      `Submitted ${result.addedCount} unique question(s) for Super Admin review${
        result.skippedDuplicates.length > 0 ? ` (${result.skippedDuplicates.length} duplicate(s) blocked)` : ""
      }.`
    );
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fadeIn pb-14">
      {/* Floating Toast */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 p-4 rounded-xl bg-indigo-950 text-cyan-300 border border-cyan-500 shadow-glow flex items-center gap-2.5 text-xs font-bold animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Top Banner */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-6 shadow-card flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-100 text-cyan-900 uppercase">
              Sources-Only Textbook RAG
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              {(corpus.indexedMandatorySubjects || corpus.indexedSubjects.filter((c) => isMandatorySubjectCode(c))).length} of 8 SACAA Subjects Active • {(corpus.textbooks || []).length} PDFs Connected
            </span>
          </div>
          <h1 className="text-2xl font-black text-indigo-950 dark:text-white tracking-tight">
            RAG Question Generator & Admin Review
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Generate strictly textbook-grounded Practice or Timed SACAA Mock questions with sequential IDs, aligned subtopics, and verified source citations — review and edit every question before publishing.
          </p>
        </div>

        <Link
          href="/admin/questions"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex-shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Question Bank</span>
        </Link>
      </div>

      {/* Missing API Key Warning if Server Unconfigured */}
      {corpus.configured === false && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 text-xs flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <div className="font-bold">GEMINI_API_KEY Not Detected on Server</div>
            <p className="mt-0.5 leading-relaxed">
              Ensure <code className="px-1 py-0.5 rounded bg-amber-200/70 font-mono">GEMINI_API_KEY</code> is added to Vercel Project Settings → Environment Variables (Production) and redeploy so the generator can query your 6 uploaded textbooks.
            </p>
          </div>
        </div>
      )}

      {/* Generator Configuration Panel */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-6 shadow-card">
        <form onSubmit={handleGenerate} className="space-y-5">
          {/* Question Mode Selector: Practice vs Timed SACAA Mock */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-2">
              1. Question Mode (Practice Study vs Timed SACAA Mock)
            </label>
            <div className="grid sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setQuestionType("PRACTICE")}
                className={`p-4 rounded-xl border-2 text-left transition-all cursor-pointer ${
                  questionType === "PRACTICE"
                    ? "border-cyan-500 bg-cyan-50/70 dark:bg-cyan-950/40 shadow-xs"
                    : "border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="flex items-center gap-1.5 text-xs font-black text-indigo-950 dark:text-white">
                    <GraduationCap className="w-4 h-4 text-cyan-600" />
                    Practice Mode Questions
                  </span>
                  <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-100 text-cyan-900">
                    STUDY
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                  Built to help students understand concepts and mechanics deeply. Clear conceptual options with rich study explanations for every choice.
                </p>
              </button>

              <button
                type="button"
                disabled={isSelectedOptional}
                onClick={() => {
                  if (!isSelectedOptional) {
                    setQuestionType("MOCK");
                    setDifficulty("ADVANCED");
                  }
                }}
                className={`p-4 rounded-xl border-2 text-left transition-all ${
                  isSelectedOptional
                    ? "border-slate-200 dark:border-slate-800 bg-slate-100/60 dark:bg-slate-800/30 opacity-50 cursor-not-allowed"
                    : questionType === "MOCK"
                    ? "border-indigo-700 bg-indigo-50/80 dark:bg-indigo-950/50 shadow-xs cursor-pointer"
                    : "border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40 hover:border-slate-300 cursor-pointer"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="flex items-center gap-1.5 text-xs font-black text-indigo-950 dark:text-white">
                    <Target className="w-4 h-4 text-indigo-700 dark:text-cyan-400" />
                    Timed SACAA Mock Questions
                  </span>
                  <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-900 text-cyan-300">
                    {isSelectedOptional ? "SACAA ONLY" : "ADVANCED ONLY"}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                  {isSelectedOptional
                    ? "Optional subjects are Practice Mode & RAG Ground Tutor only (excluded from Timed Mock Exams, Readiness % & SACAA Sign-Off)."
                    : "Official SACAA exam style (Advanced level only): strict 1-sentence stems, zero bracketed hints, and tight options. Used in Timed Mock Exams and SACAA Level Practice."}
                </p>
              </button>
            </div>
          </div>

          {/* Subject, Difficulty, Batch Count */}
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                2. Target Subject ({activeSubjectPdfCount} {activeSubjectPdfCount === 1 ? "PDF" : "PDFs"} Indexed)
              </label>
              <select
                value={selectedSubject}
                onChange={(e) => handleSubjectChange(e.target.value as SubjectCode)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-white bg-slate-50 dark:bg-slate-800 focus:outline-none focus:border-cyan-500"
              >
                <optgroup label="8 Mandatory SACAA PPL(H) Subjects">
                  {SUBJECTS.map((s) => {
                    const pdfCount = (corpus.textbooks || []).filter((t) => t.subjectCode === s.code).length;
                    const chCount = (chaptersBySubject[s.code] || s.subTopics).length;
                    return (
                      <option key={s.code} value={s.code}>
                        {s.code} — {s.shortName} ({chCount} Ch. • {pdfCount > 0 ? `${pdfCount} PDF${pdfCount === 1 ? "" : "s"}` : "Coming Soon"})
                      </option>
                    );
                  })}
                </optgroup>
                {optionalSubjects.length > 0 && (
                  <optgroup label="Optional / Additional Subjects (Practice Only)">
                    {optionalSubjects.map((s) => {
                      const pdfCount = (corpus.textbooks || []).filter((t) => t.subjectCode === s.code).length;
                      const chCount = (chaptersBySubject[s.code] || s.subTopics).length;
                      return (
                        <option key={s.code} value={s.code}>
                          {s.code} — {s.shortName} [Optional] ({chCount} Ch. • {pdfCount > 0 ? `${pdfCount} PDF${pdfCount === 1 ? "" : "s"}` : "No PDF"})
                        </option>
                      );
                    })}
                  </optgroup>
                )}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                3. Difficulty Standard
              </label>
              <select
                value={questionType === "MOCK" ? "ADVANCED" : difficulty}
                disabled={questionType === "MOCK"}
                onChange={(e) => setDifficulty(e.target.value as any)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-white bg-slate-50 dark:bg-slate-800 focus:outline-none focus:border-cyan-500 disabled:opacity-75 disabled:cursor-not-allowed"
              >
                <option value="STANDARD">STANDARD (Foundational — Practice Starting Level)</option>
                <option value="EXAM_STANDARD">EXAM_STANDARD (SACAA 75% Exam Standard — Progressive Practice)</option>
                <option value="ADVANCED">ADVANCED (SACAA Level — Practice &amp; Timed Mock Exams)</option>
              </select>
              <p className="mt-1.5 text-[10px] leading-snug text-slate-500 dark:text-slate-400">
                {questionType === "MOCK"
                  ? "Locked to ADVANCED: Timed Mock Exams exclusively include Advanced (SACAA Level) questions. Students can also practice these in SACAA Level Practice Mode."
                  : difficulty === "STANDARD"
                  ? "Direct 1-sentence stems testing core definitions & rules. Students start here in Practice Mode."
                  : difficulty === "ADVANCED"
                  ? "Multi-variable flight scenarios, regulatory exceptions & boundary limits. Included in SACAA Level Practice and Timed Mock Exams."
                  : "Exam-authentic SACAA application stems testing exact limits & numbers. Unlocked automatically as students excel on Standard."}
              </p>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                4. Questions to Draft (Up to 30)
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={batchCount}
                  onChange={(e) => {
                    const parsed = parseInt(e.target.value, 10);
                    if (Number.isNaN(parsed)) {
                      setBatchCount(1);
                    } else {
                      setBatchCount(Math.min(30, Math.max(1, parsed)));
                    }
                  }}
                  className="w-20 px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-white bg-slate-50 dark:bg-slate-800 focus:outline-none focus:border-cyan-500 text-center"
                />
                <div className="flex items-center gap-1 flex-1">
                  {[5, 10, 20, 30].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setBatchCount(preset)}
                      className={`flex-1 py-2.5 rounded-xl border text-[11px] font-bold transition-colors cursor-pointer ${
                        batchCount === preset
                          ? "bg-indigo-900 text-cyan-300 border-indigo-900"
                          : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:border-cyan-500"
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Step 5: Full-Width Textbook Chapter / Specification Selector */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                  <ListChecks className="w-4 h-4 text-cyan-600" />
                  <span>5. Textbook Chapter / Specification Selection</span>
                </label>
                <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-900 dark:text-cyan-300">
                  {activeChapters.length} Chapters Available
                </span>
                <span
                  className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded ${
                    selectedSubTopicIds.length === 0
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300"
                      : "bg-cyan-100 text-cyan-900 dark:bg-cyan-950/70 dark:text-cyan-300"
                  }`}
                >
                  {selectedSubTopicIds.length === 0
                    ? "All Chapters (Auto-Align)"
                    : `${selectedSubTopicIds.length} Specific Chapter${selectedSubTopicIds.length > 1 ? "s" : ""} Selected`}
                </span>
                {syncedSubjects.includes(selectedSubject) && (
                  <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                    PDF TOC Synced
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedSubTopicIds([])}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                    selectedSubTopicIds.length === 0
                      ? "bg-indigo-900 text-cyan-300 border-indigo-900"
                      : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-100"
                  }`}
                >
                  All Chapters (Auto-Align)
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedSubTopicIds(activeChapters.map((c) => c.id))}
                  className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 cursor-pointer"
                >
                  Select All ({activeChapters.length})
                </button>
                {selectedSubTopicIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedSubTopicIds([])}
                    className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-500 hover:text-red-600 cursor-pointer"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSyncChaptersFromPdf}
                  disabled={!isSelectedSubjectIndexed || syncingChapters}
                  title="Read the uploaded textbook PDF Table of Contents and sync all helicopter-applicable chapters"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border border-cyan-300 dark:border-cyan-700 bg-cyan-50 dark:bg-cyan-950/50 text-cyan-900 dark:text-cyan-300 hover:bg-cyan-100 disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncingChapters ? "animate-spin" : ""}`} />
                  <span>{syncingChapters ? "Syncing PDF..." : "Sync Chapters from PDF"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddChapter((v) => !v)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-indigo-900 dark:text-cyan-300 hover:bg-slate-100 cursor-pointer"
                >
                  {showAddChapter ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                  <span>{showAddChapter ? "Close" : "Add Chapter"}</span>
                </button>
              </div>
            </div>

            {/* Inline Permanent Custom Chapter Form */}
            {showAddChapter && (
              <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-cyan-300 dark:border-cyan-800 space-y-2.5">
                <div className="text-[11px] font-bold text-indigo-950 dark:text-cyan-300">
                  Add a Permanent Helicopter Chapter / Section to {selectedSubject} ({activeSubjectObj.shortName})
                </div>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={newChapterName}
                    onChange={(e) => setNewChapterName(e.target.value)}
                    placeholder="e.g. Chapter 18: Helicopter Operations Appendix"
                    className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-cyan-500"
                  />
                  <input
                    type="text"
                    value={newChapterDesc}
                    onChange={(e) => setNewChapterDesc(e.target.value)}
                    placeholder="Short helicopter-focused description of chapter topics..."
                    className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddChapter(false)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleAddCustomChapter}
                    disabled={!newChapterName.trim() || addingChapter}
                    className="px-3.5 py-1.5 rounded-lg bg-indigo-900 hover:bg-indigo-800 text-cyan-300 text-xs font-bold disabled:opacity-50 cursor-pointer"
                  >
                    {addingChapter ? "Saving..." : "Save Permanent Chapter"}
                  </button>
                </div>
              </div>
            )}

            {/* Filter Chapters Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={chapterSearch}
                onChange={(e) => setChapterSearch(e.target.value)}
                placeholder={`Filter all ${activeChapters.length} ${activeSubjectObj.shortName} textbook chapters by number, title, or topic...`}
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500"
              />
            </div>

            {/* Interactive Multi-Chapter Specification Grid */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-72 overflow-y-auto pr-1">
              {filteredChapters.map((ch) => {
                const isSelected = selectedSubTopicIds.includes(ch.id);
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => toggleChapterSelection(ch.id)}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                      isSelected
                        ? "border-cyan-500 bg-cyan-50/90 dark:bg-cyan-950/50 shadow-xs"
                        : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-cyan-300 dark:hover:border-cyan-700"
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center flex-shrink-0 border ${
                        isSelected
                          ? "bg-cyan-600 border-cyan-600 text-white"
                          : "border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
                      }`}
                    >
                      {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-slate-900 dark:text-white leading-snug">
                        {ch.name}
                      </div>
                      {ch.description && (
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug line-clamp-2">
                          {ch.description}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
              {filteredChapters.length === 0 && (
                <div className="sm:col-span-2 lg:col-span-3 text-center py-4 text-xs text-slate-500">
                  No chapters match &ldquo;{chapterSearch}&rdquo;. Clear the search or click{" "}
                  <strong>Add Chapter</strong> above.
                </div>
              )}
            </div>
          </div>

          {/* Optional Focus Directive */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">
              Optional Specific Topic / Regulation Focus (Strictly Grounded in Selected Textbook)
            </label>
            <input
              type="text"
              value={focusTopic}
              onChange={(e) => setFocusTopic(e.target.value)}
              placeholder="e.g. CAR Part 91.06.32 minimum safe heights for helicopters, or carburettor icing signs & recovery..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500"
            />
          </div>

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-900 dark:text-red-200 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-cyan-600 flex-shrink-0" />
              <span>
                {isSelectedSubjectIndexed
                  ? `Grounded strictly in your uploaded ${selectedSubject} SACAA PDF textbook. Drafts require Admin approval before students see them.`
                  : `${selectedSubject} PDF textbook is pending upload. Choose ALW_H, ATG_H, FPP_H, HP_H, MET_H, or NAV_H.`}
              </span>
            </div>

            <button
              type="submit"
              disabled={generating || !isSelectedSubjectIndexed}
              className="px-6 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-black text-xs flex items-center justify-center gap-2 transition-all shadow-glow disabled:opacity-50 cursor-pointer flex-shrink-0"
            >
              <Sparkles className={`w-4 h-4 text-indigo-950 ${generating ? "animate-spin" : ""}`} />
              <span>
                {generating
                  ? `Generating ${batchCount} ${questionType === "MOCK" ? "SACAA Mock" : "Practice"} Draft(s)...`
                  : `Generate ${batchCount} ${questionType === "MOCK" ? "SACAA Mock" : "Practice"} Question${batchCount > 1 ? "s" : ""} for Review`}
              </span>
            </button>
          </div>
        </form>
      </div>

      {/* Admin Review Queue (Before Publishing to Live Bank) */}
      {reviewQueue.length > 0 && (
        <div className="space-y-4">
          <div className="bg-indigo-950 text-white rounded-2xl p-5 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-cyan-400 font-mono text-[11px] font-bold uppercase">
                <Layers className="w-4 h-4" />
                <span>Admin Pre-Upload Review Queue ({pendingItems.length} Pending Review)</span>
              </div>
              <p className="text-xs text-slate-300 mt-1">
                Inspect each generated question against its verbatim textbook quote below. Edit any wording or technicality, then click{" "}
                <strong>{isSuperAdmin ? "Push to Database" : "Submit Question to Super Admin Review"}</strong>.
              </p>
            </div>

            {pendingItems.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                {isSuperAdmin ? (
                  <button
                    type="button"
                    onClick={handlePublishAllPending}
                    className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-indigo-950 font-black text-xs flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <Database className="w-4 h-4" />
                    <span>Push All to Database ({pendingItems.length})</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSaveAllAsDrafts}
                    className="px-4 py-2 rounded-xl border border-indigo-700 bg-indigo-900 hover:bg-indigo-800 text-cyan-300 font-bold text-xs cursor-pointer"
                  >
                    Submit All to Super Admin Review ({pendingItems.length})
                  </button>
                )}
              </div>
            )}
          </div>

          {reviewQueue.map((item) => {
            const q = item.question;
            const subjObj = SUBJECTS.find((s) => s.code === q.subject_code) || activeSubjectObj;
            const isPublished = item.reviewStatus === "PUBLISHED";
            const isDraftSaved = item.reviewStatus === "SAVED_DRAFT";

            return (
              <div
                key={q.question_id}
                className={`bg-white dark:bg-slate-900 rounded-2xl border-2 p-6 shadow-card space-y-5 animate-fadeIn ${
                  isPublished
                    ? "border-emerald-400 bg-emerald-50/15"
                    : isDraftSaved
                    ? "border-amber-300"
                    : "border-cyan-400"
                }`}
              >
                {/* Card Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-black px-2.5 py-0.5 rounded bg-indigo-900 text-cyan-300">
                      {q.question_id}
                    </span>
                    <span
                      className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded ${
                        q.question_type === "MOCK"
                          ? "bg-indigo-100 text-indigo-900 border border-indigo-300"
                          : "bg-cyan-100 text-cyan-900 border border-cyan-300"
                      }`}
                    >
                      {q.question_type === "MOCK" ? "TIMED SACAA MOCK" : "PRACTICE STUDY"}
                    </span>
                    <span
                      className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded border ${
                        q.difficulty_level === "ADVANCED"
                          ? "bg-purple-100 text-purple-900 border-purple-300 dark:bg-purple-950/60 dark:text-purple-200 dark:border-purple-700"
                          : q.difficulty_level === "STANDARD"
                          ? "bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-700"
                          : "bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-700"
                      }`}
                    >
                      {q.difficulty_level}
                    </span>
                    <span className="text-xs font-bold text-indigo-950 dark:text-slate-200">
                      {q.sub_topic_name}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {isPublished ? (
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        PUBLISHED LIVE
                      </span>
                    ) : isDraftSaved ? (
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-300">
                        <Clock className="w-3.5 h-3.5" />
                        SAVED IN DRAFTS
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                        <Clock className="w-3.5 h-3.5" />
                        PENDING ADMIN REVIEW
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        updateQueueItem(q.question_id, (prev) => ({
                          ...prev,
                          isEditing: !prev.isEditing,
                        }))
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-cyan-600" />
                      <span>{item.isEditing ? "Done Editing" : "Edit"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDiscard(q.question_id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                      title="Discard draft"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Inline Edit Form OR Read-Only Preview */}
                {item.isEditing ? (
                  <div className="space-y-4 text-xs">
                    <div className="grid sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                          Question Number
                        </label>
                        <input
                          type="text"
                          value={q.question_id}
                          onChange={(e) => {
                            const newId = e.target.value;
                            updateQueueItem(q.question_id, (prev) => ({
                              ...prev,
                              question: { ...prev.question, question_id: newId },
                            }));
                          }}
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                          Aligned Chapter / Subtopic
                        </label>
                        <select
                          value={q.sub_topic_id}
                          onChange={(e) => {
                            const subjectChapters =
                              chaptersBySubject[q.subject_code] || subjObj.subTopics;
                            const matched = subjectChapters.find((s) => s.id === e.target.value);
                            if (!matched) return;
                            updateQueueItem(q.question_id, (prev) => ({
                              ...prev,
                              question: {
                                ...prev.question,
                                sub_topic_id: matched.id,
                                sub_topic_name: matched.name,
                              },
                            }));
                          }}
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                        >
                          {(chaptersBySubject[q.subject_code] || subjObj.subTopics).map((st) => (
                            <option key={st.id} value={st.id}>
                              {st.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                            Mode
                          </label>
                          <select
                            value={q.question_type || "PRACTICE"}
                            onChange={(e) => {
                              const nextType = e.target.value as QuestionModeType;
                              updateQueueItem(q.question_id, (prev) => ({
                                ...prev,
                                question: {
                                  ...prev.question,
                                  question_type: nextType,
                                  difficulty_level:
                                    nextType === "MOCK"
                                      ? "ADVANCED"
                                      : prev.question.difficulty_level,
                                },
                              }));
                            }}
                            className="w-full px-2 py-2 rounded-lg border border-slate-300 text-xs"
                          >
                            <option value="PRACTICE">PRACTICE</option>
                            <option value="MOCK">MOCK (Advanced Only)</option>
                            <option value="BOTH">BOTH</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                            Difficulty
                          </label>
                          <select
                            value={q.question_type === "MOCK" ? "ADVANCED" : q.difficulty_level}
                            disabled={q.question_type === "MOCK"}
                            onChange={(e) =>
                              updateQueueItem(q.question_id, (prev) => ({
                                ...prev,
                                question: {
                                  ...prev.question,
                                  difficulty_level: e.target.value as any,
                                },
                              }))
                            }
                            className="w-full px-2 py-2 rounded-lg border border-slate-300 text-xs disabled:opacity-75 disabled:cursor-not-allowed"
                          >
                            <option value="STANDARD">STANDARD</option>
                            <option value="EXAM_STANDARD">EXAM_STANDARD</option>
                            <option value="ADVANCED">ADVANCED</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                        Question Text
                      </label>
                      <textarea
                        rows={3}
                        value={q.question_text}
                        onChange={(e) =>
                          updateQueueItem(q.question_id, (prev) => ({
                            ...prev,
                            question: { ...prev.question, question_text: e.target.value },
                          }))
                        }
                        className="w-full p-3 rounded-xl border border-slate-300 text-xs"
                      />
                    </div>

                    <div className="space-y-2.5">
                      {q.options.map((opt) => (
                        <div
                          key={opt.option_id}
                          className={`p-3 rounded-xl border space-y-2 ${
                            opt.is_correct
                              ? "border-emerald-400 bg-emerald-50/40"
                              : "border-slate-200 bg-slate-50/50"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-bold text-xs">Option {opt.option_id}</span>
                            <label className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 cursor-pointer">
                              <input
                                type="radio"
                                name={`correct-${q.question_id}`}
                                checked={opt.is_correct}
                                onChange={() =>
                                  updateQueueItem(q.question_id, (prev) => ({
                                    ...prev,
                                    question: {
                                      ...prev.question,
                                      options: prev.question.options.map((o) => ({
                                        ...o,
                                        is_correct: o.option_id === opt.option_id,
                                      })),
                                    },
                                  }))
                                }
                              />
                              <span>Correct Answer</span>
                            </label>
                          </div>
                          <input
                            type="text"
                            value={opt.text}
                            onChange={(e) =>
                              updateQueueItem(q.question_id, (prev) => ({
                                ...prev,
                                question: {
                                  ...prev.question,
                                  options: prev.question.options.map((o) =>
                                    o.option_id === opt.option_id ? { ...o, text: e.target.value } : o
                                  ),
                                },
                              }))
                            }
                            className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                          />
                          <input
                            type="text"
                            value={opt.explanation}
                            onChange={(e) =>
                              updateQueueItem(q.question_id, (prev) => ({
                                ...prev,
                                question: {
                                  ...prev.question,
                                  options: prev.question.options.map((o) =>
                                    o.option_id === opt.option_id
                                      ? { ...o, explanation: e.target.value }
                                      : o
                                  ),
                                },
                              }))
                            }
                            placeholder="Textbook explanation..."
                            className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-[11px] bg-white italic"
                          />
                        </div>
                      ))}
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                        Textbook / Syllabus Reference
                      </label>
                      <input
                        type="text"
                        value={q.syllabus_reference}
                        onChange={(e) =>
                          updateQueueItem(q.question_id, (prev) => ({
                            ...prev,
                            question: { ...prev.question, syllabus_reference: e.target.value },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-xs"
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Question Text */}
                    <div>
                      <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white leading-relaxed bg-slate-50 dark:bg-slate-800/70 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                        {q.question_text}
                      </p>
                    </div>

                    {/* Options */}
                    <div className="space-y-2.5">
                      {q.options.map((opt) => (
                        <div
                          key={opt.option_id}
                          className={`p-3.5 rounded-xl border text-xs leading-relaxed ${
                            opt.is_correct
                              ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-950 dark:text-emerald-200"
                              : "bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                          }`}
                        >
                          <div className="flex items-center gap-2 mb-1">
                            <span
                              className={`font-mono font-bold text-[10px] px-2 py-0.5 rounded ${
                                opt.is_correct
                                  ? "bg-emerald-600 text-white"
                                  : "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200"
                              }`}
                            >
                              Option {opt.option_id}
                            </span>
                            <span className="font-bold text-[11px]">
                              {opt.is_correct ? "✓ Correct Answer" : "Distractor"}
                            </span>
                          </div>
                          <div className="font-medium text-slate-900 dark:text-slate-100 mb-1">
                            {opt.text}
                          </div>
                          <div className="text-[11px] text-slate-600 dark:text-slate-400 italic">
                            {opt.explanation}
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {/* Verified Textbook Source Passage Box */}
                {q.source_quote && (
                  <div className="rounded-xl border border-cyan-200 dark:border-cyan-800 bg-cyan-50/40 dark:bg-slate-800/60 p-3.5 space-y-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateQueueItem(q.question_id, (prev) => ({
                          ...prev,
                          showSourceQuote: !prev.showSourceQuote,
                        }))
                      }
                      className="w-full flex items-center justify-between text-[11px] font-bold text-cyan-800 dark:text-cyan-300 uppercase tracking-wider cursor-pointer"
                    >
                      <span className="flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5" />
                        <span>
                          Verified Textbook Source Excerpt{" "}
                          {q.source_page ? `(Page ${q.source_page})` : ""}
                        </span>
                      </span>
                      {item.showSourceQuote ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                    {item.showSourceQuote && (
                      <div className="flex items-start gap-2 pl-2 border-l-2 border-cyan-500 text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed pt-1">
                        <Quote className="w-3.5 h-3.5 text-cyan-600 flex-shrink-0 mt-0.5" />
                        <p className="italic">&ldquo;{q.source_quote}&rdquo;</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Footer Reference + Review Actions */}
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <span className="font-mono text-[11px] text-cyan-800 dark:text-cyan-300 bg-cyan-50 dark:bg-cyan-950/60 px-2.5 py-1 rounded-lg border border-cyan-200 dark:border-cyan-800">
                    Ref: {q.syllabus_reference}
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    {isSuperAdmin ? (
                      <button
                        type="button"
                        onClick={() => handleApproveAndPublish(q.question_id)}
                        className={`px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer ${
                          isPublished
                            ? "bg-emerald-100 text-emerald-800 border border-emerald-300 hover:bg-emerald-200"
                            : "bg-indigo-900 hover:bg-indigo-800 text-cyan-400"
                        }`}
                      >
                        {isPublished ? <Check className="w-4 h-4" /> : <Database className="w-4 h-4" />}
                        <span>{isPublished ? "Update in Database" : "Push to Database"}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSaveAsDraft(q.question_id)}
                        disabled={isDraftSaved}
                        className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 text-slate-700 dark:text-slate-200 font-bold text-xs cursor-pointer disabled:opacity-60"
                      >
                        {isDraftSaved ? "Submitted for Super Admin Review" : "Submit Question to Super Admin Review"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
