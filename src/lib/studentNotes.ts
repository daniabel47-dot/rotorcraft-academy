import { SubjectCode } from "@/types";
import { SUBJECTS } from "@/lib/data/subjects";
import { SubjectOverviewProgress } from "@/lib/data/subjectOverviews";

export interface StudentNote {
  id: string;
  title: string;
  content: string;
  subjectCode: SubjectCode | "GENERAL";
  pinned?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OverviewNoteEntry {
  subjectCode: SubjectCode;
  content: string;
  updatedAt?: string;
}

const CUSTOM_NOTES_PREFIX = "rotorcraft_student_custom_notes_v1";
const OVERVIEW_NOTES_META_PREFIX = "rotorcraft_overview_notes_meta_v1";

export const STUDY_NOTES_UPDATED_EVENT = "rotorcraft_study_notes_updated";

function safeUserKey(prefix: string, userId: string | undefined): string {
  const uid = (userId || "guest").replace(/[^a-zA-Z0-9_-]/g, "_");
  return `${prefix}:${uid}`;
}

function generateNoteId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `note_${crypto.randomUUID()}`;
  }
  return `note_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

let pendingSyncTimer: ReturnType<typeof setTimeout> | null = null;

function dispatchNotesUpdated(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(STUDY_NOTES_UPDATED_EVENT));
  }
}

function getOverviewMetaMap(userId: string | undefined): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(safeUserKey(OVERVIEW_NOTES_META_PREFIX, userId));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function setOverviewMetaTimestamp(userId: string | undefined, subjectCode: SubjectCode, iso?: string): void {
  if (typeof window === "undefined") return;
  try {
    const map = getOverviewMetaMap(userId);
    const code = String(subjectCode).toUpperCase();
    map[code] = iso || new Date().toISOString();
    localStorage.setItem(safeUserKey(OVERVIEW_NOTES_META_PREFIX, userId), JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

function collectAllLocalOverviewNotes(
  userId: string | undefined,
  extraSubjectCodes: SubjectCode[] = []
): Record<string, string> {
  const codes = new Set<string>(SUBJECTS.map((s) => s.code));
  for (const c of extraSubjectCodes) {
    if (c) codes.add(String(c).toUpperCase());
  }
  const metaMap = getOverviewMetaMap(userId);
  for (const c of Object.keys(metaMap)) {
    codes.add(c.toUpperCase());
  }

  const out: Record<string, string> = {};
  for (const code of Array.from(codes)) {
    const text = SubjectOverviewProgress.getNotes(userId, code);
    if (text || metaMap[code]) {
      out[code] = text;
    }
  }
  return out;
}

function scheduleServerPush(userId: string | undefined, extraSubjectCodes: SubjectCode[] = []): void {
  if (typeof window === "undefined" || !userId || userId === "guest") return;
  if (pendingSyncTimer) {
    clearTimeout(pendingSyncTimer);
  }
  pendingSyncTimer = setTimeout(() => {
    pendingSyncTimer = null;
    const customNotes = StudentNotesManager.getCustomNotes(userId);
    const overviewNotes = collectAllLocalOverviewNotes(userId, extraSubjectCodes);
    const overviewUpdatedAt = getOverviewMetaMap(userId);

    fetch("/api/student-notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
      keepalive: true,
      body: JSON.stringify({
        userId,
        customNotes,
        overviewNotes,
        overviewUpdatedAt,
      }),
    }).catch(() => {
      // Offline / transient network errors keep local copy intact
    });
  }, 450);
}

export const StudentNotesManager = {
  getCustomNotes(userId: string | undefined): StudentNote[] {
    if (typeof window === "undefined") return [];
    try {
      const raw = localStorage.getItem(safeUserKey(CUSTOM_NOTES_PREFIX, userId));
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((item): item is StudentNote => Boolean(item && typeof item.id === "string"))
        .sort((a, b) => {
          if (Boolean(a.pinned) !== Boolean(b.pinned)) {
            return a.pinned ? -1 : 1;
          }
          return new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime();
        });
    } catch {
      return [];
    }
  },

  saveCustomNotes(userId: string | undefined, notes: StudentNote[], options?: { skipPush?: boolean }): void {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(safeUserKey(CUSTOM_NOTES_PREFIX, userId), JSON.stringify(notes));
      dispatchNotesUpdated();
      if (!options?.skipPush) {
        scheduleServerPush(userId);
      }
    } catch {
      // ignore storage errors
    }
  },

  createNote(
    userId: string | undefined,
    input: {
      title: string;
      content: string;
      subjectCode: SubjectCode | "GENERAL";
      pinned?: boolean;
    }
  ): StudentNote {
    const now = new Date().toISOString();
    const note: StudentNote = {
      id: generateNoteId(),
      title: input.title.trim() || "Untitled Study Note",
      content: input.content,
      subjectCode: input.subjectCode || "GENERAL",
      pinned: Boolean(input.pinned),
      createdAt: now,
      updatedAt: now,
    };
    const existing = this.getCustomNotes(userId);
    this.saveCustomNotes(userId, [note, ...existing]);
    return note;
  },

  updateNote(
    userId: string | undefined,
    noteId: string,
    patch: Partial<Pick<StudentNote, "title" | "content" | "subjectCode" | "pinned">>
  ): StudentNote | null {
    const existing = this.getCustomNotes(userId);
    let updated: StudentNote | null = null;
    const next = existing.map((n) => {
      if (n.id !== noteId) return n;
      updated = {
        ...n,
        ...patch,
        title:
          patch.title !== undefined
            ? patch.title.trim() || "Untitled Study Note"
            : n.title,
        updatedAt: new Date().toISOString(),
      };
      return updated;
    });
    if (updated) {
      this.saveCustomNotes(userId, next);
    }
    return updated;
  },

  togglePin(userId: string | undefined, noteId: string): StudentNote | null {
    const existing = this.getCustomNotes(userId);
    const target = existing.find((n) => n.id === noteId);
    if (!target) return null;
    return this.updateNote(userId, noteId, { pinned: !target.pinned });
  },

  deleteNote(userId: string | undefined, noteId: string): void {
    const existing = this.getCustomNotes(userId);
    const next = existing.filter((n) => n.id !== noteId);
    this.saveCustomNotes(userId, next);
  },

  getOverviewNotes(userId: string | undefined, subjectCodes: SubjectCode[]): OverviewNoteEntry[] {
    if (typeof window === "undefined") return [];
    const metaMap = getOverviewMetaMap(userId);
    const entries: OverviewNoteEntry[] = [];

    for (const code of subjectCodes) {
      const content = SubjectOverviewProgress.getNotes(userId, code);
      if (content.trim().length > 0) {
        entries.push({
          subjectCode: code,
          content,
          updatedAt: metaMap[String(code).toUpperCase()],
        });
      }
    }

    return entries.sort((a, b) => {
      const ta = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
      const tb = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
      return tb - ta;
    });
  },

  saveOverviewNote(
    userId: string | undefined,
    subjectCode: SubjectCode,
    content: string,
    options?: { skipPush?: boolean }
  ): void {
    SubjectOverviewProgress.saveNotes(userId, subjectCode, content);
    setOverviewMetaTimestamp(userId, subjectCode);
    dispatchNotesUpdated();
    if (!options?.skipPush) {
      scheduleServerPush(userId, [subjectCode]);
    }
  },

  getTotalNoteCount(userId: string | undefined, subjectCodes?: SubjectCode[]): number {
    if (typeof window === "undefined") return 0;
    const customCount = this.getCustomNotes(userId).length;
    const codes =
      subjectCodes && subjectCodes.length > 0
        ? subjectCodes
        : SUBJECTS.map((s) => s.code);
    const overviewCount = this.getOverviewNotes(userId, codes).length;
    return customCount + overviewCount;
  },

  async syncWithServer(userId: string | undefined): Promise<void> {
    if (typeof window === "undefined" || !userId || userId === "guest") return;
    try {
      const res = await fetch(`/api/student-notes?userId=${encodeURIComponent(userId)}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();

      // Merge custom notes (keep newest updatedAt per id)
      const localNotes = this.getCustomNotes(userId);
      const serverNotes: StudentNote[] = Array.isArray(data?.customNotes) ? data.customNotes : [];

      const byId = new Map<string, StudentNote>();
      for (const n of serverNotes) {
        if (n?.id) byId.set(n.id, n);
      }
      let localHasNewer = false;
      for (const n of localNotes) {
        const prev = byId.get(n.id);
        if (!prev) {
          byId.set(n.id, n);
          localHasNewer = true;
        } else {
          const prevTime = new Date(prev.updatedAt || 0).getTime();
          const localTime = new Date(n.updatedAt || 0).getTime();
          if (localTime > prevTime) {
            byId.set(n.id, n);
            localHasNewer = true;
          }
        }
      }

      const mergedNotes = Array.from(byId.values());
      const changedCustom =
        mergedNotes.length !== localNotes.length ||
        JSON.stringify(mergedNotes) !== JSON.stringify(localNotes);

      if (changedCustom) {
        this.saveCustomNotes(userId, mergedNotes, { skipPush: true });
      }

      // Merge overview notes
      const serverOverview: Record<string, string> =
        data?.overviewNotes && typeof data.overviewNotes === "object" ? data.overviewNotes : {};
      const serverOverviewMeta: Record<string, string> =
        data?.overviewUpdatedAt && typeof data.overviewUpdatedAt === "object"
          ? data.overviewUpdatedAt
          : {};
      const localOverviewMeta = getOverviewMetaMap(userId);

      let changedOverview = false;
      for (const [code, serverText] of Object.entries(serverOverview)) {
        const localText = SubjectOverviewProgress.getNotes(userId, code);
        const serverTs = serverOverviewMeta[code] ? new Date(serverOverviewMeta[code]).getTime() : 0;
        const localTs = localOverviewMeta[code] ? new Date(localOverviewMeta[code]).getTime() : 0;

        if ((!localText && serverText) || (serverTs > localTs && serverText !== localText)) {
          SubjectOverviewProgress.saveNotes(userId, code, serverText);
          if (serverOverviewMeta[code]) {
            setOverviewMetaTimestamp(userId, code, serverOverviewMeta[code]);
          }
          changedOverview = true;
        } else if (localText && localText !== serverText && localTs >= serverTs) {
          localHasNewer = true;
        }
      }

      if (changedOverview) {
        dispatchNotesUpdated();
      }

      if (localHasNewer) {
        scheduleServerPush(userId);
      }
    } catch {
      // Ignore sync failures gracefully
    }
  },
};
