import { NextResponse } from "next/server";
import { readUniversalStore, writeUniversalStore } from "@/lib/universalStore";
import { isUserDeletedOnServer, safeStorageId } from "@/lib/userStoreServer";
import type { StudentNote } from "@/lib/studentNotes";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

interface StoredStudentNotesPayload {
  customNotes: StudentNote[];
  overviewNotes: Record<string, string>;
  overviewUpdatedAt: Record<string, string>;
  updatedAt: string;
}

function emptyPayload(): StoredStudentNotesPayload {
  return {
    customNotes: [],
    overviewNotes: {},
    overviewUpdatedAt: {},
    updatedAt: new Date(0).toISOString(),
  };
}

function jsonResponse(payload: unknown, status = 200) {
  return NextResponse.json(payload, { status, headers: NO_STORE_HEADERS });
}

function notesStoreInfo(userId: string) {
  const safeId = safeStorageId(userId);
  return {
    key: `student_notes:${safeId}`,
    file: `student_notes/${safeId}.json`,
  };
}

function sanitizeCustomNotes(raw: unknown): StudentNote[] {
  if (!Array.isArray(raw)) return [];
  const result: StudentNote[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    const id = typeof obj.id === "string" ? obj.id.trim() : "";
    if (!id) continue;
    const title = typeof obj.title === "string" ? obj.title.slice(0, 200) : "Untitled Note";
    const content = typeof obj.content === "string" ? obj.content.slice(0, 25000) : "";
    const subjectCode =
      typeof obj.subjectCode === "string" && obj.subjectCode.trim()
        ? obj.subjectCode.trim().toUpperCase()
        : "GENERAL";
    const createdAt =
      typeof obj.createdAt === "string" && obj.createdAt
        ? obj.createdAt
        : new Date().toISOString();
    const updatedAt =
      typeof obj.updatedAt === "string" && obj.updatedAt ? obj.updatedAt : createdAt;

    result.push({
      id,
      title,
      content,
      subjectCode,
      pinned: Boolean(obj.pinned),
      createdAt,
      updatedAt,
    });
  }
  return result.slice(0, 500);
}

function sanitizeStringMap(raw: unknown, maxLen: number): Record<string, string> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const key = String(k || "").trim().toUpperCase();
    if (!key) continue;
    if (typeof v === "string") {
      out[key] = v.slice(0, maxLen);
    }
  }
  return out;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    if (!userId || userId === "guest") {
      return jsonResponse(emptyPayload());
    }

    if (await isUserDeletedOnServer(userId)) {
      return jsonResponse({ error: "User account deleted", deleted: true }, 410);
    }

    const { key, file } = notesStoreInfo(userId);
    const data = await readUniversalStore<StoredStudentNotesPayload>(
      key,
      file,
      emptyPayload(),
      { skipSeedWrite: true }
    );
    return jsonResponse({
      customNotes: Array.isArray(data?.customNotes) ? data.customNotes : [],
      overviewNotes: data?.overviewNotes && typeof data.overviewNotes === "object" ? data.overviewNotes : {},
      overviewUpdatedAt:
        data?.overviewUpdatedAt && typeof data.overviewUpdatedAt === "object"
          ? data.overviewUpdatedAt
          : {},
      updatedAt: data?.updatedAt || new Date(0).toISOString(),
    });
  } catch (err) {
    console.error("GET /api/student-notes error:", err);
    return jsonResponse({ error: "Student notes temporarily unavailable" }, 503);
  }
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON payload" }, 400);
  }

  try {
    const userId = typeof body.userId === "string" ? body.userId.trim() : "";
    if (!userId || userId === "guest") {
      return jsonResponse({ error: "userId is required" }, 400);
    }

    if (await isUserDeletedOnServer(userId)) {
      return jsonResponse({ error: "User account deleted", deleted: true }, 410);
    }

    const { key, file } = notesStoreInfo(userId);
    const existing = await readUniversalStore<StoredStudentNotesPayload>(
      key,
      file,
      emptyPayload(),
      { skipSeedWrite: true }
    );

    const nextPayload: StoredStudentNotesPayload = {
      customNotes:
        body.customNotes !== undefined
          ? sanitizeCustomNotes(body.customNotes)
          : Array.isArray(existing?.customNotes)
          ? existing.customNotes
          : [],
      overviewNotes:
        body.overviewNotes !== undefined
          ? {
              ...(existing?.overviewNotes || {}),
              ...sanitizeStringMap(body.overviewNotes, 25000),
            }
          : existing?.overviewNotes || {},
      overviewUpdatedAt:
        body.overviewUpdatedAt !== undefined
          ? {
              ...(existing?.overviewUpdatedAt || {}),
              ...sanitizeStringMap(body.overviewUpdatedAt, 64),
            }
          : existing?.overviewUpdatedAt || {},
      updatedAt: new Date().toISOString(),
    };

    await writeUniversalStore(key, file, nextPayload);
    return jsonResponse(nextPayload);
  } catch (err) {
    console.error("POST /api/student-notes error:", err);
    return jsonResponse({ error: "Failed to save student notes" }, 503);
  }
}
