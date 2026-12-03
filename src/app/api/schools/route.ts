import { NextResponse } from "next/server";
import { readUniversalStore, writeUniversalStore } from "@/lib/universalStore";
import {
  SCHOOLS_FILE_NAME,
  SCHOOLS_STORE_KEY,
  normalizeRegisteredSchool,
  normalizeSchoolKey,
} from "@/lib/schoolManager";
import { RegisteredSchool } from "@/types";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

function jsonResponse(payload: unknown, status = 200) {
  return NextResponse.json(payload, { status, headers: NO_STORE_HEADERS });
}

function sanitizeList(raw: unknown): RegisteredSchool[] {
  const arr = Array.isArray(raw) ? raw : [];
  return arr
    .map((item) => normalizeRegisteredSchool(item as Partial<RegisteredSchool>))
    .filter((item): item is RegisteredSchool => Boolean(item))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function GET() {
  try {
    const raw = await readUniversalStore<RegisteredSchool[]>(
      SCHOOLS_STORE_KEY,
      SCHOOLS_FILE_NAME,
      []
    );
    const schools = sanitizeList(raw);
    return jsonResponse({ schools });
  } catch (err) {
    console.error("GET /api/schools error:", err);
    return jsonResponse({ schools: [], error: "Failed to load registered schools." }, 500);
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = (searchParams.get("id") || "").trim();
    if (!id) {
      return jsonResponse({ error: "School id is required." }, 400);
    }

    const existingRaw = await readUniversalStore<RegisteredSchool[]>(
      SCHOOLS_STORE_KEY,
      SCHOOLS_FILE_NAME,
      [],
      { throwOnRedisError: true }
    );
    const existing = sanitizeList(existingRaw);
    const next = existing.filter((s) => s.id !== id);
    await writeUniversalStore(SCHOOLS_STORE_KEY, SCHOOLS_FILE_NAME, next);
    return jsonResponse({ success: true, schools: next });
  } catch (err: any) {
    console.error("DELETE /api/schools error:", err);
    return jsonResponse({ error: err?.message || "Failed to delete school." }, 500);
  }
}

export async function POST(request: Request) {
  let body: any;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON payload." }, 400);
  }

  try {
    const action = String(body?.action || "create").toLowerCase();
    const existingRaw = await readUniversalStore<RegisteredSchool[]>(
      SCHOOLS_STORE_KEY,
      SCHOOLS_FILE_NAME,
      [],
      { throwOnRedisError: true }
    );
    const existing = sanitizeList(existingRaw);

    if (action === "delete") {
      const id = String(body?.id || "").trim();
      if (!id) {
        return jsonResponse({ error: "School id is required." }, 400);
      }
      const next = existing.filter((s) => s.id !== id);
      await writeUniversalStore(SCHOOLS_STORE_KEY, SCHOOLS_FILE_NAME, next);
      return jsonResponse({ success: true, schools: next });
    }

    const incomingRaw = body?.school || body;
    const incoming = normalizeRegisteredSchool(incomingRaw);
    if (!incoming) {
      return jsonResponse(
        { error: "Please provide a valid flight school name (minimum 2 characters)." },
        400
      );
    }

    const incomingKey = normalizeSchoolKey(incoming.displayName || incoming.name);

    if (action === "update") {
      const targetId = String(incomingRaw?.id || incoming.id || "").trim();
      const targetIndex = existing.findIndex((s) => s.id === targetId);
      if (targetIndex === -1) {
        return jsonResponse({ error: "Flight school not found." }, 404);
      }

      const mergedUpdate = normalizeRegisteredSchool({
        ...existing[targetIndex],
        ...incomingRaw,
        id: existing[targetIndex].id,
        createdAt: existing[targetIndex].createdAt,
        updatedAt: new Date().toISOString(),
      });
      if (!mergedUpdate) {
        return jsonResponse({ error: "Invalid school update payload." }, 400);
      }

      const mergedKey = normalizeSchoolKey(mergedUpdate.displayName || mergedUpdate.name);
      const duplicate = existing.find(
        (s) =>
          s.id !== mergedUpdate.id &&
          normalizeSchoolKey(s.displayName || s.name) === mergedKey
      );
      if (duplicate) {
        return jsonResponse(
          { error: `Another registered school already uses the name "${duplicate.displayName}".` },
          409
        );
      }

      const next = [...existing];
      next[targetIndex] = mergedUpdate;
      next.sort((a, b) => a.name.localeCompare(b.name));
      await writeUniversalStore(SCHOOLS_STORE_KEY, SCHOOLS_FILE_NAME, next);
      return jsonResponse({ success: true, school: mergedUpdate, schools: next });
    }

    // Create / upsert
    const existingById = existing.find((s) => s.id === incoming.id);
    const duplicateByName = existing.find(
      (s) =>
        s.id !== incoming.id &&
        normalizeSchoolKey(s.displayName || s.name) === incomingKey
    );
    if (duplicateByName) {
      return jsonResponse(
        { error: `A flight school named "${duplicateByName.displayName}" is already registered.` },
        409
      );
    }

    const now = new Date().toISOString();
    const savedSchool: RegisteredSchool = existingById
      ? { ...existingById, ...incoming, updatedAt: now }
      : { ...incoming, createdAt: incoming.createdAt || now, updatedAt: now };

    const next = existingById
      ? existing.map((s) => (s.id === savedSchool.id ? savedSchool : s))
      : [...existing, savedSchool];
    next.sort((a, b) => a.name.localeCompare(b.name));

    await writeUniversalStore(SCHOOLS_STORE_KEY, SCHOOLS_FILE_NAME, next);
    return jsonResponse({ success: true, school: savedSchool, schools: next });
  } catch (err: any) {
    console.error("POST /api/schools error:", err);
    return jsonResponse(
      { error: err?.message || "Failed to save flight school." },
      500
    );
  }
}
