import { Question } from "@/types";
import { INITIAL_QUESTIONS, LEGACY_DEMO_QUESTION_IDS } from "./data/initialQuestions";

const STORAGE_KEYS = {
  CUSTOM_QUESTIONS: "rotorcraft_custom_questions",
  DELETED_QUESTION_IDS: "rotorcraft_deleted_question_ids",
  UPDATED_QUESTIONS: "rotorcraft_updated_questions",
  DEMO_PURGE_FLAG: "rotorcraft_demo_questions_purge_v1",
};

export class QuestionBankManager {
  private static isBrowser(): boolean {
    return typeof window !== "undefined";
  }

  /**
   * Canonical fingerprint for question text so duplicates differing only by
   * casing, punctuation, or extra whitespace are reliably caught across
   * BOTH Practice Mode and Timed SACAA Mock Mode.
   */
  public static normalizeQuestionText(text?: string): string {
    return (text || "")
      .toLowerCase()
      .replace(/[\u2018\u2019\u201C\u201D'"`]/g, "")
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  /**
   * Checks whether a candidate question duplicates any existing question in the bank
   * (across Practice, Timed SACAA Mock, Both, Approved, and Draft states).
   */
  public static findDuplicate(
    candidate: Pick<Question, "question_text"> & { question_id?: string },
    options?: { excludeQuestionId?: string; extraPool?: Question[] }
  ): Question | null {
    const targetNorm = this.normalizeQuestionText(candidate.question_text);
    if (!targetNorm) return null;

    const existing = [
      ...this.getAllQuestions({ includeDeactivated: true, includeDrafts: true }),
      ...(options?.extraPool || []),
    ];

    for (const q of existing) {
      if (!q || !q.question_id) continue;
      if (options?.excludeQuestionId && q.question_id === options.excludeQuestionId) {
        continue;
      }
      if (this.normalizeQuestionText(q.question_text) === targetNorm) {
        return q;
      }
    }
    return null;
  }

  public static purgeLegacyDemoQuestions(): void {
    if (!this.isBrowser()) return;
    try {
      if (localStorage.getItem(STORAGE_KEYS.DEMO_PURGE_FLAG) === "done") return;

      const rawCustom = localStorage.getItem(STORAGE_KEYS.CUSTOM_QUESTIONS);
      if (rawCustom) {
        const parsed: Question[] = JSON.parse(rawCustom);
        const cleaned = parsed.filter((q) => q && !LEGACY_DEMO_QUESTION_IDS.has(q.question_id));
        localStorage.setItem(STORAGE_KEYS.CUSTOM_QUESTIONS, JSON.stringify(cleaned));
      }

      const rawUpdated = localStorage.getItem(STORAGE_KEYS.UPDATED_QUESTIONS);
      if (rawUpdated) {
        const parsed: Record<string, Question> = JSON.parse(rawUpdated);
        for (const id of Array.from(LEGACY_DEMO_QUESTION_IDS)) {
          delete parsed[id];
        }
        localStorage.setItem(STORAGE_KEYS.UPDATED_QUESTIONS, JSON.stringify(parsed));
      }

      const rawDeleted = localStorage.getItem(STORAGE_KEYS.DELETED_QUESTION_IDS);
      if (rawDeleted) {
        const parsed: string[] = JSON.parse(rawDeleted);
        const cleaned = parsed.filter((id) => !LEGACY_DEMO_QUESTION_IDS.has(id));
        localStorage.setItem(STORAGE_KEYS.DELETED_QUESTION_IDS, JSON.stringify(cleaned));
      }

      localStorage.setItem(STORAGE_KEYS.DEMO_PURGE_FLAG, "done");
    } catch {}
  }

  public static getCustomQuestions(): Question[] {
    if (!this.isBrowser()) return [];
    this.purgeLegacyDemoQuestions();
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.CUSTOM_QUESTIONS);
      if (!raw) return [];
      const parsed: Question[] = JSON.parse(raw);
      return parsed.filter((q) => q && !LEGACY_DEMO_QUESTION_IDS.has(q.question_id));
    } catch {
      return [];
    }
  }

  public static getDeletedIds(): Set<string> {
    if (!this.isBrowser()) return new Set();
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.DELETED_QUESTION_IDS);
      return raw ? new Set(JSON.parse(raw)) : new Set();
    } catch {
      return new Set();
    }
  }

  public static getUpdatedQuestions(): Record<string, Question> {
    if (!this.isBrowser()) return {};
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.UPDATED_QUESTIONS);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  /**
   * Returns questions from the bank.
   * By default (for student exams & practice), ONLY returns APPROVED & active questions
   * so DRAFT / pending-review questions never appear to students before Super Admin approval.
   */
  public static getAllQuestions(options?: {
    includeDeactivated?: boolean;
    includeDrafts?: boolean;
  }): Question[] {
    if (!this.isBrowser()) return INITIAL_QUESTIONS;

    const deleted = this.getDeletedIds();
    const updated = this.getUpdatedQuestions();
    const custom = this.getCustomQuestions();

    const processedBase = INITIAL_QUESTIONS
      .filter((q) => !deleted.has(q.question_id))
      .map((q) => updated[q.question_id] || q);

    const processedCustom = custom
      .filter((q) => !deleted.has(q.question_id))
      .map((q) => updated[q.question_id] || q);

    const all = [...processedCustom, ...processedBase];

    // Admin views pass includeDeactivated: true (which also shows drafts/review unless explicitly false)
    const showDrafts = options?.includeDrafts ?? Boolean(options?.includeDeactivated);

    return all.filter((q) => {
      if (!options?.includeDeactivated && (q.status === "DEACTIVATED" || q.is_active === false)) {
        return false;
      }
      if (!showDrafts && q.status !== "APPROVED") {
        return false;
      }
      return true;
    });
  }

  private static upsertSingleToServer(question: Question): void {
    if (!this.isBrowser()) return;
    fetch("/api/questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(question),
    })
      .then(async (res) => {
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data?.questions)) {
            localStorage.setItem(STORAGE_KEYS.CUSTOM_QUESTIONS, JSON.stringify(data.questions));
            window.dispatchEvent(new Event("rotorcraft_questions_updated"));
          }
        }
      })
      .catch(() => {});
  }

  private static upsertBatchToServer(questions: Question[]): void {
    if (!this.isBrowser() || questions.length === 0) return;
    fetch("/api/questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "upsert_batch", questions }),
    })
      .then(async (res) => {
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data?.questions)) {
            localStorage.setItem(STORAGE_KEYS.CUSTOM_QUESTIONS, JSON.stringify(data.questions));
            window.dispatchEvent(new Event("rotorcraft_questions_updated"));
          }
        }
      })
      .catch(() => {});
  }

  public static async fetchQuestionsFromServer(): Promise<Question[]> {
    if (!this.isBrowser()) return [];
    this.purgeLegacyDemoQuestions();
    try {
      const res = await fetch("/api/questions", { cache: "no-store" });
      if (res.ok) {
        const serverQuestions: Question[] = await res.json();
        if (Array.isArray(serverQuestions)) {
          const local = this.getCustomQuestions();
          const map = new Map<string, Question>();

          // Server is the universal authoritative source of truth
          serverQuestions.forEach((q) => {
            if (q && q.question_id && !LEGACY_DEMO_QUESTION_IDS.has(q.question_id)) {
              map.set(q.question_id, q);
            }
          });

          // Preserve any newly-created local questions not yet pushed to server
          const unsyncedLocal: Question[] = [];
          local.forEach((q) => {
            if (q && q.question_id && !LEGACY_DEMO_QUESTION_IDS.has(q.question_id) && !map.has(q.question_id)) {
              map.set(q.question_id, q);
              unsyncedLocal.push(q);
            }
          });

          const merged = Array.from(map.values());
          localStorage.setItem(STORAGE_KEYS.CUSTOM_QUESTIONS, JSON.stringify(merged));
          // Clear stale per-browser deleted IDs so server deletions remain authoritative
          localStorage.removeItem(STORAGE_KEYS.DELETED_QUESTION_IDS);
          window.dispatchEvent(new Event("rotorcraft_questions_updated"));

          if (unsyncedLocal.length > 0) {
            this.upsertBatchToServer(unsyncedLocal);
          }
          return merged;
        }
      }
    } catch {}
    return this.getAllQuestions({ includeDeactivated: true, includeDrafts: true });
  }

  public static addQuestion(
    newQuestion: Question,
    options?: { allowOverwriteSameId?: boolean }
  ): { added: boolean; duplicateOf?: Question } {
    if (!this.isBrowser()) return { added: false };
    try {
      const duplicate = this.findDuplicate(newQuestion, {
        excludeQuestionId: options?.allowOverwriteSameId ? newQuestion.question_id : undefined,
      });
      if (duplicate) {
        return { added: false, duplicateOf: duplicate };
      }

      const custom = this.getCustomQuestions();
      const filtered = custom.filter((q) => q.question_id !== newQuestion.question_id);
      filtered.unshift(newQuestion);
      localStorage.setItem(STORAGE_KEYS.CUSTOM_QUESTIONS, JSON.stringify(filtered));

      const deleted = this.getDeletedIds();
      if (deleted.has(newQuestion.question_id)) {
        deleted.delete(newQuestion.question_id);
        localStorage.setItem(STORAGE_KEYS.DELETED_QUESTION_IDS, JSON.stringify(Array.from(deleted)));
      }

      this.upsertSingleToServer(newQuestion);
      window.dispatchEvent(new Event("rotorcraft_questions_updated"));
      return { added: true };
    } catch (err) {
      console.error("Failed to add question:", err);
      return { added: false };
    }
  }

  public static addQuestions(newQuestions: Question[]): {
    addedCount: number;
    addedQuestions: Question[];
    skippedDuplicates: { question: Question; duplicateOfId: string; duplicateMode: string }[];
  } {
    if (!this.isBrowser() || newQuestions.length === 0) {
      return { addedCount: 0, addedQuestions: [], skippedDuplicates: [] };
    }
    try {
      const custom = this.getCustomQuestions();
      const existingAll = this.getAllQuestions({ includeDeactivated: true, includeDrafts: true });

      // Track normalized question texts already in the bank (across Practice, Mock, Both)
      const seenTextMap = new Map<string, Question>();
      for (const q of existingAll) {
        const norm = this.normalizeQuestionText(q.question_text);
        if (norm && !seenTextMap.has(norm)) {
          seenTextMap.set(norm, q);
        }
      }

      const uniqueToAdd: Question[] = [];
      const skippedDuplicates: { question: Question; duplicateOfId: string; duplicateMode: string }[] = [];

      for (const q of newQuestions) {
        const norm = this.normalizeQuestionText(q.question_text);
        if (!norm) continue;
        const existingMatch = seenTextMap.get(norm);
        if (existingMatch && existingMatch.question_id !== q.question_id) {
          skippedDuplicates.push({
            question: q,
            duplicateOfId: existingMatch.question_id,
            duplicateMode: existingMatch.question_type || "PRACTICE / MOCK",
          });
          continue;
        }
        seenTextMap.set(norm, q);
        uniqueToAdd.push(q);
      }

      if (uniqueToAdd.length === 0) {
        return { addedCount: 0, addedQuestions: [], skippedDuplicates };
      }

      const incomingIds = new Set(uniqueToAdd.map((q) => q.question_id));
      const filtered = custom.filter((q) => !incomingIds.has(q.question_id));
      const combined = [...uniqueToAdd, ...filtered];
      localStorage.setItem(STORAGE_KEYS.CUSTOM_QUESTIONS, JSON.stringify(combined));

      const deleted = this.getDeletedIds();
      let changedDeleted = false;
      uniqueToAdd.forEach((q) => {
        if (deleted.has(q.question_id)) {
          deleted.delete(q.question_id);
          changedDeleted = true;
        }
      });
      if (changedDeleted) {
        localStorage.setItem(STORAGE_KEYS.DELETED_QUESTION_IDS, JSON.stringify(Array.from(deleted)));
      }

      this.upsertBatchToServer(uniqueToAdd);
      window.dispatchEvent(new Event("rotorcraft_questions_updated"));
      return {
        addedCount: uniqueToAdd.length,
        addedQuestions: uniqueToAdd,
        skippedDuplicates,
      };
    } catch (err) {
      console.error("Failed to add questions batch:", err);
      return { addedCount: 0, addedQuestions: [], skippedDuplicates: [] };
    }
  }

  public static updateQuestion(updatedQuestion: Question): { updated: boolean; duplicateOf?: Question } {
    if (!this.isBrowser()) return { updated: false };
    try {
      const duplicate = this.findDuplicate(updatedQuestion, {
        excludeQuestionId: updatedQuestion.question_id,
      });
      if (duplicate) {
        return { updated: false, duplicateOf: duplicate };
      }

      const custom = this.getCustomQuestions();
      const customIdx = custom.findIndex((q) => q.question_id === updatedQuestion.question_id);

      if (customIdx >= 0) {
        custom[customIdx] = updatedQuestion;
        localStorage.setItem(STORAGE_KEYS.CUSTOM_QUESTIONS, JSON.stringify(custom));
      } else {
        const updated = this.getUpdatedQuestions();
        updated[updatedQuestion.question_id] = updatedQuestion;
        localStorage.setItem(STORAGE_KEYS.UPDATED_QUESTIONS, JSON.stringify(updated));
        const combined = [updatedQuestion, ...custom];
        localStorage.setItem(STORAGE_KEYS.CUSTOM_QUESTIONS, JSON.stringify(combined));
      }

      this.upsertSingleToServer(updatedQuestion);
      window.dispatchEvent(new Event("rotorcraft_questions_updated"));
      return { updated: true };
    } catch (err) {
      console.error("Failed to update question:", err);
      return { updated: false };
    }
  }

  public static deactivateQuestion(
    questionId: string,
    reason: string,
    deactivatedBy: string,
    deactivatedById?: string
  ): Question | null {
    if (!this.isBrowser()) return null;
    try {
      const all = this.getAllQuestions({ includeDeactivated: true, includeDrafts: true });
      const target = all.find((q) => q.question_id === questionId);
      if (!target) return null;

      const updated: Question = {
        ...target,
        status: "DEACTIVATED",
        is_active: false,
        deactivated_at: new Date().toISOString(),
        deactivated_by: deactivatedBy || "Admin",
        deactivated_by_id: deactivatedById || "usr_super_admin_dani",
        deactivation_reason: reason.trim() || "No reason logged.",
      };

      this.updateQuestion(updated);
      return updated;
    } catch (err) {
      console.error("Failed to deactivate question:", err);
      return null;
    }
  }

  public static reactivateQuestion(
    questionId: string,
    reactivatedStatus: "APPROVED" | "DRAFT" = "APPROVED"
  ): Question | null {
    if (!this.isBrowser()) return null;
    try {
      const all = this.getAllQuestions({ includeDeactivated: true, includeDrafts: true });
      const target = all.find((q) => q.question_id === questionId);
      if (!target) return null;

      const updated: Question = {
        ...target,
        status: reactivatedStatus,
        is_active: true,
        deactivated_at: undefined,
        deactivated_by: undefined,
        deactivated_by_id: undefined,
        deactivation_reason: undefined,
      };

      this.updateQuestion(updated);
      return updated;
    } catch (err) {
      console.error("Failed to reactivate question:", err);
      return null;
    }
  }

  public static deleteQuestion(questionId: string) {
    if (!this.isBrowser()) return;
    try {
      const custom = this.getCustomQuestions();
      const filteredCustom = custom.filter((q) => q.question_id !== questionId);
      localStorage.setItem(STORAGE_KEYS.CUSTOM_QUESTIONS, JSON.stringify(filteredCustom));

      fetch("/api/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete", question_id: questionId }),
      })
        .then(async (res) => {
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data?.questions)) {
              localStorage.setItem(STORAGE_KEYS.CUSTOM_QUESTIONS, JSON.stringify(data.questions));
              window.dispatchEvent(new Event("rotorcraft_questions_updated"));
            }
          }
        })
        .catch(() => {});

      window.dispatchEvent(new Event("rotorcraft_questions_updated"));
    } catch (err) {
      console.error("Failed to delete question:", err);
    }
  }

  public static resetToDefault() {
    if (!this.isBrowser()) return;
    try {
      localStorage.removeItem(STORAGE_KEYS.CUSTOM_QUESTIONS);
      localStorage.removeItem(STORAGE_KEYS.DELETED_QUESTION_IDS);
      localStorage.removeItem(STORAGE_KEYS.UPDATED_QUESTIONS);
      fetch("/api/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "clear_all" }),
      }).catch(() => {});
      window.dispatchEvent(new Event("rotorcraft_questions_updated"));
    } catch (err) {
      console.error(err);
    }
  }
}
