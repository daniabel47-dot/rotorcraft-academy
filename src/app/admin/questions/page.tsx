"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { INITIAL_QUESTIONS } from "@/lib/data/initialQuestions";
import { SUBJECTS } from "@/lib/data/subjects";
import { Question, SubjectCode, QuestionOption } from "@/types";
import { QuestionBankManager } from "@/lib/questionBank";
import { 
  Database, 
  Plus, 
  Search, 
  Filter, 
  CheckCircle2, 
  Clock, 
  Sparkles, 
  Trash2, 
  Edit3, 
  ChevronRight,
  BookOpen,
  UploadCloud,
  FileText,
  FileUp,
  Download,
  RotateCcw,
  AlertTriangle,
  X,
  Check
} from "lucide-react";

export default function AdminQuestionsPage() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<SubjectCode | "ALL">("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "APPROVED" | "DRAFT">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeQuestion, setActiveQuestion] = useState<Question | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"CREATE" | "EDIT" | "BULK">("CREATE");
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  // Manual Form State
  const [formQuestionId, setFormQuestionId] = useState("");
  const [formSubject, setFormSubject] = useState<SubjectCode>("POF_H");
  const [formSubTopicId, setFormSubTopicId] = useState("");
  const [formSubTopicName, setFormSubTopicName] = useState("");
  const [formDifficulty, setFormDifficulty] = useState<"STANDARD" | "EXAM_STANDARD" | "ADVANCED">("EXAM_STANDARD");
  const [formStatus, setFormStatus] = useState<"APPROVED" | "DRAFT">("APPROVED");
  const [formQuestionText, setFormQuestionText] = useState("");
  const [formSyllabusRef, setFormSyllabusRef] = useState("");
  const [correctOptionLetter, setCorrectOptionLetter] = useState<'A' | 'B' | 'C' | 'D'>('B');
  const [formOptions, setFormOptions] = useState<Record<'A' | 'B' | 'C' | 'D', { text: string; explanation: string }>>({
    A: { text: "", explanation: "" },
    B: { text: "", explanation: "" },
    C: { text: "", explanation: "" },
    D: { text: "", explanation: "" },
  });

  // Bulk Upload State
  const [bulkFileText, setBulkFileText] = useState("");
  const [bulkFileName, setBulkFileName] = useState("");
  const [bulkParsedQuestions, setBulkParsedQuestions] = useState<Question[]>([]);
  const [bulkError, setBulkError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync questions from manager
  const syncQuestions = () => {
    const all = QuestionBankManager.getAllQuestions();
    setQuestions(all);
    if (activeQuestion) {
      const updated = all.find((q) => q.question_id === activeQuestion.question_id);
      if (updated) setActiveQuestion(updated);
    }
  };

  useEffect(() => {
    syncQuestions();
    window.addEventListener("rotorcraft_questions_updated", syncQuestions);
    return () => window.removeEventListener("rotorcraft_questions_updated", syncQuestions);
  }, []);

  // Filtered Questions
  const filtered = questions.filter((q) => {
    if (selectedSubject !== "ALL" && q.subject_code !== selectedSubject) return false;
    if (statusFilter !== "ALL" && q.status !== statusFilter) return false;
    if (searchQuery) {
      const qLower = searchQuery.toLowerCase();
      return (
        q.question_text.toLowerCase().includes(qLower) ||
        q.question_id.toLowerCase().includes(qLower) ||
        q.sub_topic_name.toLowerCase().includes(qLower)
      );
    }
    return true;
  });

  // Available subtopics for currently selected subject in form
  const currentSubjectObj = SUBJECTS.find((s) => s.code === formSubject) || SUBJECTS[0];

  // Open Create Modal
  const handleOpenCreateModal = () => {
    const randomSeq = Math.floor(100 + Math.random() * 900);
    setFormQuestionId(`POFH-${Date.now().toString().slice(-4)}${randomSeq}`);
    setFormSubject("POF_H");
    setFormSubTopicId("DISSYMMETRY_OF_LIFT");
    setFormSubTopicName("Dissymmetry of Lift & Blade Flapping");
    setFormDifficulty("EXAM_STANDARD");
    setFormStatus("APPROVED");
    setFormQuestionText("");
    setFormSyllabusRef("FAA-H-8083-21B Chapter 3 / SACAA PPL(H) 2.1");
    setCorrectOptionLetter("B");
    setFormOptions({
      A: { text: "", explanation: "Incorrect. Not the primary rotary aerodynamic mechanism." },
      B: { text: "", explanation: "Correct. Valid rotary principle conforming to helicopter flight manual." },
      C: { text: "", explanation: "Incorrect. Teetering rotor heads do not utilize this input." },
      D: { text: "", explanation: "Incorrect. This describes non-applicable aerodynamic conditions." },
    });
    setModalMode("CREATE");
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (q: Question) => {
    setFormQuestionId(q.question_id);
    setFormSubject(q.subject_code);
    setFormSubTopicId(q.sub_topic_id);
    setFormSubTopicName(q.sub_topic_name);
    setFormDifficulty(q.difficulty_level);
    setFormStatus(q.status === "REVIEW" ? "DRAFT" : q.status);
    setFormQuestionText(q.question_text);
    setFormSyllabusRef(q.syllabus_reference);

    const correct = q.options.find((o) => o.is_correct)?.option_id || 'B';
    setCorrectOptionLetter(correct);

    const opts: Record<'A' | 'B' | 'C' | 'D', { text: string; explanation: string }> = {
      A: { text: "", explanation: "" },
      B: { text: "", explanation: "" },
      C: { text: "", explanation: "" },
      D: { text: "", explanation: "" },
    };

    q.options.forEach((o) => {
      opts[o.option_id] = { text: o.text, explanation: o.explanation };
    });

    setFormOptions(opts);
    setModalMode("EDIT");
    setIsModalOpen(true);
  };

  // Quick-Fill Sample Helicopter Question
  const handleQuickFillSample = () => {
    setFormQuestionId(`POFH-${Date.now().toString().slice(-4)}`);
    setFormSubject("POF_H");
    setFormSubTopicId("VORTEX_RING_STATE");
    setFormSubTopicName("Vortex Ring State & Vuichard Recovery");
    setFormDifficulty("EXAM_STANDARD");
    setFormStatus("APPROVED");
    setFormQuestionText(
      "When executing the Vuichard Technique to recover from a fully developed Vortex Ring State (Settling with Power) in a counter-clockwise main rotor system, what is the required pilot cyclic and anti-torque pedal control input?"
    );
    setFormSyllabusRef("FAA Helicopter Flying Handbook Chapter 11 / Claude Vuichard Technique Guidelines");
    setCorrectOptionLetter("C");
    setFormOptions({
      A: {
        text: "Lower collective fully and push cyclic forward into a 45-degree dive.",
        explanation: "Incorrect. That describes the traditional FAA recovery method, which requires sacrificing 300 to 1,000 feet of altitude.",
      },
      B: {
        text: "Apply full left cyclic and left pedal while maintaining collective pitch.",
        explanation: "Incorrect. Left cyclic moves into the retreating blade downwash and aggravates rotor vortex circulation.",
      },
      C: {
        text: "Apply lateral right cyclic (toward advancing blade), left pedal to maintain heading, and increase collective pitch to climb across the vortex boundary.",
        explanation: "Correct. The Vuichard technique leverages tail rotor thrust and upward advancing blade relative wind to exit the vortex envelope with minimal altitude loss (often under 50 ft).",
      },
      D: {
        text: "Pull maximum collective pitch immediately while keeping cyclic centered in the hover attitude.",
        explanation: "Incorrect. Pulling collective alone in VRS accelerates descent rate up to 3,000+ fpm into recirculating downwash.",
      },
    });
  };

  // Save Question (Create or Edit)
  const handleSaveQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formQuestionText.trim()) return;

    const optionsList: QuestionOption[] = (['A', 'B', 'C', 'D'] as const).map((letter) => ({
      option_id: letter,
      text: formOptions[letter].text || `Option ${letter} formulation`,
      is_correct: letter === correctOptionLetter,
      explanation: formOptions[letter].explanation || (letter === correctOptionLetter ? "Correct helicopter flight manual principle." : "Incorrect distractor."),
    }));

    const subjectObj = SUBJECTS.find((s) => s.code === formSubject);

    const questionObj: Question = {
      question_id: formQuestionId,
      subject_code: formSubject,
      subject_name: subjectObj ? subjectObj.name : "Principles of Flight — Helicopter",
      sub_topic_id: formSubTopicId || "GENERAL_ROTARY",
      sub_topic_name: formSubTopicName || "General Helicopter Dynamics",
      difficulty_level: formDifficulty,
      question_text: formQuestionText,
      options: optionsList,
      syllabus_reference: formSyllabusRef || "SACAA PPL(H) Syllabi / FAA-H-8083-21B",
      status: formStatus,
    };

    if (modalMode === "EDIT") {
      QuestionBankManager.updateQuestion(questionObj);
      setBannerMessage(`Question ${questionObj.question_id} successfully updated.`);
    } else {
      QuestionBankManager.addQuestion(questionObj);
      setBannerMessage(`New question ${questionObj.question_id} successfully added to Question Bank!`);
    }

    setActiveQuestion(questionObj);
    setIsModalOpen(false);
    setTimeout(() => setBannerMessage(null), 5000);
  };

  // Handle Bulk File Upload
  const handleBulkFileChange = (file: File) => {
    setBulkFileName(file.name);
    setBulkError(null);
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      setBulkFileText(content);
      try {
        if (file.name.endsWith(".json")) {
          const parsed = JSON.parse(content);
          const list = Array.isArray(parsed) ? parsed : [parsed];
          validateAndSetBulk(list);
        } else {
          // Parse CSV or delimited text
          parseCSVQuestions(content);
        }
      } catch (err: any) {
        setBulkError(`Failed to parse file: ${err.message}. Please check JSON format.`);
      }
    };
    reader.readAsText(file);
  };

  const validateAndSetBulk = (rawList: any[]) => {
    const validQuestions: Question[] = [];
    rawList.forEach((item, idx) => {
      if (item.question_text && item.options && item.options.length >= 2) {
        validQuestions.push({
          question_id: item.question_id || `POFH-BULK-${Date.now().toString().slice(-4)}-${idx + 1}`,
          subject_code: item.subject_code || "POF_H",
          subject_name: item.subject_name || "Principles of Flight — Helicopter",
          sub_topic_id: item.sub_topic_id || "GENERAL_ROTARY",
          sub_topic_name: item.sub_topic_name || "General Rotary Theory",
          difficulty_level: item.difficulty_level || "EXAM_STANDARD",
          question_text: item.question_text,
          options: item.options,
          syllabus_reference: item.syllabus_reference || "SACAA PPL(H) Examination Question Bank",
          status: item.status || "APPROVED",
        });
      }
    });

    if (validQuestions.length === 0) {
      setBulkError("No valid question schemas detected in uploaded file.");
    } else {
      setBulkParsedQuestions(validQuestions);
      setBulkError(null);
    }
  };

  const parseCSVQuestions = (csv: string) => {
    const lines = csv.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) {
      setBulkError("CSV must contain a header line and at least 1 question row.");
      return;
    }

    const questionsParsed: Question[] = [];
    // Skip header line
    for (let i = 1; i < lines.length; i++) {
      const parts = lines[i].split(",").map((p) => p.trim().replace(/^["']|["']$/g, ""));
      if (parts.length >= 6) {
        const [qText, optA, optB, optC, optD, correctLetter] = parts;
        questionsParsed.push({
          question_id: `CSV-Q-${Date.now().toString().slice(-4)}-${i}`,
          subject_code: "POF_H",
          subject_name: "Principles of Flight — Helicopter",
          sub_topic_id: "CSV_IMPORT",
          sub_topic_name: "CSV Imported Rotary Theory",
          difficulty_level: "EXAM_STANDARD",
          question_text: qText,
          options: [
            { option_id: 'A', text: optA, is_correct: correctLetter?.toUpperCase() === 'A', explanation: "Choice A" },
            { option_id: 'B', text: optB, is_correct: correctLetter?.toUpperCase() === 'B', explanation: "Choice B" },
            { option_id: 'C', text: optC, is_correct: correctLetter?.toUpperCase() === 'C', explanation: "Choice C" },
            { option_id: 'D', text: optD, is_correct: correctLetter?.toUpperCase() === 'D', explanation: "Choice D" },
          ],
          syllabus_reference: "SACAA PPL(H) / FAA-H-8083-21B",
          status: "APPROVED",
        });
      }
    }

    if (questionsParsed.length > 0) {
      setBulkParsedQuestions(questionsParsed);
    } else {
      setBulkError("Unable to extract rows. Ensure columns: Question, OptionA, OptionB, OptionC, OptionD, CorrectLetter");
    }
  };

  // Quick-Load Bulk Sample
  const handleQuickLoadBulkSample = () => {
    const samples: Question[] = [
      {
        question_id: `ATGH-SAMPLE-${Date.now().toString().slice(-4)}-1`,
        subject_code: "ATG_H",
        subject_name: "Aircraft Technical & General — Helicopter",
        sub_topic_id: "DRIVETRAIN",
        sub_topic_name: "Power Transmission & Freewheel Sprag Clutch",
        difficulty_level: "EXAM_STANDARD",
        question_text: "What is the primary function of the sprag clutch (freewheeling unit) positioned between the engine and rotor transmission in a helicopter?",
        options: [
          { option_id: 'A', text: "To disengage the tail rotor during high-speed cruise flight to save fuel.", is_correct: false, explanation: "Incorrect. Tail rotor drive must remain continuously coupled to counteract main rotor torque and provide yaw trim." },
          { option_id: 'B', text: "To automatically disengage the engine from the rotor system during autorotation, preventing engine drag from slowing down the rotor.", is_correct: true, explanation: "Correct. The sprag clutch allows the rotor system to turn freely whenever rotor speed exceeds engine input shaft speed." },
          { option_id: 'C', text: "To act as a mechanical governor limiting rotor RPM to 110% Vne.", is_correct: false, explanation: "Incorrect. Rotor RPM is governed by electronic or mechanical fuel control, not the freewheeling clutch." },
          { option_id: 'D', text: "To synchronize main rotor phase angle with tail rotor rotation.", is_correct: false, explanation: "Incorrect. Main and tail rotors are geared through positive shaft drive ratios, not the clutch." }
        ],
        syllabus_reference: "FAA-H-8083-21B Chapter 4 / Robinson R44 POH Section 7",
        status: "APPROVED"
      },
      {
        question_id: `FPPH-SAMPLE-${Date.now().toString().slice(-4)}-2`,
        subject_code: "FPP_H",
        subject_name: "Flight Planning & Performance — Helicopter",
        sub_topic_id: "HEIGHT_VELOCITY",
        sub_topic_name: "Height-Velocity Diagram Avoidance Regions",
        difficulty_level: "EXAM_STANDARD",
        question_text: "Why does the Height-Velocity Diagram (Dead Man's Curve) mandate avoiding high-speed flight very close to the ground (the lower right shaded area)?",
        options: [
          { option_id: 'A', text: "Because ground effect tip vortices cause severe blade flapping and catastrophic mast bumping.", is_correct: false, explanation: "Incorrect. Mast bumping is caused by low-G pushover, not high-speed ground effect." },
          { option_id: 'B', text: "Because in the event of sudden engine failure, pilot reaction time is insufficient to flare before impacting terrain or ground obstacles.", is_correct: true, explanation: "Correct. High groundspeed with minimal height leaves zero margin for the pilot to recognize failure, raise nose to flare, and cushion landing." },
          { option_id: 'C', text: "Because the tail rotor enters Vortex Ring State during high-speed low passes.", is_correct: false, explanation: "Incorrect. VRS requires low forward airspeed below 30 knots with descent, not high forward airspeed." },
          { option_id: 'D', text: "Because induced flow decreases to zero, resulting in retreating blade stall.", is_correct: false, explanation: "Incorrect. Retreating blade stall occurs at high gross weight and high density altitude, not purely from low height." }
        ],
        syllabus_reference: "FAA-H-8083-21B Chapter 7 / SACAA PPL(H) Performance 3.2",
        status: "APPROVED"
      }
    ];

    setBulkParsedQuestions(samples);
    setBulkFileName("Helicopter_Exam_Questions_Sample.json");
    setBulkError(null);
  };

  // Commit Bulk Import
  const handleCommitBulkImport = () => {
    if (bulkParsedQuestions.length === 0) return;
    QuestionBankManager.addQuestions(bulkParsedQuestions);
    setBannerMessage(`Successfully imported ${bulkParsedQuestions.length} new questions to the Question Bank!`);
    setBulkParsedQuestions([]);
    setBulkFileText("");
    setBulkFileName("");
    setIsModalOpen(false);
    setTimeout(() => setBannerMessage(null), 5000);
  };

  // Delete Question
  const handleDelete = (questionId: string) => {
    if (!confirm(`Are you sure you want to delete question ${questionId}? It will be removed from all practice engines and mock exams.`)) return;
    QuestionBankManager.deleteQuestion(questionId);
    setBannerMessage(`Question ${questionId} removed from bank.`);
    if (activeQuestion?.question_id === questionId) {
      setActiveQuestion(null);
    }
    setTimeout(() => setBannerMessage(null), 4000);
  };

  // Approve Question
  const handleApprove = (questionId: string) => {
    const q = questions.find((x) => x.question_id === questionId);
    if (!q) return;
    QuestionBankManager.updateQuestion({ ...q, status: "APPROVED" });
    setBannerMessage(`Question ${questionId} approved for exam-standard.`);
    setTimeout(() => setBannerMessage(null), 4000);
  };

  // Reset to Factory Default
  const handleResetToFactory = () => {
    if (confirm("Reset Question Bank to factory default (22 verified PPL-H questions)? Custom uploaded questions will be cleared.")) {
      QuestionBankManager.resetToDefault();
      setBannerMessage("Question bank restored to factory defaults.");
      setTimeout(() => setBannerMessage(null), 4000);
    }
  };

  // Export JSON
  const handleExportBankJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(questions, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `rotorcraft_question_bank_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl border border-canvas-border p-6 shadow-card flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-mono text-xs font-bold text-cyan-600 bg-cyan-100 px-2 py-0.5 rounded uppercase tracking-wider">
              PRD 5.1 Standardized Schema Database
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs font-semibold text-emerald-700">Exam-Standard Question Bank</span>
          </div>
          <h1 className="text-2xl font-black text-indigo-950 tracking-tight">
            Question Bank Master CRUD
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manually create, bulk upload, edit, review, and approve multiple-choice exam questions conforming to SACAA PPL(H) standards.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Add Question Manually Button */}
          <button
            onClick={handleOpenCreateModal}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs transition-colors shadow-glow"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Add Question Manually</span>
          </button>

          {/* Bulk Upload Button */}
          <button
            onClick={() => {
              setModalMode("BULK");
              setIsModalOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-cyan-400 font-bold text-xs transition-colors shadow-sm"
          >
            <UploadCloud className="w-4 h-4" />
            <span>Bulk Upload (JSON/CSV)</span>
          </button>

          <Link
            href="/admin/questions/generator"
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-xs transition-colors"
          >
            <Sparkles className="w-4 h-4 text-cyan-600" />
            <span>AI Drafter</span>
          </Link>
        </div>
      </div>

      {/* Notification Banner */}
      {bannerMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-semibold flex items-center justify-between gap-3 animate-fadeIn">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
            <span>{bannerMessage}</span>
          </div>
          <button onClick={() => setBannerMessage(null)} className="text-emerald-700 hover:text-emerald-950 font-bold text-sm">
            ×
          </button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl border border-canvas-border p-4 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          {/* Search */}
          <div className="relative min-w-[240px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by ID, keyword, or topic..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:border-cyan-500"
            />
          </div>

          {/* Subject Filter */}
          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value as SubjectCode | "ALL")}
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-700 bg-slate-50 focus:outline-none"
          >
            <option value="ALL">All Subjects</option>
            {SUBJECTS.map((s) => (
              <option key={s.code} value={s.code}>
                {s.code} - {s.shortName}
              </option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-700 bg-slate-50 focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="APPROVED">Approved</option>
            <option value="DRAFT">Draft</option>
          </select>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleExportBankJSON}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 bg-white hover:bg-slate-50 text-xs font-semibold"
            title="Download questions as JSON"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>

          <button
            onClick={handleResetToFactory}
            className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:text-red-700 hover:bg-red-50"
            title="Reset to factory 22 questions"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <div className="text-xs font-mono text-slate-500 font-semibold">
            Showing {filtered.length} of {questions.length} Questions
          </div>
        </div>
      </div>

      {/* Two Column Layout: Questions List and Detail Inspector */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Questions Table */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-canvas-border shadow-card overflow-hidden">
          <div className="divide-y divide-slate-100 max-h-[720px] overflow-y-auto">
            {filtered.map((q) => {
              const isSelected = activeQuestion?.question_id === q.question_id;
              const isCustom = !INITIAL_QUESTIONS.some((base) => base.question_id === q.question_id);

              return (
                <div
                  key={q.question_id}
                  onClick={() => setActiveQuestion(q)}
                  className={`p-4 transition-all cursor-pointer ${
                    isSelected ? "bg-cyan-50/60 border-l-4 border-cyan-500" : "hover:bg-slate-50/80"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] font-bold px-1.5 py-0.2 rounded bg-indigo-900 text-cyan-400">
                        {q.question_id}
                      </span>
                      {isCustom && (
                        <span className="font-mono text-[9px] font-bold px-1.5 py-0.2 rounded bg-cyan-100 text-cyan-800">
                          MANUALLY ADDED
                        </span>
                      )}
                      <span className="text-[10px] font-mono text-slate-500">
                        {q.subject_code}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                          q.status === "APPROVED"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {q.status}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs font-semibold text-slate-900 line-clamp-2 leading-relaxed">
                    {q.question_text}
                  </p>

                  <div className="mt-2 flex items-center justify-between text-[10px] text-slate-500">
                    <span className="truncate max-w-[280px]">{q.sub_topic_name}</span>
                    <span className="font-mono text-cyan-700 font-semibold">{q.options.length} options</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Question Detail Inspector */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-canvas-border shadow-card p-6">
          {activeQuestion ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-canvas-border">
                <div>
                  <span className="font-mono text-xs font-bold text-indigo-900">
                    {activeQuestion.question_id}
                  </span>
                  <div className="text-[11px] text-slate-500 font-medium">
                    {activeQuestion.subject_name}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleOpenEditModal(activeQuestion)}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-cyan-700 hover:bg-cyan-50 transition-colors"
                    title="Edit Question"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>

                  {activeQuestion.status === "DRAFT" && (
                    <button
                      onClick={() => handleApprove(activeQuestion.question_id)}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1 shadow-xs"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </button>
                  )}

                  <button
                    onClick={() => handleDelete(activeQuestion.question_id)}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                    title="Delete Question"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Sub-Topic Classification
                </span>
                <div className="text-xs font-bold text-slate-900 bg-slate-50 p-2 rounded-lg border border-slate-200">
                  {activeQuestion.sub_topic_name} ({activeQuestion.sub_topic_id})
                </div>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Question Text
                </span>
                <p className="text-xs font-semibold text-slate-900 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-200">
                  {activeQuestion.question_text}
                </p>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
                  Options & Rationales
                </span>
                <div className="space-y-2">
                  {activeQuestion.options.map((opt) => (
                    <div
                      key={opt.option_id}
                      className={`p-3 rounded-xl border text-xs leading-relaxed ${
                        opt.is_correct
                          ? "bg-emerald-50 border-emerald-300 text-emerald-950 font-medium"
                          : "bg-slate-50 border-slate-200 text-slate-700"
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className={`font-mono font-bold text-[10px] px-1.5 py-0.2 rounded ${
                            opt.is_correct ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-700"
                          }`}
                        >
                          {opt.option_id}
                        </span>
                        <span className="font-bold">
                          {opt.is_correct ? "Aerodynamically Correct" : "Distractor"}
                        </span>
                      </div>
                      <p className="mb-1">{opt.text}</p>
                      <p className="text-[11px] text-slate-500 italic">{opt.explanation}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Syllabus Reference
                </span>
                <span className="font-mono text-xs text-cyan-800 bg-cyan-50 px-2.5 py-1 rounded-md border border-cyan-200 inline-block">
                  {activeQuestion.syllabus_reference}
                </span>
              </div>
            </div>
          ) : (
            <div className="text-center py-16 text-slate-400">
              <Database className="w-10 h-10 mx-auto mb-2 opacity-50" />
              <p className="text-xs">Select any question on the left to inspect its schema and rationale.</p>
            </div>
          )}
        </div>
      </div>

      {/* Manual Question Creator & Bulk Upload Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-indigo-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-canvas-border shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col animate-fadeIn">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-200 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-cyan-100 text-cyan-900 uppercase">
                    Admin Question Authoring
                  </span>
                  <span className="text-xs text-slate-400">•</span>
                  <span className="text-xs font-semibold text-emerald-700">PPL(H) Isolated Schema</span>
                </div>
                <h3 className="text-lg font-black text-indigo-950">
                  {modalMode === "CREATE"
                    ? "Add New Helicopter Exam Question"
                    : modalMode === "EDIT"
                    ? `Edit Question ${formQuestionId}`
                    : "Bulk Upload Questions (JSON / CSV)"}
                </h3>
              </div>

              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Tabs if in Create/Bulk */}
            {modalMode !== "EDIT" && (
              <div className="flex border-b border-slate-200 px-5 pt-2 gap-4 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setModalMode("CREATE")}
                  className={`pb-2.5 border-b-2 transition-all ${
                    modalMode === "CREATE"
                      ? "border-cyan-500 text-indigo-950"
                      : "border-transparent text-slate-400 hover:text-slate-600"
                  }`}
                >
                  Single Question Authoring Form
                </button>
                <button
                  type="button"
                  onClick={() => setModalMode("BULK")}
                  className={`pb-2.5 border-b-2 transition-all ${
                    modalMode === "BULK"
                      ? "border-cyan-500 text-indigo-950"
                      : "border-transparent text-slate-400 hover:text-slate-600"
                  }`}
                >
                  Bulk File Ingestion (JSON / CSV)
                </button>
              </div>
            )}

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {modalMode === "BULK" ? (
                /* Bulk File Upload Tab */
                <div className="space-y-5">
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-slate-300 hover:border-cyan-500 rounded-2xl p-6 text-center cursor-pointer bg-slate-50 hover:bg-cyan-50/30 transition-all"
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".json,.csv,.txt"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          handleBulkFileChange(e.target.files[0]);
                        }
                      }}
                      className="hidden"
                    />
                    <FileUp className="w-8 h-8 text-cyan-600 mx-auto mb-2" />
                    <div className="text-xs font-bold text-slate-800">
                      Click to browse or drop Question JSON or CSV file here
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Accepts PRD 5.1 compliant JSON array or comma-delimited questions
                    </p>
                  </div>

                  {/* Quick Load Test Sample */}
                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                    <span className="text-slate-600">Want to test bulk ingestion with sample rotary questions?</span>
                    <button
                      type="button"
                      onClick={handleQuickLoadBulkSample}
                      className="px-3 py-1.5 rounded-lg bg-cyan-100 hover:bg-cyan-200 text-cyan-900 font-bold text-xs transition-colors"
                    >
                      Quick-Load 2 Sample Questions
                    </button>
                  </div>

                  {bulkError && (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-semibold flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0" />
                      <span>{bulkError}</span>
                    </div>
                  )}

                  {/* Parsed Preview */}
                  {bulkParsedQuestions.length > 0 && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-900">
                        <span>Ready to Import ({bulkParsedQuestions.length} Questions)</span>
                        <span className="font-mono text-emerald-600 text-[11px]">{bulkFileName}</span>
                      </div>

                      <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                        {bulkParsedQuestions.map((q, idx) => (
                          <div key={idx} className="p-3 rounded-lg border border-slate-200 bg-white text-xs">
                            <div className="flex items-center justify-between mb-1">
                              <span className="font-mono font-bold text-[10px] px-1.5 py-0.2 rounded bg-indigo-900 text-cyan-400">
                                {q.question_id}
                              </span>
                              <span className="font-mono text-[10px] text-slate-500">{q.subject_code}</span>
                            </div>
                            <p className="font-semibold text-slate-800 line-clamp-2">{q.question_text}</p>
                          </div>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={handleCommitBulkImport}
                        className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-colors"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Confirm & Add {bulkParsedQuestions.length} Questions to Bank</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                /* Single Question Authoring Form */
                <form id="question-form" onSubmit={handleSaveQuestion} className="space-y-5">
                  {/* Quick-fill Button for testing */}
                  {modalMode === "CREATE" && (
                    <div className="flex items-center justify-between p-3 rounded-xl bg-cyan-50 border border-cyan-200 text-xs">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-cyan-600" />
                        <span className="text-cyan-950 font-medium">Want to test with a pre-filled helicopter question?</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleQuickFillSample}
                        className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs transition-colors"
                      >
                        Quick-Fill Sample
                      </button>
                    </div>
                  )}

                  {/* Row 1: ID, Subject, Status */}
                  <div className="grid sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-4">
                      <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                        Question ID
                      </label>
                      <input
                        type="text"
                        required
                        value={formQuestionId}
                        onChange={(e) => setFormQuestionId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono font-bold text-indigo-950 focus:outline-none focus:border-cyan-500"
                      />
                    </div>

                    <div className="sm:col-span-5">
                      <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                        PPL(H) Subject
                      </label>
                      <select
                        value={formSubject}
                        onChange={(e) => {
                          const code = e.target.value as SubjectCode;
                          setFormSubject(code);
                          const subObj = SUBJECTS.find((s) => s.code === code);
                          if (subObj && subObj.subTopics.length > 0) {
                            setFormSubTopicId(subObj.subTopics[0].id);
                            setFormSubTopicName(subObj.subTopics[0].name);
                          }
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-medium text-slate-800 bg-white focus:outline-none focus:border-cyan-500"
                      >
                        {SUBJECTS.map((s) => (
                          <option key={s.code} value={s.code}>
                            {s.code} - {s.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                        Status
                      </label>
                      <select
                        value={formStatus}
                        onChange={(e) => setFormStatus(e.target.value as any)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-800 bg-white focus:outline-none focus:border-cyan-500"
                      >
                        <option value="APPROVED">Approved</option>
                        <option value="DRAFT">Draft</option>
                      </select>
                    </div>
                  </div>

                  {/* Row 2: Sub-Topic & Difficulty */}
                  <div className="grid sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-8">
                      <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                        Sub-Topic Classification
                      </label>
                      <select
                        value={formSubTopicId}
                        onChange={(e) => {
                          const val = e.target.value;
                          setFormSubTopicId(val);
                          const matched = currentSubjectObj.subTopics.find((t) => t.id === val);
                          if (matched) setFormSubTopicName(matched.name);
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-medium text-slate-800 bg-white focus:outline-none focus:border-cyan-500"
                      >
                        {currentSubjectObj.subTopics.map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-4">
                      <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                        Difficulty Level
                      </label>
                      <select
                        value={formDifficulty}
                        onChange={(e) => setFormDifficulty(e.target.value as any)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 bg-white focus:outline-none focus:border-cyan-500"
                      >
                        <option value="EXAM_STANDARD">Exam Standard</option>
                        <option value="STANDARD">Standard</option>
                        <option value="ADVANCED">Advanced</option>
                      </select>
                    </div>
                  </div>

                  {/* Question Text */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                      Question Text (Rotary Theory)
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={formQuestionText}
                      onChange={(e) => setFormQuestionText(e.target.value)}
                      placeholder="e.g., In forward flight, how does a semi-rigid main rotor system automatically compensate for dissymmetry of lift?"
                      className="w-full p-3 rounded-xl border border-slate-300 text-xs font-medium text-slate-900 focus:outline-none focus:border-cyan-500 leading-relaxed"
                    />
                  </div>

                  {/* Options (A, B, C, D) with Radio Button for Correct Answer */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                        Options & Rationales (Select the Correct Option with the Radio Button)
                      </label>
                      <span className="text-[11px] font-mono text-emerald-700 font-bold">
                        Correct Option: Choice {correctOptionLetter}
                      </span>
                    </div>

                    <div className="space-y-3">
                      {(['A', 'B', 'C', 'D'] as const).map((letter) => {
                        const isCorrect = correctOptionLetter === letter;

                        return (
                          <div
                            key={letter}
                            className={`p-3.5 rounded-xl border transition-all ${
                              isCorrect
                                ? "border-emerald-400 bg-emerald-50/50 ring-2 ring-emerald-500/20"
                                : "border-slate-200 bg-slate-50/60"
                            }`}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                  type="radio"
                                  name="correctOption"
                                  checked={isCorrect}
                                  onChange={() => setCorrectOptionLetter(letter)}
                                  className="w-4 h-4 text-emerald-600 focus:ring-emerald-500"
                                />
                                <span className={`font-mono font-bold text-xs px-2 py-0.5 rounded ${
                                  isCorrect ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-700"
                                }`}>
                                  Option {letter}
                                </span>
                                <span className={`text-xs font-bold ${isCorrect ? "text-emerald-900" : "text-slate-600"}`}>
                                  {isCorrect ? "Correct Choice" : "Distractor"}
                                </span>
                              </label>
                            </div>

                            <div className="space-y-2">
                              <input
                                type="text"
                                required
                                value={formOptions[letter].text}
                                onChange={(e) =>
                                  setFormOptions((prev) => ({
                                    ...prev,
                                    [letter]: { ...prev[letter], text: e.target.value },
                                  }))
                                }
                                placeholder={`Enter text for Option ${letter}...`}
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 bg-white focus:outline-none focus:border-cyan-500"
                              />

                              <input
                                type="text"
                                value={formOptions[letter].explanation}
                                onChange={(e) =>
                                  setFormOptions((prev) => ({
                                    ...prev,
                                    [letter]: { ...prev[letter], explanation: e.target.value },
                                  }))
                                }
                                placeholder={`Explanation / Rationale why Option ${letter} is ${isCorrect ? "correct" : "incorrect"}...`}
                                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-[11px] text-slate-600 bg-white/90 focus:outline-none focus:border-cyan-500"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Syllabus Reference */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                      Syllabus Reference Citation
                    </label>
                    <input
                      type="text"
                      value={formSyllabusRef}
                      onChange={(e) => setFormSyllabusRef(e.target.value)}
                      placeholder="e.g., FAA-H-8083-21B Chapter 3 / SACAA PPL(H) Syllabus 2.1.4"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono text-slate-800 focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                </form>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-200 flex items-center justify-between bg-slate-50 rounded-b-2xl">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>

              {modalMode !== "BULK" && (
                <button
                  type="submit"
                  form="question-form"
                  className="px-6 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs flex items-center gap-1.5 shadow-glow transition-all"
                >
                  <Check className="w-4 h-4 stroke-[3]" />
                  <span>{modalMode === "EDIT" ? "Save Changes" : "Save & Add to Question Bank"}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
