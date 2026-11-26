import { FlaggedQuestionRecord, Question, SubjectCode } from "@/types";
import { ProfileManager } from "@/lib/profileManager";
import { UserManager, DEMO_STUDENT_OR_ATO_IDS } from "@/lib/userManager";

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
    reason: "Option B phrasing is ambiguous regarding Coriolis lead-lag acceleration vs drag hinge oscillatory limits in articulated rotors.",
    flag_reason: "Option B phrasing is ambiguous regarding Coriolis lead-lag acceleration vs drag hinge oscillatory limits in articulated rotors.",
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
    reason: "Robinson R44 POH Section 7 specifies sprag clutch disengages on engine failure to allow autorotation. Please verify option D wording.",
    flag_reason: "Robinson R44 POH Section 7 specifies sprag clutch disengages on engine failure to allow autorotation. Please verify option D wording.",
    exam_mode: "MOCK",
    status: "PENDING",
    is_read_by_admin: false,
  },
  {
    id: "flag_POFH-00101_resolved_demo",
    question_id: "POFH-00101",
    question_text: "In forward flight, how does a semi-rigid main rotor system automatically compensate for dissymmetry of lift?",
    subject_code: "POF_H",
    sub_topic_name: "Dissymmetry of Lift & Blade Flapping",
    syllabus_reference: "FAA-H-8083-21B Chapter 3 / SACAA PPL(H) Syllabus 2.1.2",
    flagged_at: "2026-11-08T09:15:00Z",
    flagged_by_name: "Nandi Khumalo",
    flagged_by_id: "usr_student_02",
    flagged_by_email: "nandi.k@aviation.co.za",
    reason: "Querying whether blade flapping compensation requires pilot cyclic input or occurs automatically in teetering heads.",
    flag_reason: "Querying whether blade flapping compensation requires pilot cyclic input or occurs automatically in teetering heads.",
    exam_mode: "PRACTICE",
    status: "RESOLVED",
    resolved_at: "2026-11-09T14:30:00Z",
    resolved_by: "Capt. Mark Thorne (CFI)",
    resolution_note: "Verified blade flapping aerodynamic rationale against FAA Helicopter Flying Handbook Chapter 3. Options formulation verified compliant with SACAA Part 61 exam specifications.",
    is_read_by_admin: true,
  },
  {
    id: "flag_FPPH-00301_resolved_demo",
    question_id: "FPPH-00301",
    question_text: "What primary aerodynamic phenomenon occurs when a helicopter transitions out of Ground Effect (HOGE vs HIGE)?",
    subject_code: "FPP_H",
    sub_topic_name: "Height-Velocity Diagram (Dead Man's Curve)",
    syllabus_reference: "FAA-H-8083-21B Chapter 11 / SACAA PPL(H) Syllabus 4.2",
    flagged_at: "2026-11-07T11:20:00Z",
    flagged_by_name: "Pieter Du Plessis",
    flagged_by_id: "usr_student_04",
    flagged_by_email: "p.duplessis@flyheli.co.za",
    reason: "Distractor option B wording seems incomplete regarding induced flow and tip vortex expansion outside ground effect.",
    flag_reason: "Distractor option B wording seems incomplete regarding induced flow and tip vortex expansion outside ground effect.",
    exam_mode: "MOCK",
    status: "RESOLVED",
    resolved_at: "2026-11-08T16:00:00Z",
    resolved_by: "Rotorcraft Operations Admin",
    resolution_note: "Distractor option B wording tightened to specify induced drag increase and larger rotor tip vortices when operating out of ground effect.",
    is_read_by_admin: true,
  },
];

