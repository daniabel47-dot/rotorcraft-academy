import { Question } from "@/types";
import { INITIAL_QUESTIONS, LEGACY_DEMO_QUESTION_IDS } from "./data/initialQuestions";

// Legacy browser localStorage keys — permanently migrated to server & purged on load
const LEGACY_STORAGE_KEYS = [
  "rotorcraft_custom_questions",
  "rotorcraft_deleted_question_ids",
  "rotorcraft_updated_questions",
  "rotorcraft_demo_questions_purge_v1",
];

const BROADCAST_CHANNEL_NAME = "rotorcraft_questions_sync";

export class QuestionBankManager {
  // Authoritative server-backed in-memory cache (NO localStorage storage for questions)
  private static questionsCache: Question[] = [];
  private static inFlightFetch: Promise<Question[]> | null = null;
  private static lastFetchAt = 0;
  private static migratedLegacyStorage = false;
  private static broadcastChannel: BroadcastChannel | null = null;
  private static broadcastListening = false;

  private static isBrowser(): boolean {
    return typeof window !== "undefined";
  }

  private static ensureBroadcastListener(): void {
    if (!this.isBrowser() || this.broadcastListening) return;
    this.broadcastListening = true;
    try {
      if (typeof BroadcastChannel !== "undefined") {
        this.broadcastChannel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
        this.broadcastChannel.onmessage = () => {
          this.fetchQuestionsFromServer({ force: true }).catch(() => {});
        };
      }
    } catch {}
  }

  private static notifyTabsAndListeners(): void {
    if (!this.isBrowser()) return;
    window.dispatchEvent(new Event("rotorcraft_questions_updated"));
    try {
      this.ensureBroadcastListener();
      this.broadcastChannel?.postMessage({ type: "updated", ts: Date.now() });
    } catch {}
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

  /**
   * One-time rescue of any legacy questions still sitting in localStorage from older
   * builds: pushes them permanently to `/api/questions` and removes all question keys
   * from localStorage so questions are NEVER stored in browser localStorage.
   */
  private static async migrateAndPurgeLegacyLocalStorage(): Promise<void> {
    if (!this.isBrowser() || this.migratedLegacyStorage) return;
    this.migratedLegacyStorage = true;
    try {
      const rescuedMap = new Map<string, Question>();
      const rawCustom = localStorage.getItem("rotorcraft_custom_questions");
      if (rawCustom) {
        const parsed: Question[] = JSON.parse(rawCustom);
        if (Array.isArray(parsed)) {
          for (const q of parsed) {
            if (q && q.question_id && !LEGACY_DEMO_QUESTION_IDS.has(q.question_id)) {
              rescuedMap.set(q.question_id, q);
            }
          }
        }
      }
      const rawUpdated = localStorage.getItem("rotorcraft_updated_questions");
      if (rawUpdated) {
        const parsed: Record<string, Question> = JSON.parse(rawUpdated);
        if (parsed && typeof parsed === "object") {
          for (const q of Object.values(parsed)) {
            if (q && q.question_id && !LEGACY_DEMO_QUESTION_IDS.has(q.question_id)) {
              rescuedMap.set(q.question_id, q);
            }
          }
        }
      }

      const rescued = Array.from(rescuedMap.values());
      if (rescued.length > 0) {
        const res = await fetch("/api/questions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          body: JSON.stringify({ action: "upsert_batch", questions: rescued }),
        });
        if (!res.ok) {
          // Retry next load if server wasn't reachable yet
          this.migratedLegacyStorage = false;
          return;
        }
      }

      // Permanently purge all question localStorage keys
      for (const key of LEGACY_STORAGE_KEYS) {
        localStorage.removeItem(key);
      }
    } catch {
      for (const key of LEGACY_STORAGE_KEYS) {
        try {
          localStorage.removeItem(key);
        } catch {}
      }
    }
  }

  public static purgeLegacyDemoQuestions(): void {
    if (!this.isBrowser()) return;
    this.questionsCache = this.questionsCache.filter(
      (q) => q && q.question_id && !LEGACY_DEMO_QUESTION_IDS.has(q.question_id)
    );
  }

  public static getCustomQuestions(): Question[] {
    if (!this.isBrowser()) return [];
    this.ensureBroadcastListener();
    return this.questionsCache.filter(
      (q) => q && q.question_id && !LEGACY_DEMO_QUESTION_IDS.has(q.question_id)
    );
  }

  /**
   * Returns questions from the server-backed in-memory question bank.
   * By default (for student exams & practice), ONLY returns APPROVED & active questions
   * so DRAFT / pending-review questions never appear to students before Super Admin approval.
   */
  public static getAllQuestions(options?: {
    includeDeactivated?: boolean;
    includeDrafts?: boolean;
  }): Question[] {
    if (!this.isBrowser()) return INITIAL_QUESTIONS;
    this.ensureBroadcastListener();

    const all =
      this.questionsCache.length > 0
        ? this.questionsCache
        : INITIAL_QUESTIONS.length > 0
        ? INITIAL_QUESTIONS
        : [];

    const showDrafts = options?.includeDrafts ?? Boolean(options?.includeDeactivated);

    return all.filter((q) => {
      if (!q || !q.question_id || LEGACY_DEMO_QUESTION_IDS.has(q.question_id)) return false;
      if (!options?.includeDeactivated && (q.status === "DEACTIVATED" || q.is_active === false)) {
        return false;
      }
      if (!showDrafts && q.status !== "APPROVED") {
        return false;
      }
      return true;
    });
  }

