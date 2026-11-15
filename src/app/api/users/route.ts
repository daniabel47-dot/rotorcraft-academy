import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { INITIAL_USERS } from "@/lib/userManager";
import { UserProfile } from "@/types";

const DATA_DIR = path.join(process.cwd(), ".data");
const USERS_FILE = path.join(DATA_DIR, "users.json");

function ensureDataFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(USERS_FILE)) {
    fs.writeFileSync(USERS_FILE, JSON.stringify(INITIAL_USERS, null, 2), "utf-8");
  }
}

export async function GET() {
  try {
    ensureDataFile();
    const data = fs.readFileSync(USERS_FILE, "utf-8");
    return NextResponse.json(JSON.parse(data));
  } catch (err) {
    console.error("GET /api/users error:", err);
    return NextResponse.json(INITIAL_USERS);
  }
}

export async function POST(request: Request) {
  try {
    ensureDataFile();
    const body = await request.json();

    const existingRaw = fs.readFileSync(USERS_FILE, "utf-8");
    let existingUsers: UserProfile[] = [];
    try {
      existingUsers = JSON.parse(existingRaw);
      if (!Array.isArray(existingUsers)) existingUsers = [...INITIAL_USERS];
    } catch {
      existingUsers = [...INITIAL_USERS];
    }

    if (Array.isArray(body)) {
      // Merge by user id (or email) to ensure no existing user or newly added user is lost
      const userMap = new Map<string, UserProfile>();

      // Load existing users from server file
      existingUsers.forEach((u) => {
        if (u.id) userMap.set(u.id, u);
      });

      // Overlay and insert incoming users
      body.forEach((u: UserProfile) => {
        if (u.id) {
          const prev = userMap.get(u.id);
          userMap.set(u.id, {
            ...prev,
            ...u,
            access_expires_at: u.access_expires_at || "2099-12-31T23:59:59Z",
            access_until_revoked: true,
          });
        }
      });

      const merged = Array.from(userMap.values());
      fs.writeFileSync(USERS_FILE, JSON.stringify(merged, null, 2), "utf-8");
      return NextResponse.json({ success: true, count: merged.length, users: merged });
    } else if (body && typeof body === "object" && body.id) {
      // Single user update or addition
      const singleUser: UserProfile = {
        ...body,
        access_expires_at: body.access_expires_at || "2099-12-31T23:59:59Z",
        access_until_revoked: true,
      };

      const idx = existingUsers.findIndex((u) => u.id === singleUser.id || u.email.toLowerCase() === singleUser.email.toLowerCase());
      if (idx !== -1) {
        existingUsers[idx] = { ...existingUsers[idx], ...singleUser };
      } else {
        existingUsers.unshift(singleUser);
      }

      fs.writeFileSync(USERS_FILE, JSON.stringify(existingUsers, null, 2), "utf-8");
      return NextResponse.json({ success: true, count: existingUsers.length, users: existingUsers });
    }

    return NextResponse.json({ error: "Invalid data format" }, { status: 400 });
  } catch (err) {
    console.error("POST /api/users error:", err);
    return NextResponse.json({ error: "Failed to persist users" }, { status: 500 });
  }
}
