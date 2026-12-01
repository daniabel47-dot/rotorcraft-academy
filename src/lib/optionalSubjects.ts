import { Subject, SubjectCode, SubTopic } from "@/types";
import { SUBJECTS, isMandatorySubjectCode } from "./data/subjects";

export const OPTIONAL_SUBJECTS_STORE_KEY = "optional_subjects";
export const OPTIONAL_SUBJECTS_FILE_NAME = "optional_subjects.json";

export function normalizeOptionalSubjectCode(raw: string): string {
  const cleaned = String(raw || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 20);
  return cleaned || `OPT_${Date.now().toString().slice(-4)}`;
}

export function normalizeOptionalSubject(raw: Partial<Subject>): Subject | null {
  const name = String(raw?.name || "").trim();
  if (!name) return null;
  const code = normalizeOptionalSubjectCode(raw?.code || name);
  if (isMandatorySubjectCode(code)) return null;

  const shortName = String(raw?.shortName || "").trim() || name.slice(0, 28);
  const description =
    String(raw?.description || "").trim() ||
    `Optional helicopter reference & study topic (${name}). Not required for SACAA readiness or sign-off.`;

  const rawTopics = Array.isArray(raw?.subTopics) ? raw.subTopics : [];
  const subTopics: SubTopic[] =
    rawTopics.length > 0
      ? rawTopics
          .map((t, idx) => ({
            id:
              String(t?.id || "").trim() ||
              `${code}_CH${idx + 1}_${String(t?.name || "TOPIC")
                .toUpperCase()
                .replace(/[^A-Z0-9]+/g, "_")
                .slice(0, 20)}`,
            name: String(t?.name || "").trim() || `Topic ${idx + 1}`,
            description: String(t?.description || "").trim() || `${name} study topic.`,
          }))
          .filter((t) => Boolean(t.name))
      : [
          {
            id: `${code}_GENERAL`,
            name: "Chapter 1: Core Reference & Procedures",
            description: `Core concepts and operational procedures from ${name}.`,
          },
        ];

  return {
    code,
    name,
    shortName,
    iconName: String(raw?.iconName || "BookOpen"),
    description,
    subTopics,
    sacaaQuestionCount: 0,
    timeLimitMinutes: 0,
    isOptional: true,
    createdAt: raw?.createdAt || new Date().toISOString(),
  };
}

/**
 * Client-side authoritative cache for admin-created optional subjects.
 * Always synced from `/api/optional-subjects` (universal Redis/server store).
 */
export class OptionalSubjectManager {
  private static cache: Subject[] = [];
  private static inFlight: Promise<Subject[]> | null = null;
  private static lastFetchAt = 0;

  private static isBrowser(): boolean {
    return typeof window !== "undefined";
  }

  public static getOptionalSubjects(): Subject[] {
    return this.cache;
  }

  public static getAllSubjects(): Subject[] {
    return [...SUBJECTS, ...this.cache];
  }

  public static findSubject(code?: SubjectCode | null): Subject | undefined {
    if (!code) return undefined;
    return (
      SUBJECTS.find((s) => s.code === code) ||
      this.cache.find((s) => s.code === code)
    );
  }

  public static isOptionalSubject(code?: SubjectCode | null): boolean {
    if (!code) return false;
    return !isMandatorySubjectCode(code);
  }

  private static setCache(list: Subject[]): void {
    this.cache = Array.isArray(list) ? list : [];
    if (this.isBrowser()) {
      window.dispatchEvent(new Event("rotorcraft_optional_subjects_updated"));
    }
  }

  public static async fetchFromServer(options?: { force?: boolean }): Promise<Subject[]> {
    if (!this.isBrowser()) return [];
    if (this.inFlight) return this.inFlight;
    if (!options?.force && this.cache.length > 0 && Date.now() - this.lastFetchAt < 2000) {
      return this.cache;
    }

    const req = (async () => {
      try {
        const res = await fetch("/api/optional-subjects", { cache: "no-store" });
        this.lastFetchAt = Date.now();
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data?.subjects)) {
            this.setCache(data.subjects);
            return this.cache;
          }
        }
      } catch {}
      return this.cache;
    })();

    this.inFlight = req;
    try {
      return await req;
    } finally {
      this.inFlight = null;
    }
  }

  public static async createSubject(payload: {
    code?: string;
    name: string;
    shortName?: string;
    description?: string;
    subTopics?: SubTopic[];
  }): Promise<{ ok: boolean; subject?: Subject; subjects?: Subject[]; error?: string }> {
    try {
      const res = await fetch("/api/optional-subjects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create", subject: payload }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data.error || "Could not create optional subject." };
      }
      if (Array.isArray(data.subjects)) {
        this.lastFetchAt = Date.now();
        this.setCache(data.subjects);
      }
      return { ok: true, subject: data.subject, subjects: data.subjects };
    } catch (err: any) {
      return { ok: false, error: err?.message || "Network error creating optional subject." };
    }
  }

  public static async deleteSubject(code: string): Promise<{ ok: boolean; error?: string }> {
    try {
      const res = await fetch("/api/optional-subjects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete", code }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data.error || "Could not remove optional subject." };
      }
      if (Array.isArray(data.subjects)) {
        this.lastFetchAt = Date.now();
        this.setCache(data.subjects);
      }
      return { ok: true };
    } catch (err: any) {
      return { ok: false, error: err?.message || "Network error removing optional subject." };
    }
  }
}
