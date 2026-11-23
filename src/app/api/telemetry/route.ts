import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { TestSession } from "@/types";

const DATA_DIR = path.join(process.cwd(), ".data");
const TELEMETRY_DIR = path.join(DATA_DIR, "telemetry");

const EMPTY_SUBJECT_SCORES = {
  POF_H: { code: "POF_H", score: 0, hours: 0, totalAnswered: 0 },
  ATG_H: { code: "ATG_H", score: 0, hours: 0, totalAnswered: 0 },
  FPP_H: { code: "FPP_H", score: 0, hours: 0, totalAnswered: 0 },
  ALW_H: { code: "ALW_H", score: 0, hours: 0, totalAnswered: 0 },
  MET_H: { code: "MET_H", score: 0, hours: 0, totalAnswered: 0 },
  HP_H: { code: "HP_H", score: 0, hours: 0, totalAnswered: 0 },
  NAV_H: { code: "NAV_H", score: 0, hours: 0, totalAnswered: 0 },
  COM_H: { code: "COM_H", score: 0, hours: 0, totalAnswered: 0 },
};

function ensureTelemetryDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(TELEMETRY_DIR)) {
    fs.mkdirSync(TELEMETRY_DIR, { recursive: true });
  }
}

function getTelemetryFile(userId: string) {
  const safeId = userId.replace(/[^a-zA-Z0-9_-]/g, "_");
  return path.join(TELEMETRY_DIR, `${safeId}.json`);
}

export async function GET(request: Request) {
  try {
    ensureTelemetryDir();
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId") || "usr_student_01";

    const filePath = getTelemetryFile(userId);
    if (!fs.existsSync(filePath)) {
      return NextResponse.json({ sessions: [], subjectScores: EMPTY_SUBJECT_SCORES });
    }

    const content = fs.readFileSync(filePath, "utf-8");
    return NextResponse.json(JSON.parse(content));
  } catch (err) {
    console.error("GET /api/telemetry error:", err);
    return NextResponse.json({ sessions: [], subjectScores: EMPTY_SUBJECT_SCORES });
  }
}

export async function POST(request: Request) {
  try {
    ensureTelemetryDir();
    const body = await request.json();
    const userId = body.userId || (body.session && body.session.user_id) || "usr_student_01";

    const filePath = getTelemetryFile(userId);
    let existingData: { sessions: TestSession[]; subjectScores?: any } = { sessions: [] };

    if (fs.existsSync(filePath)) {
      try {
        existingData = JSON.parse(fs.readFileSync(filePath, "utf-8"));
      } catch {}
    }

    if (body.session) {
      // Append or prepend new test session (preventing duplicate session_id)
      const existingIdx = existingData.sessions.findIndex((s) => s.session_id === body.session.session_id);
      if (existingIdx !== -1) {
        existingData.sessions[existingIdx] = body.session;
      } else {
        existingData.sessions.unshift(body.session);
      }
    }

    if (body.sessions && Array.isArray(body.sessions)) {
      existingData.sessions = body.sessions;
    }

    if (body.subjectScores) {
      existingData.subjectScores = body.subjectScores;
    }

    fs.writeFileSync(filePath, JSON.stringify(existingData, null, 2), "utf-8");
    return NextResponse.json({ success: true, count: existingData.sessions.length });
  } catch (err) {
    console.error("POST /api/telemetry error:", err);
    return NextResponse.json({ error: "Failed to persist telemetry" }, { status: 500 });
  }
}
