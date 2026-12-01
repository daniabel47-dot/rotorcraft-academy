"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { INITIAL_QUESTIONS } from "@/lib/data/initialQuestions";
import { SUBJECTS } from "@/lib/data/subjects";
import { OptionalSubjectManager } from "@/lib/optionalSubjects";
import { Question, Subject, SubjectCode, QuestionOption, UserProfile, SubTopic } from "@/types";
import { QuestionBankManager } from "@/lib/questionBank";
import { UserManager } from "@/lib/userManager";
import { FlaggedQuestionManager } from "@/lib/flaggedQuestions";
import { ModalPortal } from "@/components/ui/ModalPortal";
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
  FileSpreadsheet,
  Download,
  Copy,
  RotateCcw,
  AlertTriangle,
  X,
  Check,
  Ban,
  UserCheck,
  Bookmark
} from "lucide-react";

export default function AdminQuestionsPage() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [optionalSubjects, setOptionalSubjects] = useState<Subject[]>([]);
  const allSubjects: Subject[] = [...SUBJECTS, ...optionalSubjects];
  const [chaptersBySubject, setChaptersBySubject] = useState<Record<SubjectCode, SubTopic[]>>(() => {
    const map = {} as Record<SubjectCode, SubTopic[]>;
    for (const s of SUBJECTS) {
      map[s.code] = s.subTopics;
    }
    return map;
  });
  const [selectedSubject, setSelectedSubject] = useState<SubjectCode | "ALL">("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "APPROVED" | "DRAFT" | "DEACTIVATED" | "FLAGGED" | "FLAGGED_RESOLVED" | "FLAGGED_ALL">("ALL");
  const [difficultyFilter, setDifficultyFilter] = useState<"ALL" | "STANDARD" | "EXAM_STANDARD" | "ADVANCED">("ALL");
  const [pendingFlags, setPendingFlags] = useState<any[]>([]);
  const [resolvedFlags, setResolvedFlags] = useState<any[]>([]);
  const [allFlags, setAllFlags] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeQuestion, setActiveQuestion] = useState<Question | null>(null);

  // Deactivate Question Modal State
  const [isDeactivateModalOpen, setIsDeactivateModalOpen] = useState(false);
  const [questionToDeactivate, setQuestionToDeactivate] = useState<Question | null>(null);
  const [deactivationReason, setDeactivationReason] = useState("");
  const [deactivatedBy, setDeactivatedBy] = useState("Rotorcraft Operations Admin");
  const [deactivatedById, setDeactivatedById] = useState("usr_admin_01");
  const [adminUsers, setAdminUsers] = useState<UserProfile[]>([]);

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
  const [formStatus, setFormStatus] = useState<"APPROVED" | "DRAFT" | "DEACTIVATED">("APPROVED");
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
  const [bulkTargetSubject, setBulkTargetSubject] = useState<SubjectCode>("POF_H");
  const [bulkInputMethod, setBulkInputMethod] = useState<"FILE" | "PASTE">("FILE");
  const [bulkPastedText, setBulkPastedText] = useState("");
  const [hasCopiedTemplate, setHasCopiedTemplate] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const DEACTIVATION_PRESETS = [
    "SACAA Syllabus Amendment (CAR/CATS Part 61.02)",
    "Technical / Aerodynamic Formulation Inaccuracy",
    "Ambiguous or Disputed Distractor Options",
    "Superseded by POH / RFM Revision",
    "Duplicate Question Entry",
    "Temporarily Withdrawn for Question Content Review",
  ];

  const formatDateTime = (iso?: string) => {
    if (!iso) return "N/A";
    try {
      const d = new Date(iso);
      const datePart = d.toLocaleDateString("en-ZA", { day: "2-digit", month: "short", year: "numeric" });
      const timePart = d.toLocaleTimeString("en-ZA", { hour: "2-digit", minute: "2-digit", hour12: true });
      return `${datePart} at ${timePart}`;
    } catch {
      return iso;
    }
  };

  // Sync questions from manager (including deactivated questions for audit and inspection)
  const syncQuestions = () => {
    const all = QuestionBankManager.getAllQuestions({ includeDeactivated: true });
    setQuestions(all);
    if (activeQuestion) {
      const updated = all.find((q) => q.question_id === activeQuestion.question_id);
      if (updated) setActiveQuestion(updated);
    }
  };

  useEffect(() => {
    QuestionBankManager.fetchQuestionsFromServer().then(syncQuestions);
    OptionalSubjectManager.fetchFromServer().then((opts) => setOptionalSubjects(opts));
    syncQuestions();
    fetch("/api/knowledge-base/chapters", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d && d.chaptersBySubject) {
          setChaptersBySubject((prev) => ({ ...prev, ...d.chaptersBySubject }));
        }
      })
      .catch(() => {});
    const syncFlags = () => {
      setPendingFlags(FlaggedQuestionManager.getPendingFlags());
      setResolvedFlags(FlaggedQuestionManager.getResolvedFlags());
      setAllFlags(FlaggedQuestionManager.getAllFlags());
    };
    syncFlags();

    try {
      const admins = UserManager.getAllUsers().filter((u) => u.role === "ADMIN");
      setAdminUsers(admins);
      if (admins.length > 0) {
        setDeactivatedBy(admins[0].name);
        setDeactivatedById(admins[0].id);
      }
    } catch {}

    // Check URL parameters if navigating from notifications or dashboard
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const urlStatus = params.get("status");
      const urlSearch = params.get("search");
      if (urlStatus === "FLAGGED") {
        setStatusFilter("FLAGGED");
      }
      if (urlSearch) {
        setSearchQuery(urlSearch);
        const match = QuestionBankManager.getAllQuestions({ includeDeactivated: true }).find(
          (q) => q.question_id.toLowerCase() === urlSearch.toLowerCase()
        );
        if (match) setActiveQuestion(match);
      }
    }

    window.addEventListener("rotorcraft_questions_updated", syncQuestions);
    window.addEventListener("rotorcraft_flagged_questions_updated", syncFlags);
    return () => {
      window.removeEventListener("rotorcraft_questions_updated", syncQuestions);
      window.removeEventListener("rotorcraft_flagged_questions_updated", syncFlags);
    };
  }, []);

  // Filtered Questions
  const filtered = questions.filter((q) => {
    if (selectedSubject !== "ALL" && q.subject_code !== selectedSubject) return false;
    if (difficultyFilter !== "ALL" && (q.difficulty_level || "EXAM_STANDARD") !== difficultyFilter) {
      return false;
    }
    if (statusFilter === "FLAGGED") {
      if (!FlaggedQuestionManager.isQuestionFlagged(q.question_id)) return false;
    } else if (statusFilter === "FLAGGED_RESOLVED") {
      const qFlags = FlaggedQuestionManager.getFlagsForQuestion(q.question_id);
      if (!qFlags.some((f) => f.status === "RESOLVED")) return false;
    } else if (statusFilter === "FLAGGED_ALL") {
      if (!FlaggedQuestionManager.hasAnyFlags(q.question_id)) return false;
    } else if (statusFilter !== "ALL" && q.status !== statusFilter) {
      return false;
    }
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

  // Available subtopics for currently selected subject in form (merged with PDF-synced & custom chapters)
  const currentSubjectObj = allSubjects.find((s) => s.code === formSubject) || SUBJECTS[0];
  const currentSubjectChapters = chaptersBySubject[formSubject] || currentSubjectObj.subTopics;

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
      A: { text: "", explanation: "" },
      B: { text: "", explanation: "" },
      C: { text: "", explanation: "" },
      D: { text: "", explanation: "" },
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
  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formQuestionText.trim()) return;

    const optionsList: QuestionOption[] = (['A', 'B', 'C', 'D'] as const).map((letter) => ({
      option_id: letter,
      text: formOptions[letter].text || `Option ${letter} formulation`,
      is_correct: letter === correctOptionLetter,
      explanation: formOptions[letter].explanation || (letter === correctOptionLetter ? "Correct helicopter flight manual principle." : "Incorrect distractor."),
    }));

    const subjectObj = allSubjects.find((s) => s.code === formSubject);

    const existingForEdit =
      modalMode === "EDIT"
        ? questions.find((q) => q.question_id === formQuestionId)
        : undefined;

    const questionObj: Question = {
      ...(existingForEdit || {}),
      question_id: formQuestionId,
      subject_code: formSubject,
      subject_name: subjectObj ? subjectObj.name : "Principles of Flight — Helicopter",
      sub_topic_id: formSubTopicId || "GENERAL_ROTARY",
      sub_topic_name: formSubTopicName || "General Helicopter Dynamics",
      difficulty_level: formDifficulty,
      question_type:
        formDifficulty === "ADVANCED"
          ? existingForEdit?.question_type || "BOTH"
          : "PRACTICE",
      question_text: formQuestionText,
      options: optionsList,
      syllabus_reference: formSyllabusRef || "SACAA PPL(H) Syllabi / FAA-H-8083-21B",
      status: formStatus,
    };

    if (modalMode === "EDIT") {
      const res = await QuestionBankManager.updateQuestionAsync(questionObj);
      if (!res.updated && res.duplicateOf) {
        alert(
          `Duplicate question blocked! This question already exists in the bank as ${res.duplicateOf.question_id} (${res.duplicateOf.question_type || "Practice / Mock"}). Duplicate questions cannot be uploaded in either mode.`
        );
        return;
      }
      if (!res.updated) {
        alert(res.error || "Failed to save question changes to the server. Please try again.");
        return;
      }
      setBannerMessage(`Question ${questionObj.question_id} permanently updated in the system Question Bank.`);
    } else {
      const res = await QuestionBankManager.addQuestionAsync(questionObj);
      if (!res.added && res.duplicateOf) {
        alert(
          `Duplicate question blocked! This question already exists in the bank as ${res.duplicateOf.question_id} (${res.duplicateOf.question_type || "Practice / Mock"}). Duplicate questions cannot be uploaded in either mode.`
        );
        return;
      }
      if (!res.added) {
        alert(res.error || "Failed to save question permanently to the server. Please try again.");
        return;
      }
      setBannerMessage(`New question ${questionObj.question_id} permanently saved to the system Question Bank!`);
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
          // Parse 9-column CSV
          parseCSVQuestions(content, bulkTargetSubject);
        }
      } catch (err: any) {
        setBulkError(`Failed to parse file: ${err.message}. Please verify file format.`);
      }
    };
    reader.readAsText(file);
  };

  const validateAndSetBulk = (rawList: any[]) => {
    const validQuestions: Question[] = [];
    const seenBatchNorms = new Set<string>();
    let duplicateSkippedCount = 0;

    rawList.forEach((item, idx) => {
      if (item.question_text && item.options && item.options.length >= 2) {
        const norm = QuestionBankManager.normalizeQuestionText(item.question_text);
        const dupInBank = QuestionBankManager.findDuplicate({ question_text: item.question_text });
        if (!norm || dupInBank || seenBatchNorms.has(norm)) {
          duplicateSkippedCount++;
          return;
        }
        seenBatchNorms.add(norm);
        validQuestions.push({
          question_id: item.question_id || `${bulkTargetSubject.replace('_', '')}-BULK-${Date.now().toString().slice(-4)}-${idx + 1}`,
          subject_code: item.subject_code || bulkTargetSubject,
          subject_name: item.subject_name || (allSubjects.find((s) => s.code === bulkTargetSubject)?.name || "Principles of Flight — Helicopter"),
          sub_topic_id: item.sub_topic_id || "GENERAL_ROTARY",
          sub_topic_name: item.sub_topic_name || "General Rotary Theory",
          difficulty_level: item.difficulty_level || "EXAM_STANDARD",
          question_type: item.question_type,
          question_text: item.question_text,
          options: item.options,
          syllabus_reference: item.syllabus_reference || "SACAA PPL(H) Examination Question Bank",
          status: item.status || "APPROVED",
        });
      }
    });

    if (validQuestions.length === 0) {
      setBulkParsedQuestions([]);
      setBulkError(
        duplicateSkippedCount > 0
          ? `Upload blocked: All ${duplicateSkippedCount} question(s) in this file are duplicates already present in Practice or Timed Mock modes.`
          : "No valid question schemas detected in uploaded file."
      );
    } else {
      setBulkParsedQuestions(validQuestions);
      setBulkError(
        duplicateSkippedCount > 0
          ? `Detected and blocked ${duplicateSkippedCount} duplicate question(s) already in the bank or repeated in this file. ${validQuestions.length} unique question(s) ready to import.`
          : null
      );
    }
  };

  // RFC-4180 Compliant CSV Parser
  const parseRFC4180CSV = (text: string): string[][] => {
    const rows: string[][] = [];
    let currentRow: string[] = [];
    let currentField = "";
    let insideQuotes = false;
    let i = 0;

    while (i < text.length) {
      const char = text[i];
      const nextChar = text[i + 1];

      if (char === '"') {
        if (insideQuotes && nextChar === '"') {
          currentField += '"';
          i += 2;
          continue;
        } else {
          insideQuotes = !insideQuotes;
          i++;
          continue;
        }
      }

      if (char === ',' && !insideQuotes) {
        currentRow.push(currentField.trim());
        currentField = "";
        i++;
        continue;
      }

      if ((char === '\r' || char === '\n') && !insideQuotes) {
        if (char === '\r' && nextChar === '\n') {
          i++;
        }
        currentRow.push(currentField.trim());
        if (currentRow.some((f) => f.length > 0)) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentField = "";
        i++;
        continue;
      }

      currentField += char;
      i++;
    }

    if (currentField.length > 0 || currentRow.length > 0) {
      currentRow.push(currentField.trim());
      if (currentRow.some((f) => f.length > 0)) {
        rows.push(currentRow);
      }
    }

    return rows;
  };

  const SAMPLE_9_COLUMN_CSV = `Question,Correct Answer,Reason,wrong answer,reason,wrong answer,reason,wrong answer,reason
"In forward flight, how does a semi-rigid main rotor system automatically compensate for dissymmetry of lift?","Through blade flapping: the advancing blade flaps up decreasing its angle of attack, while the retreating blade flaps down increasing its angle of attack.","Correct. Blade flapping changes relative wind velocity vectors. Upward flapping on the advancing blade decreases angle of attack, and downward flapping on the retreating blade increases angle of attack, equalizing lift across the rotor disc.","By increasing collective pitch on the retreating blade automatically through mechanical mixer linkages.","Incorrect. Collective pitch changes the blade angle of all rotor blades simultaneously, and does not compensate for forward speed differential.","By utilizing cyclic feathering inputs controlled strictly by the automatic flight control system (AFCS).","Incorrect. Blade flapping is an inherent aerodynamic response in teetering rotor heads, not dependent on AFCS.","Through horizontal hunting action controlled by the drag hinges on the advancing side.","Incorrect. Hunting action (lead/lag) compensates for Conservation of Angular Momentum (Coriolis Effect), not dissymmetry of lift."
"What is the primary function of the sprag clutch (freewheeling unit) positioned between the engine and rotor transmission in a helicopter?","To automatically disengage the engine from the rotor system during autorotation, preventing engine drag from slowing down the rotor.","Correct. The sprag clutch allows the rotor system to turn freely whenever rotor speed exceeds engine input shaft speed.","To disengage the tail rotor during high-speed cruise flight to save fuel.","Incorrect. Tail rotor drive must remain continuously coupled to counteract main rotor torque and provide yaw trim.","To act as a mechanical governor limiting rotor RPM to 110% Vne.","Incorrect. Rotor RPM is governed by electronic or mechanical fuel control, not the freewheeling clutch.","To synchronize main rotor phase angle with tail rotor rotation.","Incorrect. Main and tail rotors are geared through positive shaft drive ratios, not the clutch."
"Why does the Height-Velocity Diagram (Dead Man's Curve) mandate avoiding high-speed flight very close to the ground (the lower right shaded area)?","Because in the event of sudden engine failure, pilot reaction time is insufficient to flare before impacting terrain or ground obstacles.","Correct. High groundspeed with minimal height leaves zero margin for the pilot to recognize failure, raise nose to flare, and cushion landing.","Because ground effect tip vortices cause severe blade flapping and catastrophic mast bumping.","Incorrect. Mast bumping is caused by low-G pushover, not high-speed ground effect.","Because the tail rotor enters Vortex Ring State during high-speed low passes.","Incorrect. VRS requires low forward airspeed below 30 knots with descent, not high forward airspeed.","Because induced flow decreases to zero, resulting in retreating blade stall.","Incorrect. Retreating blade stall occurs at high gross weight and high density altitude, not purely from low height."`;

  // Parse 9-Column CSV
  const parseCSVQuestions = (csv: string, targetSubject: SubjectCode = bulkTargetSubject) => {
    try {
      const rows = parseRFC4180CSV(csv);
      if (rows.length === 0) {
        setBulkError("CSV is empty. Please provide CSV content containing the 9 required columns.");
        setBulkParsedQuestions([]);
        return;
      }

      // Detect header row (row 0 contains 'question' or 'correct' or 'wrong')
      let startIndex = 0;
      const firstRow = rows[0];
      const isHeader =
        firstRow.some((c) => c.toLowerCase().includes("question")) ||
        firstRow.some((c) => c.toLowerCase().includes("correct")) ||
        firstRow.some((c) => c.toLowerCase().includes("wrong"));

      if (isHeader) {
        startIndex = 1;
      }

      if (rows.length <= startIndex) {
        setBulkError("CSV contains a header line but no data rows. Please add question data rows below the header.");
        setBulkParsedQuestions([]);
        return;
      }

      const questionsParsed: Question[] = [];
      const errorRows: string[] = [];
      const seenBatchNorms = new Set<string>();
      let duplicateRowsCount = 0;
      const subjectObj = allSubjects.find((s) => s.code === targetSubject) || SUBJECTS[0];

      for (let i = startIndex; i < rows.length; i++) {
        const row = rows[i];
        if (row.length < 9) {
          errorRows.push(`Row ${i + 1}: Found only ${row.length} columns (expected 9: Question, Correct Answer, Reason, wrong answer, reason, wrong answer, reason, wrong answer, reason).`);
          continue;
        }

        const qText = row[0]?.trim();
        const correctText = row[1]?.trim();
        const correctReason = row[2]?.trim();
        const wrong1Text = row[3]?.trim();
        const wrong1Reason = row[4]?.trim();
        const wrong2Text = row[5]?.trim();
        const wrong2Reason = row[6]?.trim();
        const wrong3Text = row[7]?.trim();
        const wrong3Reason = row[8]?.trim();

        if (!qText || !correctText || !wrong1Text) {
          errorRows.push(`Row ${i + 1}: Missing Question text or required answer choices.`);
          continue;
        }

        const normText = QuestionBankManager.normalizeQuestionText(qText);
        const existingDup = QuestionBankManager.findDuplicate({ question_text: qText });
        if (!normText || existingDup || seenBatchNorms.has(normText)) {
          duplicateRowsCount++;
          continue;
        }
        seenBatchNorms.add(normText);

        // 1 correct option + 3 distractors with their respective rationales
        const rawOptions = [
          {
            text: correctText,
            is_correct: true,
            explanation: correctReason || "Correct helicopter flight principle according to SACAA/FAA flight manual.",
          },
          {
            text: wrong1Text,
            is_correct: false,
            explanation: wrong1Reason || "Incorrect distractor.",
          },
          {
            text: wrong2Text || "None of the above",
            is_correct: false,
            explanation: wrong2Reason || "Incorrect distractor.",
          },
          {
            text: wrong3Text || "All of the above",
            is_correct: false,
            explanation: wrong3Reason || "Incorrect distractor.",
          },
        ];

        // Shuffle option positions across A, B, C, D so the correct answer is randomly distributed
        const shuffled = [...rawOptions].sort(() => Math.random() - 0.5);
        const letters: ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];
        const optionsList: QuestionOption[] = shuffled.map((opt, idx) => ({
          option_id: letters[idx],
          text: opt.text,
          is_correct: opt.is_correct,
          explanation: opt.explanation,
        }));

        const cleanSubjectCode = targetSubject;
        const qId = `${cleanSubjectCode.replace('_', '')}-CSV-${Date.now().toString().slice(-4)}-${i}`;

        questionsParsed.push({
          question_id: qId,
          subject_code: cleanSubjectCode,
          subject_name: subjectObj.name,
          sub_topic_id: subjectObj.subTopics[0]?.id || "CSV_IMPORT",
          sub_topic_name: subjectObj.subTopics[0]?.name || "CSV Ingested Rotary Syllabus",
          difficulty_level: "EXAM_STANDARD",
          question_text: qText,
          options: optionsList,
          syllabus_reference: "SACAA PPL(H) Ground School Question Bank / FAA-H-8083-21B",
          status: "APPROVED",
        });
      }

      if (questionsParsed.length > 0) {
        setBulkParsedQuestions(questionsParsed);
        const warnings: string[] = [];
        if (duplicateRowsCount > 0) {
          warnings.push(`Blocked ${duplicateRowsCount} duplicate question(s) already in Practice/Mock bank or repeated in CSV.`);
        }
        if (errorRows.length > 0) {
          warnings.push(`Skipped ${errorRows.length} invalid row(s): ${errorRows.slice(0, 2).join("; ")}`);
        }
        setBulkError(warnings.length > 0 ? `Parsed ${questionsParsed.length} unique question(s). ${warnings.join(" ")}` : null);
      } else if (duplicateRowsCount > 0) {
        setBulkError(`Upload blocked: All ${duplicateRowsCount} row(s) are duplicate questions already present in the Question Bank (Practice or Timed Mock mode).`);
        setBulkParsedQuestions([]);
      } else {
        setBulkError(`No valid questions parsed. Column requirement: Question, Correct Answer, Reason, wrong answer, reason, wrong answer, reason, wrong answer, reason. ${errorRows.join(" | ")}`);
        setBulkParsedQuestions([]);
      }
    } catch (err: any) {
      setBulkError(`CSV Parse Error: ${err.message}`);
      setBulkParsedQuestions([]);
    }
  };

  // Change bulk subject
  const handleBulkSubjectChange = (newSubject: SubjectCode) => {
    setBulkTargetSubject(newSubject);
    const subObj = allSubjects.find((s) => s.code === newSubject) || SUBJECTS[0];
    if (bulkParsedQuestions.length > 0) {
      setBulkParsedQuestions((prev) =>
        prev.map((q) => ({
          ...q,
          subject_code: newSubject,
          subject_name: subObj.name,
          sub_topic_id: subObj.subTopics[0]?.id || "CSV_IMPORT",
          sub_topic_name: subObj.subTopics[0]?.name || "CSV Ingested Rotary Syllabus",
        }))
      );
    }
  };

  // Download CSV template
  const handleDownloadCSVTemplate = () => {
    const blob = new Blob([SAMPLE_9_COLUMN_CSV], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "sacaa_pplh_9column_question_template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Copy CSV sample to clipboard
  const handleCopyTemplate = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(SAMPLE_9_COLUMN_CSV);
      setHasCopiedTemplate(true);
      setTimeout(() => setHasCopiedTemplate(false), 3000);
    }
  };

  // Quick-Load Bulk Sample
  const handleQuickLoadBulkSample = () => {
    setBulkFileName("sacaa_9column_helicopter_sample.csv");
    setBulkFileText(SAMPLE_9_COLUMN_CSV);
    setBulkPastedText(SAMPLE_9_COLUMN_CSV);
    parseCSVQuestions(SAMPLE_9_COLUMN_CSV, bulkTargetSubject);
  };

  // Parse Pasted CSV Text
  const handleParsePastedCSV = () => {
    if (!bulkPastedText.trim()) {
      setBulkError("Please paste CSV text into the box before parsing.");
      return;
    }
    setBulkFileName("direct_pasted_input.csv");
    setBulkFileText(bulkPastedText);
    parseCSVQuestions(bulkPastedText, bulkTargetSubject);
  };

  // Commit Bulk Import
  const handleCommitBulkImport = async () => {
    if (bulkParsedQuestions.length === 0) return;
    const result = await QuestionBankManager.addQuestionsAsync(bulkParsedQuestions);
    if (result.error) {
      setBulkError(result.error);
      return;
    }
    if (result.addedCount === 0) {
      setBulkError(
        `Upload blocked: All ${result.skippedDuplicates.length} question(s) are duplicates already present in the Question Bank (Practice or Timed Mock mode).`
      );
      return;
    }
    const skippedNote =
      result.skippedDuplicates.length > 0
        ? ` (${result.skippedDuplicates.length} duplicate(s) blocked)`
        : "";
    setBannerMessage(`Permanently saved ${result.addedCount} unique new question(s) to the system Question Bank${skippedNote}!`);
    setBulkParsedQuestions([]);
    setBulkFileText("");
    setBulkFileName("");
    setIsModalOpen(false);
    setTimeout(() => setBannerMessage(null), 5000);
  };

  // Open Deactivate Modal
  const handleOpenDeactivateModal = (q: Question) => {
    setQuestionToDeactivate(q);
    setDeactivationReason("");
    setIsDeactivateModalOpen(true);
  };

  // Confirm Deactivation with Reason & User Logging
  const handleConfirmDeactivation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionToDeactivate) return;
    if (!deactivationReason.trim()) {
      alert("Please provide a reason for deactivating this question.");
      return;
    }

    const updated = QuestionBankManager.deactivateQuestion(
      questionToDeactivate.question_id,
      deactivationReason.trim(),
      deactivatedBy,
      deactivatedById
    );

    FlaggedQuestionManager.markFlagAsDeactivated(
      questionToDeactivate.question_id,
      deactivationReason.trim(),
      deactivatedBy
    );

    if (updated) {
      setBannerMessage(`Question ${questionToDeactivate.question_id} has been deactivated and removed from active exams.`);
      if (activeQuestion?.question_id === questionToDeactivate.question_id) {
        setActiveQuestion(updated);
      }
    }
    setIsDeactivateModalOpen(false);
    setQuestionToDeactivate(null);
    setTimeout(() => setBannerMessage(null), 5000);
  };

  // Reactivate Question
  const handleReactivate = (questionId: string) => {
    if (!confirm(`Are you sure you want to reactivate question ${questionId}? It will be restored to the active examination pool.`)) return;
    const updated = QuestionBankManager.reactivateQuestion(questionId, "APPROVED");
    if (updated) {
      setBannerMessage(`Question ${questionId} reactivated and restored to exam pool.`);
      if (activeQuestion?.question_id === questionId) {
        setActiveQuestion(updated);
      }
    }
    setTimeout(() => setBannerMessage(null), 4000);
  };

  // Permanent Delete Question
  const handlePermanentDelete = (questionId: string) => {
    if (!confirm(`Are you sure you want to permanently purge question ${questionId}? This will completely remove it from the system.`)) return;
    QuestionBankManager.deleteQuestion(questionId);
    setBannerMessage(`Question ${questionId} permanently purged.`);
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
            <span>RAG Drafter</span>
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
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-4 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          {/* Search */}
          <div className="relative min-w-[240px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by ID, keyword, or topic..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-xs focus:outline-none focus:border-cyan-500"
            />
          </div>

          {/* Subject Filter */}
          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value as SubjectCode | "ALL")}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-950 focus:outline-none"
          >
            <option value="ALL">All Subjects</option>
            <optgroup label="8 Mandatory SACAA PPL(H) Subjects">
              {SUBJECTS.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.code} - {s.shortName}{s.isComingSoon ? " (Coming Soon)" : ""}
                </option>
              ))}
            </optgroup>
            {optionalSubjects.length > 0 && (
              <optgroup label="Optional / Additional Subjects (Practice Only)">
                {optionalSubjects.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.code} - {s.shortName} [Optional]
                  </option>
                ))}
              </optgroup>
            )}
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-950 focus:outline-none font-semibold cursor-pointer"
          >
            <option value="ALL">All Statuses ({questions.length})</option>
            <option value="FLAGGED">🚩 Pending Flagged Review ({pendingFlags.length})</option>
            <option value="FLAGGED_RESOLVED">✅ Past Flagged (Resolved) ({resolvedFlags.length})</option>
            <option value="FLAGGED_ALL">📋 All Flag History ({allFlags.length})</option>
            <option value="APPROVED">Approved ({questions.filter((q) => q.status === "APPROVED").length})</option>
            <option value="DRAFT">Draft ({questions.filter((q) => q.status === "DRAFT").length})</option>
            <option value="DEACTIVATED">Deactivated / Removed ({questions.filter((q) => q.status === "DEACTIVATED").length})</option>
          </select>

          {/* Difficulty Tier Filter */}
          <select
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value as any)}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-950 focus:outline-none font-semibold cursor-pointer"
          >
            <option value="ALL">All Difficulty Levels</option>
            <option value="STANDARD">
              Standard ({questions.filter((q) => q.difficulty_level === "STANDARD").length})
            </option>
            <option value="EXAM_STANDARD">
              Exam Standard ({questions.filter((q) => (q.difficulty_level || "EXAM_STANDARD") === "EXAM_STANDARD").length})
            </option>
            <option value="ADVANCED">
              SACAA Level / Advanced — Mock Pool ({questions.filter((q) => q.difficulty_level === "ADVANCED").length})
            </option>
          </select>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleExportBankJSON}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold"
            title="Download questions as JSON"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>

          <button
            onClick={handleResetToFactory}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40"
            title="Reset to factory 22 questions"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <div className="text-xs font-mono text-slate-500 dark:text-slate-400 font-semibold">
            Showing {filtered.length} of {questions.length} Questions
          </div>
        </div>
      </div>

      {/* Two Column Layout: Questions List and Detail Inspector */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Questions Table */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 shadow-card overflow-hidden">
          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[720px] overflow-y-auto">
            {filtered.map((q) => {
              const isSelected = activeQuestion?.question_id === q.question_id;
              const isCustom = !INITIAL_QUESTIONS.some((base) => base.question_id === q.question_id);

              return (
                <div
                  key={q.question_id}
                  onClick={() => setActiveQuestion(q)}
                  className={`p-4 transition-all cursor-pointer ${
                    isSelected ? "bg-cyan-50/60 dark:bg-cyan-950/40 border-l-4 border-cyan-500" : "hover:bg-slate-50/80 dark:hover:bg-slate-800/60"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-[10px] font-bold px-1.5 py-0.2 rounded bg-indigo-900 text-cyan-400">
                        {q.question_id}
                      </span>
                      <span
                        className={`font-mono text-[9px] font-bold px-1.5 py-0.5 rounded uppercase ${
                          q.difficulty_level === "ADVANCED"
                            ? "bg-violet-100 dark:bg-violet-950/70 text-violet-800 dark:text-violet-300"
                            : q.difficulty_level === "STANDARD"
                            ? "bg-sky-100 dark:bg-sky-950/70 text-sky-800 dark:text-sky-300"
                            : "bg-indigo-100 dark:bg-indigo-950/70 text-indigo-800 dark:text-indigo-300"
                        }`}
                      >
                        {q.difficulty_level === "ADVANCED"
                          ? "ADVANCED • MOCK"
                          : q.difficulty_level === "STANDARD"
                          ? "STANDARD"
                          : "EXAM STANDARD"}
                      </span>
                      {isCustom && (
                        <span className="font-mono text-[9px] font-bold px-1.5 py-0.2 rounded bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300">
                          MANUALLY ADDED
                        </span>
                      )}
                      <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                        {q.subject_code}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {FlaggedQuestionManager.isQuestionFlagged(q.question_id) ? (
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-amber-500 text-indigo-950 flex items-center gap-1 shadow-xs animate-pulse">
                          <Bookmark className="w-3 h-3 fill-indigo-950" />
                          <span>FLAGGED FOR REVIEW</span>
                        </span>
                      ) : FlaggedQuestionManager.getFlagsForQuestion(q.question_id).some(f => f.status === "RESOLVED") ? (
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 flex items-center gap-1 shadow-xs">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                          <span>FLAG RESOLVED</span>
                        </span>
                      ) : null}
                      <span
                        className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                          q.status === "APPROVED"
                            ? "bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300"
                            : q.status === "DEACTIVATED"
                            ? "bg-rose-100 dark:bg-rose-950/80 text-rose-800 dark:text-rose-300"
                            : "bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300"
                        }`}
                      >
                        {q.status === "DEACTIVATED" ? "DEACTIVATED" : q.status}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 line-clamp-2 leading-relaxed">
                    {q.question_text}
                  </p>

                  {FlaggedQuestionManager.isQuestionFlagged(q.question_id) && (
                    <div className="mt-1.5 text-[11px] text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 p-2 rounded-lg border border-amber-200 dark:border-amber-800/60 flex items-start gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                      <div className="line-clamp-2">
                        <span className="font-bold text-amber-950 dark:text-amber-100">Student Flag Reason: </span>
                        <span className="italic">&ldquo;{FlaggedQuestionManager.getFlagForQuestion(q.question_id)?.reason || "Student requested review"}&rdquo;</span>
                      </div>
                    </div>
                  )}

                  {q.status === "DEACTIVATED" && q.deactivation_reason && (
                    <div className="mt-1.5 text-[10px] text-rose-700 dark:text-rose-300 bg-rose-50/70 dark:bg-rose-950/30 px-2 py-1 rounded border border-rose-200/60 dark:border-rose-900/40 truncate flex items-center gap-1">
                      <Ban className="w-3 h-3 flex-shrink-0 text-rose-600 dark:text-rose-400" />
                      <span className="font-semibold text-rose-900 dark:text-rose-200">{q.deactivated_by || "Admin"}:</span>
                      <span className="truncate">{q.deactivation_reason}</span>
                    </div>
                  )}

                  <div className="mt-2 flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
                    <span className="truncate max-w-[280px]">{q.sub_topic_name}</span>
                    <span className="font-mono text-cyan-700 dark:text-cyan-400 font-semibold">{q.options.length} options</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Question Detail Inspector */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 shadow-card p-6">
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
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-cyan-700 hover:bg-cyan-50 dark:hover:bg-slate-800 transition-colors"
                    title="Edit Question"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>

                  {activeQuestion.status === "DRAFT" && (
                    <button
                      onClick={() => handleApprove(activeQuestion.question_id)}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1 shadow-xs"
                      title="Approve Question for Exam Standard"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </button>
                  )}

                  {activeQuestion.status === "DEACTIVATED" ? (
                    <button
                      onClick={() => handleReactivate(activeQuestion.question_id)}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1 shadow-xs transition-colors"
                      title="Reactivate Question & Return to Exam Pool"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reactivate</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => handleOpenDeactivateModal(activeQuestion)}
                      className="px-2.5 py-1 rounded-lg border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/50 font-bold text-xs flex items-center gap-1 transition-colors"
                      title="Deactivate and Remove Question (Logs user & reason)"
                    >
                      <Ban className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  )}

                  <button
                    onClick={() => handlePermanentDelete(activeQuestion.question_id)}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                    title="Permanently Purge Question from Database"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Student Question Review Flags & Historical Audit Trail (Pending + Past Resolved) */}
              {FlaggedQuestionManager.hasAnyFlags(activeQuestion.question_id) && (() => {
                const questionFlags = FlaggedQuestionManager.getFlagsForQuestion(activeQuestion.question_id);
                return (
                  <div className="space-y-3">
                    {questionFlags.map((flag) => {
                      const isPending = flag.status === "PENDING";
                      return (
                        <div
                          key={flag.id}
                          className={`p-4 rounded-xl border text-xs space-y-2.5 animate-fadeIn ${
                            isPending
                              ? "border-amber-300 dark:border-amber-800 bg-amber-50/90 dark:bg-amber-950/40"
                              : "border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className={`flex items-center gap-2 font-bold ${isPending ? "text-amber-900 dark:text-amber-200" : "text-emerald-900 dark:text-emerald-200"}`}>
                              {isPending ? (
                                <>
                                  <Bookmark className="w-4 h-4 text-amber-600 dark:text-amber-400 fill-amber-600 flex-shrink-0" />
                                  <span>Pending Flagged Review</span>
                                </>
                              ) : (
                                <>
                                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                                  <span>Past Flagged Question (Resolved Audit Record)</span>
                                </>
                              )}
                            </div>
                            <span className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded border ${
                              isPending
                                ? "bg-amber-200 dark:bg-amber-900/80 text-amber-900 dark:text-amber-200 border-amber-300"
                                : "bg-emerald-200 dark:bg-emerald-900/80 text-emerald-900 dark:text-emerald-200 border-emerald-300"
                            }`}>
                              {isPending ? "PENDING REVIEW" : "RESOLVED"}
                            </span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                            <div>
                              <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block mb-0.5">
                                Flagged By Student
                              </span>
                              <div className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                                <span>{flag.flagged_by_name || "Enrolled Student"}</span>
                                {flag.flagged_by_email && (
                                  <span className="text-[10px] text-slate-500 font-mono">({flag.flagged_by_email})</span>
                                )}
                              </div>
                              <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                                Flagged: {formatDateTime(flag.flagged_at)}
                              </div>
                            </div>

                            <div>
                              <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block mb-0.5">
                                {isPending ? "Exam Mode Trigger" : "Resolved By Admin / CFI"}
                              </span>
                              {isPending ? (
                                <span className="font-mono text-xs font-bold text-amber-900 dark:text-amber-200">
                                  {flag.exam_mode === "MOCK" ? "SACAA Timed Mock" : flag.exam_mode === "PRACTICE" ? "Practice Mode Engine" : "Weak Area Drill"}
                                </span>
                              ) : (
                                <div>
                                  <div className="font-semibold text-emerald-950 dark:text-emerald-100">
                                    {flag.resolved_by || "Platform Administrator"}
                                  </div>
                                  <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                                    Resolved: {formatDateTime(flag.resolved_at)}
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Mandatory Student Reason Box */}
                          <div className="p-3 rounded-xl bg-amber-500/10 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 space-y-1.5">
                            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900 dark:text-amber-200">
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 flex-shrink-0" />
                              <span>Reason for Flagging (Submitted by Student):</span>
                            </div>
                            <p className="text-xs text-amber-950 dark:text-amber-100 font-medium leading-relaxed italic bg-white/70 dark:bg-slate-900/70 p-2.5 rounded-lg border border-amber-200/60 dark:border-amber-900/40">
                              &ldquo;{flag.reason || flag.flag_reason || "No explicit reason specified."}&rdquo;
                            </p>
                          </div>

                          {!isPending && flag.resolution_note && (
                            <div className="pt-2 border-t border-emerald-200 dark:border-emerald-900/40 text-[11px] text-slate-700 dark:text-slate-300">
                              <span className="font-bold text-emerald-800 dark:text-emerald-300">Resolution Audit Note: </span>
                              <span>{flag.resolution_note}</span>
                            </div>
                          )}

                          {isPending && (
                            <div className="pt-2 border-t border-amber-200 dark:border-amber-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                              <span className="text-[11px] text-amber-800 dark:text-amber-300">
                                Syllabus Ref: <strong>{activeQuestion.syllabus_reference}</strong>
                              </span>
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => {
                                    FlaggedQuestionManager.resolveFlag(flag.id, deactivatedBy || "Operations Admin", "Reviewed and verified against official SACAA syllabi standards.");
                                    setBannerMessage(`Flag for question ${activeQuestion.question_id} has been marked as resolved.`);
                                    setTimeout(() => setBannerMessage(null), 4000);
                                  }}
                                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1 shadow-xs cursor-pointer"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Resolve Flag</span>
                                </button>
                                <button
                                  onClick={() => handleOpenDeactivateModal(activeQuestion)}
                                  className="px-3 py-1.5 rounded-lg border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/50 font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                                >
                                  <Ban className="w-3.5 h-3.5" />
                                  <span>Deactivate Question</span>
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })()}

              {/* Deactivated Audit Details Card */}
              {activeQuestion.status === "DEACTIVATED" && (
                <div className="p-4 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50/90 dark:bg-rose-950/40 text-xs space-y-2.5 animate-fadeIn">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-bold text-rose-900 dark:text-rose-200">
                      <Ban className="w-4 h-4 text-rose-600 dark:text-rose-400 flex-shrink-0" />
                      <span>Question Deactivated & Removed from Engines</span>
                    </div>
                    <span className="text-[10px] font-mono text-rose-700 dark:text-rose-400 font-semibold">
                      {formatDateTime(activeQuestion.deactivated_at)}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-rose-200 dark:border-rose-900/60">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-rose-700 dark:text-rose-400 block mb-0.5">
                        Deactivated By
                      </span>
                      <div className="font-semibold text-rose-950 dark:text-rose-100 flex items-center gap-1.5">
                        <div className="w-5 h-5 rounded-full bg-rose-200 dark:bg-rose-900 text-rose-800 dark:text-rose-300 flex items-center justify-center font-bold text-[10px]">
                          {activeQuestion.deactivated_by ? activeQuestion.deactivated_by.slice(0, 2).toUpperCase() : "AD"}
                        </div>
                        <span className="truncate">{activeQuestion.deactivated_by || "Administrator"}</span>
                      </div>
                    </div>

                    <div>
                      <span className="text-[10px] uppercase font-bold text-rose-700 dark:text-rose-400 block mb-0.5">
                        Logged Reason
                      </span>
                      <p className="font-medium text-rose-950 dark:text-rose-100 leading-snug">
                        {activeQuestion.deactivation_reason || "No reason logged."}
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 flex items-center justify-between border-t border-rose-200 dark:border-rose-900/40">
                    <span className="text-[11px] text-rose-700 dark:text-rose-400">
                      Excluded from PPL(H) student examinations
                    </span>
                    <button
                      onClick={() => handleReactivate(activeQuestion.question_id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reactivate Question</span>
                    </button>
                  </div>
                </div>
              )}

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
                          ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-950 dark:text-emerald-300 font-medium"
                          : "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className={`font-mono font-bold text-[10px] px-1.5 py-0.2 rounded ${
                            opt.is_correct ? "bg-emerald-600 text-white" : "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200"
                          }`}
                        >
                          {opt.option_id}
                        </span>
                        <span className="font-bold">
                          {opt.is_correct ? "Correct Answer" : "Distractor"}
                        </span>
                      </div>
                      <p className="mb-1">{opt.text}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 italic">{opt.explanation}</p>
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
        <ModalPortal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} maxWidth="max-w-3xl">
          <div className="relative flex flex-col">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-cyan-100 dark:bg-cyan-950 text-cyan-900 dark:text-cyan-300 uppercase">
                    Admin Question Authoring
                  </span>
                  <span className="text-xs text-slate-400">•</span>
                  <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">PPL(H) Isolated Schema</span>
                </div>
                <h3 className="text-lg font-black text-indigo-950 dark:text-white">
                  {modalMode === "CREATE"
                    ? "Add New Helicopter Exam Question"
                    : modalMode === "EDIT"
                    ? `Edit Question ${formQuestionId}`
                    : "Bulk Upload Questions (JSON / CSV)"}
                </h3>
              </div>

              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Tabs if in Create/Bulk */}
            {modalMode !== "EDIT" && (
              <div className="flex border-b border-slate-200 dark:border-slate-800 px-5 pt-2 gap-4 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setModalMode("CREATE")}
                  className={`pb-2.5 border-b-2 transition-all ${
                    modalMode === "CREATE"
                      ? "border-cyan-500 text-indigo-950 dark:text-cyan-400"
                      : "border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                  }`}
                >
                  Single Question Authoring Form
                </button>
                <button
                  type="button"
                  onClick={() => setModalMode("BULK")}
                  className={`pb-2.5 border-b-2 transition-all ${
                    modalMode === "BULK"
                      ? "border-cyan-500 text-indigo-950 dark:text-cyan-400"
                      : "border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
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
                  {/* Format Specification Banner */}
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white border border-indigo-800/40 shadow-sm space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="p-1.5 rounded-lg bg-cyan-500/20 text-cyan-400">
                          <FileSpreadsheet className="w-4 h-4" />
                        </span>
                        <div>
                          <h4 className="text-xs font-bold text-white tracking-wide">
                            Standardized 9-Column CSV Schema
                          </h4>
                          <p className="text-[11px] text-slate-300">
                            Upload rotary theory questions conforming to the official question bank structure.
                          </p>
                        </div>
                      </div>
                      <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-400 text-indigo-950">
                        RFC 4180
                      </span>
                    </div>

                    {/* 9 Columns Horizontal Layout */}
                    <div>
                      <div className="text-[10px] font-mono text-cyan-300 font-bold uppercase tracking-wider mb-1.5">
                        Required Column Order:
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { col: "1. Question", role: "Scenario/Text", bg: "bg-indigo-800/80 text-cyan-200 border-indigo-700" },
                          { col: "2. Correct Answer", role: "Key Answer", bg: "bg-emerald-950/80 text-emerald-300 border-emerald-700" },
                          { col: "3. Reason", role: "Proof / Rationale", bg: "bg-emerald-950/80 text-emerald-300 border-emerald-700" },
                          { col: "4. wrong answer", role: "Distractor 1", bg: "bg-slate-800 text-slate-300 border-slate-700" },
                          { col: "5. reason", role: "Why 1 is wrong", bg: "bg-slate-800 text-slate-300 border-slate-700" },
                          { col: "6. wrong answer", role: "Distractor 2", bg: "bg-slate-800 text-slate-300 border-slate-700" },
                          { col: "7. reason", role: "Why 2 is wrong", bg: "bg-slate-800 text-slate-300 border-slate-700" },
                          { col: "8. wrong answer", role: "Distractor 3", bg: "bg-slate-800 text-slate-300 border-slate-700" },
                          { col: "9. reason", role: "Why 3 is wrong", bg: "bg-slate-800 text-slate-300 border-slate-700" },
                        ].map((c, i) => (
                          <div key={i} className={`px-2 py-1 rounded-md border text-[10px] font-medium flex items-center gap-1.5 ${c.bg}`}>
                            <span className="font-bold">{c.col}</span>
                            <span className="opacity-60 text-[9px]">({c.role})</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="text-[11px] text-slate-400 bg-white/5 p-2 rounded-xl flex items-center gap-2">
                      <Sparkles className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
                      <span>
                        <strong className="text-white">Randomized Answer Keys:</strong> During import, the correct answer and 3 distractors are automatically shuffled across Options A, B, C, and D with their matching reasons so correct options are never predictably Option A.
                      </span>
                    </div>
                  </div>

                  {/* Controls: Target Subject & Template Tools */}
                  <div className="grid md:grid-cols-12 gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                    <div className="md:col-span-5">
                      <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                        Target PPL(H) Subject
                      </label>
                      <select
                        value={bulkTargetSubject}
                        onChange={(e) => handleBulkSubjectChange(e.target.value as SubjectCode)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900 bg-white focus:outline-none focus:border-cyan-500"
                      >
                        {SUBJECTS.map((s) => (
                          <option key={s.code} value={s.code}>
                            {s.code} - {s.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="md:col-span-7 flex flex-wrap items-end gap-2">
                      <button
                        type="button"
                        onClick={handleDownloadCSVTemplate}
                        className="flex-1 min-w-[130px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-bold text-xs transition-colors shadow-xs"
                      >
                        <Download className="w-3.5 h-3.5 text-cyan-600" />
                        <span>Download Template</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleCopyTemplate}
                        className="flex-1 min-w-[130px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-bold text-xs transition-colors shadow-xs"
                      >
                        {hasCopiedTemplate ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span className="text-emerald-700">Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-slate-500" />
                            <span>Copy CSV Sample</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={handleQuickLoadBulkSample}
                        className="flex-1 min-w-[140px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-cyan-100 hover:bg-cyan-200 text-cyan-900 font-bold text-xs transition-colors"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5 text-cyan-700" />
                        <span>Quick-Load Sample</span>
                      </button>
                    </div>
                  </div>

                  {/* Input Method Switcher */}
                  <div className="space-y-3">
                    <div className="flex border-b border-slate-200 gap-4 text-xs font-bold">
                      <button
                        type="button"
                        onClick={() => setBulkInputMethod("FILE")}
                        className={`pb-2 border-b-2 transition-colors ${
                          bulkInputMethod === "FILE"
                            ? "border-cyan-500 text-indigo-950 font-bold"
                            : "border-transparent text-slate-400 hover:text-slate-600 font-medium"
                        }`}
                      >
                        Upload CSV / JSON File
                      </button>
                      <button
                        type="button"
                        onClick={() => setBulkInputMethod("PASTE")}
                        className={`pb-2 border-b-2 transition-colors ${
                          bulkInputMethod === "PASTE"
                            ? "border-cyan-500 text-indigo-950 font-bold"
                            : "border-transparent text-slate-400 hover:text-slate-600 font-medium"
                        }`}
                      >
                        Paste CSV Text Directly
                      </button>
                    </div>

                    {bulkInputMethod === "FILE" ? (
                      <div
                        onClick={() => fileInputRef.current?.click()}
                        className="border-2 border-dashed border-slate-300 hover:border-cyan-500 rounded-2xl p-6 text-center cursor-pointer bg-slate-50 hover:bg-cyan-50/30 transition-all"
                      >
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept=".csv,.txt,.json"
                          onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                              handleBulkFileChange(e.target.files[0]);
                            }
                          }}
                          className="hidden"
                        />
                        <FileUp className="w-8 h-8 text-cyan-600 mx-auto mb-2" />
                        <div className="text-xs font-bold text-slate-800">
                          Click to browse or drop Question CSV or JSON file here
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Requires 9-column CSV: Question, Correct Answer, Reason, wrong answer, reason, wrong answer, reason, wrong answer, reason
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <textarea
                          rows={5}
                          value={bulkPastedText}
                          onChange={(e) => setBulkPastedText(e.target.value)}
                          placeholder="Paste CSV rows here (including header):&#10;Question,Correct Answer,Reason,wrong answer,reason,wrong answer,reason,wrong answer,reason&#10;&quot;In forward flight, how does...&quot;,&quot;Through blade flapping...&quot;,&quot;Correct reason...&quot;,&quot;Wrong answer 1&quot;,&quot;Distractor reason 1&quot;,&quot;Wrong answer 2&quot;,&quot;Distractor reason 2&quot;,&quot;Wrong answer 3&quot;,&quot;Distractor reason 3&quot;"
                          className="w-full p-3 font-mono text-[11px] rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:outline-none focus:border-cyan-500 leading-relaxed text-slate-800"
                        />
                        <button
                          type="button"
                          onClick={handleParsePastedCSV}
                          className="px-4 py-2 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-cyan-400 font-bold text-xs transition-colors flex items-center gap-2 shadow-xs"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Parse & Validate Pasted CSV</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {bulkError && (
                    <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-semibold flex items-start gap-2.5">
                      <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                      <div className="leading-relaxed">
                        <span className="font-bold block mb-0.5">CSV Validation Error:</span>
                        <span>{bulkError}</span>
                      </div>
                    </div>
                  )}

                  {/* Parsed Preview */}
                  {bulkParsedQuestions.length > 0 && (
                    <div className="space-y-3 pt-2">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-900 bg-slate-100 p-2.5 rounded-xl border border-slate-200">
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                          <span>Ready to Import: {bulkParsedQuestions.length} Questions</span>
                          <span className="text-slate-400">•</span>
                          <span className="font-mono text-[11px] text-indigo-900 font-bold">
                            Subject: {bulkTargetSubject}
                          </span>
                        </div>
                        <span className="font-mono text-emerald-700 text-[11px] bg-white px-2 py-0.5 rounded border border-emerald-200">
                          {bulkFileName || "Parsed CSV"}
                        </span>
                      </div>

                      <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                        {bulkParsedQuestions.map((q, idx) => {
                          const correctOpt = q.options.find((o) => o.is_correct);

                          return (
                            <div key={idx} className="p-3.5 rounded-xl border border-slate-200 bg-white text-xs shadow-xs space-y-2">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-mono font-bold text-[10px] px-2 py-0.5 rounded bg-indigo-900 text-cyan-400">
                                    Q{idx + 1} • {q.question_id}
                                  </span>
                                  <span className="font-mono text-[10px] text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                                    {q.subject_code}
                                  </span>
                                </div>
                                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                                  Key: Option {correctOpt?.option_id}
                                </span>
                              </div>

                              <p className="font-bold text-slate-900 leading-snug">{q.question_text}</p>

                              {/* Options List */}
                              <div className="grid sm:grid-cols-2 gap-2 pt-1">
                                {q.options.map((opt) => (
                                  <div
                                    key={opt.option_id}
                                    className={`p-2 rounded-lg border text-[11px] ${
                                      opt.is_correct
                                        ? "bg-emerald-50 border-emerald-300 text-emerald-950 font-medium"
                                        : "bg-slate-50 border-slate-200 text-slate-700"
                                    }`}
                                  >
                                    <div className="flex items-center gap-1.5 mb-0.5">
                                      <span
                                        className={`font-mono font-bold text-[10px] px-1.5 py-0.2 rounded ${
                                          opt.is_correct ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-700"
                                        }`}
                                      >
                                        Option {opt.option_id}
                                      </span>
                                      <span className="text-[10px] font-bold">
                                        {opt.is_correct ? "Correct Answer" : "Distractor"}
                                      </span>
                                    </div>
                                    <p className="line-clamp-2">{opt.text}</p>
                                    <p className="text-[10px] text-slate-500 mt-1 italic line-clamp-2">
                                      Rationale: {opt.explanation}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={handleCommitBulkImport}
                        className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-colors"
                      >
                        <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
                        <span>Confirm & Ingest {bulkParsedQuestions.length} Questions into Question Bank</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                /* Single Question Authoring Form */
                <form id="question-form" onSubmit={handleSaveQuestion} className="space-y-5">
                  {/* Quick-fill Button for testing */}
                  {modalMode === "CREATE" && (
                    <div className="flex items-center justify-between p-3 rounded-xl bg-cyan-50 dark:bg-cyan-950/40 border border-cyan-200 dark:border-cyan-800 text-xs">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                        <span className="text-cyan-950 dark:text-cyan-200 font-medium">Want to test with a pre-filled helicopter question?</span>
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
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
                        Question ID
                      </label>
                      <input
                        type="text"
                        required
                        value={formQuestionId}
                        onChange={(e) => setFormQuestionId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-mono font-bold text-indigo-950 dark:text-cyan-400 bg-white dark:bg-slate-950 focus:outline-none focus:border-cyan-500"
                      />
                    </div>

                    <div className="sm:col-span-5">
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
                        PPL(H) Subject
                      </label>
                      <select
                        value={formSubject}
                        onChange={(e) => {
                          const code = e.target.value as SubjectCode;
                          setFormSubject(code);
                          const subObj = allSubjects.find((s) => s.code === code);
                          const subjectChapters = chaptersBySubject[code] || subObj?.subTopics || [];
                          if (subjectChapters.length > 0) {
                            setFormSubTopicId(subjectChapters[0].id);
                            setFormSubTopicName(subjectChapters[0].name);
                          }
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-950 focus:outline-none focus:border-cyan-500"
                      >
                        <optgroup label="8 Mandatory SACAA PPL(H) Subjects">
                          {SUBJECTS.map((s) => (
                            <option key={s.code} value={s.code}>
                              {s.code} - {s.name}{s.isComingSoon ? " (Coming Soon)" : ""}
                            </option>
                          ))}
                        </optgroup>
                        {optionalSubjects.length > 0 && (
                          <optgroup label="Optional / Additional Subjects (Practice Only)">
                            {optionalSubjects.map((s) => (
                              <option key={s.code} value={s.code}>
                                {s.code} - {s.name} [Optional]
                              </option>
                            ))}
                          </optgroup>
                        )}
                      </select>
                    </div>

                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
                        Status
                      </label>
                      <select
                        value={formStatus}
                        onChange={(e) => setFormStatus(e.target.value as any)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-950 focus:outline-none focus:border-cyan-500"
                      >
                        <option value="APPROVED">Approved</option>
                        <option value="DRAFT">Draft</option>
                      </select>
                    </div>
                  </div>

                  {/* Row 2: Sub-Topic & Difficulty */}
                  <div className="grid sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-8">
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
                        Sub-Topic / Textbook Chapter Classification ({currentSubjectChapters.length} Chapters)
                      </label>
                      <select
                        value={formSubTopicId}
                        onChange={(e) => {
                          const val = e.target.value;
                          setFormSubTopicId(val);
                          const matched = currentSubjectChapters.find((t) => t.id === val);
                          if (matched) setFormSubTopicName(matched.name);
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-950 focus:outline-none focus:border-cyan-500"
                      >
                        {currentSubjectChapters.map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-4">
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
                        Difficulty Level
                      </label>
                      <select
                        value={formDifficulty}
                        onChange={(e) => setFormDifficulty(e.target.value as any)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-950 focus:outline-none focus:border-cyan-500"
                      >
                        <option value="STANDARD">Standard (Practice Starting Level)</option>
                        <option value="EXAM_STANDARD">Exam Standard (Progressive Practice)</option>
                        <option value="ADVANCED">Advanced / SACAA Level (Practice + Mock Exams)</option>
                      </select>
                    </div>
                  </div>

                  {/* Question Text */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
                      Question Text (Rotary Theory)
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={formQuestionText}
                      onChange={(e) => setFormQuestionText(e.target.value)}
                      placeholder="e.g., In forward flight, how does a semi-rigid main rotor system automatically compensate for dissymmetry of lift?"
                      className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-950 focus:outline-none focus:border-cyan-500 leading-relaxed"
                    />
                  </div>

                  {/* Options (A, B, C, D) with Radio Button for Correct Answer */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                        Options & Rationales (Select the Correct Option with the Radio Button)
                      </label>
                      <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400 font-bold">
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
                                ? "border-emerald-400 dark:border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/40 ring-2 ring-emerald-500/20"
                                : "border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60"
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
                                  isCorrect ? "bg-emerald-600 text-white" : "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200"
                                }`}>
                                  Option {letter}
                                </span>
                                <span className={`text-xs font-bold ${isCorrect ? "text-emerald-900 dark:text-emerald-400" : "text-slate-600 dark:text-slate-400"}`}>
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
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-950 focus:outline-none focus:border-cyan-500"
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
                                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300 bg-white/90 dark:bg-slate-950/90 focus:outline-none focus:border-cyan-500"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Syllabus Reference */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
                      Syllabus Reference Citation
                    </label>
                    <input
                      type="text"
                      value={formSyllabusRef}
                      onChange={(e) => setFormSyllabusRef(e.target.value)}
                      placeholder="e.g., FAA-H-8083-21B Chapter 3 / SACAA PPL(H) Syllabus 2.1.4"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-mono text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-950 focus:outline-none focus:border-cyan-500"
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
        </ModalPortal>
      )}

      {/* Deactivate / Remove Question Reason Logging Modal */}
      {isDeactivateModalOpen && questionToDeactivate && (
        <ModalPortal isOpen={isDeactivateModalOpen} onClose={() => setIsDeactivateModalOpen(false)} maxWidth="max-w-lg">
          <div className="relative overflow-hidden">
            {/* Header */}
            <div className="p-5 border-b border-canvas-border dark:border-slate-800 flex items-center justify-between bg-rose-50/60 dark:bg-rose-950/30">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-100 dark:bg-rose-900/60 text-rose-700 dark:text-rose-300 flex items-center justify-center font-bold">
                  <Ban className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                    Deactivate & Remove Question
                  </h3>
                  <div className="text-[11px] font-mono text-rose-700 dark:text-rose-400 font-semibold">
                    {questionToDeactivate.question_id} • {questionToDeactivate.subject_name}
                  </div>
                </div>
              </div>
              <button
                onClick={() => setIsDeactivateModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmDeactivation} className="p-5 space-y-4">
              {/* Question preview snippet */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Question Text
                </span>
                <p className="text-slate-800 dark:text-slate-200 font-medium line-clamp-2">
                  {questionToDeactivate.question_text}
                </p>
              </div>

              {/* Administrator Selection */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">
                  Deactivated by Administrator (User Audit)
                </label>
                <select
                  value={deactivatedById}
                  onChange={(e) => {
                    const selId = e.target.value;
                    setDeactivatedById(selId);
                    const found = adminUsers.find((u) => u.id === selId);
                    if (found) setDeactivatedBy(found.name);
                  }}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-rose-500 font-medium"
                >
                  {adminUsers.length > 0 ? (
                    adminUsers.map((adm) => (
                      <option key={adm.id} value={adm.id}>
                        {adm.name} ({adm.email})
                      </option>
                    ))
                  ) : (
                    <option value="usr_admin_01">Rotorcraft Operations Admin (admin@rotorcraftacademy.com)</option>
                  )}
                </select>
              </div>

              {/* Quick Preset Buttons */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">
                  Select Reason Preset (or type custom rationale below)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {DEACTIVATION_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setDeactivationReason(preset)}
                      className={`text-[11px] px-2.5 py-1 rounded-lg border transition-all text-left ${
                        deactivationReason === preset
                          ? "bg-rose-100 dark:bg-rose-950 border-rose-400 text-rose-900 dark:text-rose-200 font-bold"
                          : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300"
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Detailed Reason Textarea */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">
                  Logged Reason for Deactivation <span className="text-rose-500">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  value={deactivationReason}
                  onChange={(e) => setDeactivationReason(e.target.value)}
                  placeholder="Explain why this question is being deactivated (e.g., changes to SACAA CAR Part 61.02 syllabus, or disputed answer key)..."
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-rose-500"
                />
              </div>

              {/* Impact Notice */}
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200 text-xs flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                <p className="text-[11px] leading-relaxed">
                  This question will be <strong>immediately removed from all student exam engines</strong> (Practice Mode, SACAA Timed Mocks, and Weak Area Drills). The deactivation reason and user identity will be permanently logged.
                </p>
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-end gap-3 pt-2 border-t border-canvas-border dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsDeactivateModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md transition-colors"
                >
                  <Ban className="w-3.5 h-3.5" />
                  <span>Confirm Deactivation</span>
                </button>
              </div>
            </form>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
