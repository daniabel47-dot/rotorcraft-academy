import { NextResponse } from "next/server";
import { readUniversalStore, writeUniversalStore } from "@/lib/universalStore";
import { isUserDeletedOnServer, safeStorageId } from "@/lib/userStoreServer";
import { SubTopicPerformance, TestSession } from "@/types";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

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
  totalStudyHours?: number;
  /** Active study seconds spent in Subject Study Overviews & interactive modules (counts toward study time, NEVER affects scores) */
  overviewStudySeconds?: Record<string, number>;
  /** Active platform time seconds broken down by category (overview, practice, mock, rag, other) */
  activitySeconds?: {
    overview?: number;
    practice?: number;
    mock?: number;
    rag?: number;
    other?: number;
  };
  activityUpdatedAt?: string;
  /** Completed / reviewed Study Overview section IDs per subject code (synced for Superadmin visibility & cross-device persistence) */
  overviewCompletedSections?: Record<string, string[]>;
  overviewUpdatedAt?: string;
}

function jsonResponse(payload: unknown, status = 200) {
  return NextResponse.json(payload, { status, headers: NO_STORE_HEADERS });
}

function telemetryStoreInfo(userId: string) {
  const safeId = safeStorageId(userId);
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
      return jsonResponse({
        sessions: [],
        subjectScores: EMPTY_SUBJECT_SCORES,
        subTopicPerformance: {},
        questionHistory: {},
        botInteractionCount: 0,
        totalStudyHours: 0,
        overviewStudySeconds: {},
      });
    }

    if (await isUserDeletedOnServer(userId)) {
      return jsonResponse({ error: "User account deleted", deleted: true }, 410);
    }

    const { key, file } = telemetryStoreInfo(userId);
    const data = await readUniversalStore<StoredTelemetryPayload>(
      key,
      file,
      {
        sessions: [],
        subjectScores: EMPTY_SUBJECT_SCORES,
        subTopicPerformance: {},
        questionHistory: {},
        botInteractionCount: 0,
        totalStudyHours: 0,
        overviewStudySeconds: {},
      },
      { throwOnRedisError: true, skipSeedWrite: true }
    );
    return jsonResponse(data);
  } catch (err) {
    console.error("GET /api/telemetry error:", err);
    return jsonResponse({ error: "Telemetry temporarily unavailable" }, 503);
  }
}

export async function POST(request: Request) {
  let body: any;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON payload" }, 400);
  }

  try {
    const userId = body.userId || (body.session && body.session.user_id);
    if (!userId) {
      return jsonResponse({ error: "userId is required" }, 400);
    }

    if (await isUserDeletedOnServer(userId)) {
      return jsonResponse({ error: "User account deleted", deleted: true }, 410);
    }

    const { key, file } = telemetryStoreInfo(userId);
    let existingData: StoredTelemetryPayload;
    try {
      existingData = await readUniversalStore<StoredTelemetryPayload>(
        key,
        file,
        {
          sessions: [],
          subjectScores: { ...EMPTY_SUBJECT_SCORES },
          subTopicPerformance: {},
          questionHistory: {},
          botInteractionCount: 0,
          totalStudyHours: 0,
          overviewStudySeconds: {},
        },
        { throwOnRedisError: true, skipSeedWrite: true }
      );
    } catch (readErr) {
      console.error("POST /api/telemetry read error (refusing to overwrite):", readErr);
      return jsonResponse({ error: "Telemetry store temporarily unavailable. Please retry." }, 503);
    }

    if (!Array.isArray(existingData.sessions)) existingData.sessions = [];

    // Monotonic merge of test sessions — preserves user test history permanently until user deleted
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

    if (typeof body.totalStudyHours === "number" && !Number.isNaN(body.totalStudyHours)) {
      existingData.totalStudyHours = Math.max(
        existingData.totalStudyHours || 0,
        body.totalStudyHours
      );
    }

    // Monotonic merge of Study Overview & Interactive Module study time (NEVER affects exam/overall scores)
    if (body.overviewStudySeconds && typeof body.overviewStudySeconds === "object") {
      const mergedOverview: Record<string, number> = {
        ...(existingData.overviewStudySeconds || {}),
      };
      for (const [subjCode, secs] of Object.entries(body.overviewStudySeconds as Record<string, unknown>)) {
        const num = Number(secs);
        if (Number.isFinite(num) && num >= 0) {
          mergedOverview[subjCode] = Math.max(mergedOverview[subjCode] || 0, Math.round(num));
        }
      }
      existingData.overviewStudySeconds = mergedOverview;
      existingData.activityUpdatedAt = new Date().toISOString();
    }

    // Merge active platform time per category (overview, practice, mock, rag, other)
    const validActivityCategories = ["overview", "practice", "mock", "rag", "other"] as const;
    if (
      (body.activitySeconds && typeof body.activitySeconds === "object") ||
      (body.activitySecondsDelta && typeof body.activitySecondsDelta === "object")
    ) {
      const mergedAct: Record<string, number> = {
        overview: Math.max(0, Math.round(Number(existingData.activitySeconds?.overview) || 0)),
        practice: Math.max(0, Math.round(Number(existingData.activitySeconds?.practice) || 0)),
        mock: Math.max(0, Math.round(Number(existingData.activitySeconds?.mock) || 0)),
        rag: Math.max(0, Math.round(Number(existingData.activitySeconds?.rag) || 0)),
        other: Math.max(0, Math.round(Number(existingData.activitySeconds?.other) || 0)),
      };

      if (body.activitySecondsDelta && typeof body.activitySecondsDelta === "object") {
        for (const cat of validActivityCategories) {
          const delta = Math.round(Number((body.activitySecondsDelta as Record<string, unknown>)[cat]) || 0);
          if (delta > 0 && delta <= 3600) {
            mergedAct[cat] = (mergedAct[cat] || 0) + delta;
          }
        }
      }

      if (body.activitySeconds && typeof body.activitySeconds === "object") {
        for (const cat of validActivityCategories) {
          const incoming = Math.round(Number((body.activitySeconds as Record<string, unknown>)[cat]) || 0);
          if (Number.isFinite(incoming) && incoming > 0) {
            mergedAct[cat] = Math.max(mergedAct[cat] || 0, incoming);
          }
        }
      }

      existingData.activitySeconds = mergedAct;
      existingData.activityUpdatedAt = new Date().toISOString();
    }

    // Persist Study Overview section completion checklists per subject (for cross-device sync & Superadmin tracking)
    if (body.overviewCompletedSections && typeof body.overviewCompletedSections === "object") {
      const nextCompleted: Record<string, string[]> = {
        ...(existingData.overviewCompletedSections || {}),
      };
      for (const [subjCode, ids] of Object.entries(body.overviewCompletedSections as Record<string, unknown>)) {
        if (Array.isArray(ids)) {
          const cleanCode = String(subjCode || "").toUpperCase();
          if (cleanCode) {
            nextCompleted[cleanCode] = Array.from(
              new Set(ids.filter((x): x is string => typeof x === "string" && x.trim().length > 0))
            );
          }
        }
      }
      existingData.overviewCompletedSections = nextCompleted;
      existingData.overviewUpdatedAt = new Date().toISOString();
    }

    await writeUniversalStore(key, file, existingData);
    return jsonResponse({ success: true, count: existingData.sessions.length });
  } catch (err) {
    console.error("POST /api/telemetry error:", err);
    return jsonResponse({ error: "Failed to persist telemetry permanently" }, 503);
  }
}
