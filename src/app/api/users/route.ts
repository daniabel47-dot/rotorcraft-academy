import { NextResponse } from "next/server";
import fs from "fs";
import { INITIAL_USERS } from "@/lib/userManager";
import { resolveDataFile } from "@/lib/serverDataDir";
import { UserProfile } from "@/types";

export const dynamic = "force-dynamic";

function ensureDataFile(): string {
  const usersFile = resolveDataFile("users.json");
  if (!fs.existsSync(usersFile)) {
    fs.writeFileSync(usersFile, JSON.stringify(INITIAL_USERS, null, 2), "utf-8");
  }
  return usersFile;
}

export async function GET() {
  try {
    const usersFile = ensureDataFile();
    const data = fs.readFileSync(usersFile, "utf-8");
    return NextResponse.json(JSON.parse(data));
  } catch (err) {
    console.error("GET /api/users error:", err);
    return NextResponse.json(INITIAL_USERS);
  }
}

export async function POST(request: Request) {
  try {
    const usersFile = ensureDataFile();
    const body = await request.json();

    const existingRaw = fs.readFileSync(usersFile, "utf-8");
    let existingUsers: UserProfile[] = [];
    try {
      existingUsers = JSON.parse(existingRaw);
      if (!Array.isArray(existingUsers)) existingUsers = [...INITIAL_USERS];
    } catch {
      existingUsers = [...INITIAL_USERS];
    }

    if (Array.isArray(body)) {
      // Merge by user id to ensure no existing user or newly added user is lost
      const userMap = new Map<string, UserProfile>();

      // Load existing users from server file
      existingUsers.forEach((u) => {
        if (u.id) userMap.set(u.id, u);
      });

      // Overlay and insert incoming users
      body.forEach((u: UserProfile) => {
        if (u.id) {
          // Safeguard: Never let demo student usr_student_01 be overwritten with a different email
          if (u.id === "usr_student_01" && u.email && u.email.trim().toLowerCase() !== "c.vandermerwe@gmail.com") {
            return;
          }
          const prev = userMap.get(u.id);
          userMap.set(u.id, {
            ...prev,
            ...u,
            access_expires_at: u.access_expires_at || "2099-12-31T23:59:59Z",
            access_until_revoked: true,
          });
        }
      });

      // Always guarantee usr_student_01 is Christiaan van der Merwe
      const student01 = userMap.get("usr_student_01");
      if (!student01 || (student01.email && student01.email.trim().toLowerCase() !== "c.vandermerwe@gmail.com")) {
        userMap.set("usr_student_01", { ...INITIAL_USERS[0] });
      }

      // Deduplicate by email to enforce strict uniqueness across all users
      const emailSeen = new Map<string, UserProfile>();
      const finalUsers: UserProfile[] = [];

      for (const user of Array.from(userMap.values())) {
        const cleanEmail = (user.email || "").trim().toLowerCase();
        if (!cleanEmail) continue;

        if (emailSeen.has(cleanEmail)) {
          const prev = emailSeen.get(cleanEmail)!;
          // Prefer non-demo over demo
          if (!user.isDemo && prev.isDemo) {
            emailSeen.set(cleanEmail, user);
          }
          // Discard duplicate record
          continue;
        }

        emailSeen.set(cleanEmail, user);
      }

      const merged = Array.from(emailSeen.values());
      fs.writeFileSync(usersFile, JSON.stringify(merged, null, 2), "utf-8");
      return NextResponse.json({ success: true, count: merged.length, users: merged });
    } else if (body && typeof body === "object" && body.id) {
      // Single user update or addition
      const singleUser: UserProfile = {
        ...body,
        access_expires_at: body.access_expires_at || "2099-12-31T23:59:59Z",
        access_until_revoked: true,
      };

      // Safeguard: Never allow usr_student_01 to be overwritten with non-Christiaan credentials
      if (singleUser.id === "usr_student_01" && singleUser.email && singleUser.email.trim().toLowerCase() !== "c.vandermerwe@gmail.com") {
        return NextResponse.json({ error: "Cannot modify default demo cadet usr_student_01 email" }, { status: 400 });
      }

      const idx = existingUsers.findIndex((u) => u.id === singleUser.id);
      if (idx !== -1) {
        existingUsers[idx] = { ...existingUsers[idx], ...singleUser };
      } else {
        existingUsers.unshift(singleUser);
      }

      fs.writeFileSync(usersFile, JSON.stringify(existingUsers, null, 2), "utf-8");
      return NextResponse.json({ success: true, count: existingUsers.length, users: existingUsers });
    }

    return NextResponse.json({ error: "Invalid data format" }, { status: 400 });
  } catch (err) {
    console.error("POST /api/users error:", err);
    return NextResponse.json({ error: "Failed to persist users" }, { status: 500 });
  }
}