  private static setCache(questions: Question[], broadcast = false): void {
    const clean = (Array.isArray(questions) ? questions : []).filter(
      (q) => q && q.question_id && !LEGACY_DEMO_QUESTION_IDS.has(q.question_id)
    );
    const hasChanged =
      broadcast ||
      this.questionsCache.length !== clean.length ||
      JSON.stringify(this.questionsCache) !== JSON.stringify(clean);

    this.questionsCache = clean;
    if (this.isBrowser() && hasChanged) {
      if (broadcast) {
        this.notifyTabsAndListeners();
      } else {
        window.dispatchEvent(new Event("rotorcraft_questions_updated"));
      }
    }
  }

  private static async postToServer(payload: unknown): Promise<{
    ok: boolean;
    status: number;
    data: any;
  }> {
    const attempt = async () => {
      const res = await fetch("/api/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        keepalive: true,
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      return { ok: res.ok, status: res.status, data };
    };

    try {
      const first = await attempt();
      if (!first.ok && first.status >= 500) {
        await new Promise((r) => setTimeout(r, 400));
        return await attempt();
      }
      return first;
    } catch {
      await new Promise((r) => setTimeout(r, 400));
      return await attempt();
    }
  }

  private static upsertSingleToServer(question: Question): Promise<{ ok: boolean; status: number; data: any }> {
    if (!this.isBrowser()) return Promise.resolve({ ok: false, status: 0, data: {} });
    return this.postToServer(question)
      .then((res) => {
        if (res.ok && Array.isArray(res.data?.questions)) {
          this.lastFetchAt = Date.now();
          this.setCache(res.data.questions, true);
        }
        return res;
      })
      .catch(() => ({ ok: false, status: 0, data: {} }));
  }

  private static upsertBatchToServer(questions: Question[]): Promise<{ ok: boolean; status: number; data: any }> {
    if (!this.isBrowser() || questions.length === 0) {
      return Promise.resolve({ ok: true, status: 200, data: { questions: this.questionsCache } });
    }
    return this.postToServer({ action: "upsert_batch", questions })
      .then((res) => {
        if (res.ok && Array.isArray(res.data?.questions)) {
          this.lastFetchAt = Date.now();
          this.setCache(res.data.questions, true);
        }
        return res;
      })
      .catch(() => ({ ok: false, status: 0, data: {} }));
  }

  public static async fetchQuestionsFromServer(options?: { force?: boolean }): Promise<Question[]> {
    if (!this.isBrowser()) return [];
    this.ensureBroadcastListener();

    if (this.inFlightFetch) {
      return this.inFlightFetch;
    }
    if (!options?.force && this.questionsCache.length > 0 && Date.now() - this.lastFetchAt < 1000) {
      return this.questionsCache;
    }

    const req = (async () => {
      try {
        await this.migrateAndPurgeLegacyLocalStorage();
        const res = await fetch("/api/questions", { cache: "no-store" });
        this.lastFetchAt = Date.now();
        if (res.ok) {
          const serverQuestions: Question[] = await res.json();
          if (Array.isArray(serverQuestions)) {
            this.setCache(serverQuestions, false);
            return this.questionsCache;
          }
        }
      } catch {}
      return this.questionsCache;
    })();

    this.inFlightFetch = req;
    try {
      return await req;
    } finally {
      if (this.inFlightFetch === req) {
        this.inFlightFetch = null;
      }
    }
  }

  public static addQuestion(
    newQuestion: Question,
    options?: { allowOverwriteSameId?: boolean }
  ): { added: boolean; duplicateOf?: Question; persistPromise?: Promise<{ ok: boolean; status: number; data: any }> } {
    if (!this.isBrowser()) return { added: false };
    try {
      const duplicate = this.findDuplicate(newQuestion, {
        excludeQuestionId: options?.allowOverwriteSameId ? newQuestion.question_id : undefined,
      });
      if (duplicate) {
        return { added: false, duplicateOf: duplicate };
      }

      const filtered = this.questionsCache.filter((q) => q.question_id !== newQuestion.question_id);
      filtered.unshift(newQuestion);
      this.setCache(filtered, false);

      const persistPromise = this.upsertSingleToServer(newQuestion);
      return { added: true, persistPromise };
    } catch (err) {
      console.error("Failed to add question:", err);
      return { added: false };
    }
  }

  public static async addQuestionAsync(
    newQuestion: Question,
    options?: { allowOverwriteSameId?: boolean }
  ): Promise<{ added: boolean; duplicateOf?: Question; error?: string }> {
    const res = this.addQuestion(newQuestion, options);
    if (!res.added) return { added: false, duplicateOf: res.duplicateOf };
    const serverRes = await res.persistPromise;
    if (!serverRes?.ok) {
      await this.fetchQuestionsFromServer({ force: true });
      return {
        added: false,
        error: serverRes?.data?.error || "Failed to save question permanently to server.",
      };
    }
    return { added: true };
  }

  public static addQuestions(newQuestions: Question[]): {
    addedCount: number;
    addedQuestions: Question[];
    skippedDuplicates: { question: Question; duplicateOfId: string; duplicateMode: string }[];
    persistPromise?: Promise<{ ok: boolean; status: number; data: any }>;
  } {
    if (!this.isBrowser() || newQuestions.length === 0) {
      return { addedCount: 0, addedQuestions: [], skippedDuplicates: [] };
    }
    try {
      const existingAll = this.getAllQuestions({ includeDeactivated: true, includeDrafts: true });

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
      const filtered = this.questionsCache.filter((q) => !incomingIds.has(q.question_id));
      this.setCache([...uniqueToAdd, ...filtered], false);

      const persistPromise = this.upsertBatchToServer(uniqueToAdd);
      return {
        addedCount: uniqueToAdd.length,
        addedQuestions: uniqueToAdd,
        skippedDuplicates,
        persistPromise,
      };
    } catch (err) {
      console.error("Failed to add questions batch:", err);
      return { addedCount: 0, addedQuestions: [], skippedDuplicates: [] };
    }
  }

  public static async addQuestionsAsync(newQuestions: Question[]): Promise<{
    addedCount: number;
    addedQuestions: Question[];
    skippedDuplicates: { question: Question; duplicateOfId: string; duplicateMode: string }[];
    error?: string;
  }> {
    const res = this.addQuestions(newQuestions);
    if (res.addedCount === 0 || !res.persistPromise) return res;
    const serverRes = await res.persistPromise;
    if (!serverRes?.ok) {
      await this.fetchQuestionsFromServer({ force: true });
      return {
        addedCount: 0,
        addedQuestions: [],
        skippedDuplicates: res.skippedDuplicates,
        error: serverRes?.data?.error || "Failed to persist questions permanently to server.",
      };
    }
    return res;
  }

  public static updateQuestion(updatedQuestion: Question): {
    updated: boolean;
    duplicateOf?: Question;
    persistPromise?: Promise<{ ok: boolean; status: number; data: any }>;
  } {
    if (!this.isBrowser()) return { updated: false };
    try {
      const duplicate = this.findDuplicate(updatedQuestion, {
        excludeQuestionId: updatedQuestion.question_id,
      });
      if (duplicate) {
        return { updated: false, duplicateOf: duplicate };
      }

      const idx = this.questionsCache.findIndex((q) => q.question_id === updatedQuestion.question_id);
      const next = [...this.questionsCache];
      if (idx >= 0) {
        next[idx] = updatedQuestion;
      } else {
        next.unshift(updatedQuestion);
      }
      this.setCache(next, false);

      const persistPromise = this.upsertSingleToServer(updatedQuestion);
      return { updated: true, persistPromise };
    } catch (err) {
      console.error("Failed to update question:", err);
      return { updated: false };
    }
  }

  public static async updateQuestionAsync(updatedQuestion: Question): Promise<{
    updated: boolean;
    duplicateOf?: Question;
    error?: string;
  }> {
    const res = this.updateQuestion(updatedQuestion);
    if (!res.updated) return { updated: false, duplicateOf: res.duplicateOf };
    const serverRes = await res.persistPromise;
    if (!serverRes?.ok) {
      await this.fetchQuestionsFromServer({ force: true });
      return {
        updated: false,
        error: serverRes?.data?.error || "Failed to update question permanently on server.",
      };
    }
    return { updated: true };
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

  public static deleteQuestion(questionId: string): Promise<{ ok: boolean; status: number; data: any }> {
    if (!this.isBrowser()) return Promise.resolve({ ok: false, status: 0, data: {} });
    try {
      this.setCache(
        this.questionsCache.filter((q) => q.question_id !== questionId),
        false
      );
      return this.postToServer({ action: "delete", question_id: questionId }).then((res) => {
        if (res.ok && Array.isArray(res.data?.questions)) {
          this.lastFetchAt = Date.now();
          this.setCache(res.data.questions, true);
        }
        return res;
      });
    } catch (err) {
      console.error("Failed to delete question:", err);
      return Promise.resolve({ ok: false, status: 0, data: {} });
    }
  }

  public static resetToDefault() {
    if (!this.isBrowser()) return;
    try {
      for (const key of LEGACY_STORAGE_KEYS) {
        localStorage.removeItem(key);
      }
      this.setCache([], false);
      this.postToServer({ action: "clear_all" }).then((res) => {
        if (res.ok && Array.isArray(res.data?.questions)) {
          this.setCache(res.data.questions, true);
        }
      });
    } catch (err) {
      console.error(err);
    }
  }
}
