import { NextResponse } from "next/server";
import fs from "fs";
import { DEFAULT_STUDENT_PROFILE } from "@/lib/profileManager";
import { resolveDataFile } from "@/lib/serverDataDir";
import { UserProfile } from "@/types";

export const dynamic = "force-dynamic";

function getUserProfileFile(userId: string) {
  const safeId = userId.replace(/[^a-zA-Z0-9_-]/g, "_");
  return resolveDataFile(`profiles/${safeId}.json`);
}

export async function GET(request: Request) {
  try {
    const profileFile = resolveDataFile("profile.json");
    const usersFile = resolveDataFile("users.json");
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    // 1. If specific userId requested, check user profile file
    if (userId) {
      const userFile = getUserProfileFile(userId);
      if (fs.existsSync(userFile)) {
        const data = fs.readFileSync(userFile, "utf-8");
        return NextResponse.json(JSON.parse(data));
      }

      // Fallback: check users.json
      if (fs.existsSync(usersFile)) {
        try {
          const users: UserProfile[] = JSON.parse(fs.readFileSync(usersFile, "utf-8"));
          const matched = users.find((u) => u.id === userId);
          if (matched) {
            return NextResponse.json(matched);
          }
        } catch {}
      }

      // If a specific userId was requested and not found, return 404 instead of returning the demo profile!
      return NextResponse.json(
        { error: `User profile not found for userId: ${userId}` },
        { status: 404 }
      );
    }

    // 2. Default profile file (only when no specific userId was requested)
    if (fs.existsSync(profileFile)) {
      const data = fs.readFileSync(profileFile, "utf-8");
      return NextResponse.json(JSON.parse(data));
    }

    return NextResponse.json(DEFAULT_STUDENT_PROFILE);
  } catch (err) {
    console.error("GET /api/profile error:", err);
    return NextResponse.json(DEFAULT_STUDENT_PROFILE);
  }
}

export async function POST(request: Request) {
  try {
    const profileFile = resolveDataFile("profile.json");
    const usersFile = resolveDataFile("users.json");
    const body: UserProfile = await request.json();

    if (!body || !body.id) {
      return NextResponse.json({ error: "Invalid profile payload: id required" }, { status: 400 });
    }

    // 1. Save to user-specific profile file
    const userFile = getUserProfileFile(body.id);
    fs.writeFileSync(userFile, JSON.stringify(body, null, 2), "utf-8");

    // 2. Only keep default profile.json updated for the demo student (usr_student_01)
    if (body.id === "usr_student_01") {
      fs.writeFileSync(profileFile, JSON.stringify(body, null, 2), "utf-8");
    }

    // 3. Keep users.json in sync with this user's profile updates
    if (fs.existsSync(usersFile)) {
      try {
        const users: UserProfile[] = JSON.parse(fs.readFileSync(usersFile, "utf-8"));
        const idx = users.findIndex((u) => u.id === body.id);
        if (idx !== -1) {
          users[idx] = { ...users[idx], ...body };
          fs.writeFileSync(usersFile, JSON.stringify(users, null, 2), "utf-8");
        }
      } catch (e) {
        console.error("Failed to sync profile update into users.json:", e);
      }
    }

    return NextResponse.json({ success: true, profile: body });
  } catch (err) {
    console.error("POST /api/profile error:", err);
    return NextResponse.json({ error: "Failed to persist profile" }, { status: 500 });
  }
}
