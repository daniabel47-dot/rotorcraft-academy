import { FlaggedQuestionRecord, Question, SubjectCode } from "@/types";
import { ProfileManager } from "@/lib/profileManager";

const FLAGGED_QUESTIONS_STORAGE_KEY = "rotorcraft_flagged_questions";

export const INITIAL_FLAGGED_QUESTIONS: FlaggedQuestionRecord[] = [
  {
    id: "flag_POFH-00103_demo",
    question_id: "POFH-00103",
    question_text: "Why do fully articulated rotor heads incorporate lead-lag (drag) hinges?",
    subject_code: "POF_H",
    sub_topic_name: "Coning Angle & Coriolis Effect",
    syllabus_reference: "FAA-H-8083-21B Chapter 3 / SACAA PPL(H) Syllabus 2.1.4",
    flagged_at: "2026-11-12T10:45:00Z",
    flagged_by_name: "Christiaan van der Merwe",
    flagged_by_id: "usr_student_01",
    flagged_by_email: "c.vandermerwe@gmail.com",
    exam_mode: "PRACTICE",
    status: "PENDING",
    is_read_by_admin: false,
  },
  {
    id: "flag_ATGH-00202_demo",
    question_id: "ATGH-00202",
    question_text: "What is the primary function of the freewheeling unit (sprag clutch) in a helicopter transmission?",
    subject_code: "ATG_H",
    sub_topic_name: "Flight Controls & Swashplate Assembly",
    syllabus_reference: "FAA-H-8083-21B Chapter 4 / Robinson R44 POH Section 7",
    flagged_at: "2026-11-11T14:20:00Z",
    flagged_by_name: "Henro van der Merwe",
    flagged_by_id: "usr_student_02",
    flagged_by_email: "henro.vdm@outlook.com",
    exam_mode: "MOCK",
    status: "PENDING",
    is_read_by_admin: false,
  },
];

export class FlaggedQuestionManager {
  public static getAllFlags(): FlaggedQuestionRecord[] {
    if (typeof window === "undefined") return INITIAL_FLAGGED_QUESTIONS;
    try {
      const raw = localStorage.getItem(FLAGGED_QUESTIONS_STORAGE_KEY);
      if (!raw) {
        localStorage.setItem(FLAGGED_QUESTIONS_STORAGE_KEY, JSON.stringify(INITIAL_FLAGGED_QUESTIONS));
        return INITIAL_FLAGGED_QUESTIONS;
      }
      return JSON.parse(raw);
    } catch {
      return INITIAL_FLAGGED_QUESTIONS;
    }
  }

  public static getPendingFlags(): FlaggedQuestionRecord[] {
    return this.getAllFlags().filter((f) => f.status === "PENDING");
  }

  public static getUnreadCount(): number {
    return this.getAllFlags().filter((f) => f.status === "PENDING" && !f.is_read_by_admin).length;
  }

  public static getFlagForQuestion(questionId: string): FlaggedQuestionRecord | undefined {
    return this.getAllFlags().find((f) => f.question_id === questionId && f.status === "PENDING");
  }

  public static isQuestionFlagged(questionId: string): boolean {
    return this.getAllFlags().some((f) => f.question_id === questionId && f.status === "PENDING");
  }

  public static flagQuestion(params: {
    question: Question;
    user?: { id: string; name: string; email?: string };
    mode?: "PRACTICE" | "MOCK" | "WEAK_AREA_DRILL";
  }): FlaggedQuestionRecord {
    if (typeof window === "undefined") {
      return INITIAL_FLAGGED_QUESTIONS[0];
    }

    const currentProfile = params.user || ProfileManager.getProfile();
    const flags = this.getAllFlags();

    // Check if an existing pending flag exists for this question
    const existingIndex = flags.findIndex(
      (f) => f.question_id === params.question.question_id && f.status === "PENDING"
    );

    if (existingIndex >= 0) {
      return flags[existingIndex];
    }

    const newRecord: FlaggedQuestionRecord = {
      id: `flag_${params.question.question_id}_${Date.now()}`,
      question_id: params.question.question_id,
      question_text: params.question.question_text,
      subject_code: params.question.subject_code,
      sub_topic_name: params.question.sub_topic_name,
      syllabus_reference: params.question.syllabus_reference,
      flagged_at: new Date().toISOString(),
      flagged_by_name: currentProfile.name || "Enrolled Cadet",
      flagged_by_id: currentProfile.id || "usr_student_01",
      flagged_by_email: currentProfile.email || "",
      exam_mode: params.mode || "PRACTICE",
      status: "PENDING",
      is_read_by_admin: false,
    };

    const updated = [newRecord, ...flags];
    localStorage.setItem(FLAGGED_QUESTIONS_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event("rotorcraft_flagged_questions_updated"));

    return newRecord;
  }

  public static unflagQuestion(questionId: string) {
    if (typeof window === "undefined") return;
    const flags = this.getAllFlags();
    const updated = flags.filter((f) => !(f.question_id === questionId && f.status === "PENDING"));
    localStorage.setItem(FLAGGED_QUESTIONS_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event("rotorcraft_flagged_questions_updated"));
  }

  public static resolveFlag(flagId: string, resolvedBy: string, resolutionNote?: string) {
    if (typeof window === "undefined") return;
    const flags = this.getAllFlags();
    const updated = flags.map((f) =>
      f.id === flagId
        ? {
            ...f,
            status: "RESOLVED" as const,
            resolved_at: new Date().toISOString(),
            resolved_by: resolvedBy,
            resolution_note: resolutionNote || "Content reviewed and verified against SACAA syllabi standards.",
            is_read_by_admin: true,
          }
        : f
    );
    localStorage.setItem(FLAGGED_QUESTIONS_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event("rotorcraft_flagged_questions_updated"));
  }

  public static markFlagAsDeactivated(questionId: string, deactivationReason: string, adminName: string) {
    if (typeof window === "undefined") return;
    const flags = this.getAllFlags();
    const updated = flags.map((f) =>
      f.question_id === questionId
        ? {
            ...f,
            status: "DEACTIVATED" as const,
            resolved_at: new Date().toISOString(),
            resolved_by: adminName,
            resolution_note: `Question deactivated by admin: ${deactivationReason}`,
            is_read_by_admin: true,
          }
        : f
    );
    localStorage.setItem(FLAGGED_QUESTIONS_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event("rotorcraft_flagged_questions_updated"));
  }

  public static markAllAsRead() {
    if (typeof window === "undefined") return;
    const flags = this.getAllFlags();
    const updated = flags.map((f) => ({ ...f, is_read_by_admin: true }));
    localStorage.setItem(FLAGGED_QUESTIONS_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event("rotorcraft_flagged_questions_updated"));
  }

  public static markAsRead(flagId: string) {
    if (typeof window === "undefined") return;
    const flags = this.getAllFlags();
    const updated = flags.map((f) => (f.id === flagId ? { ...f, is_read_by_admin: true } : f));
    localStorage.setItem(FLAGGED_QUESTIONS_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event("rotorcraft_flagged_questions_updated"));
  }

  public static deleteFlag(flagId: string) {
    if (typeof window === "undefined") return;
    const flags = this.getAllFlags();
    const updated = flags.filter((f) => f.id !== flagId);
    localStorage.setItem(FLAGGED_QUESTIONS_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event("rotorcraft_flagged_questions_updated"));
  }
}
