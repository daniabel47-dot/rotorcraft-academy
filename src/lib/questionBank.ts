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

  public static getAllQuestions(options?: { includeDeactivated?: boolean }): Question[] {
    if (!this.isBrowser()) return INITIAL_QUESTIONS;

    const deleted = this.getDeletedIds();
    const updated = this.getUpdatedQuestions();
    const custom = this.getCustomQuestions();

    // Map base initial questions with updates applied and deleted filtered
    const processedBase = INITIAL_QUESTIONS
      .filter((q) => !deleted.has(q.question_id))
      .map((q) => updated[q.question_id] || q);

    // Process custom questions
    const processedCustom = custom
      .filter((q) => !deleted.has(q.question_id))
      .map((q) => updated[q.question_id] || q);

    const all = [...processedCustom, ...processedBase];

    if (options?.includeDeactivated) {
      return all;
    }

    return all.filter((q) => q.status !== "DEACTIVATED" && q.is_active !== false);
  }

  public static addQuestion(newQuestion: Question) {
    if (!this.isBrowser()) return;
    try {
      const custom = this.getCustomQuestions();
      // Remove any existing matching ID
      const filtered = custom.filter((q) => q.question_id !== newQuestion.question_id);
      filtered.unshift(newQuestion);
      localStorage.setItem(STORAGE_KEYS.CUSTOM_QUESTIONS, JSON.stringify(filtered));

      // Un-delete if it was previously deleted
      const deleted = this.getDeletedIds();
      if (deleted.has(newQuestion.question_id)) {
        deleted.delete(newQuestion.question_id);
        localStorage.setItem(STORAGE_KEYS.DELETED_QUESTION_IDS, JSON.stringify(Array.from(deleted)));
      }

      window.dispatchEvent(new Event("rotorcraft_questions_updated"));
    } catch (err) {
      console.error("Failed to add question:", err);
    }
  }

  public static addQuestions(newQuestions: Question[]) {
    if (!this.isBrowser() || newQuestions.length === 0) return;
    try {
      const custom = this.getCustomQuestions();
      const existingIds = new Set(newQuestions.map((q) => q.question_id));
      const filtered = custom.filter((q) => !existingIds.has(q.question_id));
      const combined = [...newQuestions, ...filtered];
      localStorage.setItem(STORAGE_KEYS.CUSTOM_QUESTIONS, JSON.stringify(combined));

      // Un-delete any re-added
      const deleted = this.getDeletedIds();
      let changedDeleted = false;
      newQuestions.forEach((q) => {
        if (deleted.has(q.question_id)) {
          deleted.delete(q.question_id);
          changedDeleted = true;
        }
      });
      if (changedDeleted) {
        localStorage.setItem(STORAGE_KEYS.DELETED_QUESTION_IDS, JSON.stringify(Array.from(deleted)));
      }

      window.dispatchEvent(new Event("rotorcraft_questions_updated"));
    } catch (err) {
      console.error("Failed to add questions batch:", err);
    }
  }

  public static updateQuestion(updatedQuestion: Question) {
    if (!this.isBrowser()) return;
    try {
      const custom = this.getCustomQuestions();
      const customIdx = custom.findIndex((q) => q.question_id === updatedQuestion.question_id);

      if (customIdx >= 0) {
        custom[customIdx] = updatedQuestion;
        localStorage.setItem(STORAGE_KEYS.CUSTOM_QUESTIONS, JSON.stringify(custom));
      } else {
        const updated = this.getUpdatedQuestions();
        updated[updatedQuestion.question_id] = updatedQuestion;
        localStorage.setItem(STORAGE_KEYS.UPDATED_QUESTIONS, JSON.stringify(updated));
      }

      window.dispatchEvent(new Event("rotorcraft_questions_updated"));
    } catch (err) {
      console.error("Failed to update question:", err);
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
      const all = this.getAllQuestions({ includeDeactivated: true });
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
      const all = this.getAllQuestions({ includeDeactivated: true });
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
      // Remove from custom list
      const custom = this.getCustomQuestions();
      const filteredCustom = custom.filter((q) => q.question_id !== questionId);
      localStorage.setItem(STORAGE_KEYS.CUSTOM_QUESTIONS, JSON.stringify(filteredCustom));

      // Mark in deleted IDs
      const deleted = this.getDeletedIds();
      deleted.add(questionId);
      localStorage.setItem(STORAGE_KEYS.DELETED_QUESTION_IDS, JSON.stringify(Array.from(deleted)));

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
      window.dispatchEvent(new Event("rotorcraft_questions_updated"));
    } catch (err) {
      console.error(err);
    }
  }
}
