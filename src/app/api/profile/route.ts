import { NextResponse } from "next/server";
import fs from "fs";
import { resolveDataFile } from "@/lib/serverDataDir";
import { DEMO_USER_IDS } from "@/lib/userManager";
import { UserProfile } from "@/types";

export const dynamic = "force-dynamic";

function getUserProfileFile(userId: string) {
  const safeId = userId.replace(/[^a-zA-Z0-9_-]/g, "_");
  return resolveDataFile(`profiles/${safeId}.json`);
}

export async function GET(request: Request) {
  try {
    const usersFile = resolveDataFile("users.json");
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    if (!userId || DEMO_USER_IDS.has(userId)) {
      return NextResponse.json({ error: "User profile not found" }, { status: 404 });
    }

    const userFile = getUserProfileFile(userId);
    if (fs.existsSync(userFile)) {
      const data = fs.readFileSync(userFile, "utf-8");
      return NextResponse.json(JSON.parse(data));
    }

    if (fs.existsSync(usersFile)) {
      try {
        const users: UserProfile[] = JSON.parse(fs.readFileSync(usersFile, "utf-8"));
        const matched = users.find((u) => u.id === userId && !u.isDemo);
        if (matched) {
          return NextResponse.json(matched);
        }
      } catch {}
    }

    return NextResponse.json(
      { error: `User profile not found for userId: ${userId}` },
      { status: 404 }
    );
  } catch (err) {
    console.error("GET /api/profile error:", err);
    return NextResponse.json({ error: "Failed to load profile" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const usersFile = resolveDataFile("users.json");
    const body: UserProfile = await request.json();

    if (!body || !body.id || DEMO_USER_IDS.has(body.id) || body.isDemo) {
      return NextResponse.json({ error: "Invalid profile payload" }, { status: 400 });
    }

    const userFile = getUserProfileFile(body.id);
    let mergedBody: UserProfile = { ...body };
    if (fs.existsSync(userFile)) {
      try {
        const existingProfile: UserProfile = JSON.parse(fs.readFileSync(userFile, "utf-8"));
        if (existingProfile.hasCompletedTour || existingProfile.tourCompletedAt) {
          mergedBody = {
            ...mergedBody,
            hasCompletedTour: true,
            tourCompletedAt: existingProfile.tourCompletedAt || mergedBody.tourCompletedAt,
          };
        }
      } catch {}
    }
    fs.writeFileSync(userFile, JSON.stringify(mergedBody, null, 2), "utf-8");

    if (fs.existsSync(usersFile)) {
      try {
        const users: UserProfile[] = JSON.parse(fs.readFileSync(usersFile, "utf-8"));
        const idx = users.findIndex((u) => u.id === mergedBody.id);
        if (idx !== -1) {
          const prev = users[idx];
          users[idx] = {
            ...prev,
            ...mergedBody,
            hasCompletedTour: Boolean(prev.hasCompletedTour || mergedBody.hasCompletedTour) || undefined,
            tourCompletedAt: prev.tourCompletedAt || mergedBody.tourCompletedAt,
          };
          fs.writeFileSync(usersFile, JSON.stringify(users, null, 2), "utf-8");
        }
      } catch (e) {
        console.error("Failed to sync profile update into users.json:", e);
      }
    }

    return NextResponse.json({ success: true, profile: mergedBody });
  } catch (err) {
    console.error("POST /api/profile error:", err);
    return NextResponse.json({ error: "Failed to persist profile" }, { status: 500 });
  }
}
