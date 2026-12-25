import { FlaggedQuestionRecord, Question, SubjectCode } from "@/types";
import { ProfileManager } from "@/lib/profileManager";
import { UserManager, DEMO_STUDENT_OR_ATO_IDS } from "@/lib/userManager";

const FLAGGED_QUESTIONS_STORAGE_KEY = "rotorcraft_flagged_questions";

export const INITIAL_FLAGGED_QUESTIONS: FlaggedQuestionRecord[] = [];

export class FlaggedQuestionManager {
  public static getAllStoredFlags(): FlaggedQuestionRecord[] {
    if (typeof window === "undefined") return [];
    try {
      const raw = localStorage.getItem(FLAGGED_QUESTIONS_STORAGE_KEY);
      if (!raw) return [];
      const parsed: FlaggedQuestionRecord[] = JSON.parse(raw);
      // Automatically strip any removed legacy demo flags
      const cleaned = parsed.filter(
        (f) => f && !f.id.includes("_demo") && !DEMO_STUDENT_OR_ATO_IDS.has(f.flagged_by_id)
      );
      if (cleaned.length !== parsed.length) {
        localStorage.setItem(FLAGGED_QUESTIONS_STORAGE_KEY, JSON.stringify(cleaned));
      }
      return cleaned;
    } catch {
      return [];
    }
  }

  private static syncToServer(flags: FlaggedQuestionRecord[]) {
    if (typeof window === "undefined") return;
    fetch("/api/flagged-questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(flags),
    }).catch(() => {});
  }

  public static async fetchFlagsFromServer(): Promise<FlaggedQuestionRecord[]> {
    if (typeof window === "undefined") return [];
    try {
      const res = await fetch("/api/flagged-questions", { cache: "no-store" });
      if (res.ok) {
        const serverFlags: FlaggedQuestionRecord[] = await res.json();
        if (Array.isArray(serverFlags)) {
          const localFlags = this.getAllStoredFlags();
          const map = new Map<string, FlaggedQuestionRecord>();
          let needsHeal = false;
          serverFlags.forEach((f) => {
            if (f && f.id && !f.id.includes("_demo") && !DEMO_STUDENT_OR_ATO_IDS.has(f.flagged_by_id)) {
              map.set(f.id, f);
            }
          });
          localFlags.forEach((f) => {
            if (!f || !f.id || f.id.includes("_demo") || DEMO_STUDENT_OR_ATO_IDS.has(f.flagged_by_id)) return;
            const existing = map.get(f.id);
            if (!existing) {
              map.set(f.id, f);
              needsHeal = true;
            } else if (f.is_read_by_admin && !existing.is_read_by_admin) {
              map.set(f.id, { ...existing, is_read_by_admin: true });
              needsHeal = true;
            }
          });
          const merged = Array.from(map.values());
          localStorage.setItem(FLAGGED_QUESTIONS_STORAGE_KEY, JSON.stringify(merged));
          window.dispatchEvent(new Event("rotorcraft_flagged_questions_updated"));
          if (needsHeal || merged.length > serverFlags.length) {
            this.syncToServer(merged);
          }
          return merged;
        }
      }
    } catch {}
    return this.getAllStoredFlags();
  }

  private static saveAllFlags(flags: FlaggedQuestionRecord[]) {
    if (typeof window === "undefined") return;
    localStorage.setItem(FLAGGED_QUESTIONS_STORAGE_KEY, JSON.stringify(flags));
    this.syncToServer(flags);
    window.dispatchEvent(new Event("rotorcraft_flagged_questions_updated"));
  }

  public static getAllFlags(_options?: { includeDemo?: boolean }): FlaggedQuestionRecord[] {
    return this.getAllStoredFlags();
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
      this.saveAllFlags(storedFlags);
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
      flagged_by_name: currentProfile.name || "Enrolled Student",
      flagged_by_id: currentProfile.id || "usr_student_01",
      flagged_by_email: currentProfile.email || "",
      reason: submittedReason,
      flag_reason: submittedReason,
      exam_mode: params.mode || "PRACTICE",
      status: "PENDING",
      is_read_by_admin: false,
    };

    const updated = [newRecord, ...storedFlags];
    this.saveAllFlags(updated);

    return newRecord;
  }

  public static unflagQuestion(questionId: string) {
    if (typeof window === "undefined") return;
    const flags = this.getAllStoredFlags();
    const updated = flags.filter((f) => !(f.question_id === questionId && f.status === "PENDING"));
    this.saveAllFlags(updated);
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
    this.saveAllFlags(updated);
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
    this.saveAllFlags(updated);
  }

  public static markAllAsRead() {
    if (typeof window === "undefined") return;
    const flags = this.getAllStoredFlags();
    const updated = flags.map((f) => ({ ...f, is_read_by_admin: true }));
    this.saveAllFlags(updated);
  }

  public static markAsRead(flagId: string) {
    if (typeof window === "undefined") return;
    const flags = this.getAllStoredFlags();
    const updated = flags.map((f) => (f.id === flagId ? { ...f, is_read_by_admin: true } : f));
    this.saveAllFlags(updated);
  }

  public static deleteFlag(flagId: string) {
    if (typeof window === "undefined") return;
    const flags = this.getAllFlags();
    const updated = flags.filter((f) => f.id !== flagId);
    this.saveAllFlags(updated);
  }
}