export class FlaggedQuestionManager {
  public static getAllStoredFlags(): FlaggedQuestionRecord[] {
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

  public static getAllFlags(options?: { includeDemo?: boolean }): FlaggedQuestionRecord[] {
    const stored = this.getAllStoredFlags();
    if (options?.includeDemo !== undefined) {
      if (options.includeDemo) return stored;
      return stored.filter((f) => !f.id.includes("_demo") && !DEMO_STUDENT_OR_ATO_IDS.has(f.flagged_by_id));
    }

    // If an active admin is non-demo (i.e. a newly created admin), strictly exclude all demo flags!
    if (typeof window !== "undefined") {
      const isDemo = UserManager.isDemoAdminActive();
      if (!isDemo) {
        return stored.filter((f) => !f.id.includes("_demo") && !DEMO_STUDENT_OR_ATO_IDS.has(f.flagged_by_id));
      }
    }
    return stored;
  }

  public static getPendingFlags(): FlaggedQuestionRecord[] {
    return this.getAllFlags().filter((f) => f.status === "PENDING");
  }

  public static getResolvedFlags(): FlaggedQuestionRecord[] {
    return this.getAllFlags().filter((f) => f.status === "RESOLVED");
  }

  public static getUnreadCount(): number {
    return this.getAllFlags().filter((f) => f.status === "PENDING" && !f.is_read_by_admin).length;
  }

  public static getFlagForQuestion(questionId: string): FlaggedQuestionRecord | undefined {
    return this.getAllFlags().find((f) => f.question_id === questionId && f.status === "PENDING");
  }

  public static getFlagsForQuestion(questionId: string): FlaggedQuestionRecord[] {
    return this.getAllFlags().filter((f) => f.question_id === questionId);
  }

  public static hasAnyFlags(questionId: string): boolean {
    return this.getAllFlags().some((f) => f.question_id === questionId);
  }

  public static isQuestionFlagged(questionId: string): boolean {
    return this.getAllFlags().some((f) => f.question_id === questionId && f.status === "PENDING");
  }

  public static flagQuestion(params: {
    question: Question;
    reason: string;
    user?: { id: string; name: string; email?: string };
    mode?: "PRACTICE" | "MOCK" | "WEAK_AREA_DRILL";
  }): FlaggedQuestionRecord {
    if (typeof window === "undefined") {
      return INITIAL_FLAGGED_QUESTIONS[0];
    }

    const currentProfile = params.user || ProfileManager.getProfile();
    const storedFlags = this.getAllStoredFlags();

    const submittedReason = (params.reason || "").trim();
    if (!submittedReason) {
      throw new Error("A reason must be provided when flagging a question for review.");
    }

    // Check if an existing pending flag exists for this question
    const existingIndex = storedFlags.findIndex(
      (f) => f.question_id === params.question.question_id && f.status === "PENDING"
    );

    if (existingIndex >= 0) {
      storedFlags[existingIndex].reason = submittedReason;
      storedFlags[existingIndex].flag_reason = submittedReason;
      localStorage.setItem(FLAGGED_QUESTIONS_STORAGE_KEY, JSON.stringify(storedFlags));
      window.dispatchEvent(new Event("rotorcraft_flagged_questions_updated"));
      return storedFlags[existingIndex];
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
      reason: submittedReason,
      flag_reason: submittedReason,
      exam_mode: params.mode || "PRACTICE",
      status: "PENDING",
      is_read_by_admin: false,
    };

    const updated = [newRecord, ...storedFlags];
    localStorage.setItem(FLAGGED_QUESTIONS_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event("rotorcraft_flagged_questions_updated"));

    return newRecord;
  }

  public static unflagQuestion(questionId: string) {
    if (typeof window === "undefined") return;
    const flags = this.getAllStoredFlags();
    const updated = flags.filter((f) => !(f.question_id === questionId && f.status === "PENDING"));
    localStorage.setItem(FLAGGED_QUESTIONS_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event("rotorcraft_flagged_questions_updated"));
  }

  public static resolveFlag(flagId: string, resolvedBy: string, resolutionNote?: string) {
    if (typeof window === "undefined") return;
    const flags = this.getAllStoredFlags();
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
    const flags = this.getAllStoredFlags();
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
    const flags = this.getAllStoredFlags();
    const updated = flags.map((f) => ({ ...f, is_read_by_admin: true }));
    localStorage.setItem(FLAGGED_QUESTIONS_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event("rotorcraft_flagged_questions_updated"));
  }

  public static markAsRead(flagId: string) {
    if (typeof window === "undefined") return;
    const flags = this.getAllStoredFlags();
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
