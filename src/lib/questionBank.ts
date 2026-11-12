import { Question, SubjectCode } from "@/types";
import { INITIAL_QUESTIONS } from "./data/initialQuestions";

const STORAGE_KEYS = {
  CUSTOM_QUESTIONS: "rotorcraft_custom_questions",
  DELETED_QUESTION_IDS: "rotorcraft_deleted_question_ids",
  UPDATED_QUESTIONS: "rotorcraft_updated_questions",
};

export class QuestionBankManager {
  private static isBrowser(): boolean {
    return typeof window !== "undefined";
  }

  public static getCustomQuestions(): Question[] {
    if (!this.isBrowser()) return [];
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.CUSTOM_QUESTIONS);
      return raw ? JSON.parse(raw) : [];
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

  public static getAllQuestions(): Question[] {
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

    return [...processedCustom, ...processedBase];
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
