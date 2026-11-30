import { NextResponse } from "next/server";
import { readUniversalStore, writeUniversalStore } from "@/lib/universalStore";
import { SubTopicPerformance, TestSession } from "@/types";

export const dynamic = "force-dynamic";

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

interface StoredTelemetryPayload {
  sessions: TestSession[];
  subjectScores?: Record<string, { code: string; score: number; hours: number; totalAnswered: number }>;
  subTopicPerformance?: Record<string, SubTopicPerformance>;
  questionHistory?: Record<string, { questionId: string; attempts: number; correctCount: number; lastAttemptedAt: string }>;
  botInteractionCount?: number;
}

function telemetryStoreInfo(userId: string) {
  const safeId = userId.replace(/[^a-zA-Z0-9_-]/g, "_");
  return {
    key: `telemetry:${safeId}`,
    file: `telemetry/${safeId}.json`,
  };
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json({
        sessions: [],
        subjectScores: EMPTY_SUBJECT_SCORES,
        subTopicPerformance: {},
        questionHistory: {},
        botInteractionCount: 0,
      });
    }

    const { key, file } = telemetryStoreInfo(userId);
    const data = await readUniversalStore<StoredTelemetryPayload>(key, file, {
      sessions: [],
      subjectScores: EMPTY_SUBJECT_SCORES,
      subTopicPerformance: {},
      questionHistory: {},
      botInteractionCount: 0,
    });
    return NextResponse.json(data);
  } catch (err) {
    console.error("GET /api/telemetry error:", err);
    return NextResponse.json({
      sessions: [],
      subjectScores: EMPTY_SUBJECT_SCORES,
      subTopicPerformance: {},
      questionHistory: {},
      botInteractionCount: 0,
    });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const userId = body.userId || (body.session && body.session.user_id);
    if (!userId) {
      return NextResponse.json({ error: "userId is required" }, { status: 400 });
    }

    const { key, file } = telemetryStoreInfo(userId);
    const existingData = await readUniversalStore<StoredTelemetryPayload>(key, file, {
      sessions: [],
      subjectScores: { ...EMPTY_SUBJECT_SCORES },
      subTopicPerformance: {},
      questionHistory: {},
      botInteractionCount: 0,
    });

    if (!Array.isArray(existingData.sessions)) existingData.sessions = [];

    // Monotonic merge of test sessions — preserves user test history indefinitely across devices
    const sessionMap = new Map<string, TestSession>();
    for (const s of existingData.sessions) {
      if (s && s.session_id) sessionMap.set(s.session_id, s);
    }

    if (body.session && body.session.session_id) {
      sessionMap.set(body.session.session_id, body.session);
    }

    if (Array.isArray(body.sessions)) {
      for (const s of body.sessions) {
        if (s && s.session_id) sessionMap.set(s.session_id, s);
      }
    }

    existingData.sessions = Array.from(sessionMap.values()).sort(
      (a, b) => new Date(b.started_at || 0).getTime() - new Date(a.started_at || 0).getTime()
    );

    // Monotonic merge of subject scores (never zeroes out existing progress from a fresh device)
    if (body.subjectScores && typeof body.subjectScores === "object") {
      const mergedScores: Record<string, { code: string; score: number; hours: number; totalAnswered: number }> = {
        ...EMPTY_SUBJECT_SCORES,
        ...(existingData.subjectScores || {}),
      };
      for (const [code, incomingScore] of Object.entries(body.subjectScores as Record<string, any>)) {
        const prev = mergedScores[code];
        if (!prev || (incomingScore?.totalAnswered || 0) >= (prev.totalAnswered || 0)) {
          mergedScores[code] = incomingScore;
        }
      }
      existingData.subjectScores = mergedScores;
    }

    // Monotonic merge of sub-topic performance
    if (body.subTopicPerformance && typeof body.subTopicPerformance === "object") {
      const mergedSub = { ...(existingData.subTopicPerformance || {}) };
      for (const [subId, incomingSub] of Object.entries(body.subTopicPerformance as Record<string, SubTopicPerformance>)) {
        const prev = mergedSub[subId];
        if (!prev || (incomingSub?.total_attempted || 0) >= (prev.total_attempted || 0)) {
          mergedSub[subId] = incomingSub;
        }
      }
      existingData.subTopicPerformance = mergedSub;
    }

    // Monotonic merge of question attempt history
    if (body.questionHistory && typeof body.questionHistory === "object") {
      const mergedHist = { ...(existingData.questionHistory || {}) };
      for (const [qId, incomingHist] of Object.entries(body.questionHistory as Record<string, any>)) {
        const prev = mergedHist[qId];
        if (!prev || (incomingHist?.attempts || 0) >= (prev.attempts || 0)) {
          mergedHist[qId] = incomingHist;
        }
      }
      existingData.questionHistory = mergedHist;
    }

    if (typeof body.botInteractionCount === "number") {
      existingData.botInteractionCount = Math.max(
        existingData.botInteractionCount || 0,
        body.botInteractionCount
      );
    }

    await writeUniversalStore(key, file, existingData);
    return NextResponse.json({ success: true, count: existingData.sessions.length });
  } catch (err) {
    console.error("POST /api/telemetry error:", err);
    return NextResponse.json({ error: "Failed to persist telemetry" }, { status: 500 });
  }
}
