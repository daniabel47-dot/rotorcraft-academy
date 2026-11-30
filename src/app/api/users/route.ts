import { NextResponse } from "next/server";
import { INITIAL_USERS, SUPER_ADMIN_USER, DEMO_USER_IDS } from "@/lib/userManager";
import { readUniversalStore, writeUniversalStore } from "@/lib/universalStore";
import { UserProfile } from "@/types";

export const dynamic = "force-dynamic";

const STORE_KEY = "users";
const FILE_NAME = "users.json";

function sanitizeUsersList(list: UserProfile[]): UserProfile[] {
  const emailSeen = new Map<string, UserProfile>();
  for (const u of list) {
    if (!u || !u.id || DEMO_USER_IDS.has(u.id) || u.isDemo) continue;
    const cleanEmail = (u.email || "").trim().toLowerCase();
    if (!cleanEmail) continue;
    if (!emailSeen.has(cleanEmail)) {
      emailSeen.set(cleanEmail, u);
    }
  }
  if (!emailSeen.has(SUPER_ADMIN_USER.email.toLowerCase())) {
    emailSeen.set(SUPER_ADMIN_USER.email.toLowerCase(), { ...SUPER_ADMIN_USER });
  }
  return Array.from(emailSeen.values());
}

export async function GET() {
  try {
    const raw = await readUniversalStore<UserProfile[]>(STORE_KEY, FILE_NAME, INITIAL_USERS);
    const clean = sanitizeUsersList(Array.isArray(raw) ? raw : INITIAL_USERS);
    return NextResponse.json(clean);
  } catch (err) {
    console.error("GET /api/users error:", err);
    return NextResponse.json(INITIAL_USERS);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const existingRaw = await readUniversalStore<UserProfile[]>(STORE_KEY, FILE_NAME, INITIAL_USERS);
    const existingUsers = Array.isArray(existingRaw) ? existingRaw : [...INITIAL_USERS];

    if (body && typeof body === "object" && !Array.isArray(body) && body.action === "delete" && body.id) {
      if (body.id === SUPER_ADMIN_USER.id) {
        return NextResponse.json({ error: "Primary Super Admin cannot be deleted." }, { status: 400 });
      }
      const filtered = sanitizeUsersList(existingUsers.filter((u) => u.id !== body.id));
      await writeUniversalStore(STORE_KEY, FILE_NAME, filtered);
      return NextResponse.json({ success: true, count: filtered.length, users: filtered });
    }

    if (Array.isArray(body)) {
      const userMap = new Map<string, UserProfile>();

      existingUsers.forEach((u) => {
        if (u.id && !DEMO_USER_IDS.has(u.id) && !u.isDemo) userMap.set(u.id, u);
      });

      body.forEach((u: UserProfile) => {
        if (!u.id || DEMO_USER_IDS.has(u.id) || u.isDemo) return;
        const prev = userMap.get(u.id);
        userMap.set(u.id, {
          ...prev,
          ...u,
          hasCompletedTour: Boolean(prev?.hasCompletedTour || u.hasCompletedTour) || undefined,
          tourCompletedAt: prev?.tourCompletedAt || u.tourCompletedAt,
          access_expires_at: u.access_expires_at || "2099-12-31T23:59:59Z",
        });
      });

      const merged = sanitizeUsersList(Array.from(userMap.values()));
      await writeUniversalStore(STORE_KEY, FILE_NAME, merged);
      return NextResponse.json({ success: true, count: merged.length, users: merged });
    } else if (body && typeof body === "object" && body.id) {
      if (DEMO_USER_IDS.has(body.id) || body.isDemo) {
        return NextResponse.json({ error: "Demo profiles are disabled" }, { status: 400 });
      }

      const singleUser: UserProfile = {
        ...body,
        access_expires_at: body.access_expires_at || "2099-12-31T23:59:59Z",
      };

      const cleanedExisting = existingUsers.filter((u) => u && u.id && !DEMO_USER_IDS.has(u.id) && !u.isDemo);
      const idx = cleanedExisting.findIndex((u) => u.id === singleUser.id);
      if (idx !== -1) {
        const prev = cleanedExisting[idx];
        cleanedExisting[idx] = {
          ...prev,
          ...singleUser,
          hasCompletedTour: Boolean(prev.hasCompletedTour || singleUser.hasCompletedTour) || undefined,
          tourCompletedAt: prev.tourCompletedAt || singleUser.tourCompletedAt,
        };
      } else {
        cleanedExisting.unshift(singleUser);
      }

      const merged = sanitizeUsersList(cleanedExisting);
      await writeUniversalStore(STORE_KEY, FILE_NAME, merged);
      return NextResponse.json({ success: true, count: merged.length, users: merged });
    }

    return NextResponse.json({ error: "Invalid data format" }, { status: 400 });
  } catch (err) {
    console.error("POST /api/users error:", err);
    return NextResponse.json({ error: "Failed to persist users" }, { status: 500 });
  }
}
