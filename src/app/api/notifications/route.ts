import { NextResponse } from "next/server";
import { readUniversalStore, writeUniversalStore } from "@/lib/universalStore";
import { DEMO_STUDENT_OR_ATO_IDS } from "@/lib/userManager";
import { AdminNotification } from "@/lib/adminNotifications";

export const dynamic = "force-dynamic";

const STORE_KEY = "admin_notifications";
const FILE_NAME = "admin_notifications.json";

function sanitizeNotifications(list: AdminNotification[]): AdminNotification[] {
  const map = new Map<string, AdminNotification>();
  for (const n of list) {
    if (!n || !n.id || n.id.includes("_demo") || n.isDemo) continue;
    if (n.userId && DEMO_STUDENT_OR_ATO_IDS.has(n.userId)) continue;
    map.set(n.id, n);
  }
  return Array.from(map.values()).slice(0, 200);
}

export async function GET() {
  try {
    const raw = await readUniversalStore<AdminNotification[]>(STORE_KEY, FILE_NAME, []);
    return NextResponse.json(sanitizeNotifications(Array.isArray(raw) ? raw : []));
  } catch (err) {
    console.error("GET /api/notifications error:", err);
    return NextResponse.json([]);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!Array.isArray(body)) {
      return NextResponse.json({ error: "Expected notifications array" }, { status: 400 });
    }
    const existingRaw = await readUniversalStore<AdminNotification[]>(STORE_KEY, FILE_NAME, []);
    const existingReadIds = new Set(
      (Array.isArray(existingRaw) ? existingRaw : [])
        .filter((n) => n && n.id && n.read)
        .map((n) => n.id)
    );
    const clean = sanitizeNotifications(body).map((n) =>
      existingReadIds.has(n.id) ? { ...n, read: true } : n
    );
    await writeUniversalStore(STORE_KEY, FILE_NAME, clean);
    return NextResponse.json({ success: true, count: clean.length, notifications: clean });
  } catch (err) {
    console.error("POST /api/notifications error:", err);
    return NextResponse.json({ error: "Failed to persist admin notifications" }, { status: 500 });
  }
}
