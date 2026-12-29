import { NextResponse } from "next/server";
import { readPermanentUserDirectory, safeStorageId } from "@/lib/userStoreServer";
import { readAllUserLastOnline } from "@/lib/sessionServer";
import { readUniversalStore } from "@/lib/universalStore";
import { MANDATORY_SUBJECT_CODES, SUBJECTS } from "@/lib/data/subjects";
import {
  SUBJECT_OVERVIEWS,
  SubjectOverviewContent,
  getRecommendedSubjects,
} from "@/lib/data/subjectOverviews";
import {
  ActivitySecondsMap,
  OverviewSectionMeta,
  PlatformTimeBreakdown,
  SubjectOverviewSectionStatus,
  SubjectOverviewSubjectStatus,
  UserActivitySummary,
  UserTelemetrySummary,
  computePlatformTimeBreakdown,
} from "@/lib/userActivity";
import type { MandatorySubjectCode, SubjectCode, TestSession } from "@/types";

export type {
  OverviewSectionMeta,
  PlatformTimeBreakdown,
  SubjectOverviewSectionStatus,
  SubjectOverviewSubjectStatus,
  UserActivitySummary,
  UserTelemetrySummary,
};

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

const ONLINE_NOW_WINDOW_MS = 3 * 60 * 1000;

interface StoredOverviewOverrides {
  overrides?: Partial<Record<MandatorySubjectCode, SubjectOverviewContent>>;
}

interface StoredTelemetryLite {
  sessions?: TestSession[];
  subjectScores?: Record<string, { code: string; score: number; hours: number; totalAnswered: number }>;
  botInteractionCount?: number;
  totalStudyHours?: number;
  overviewStudySeconds?: Record<string, number>;
  activitySeconds?: Partial<ActivitySecondsMap>;
  activityUpdatedAt?: string;
  overviewCompletedSections?: Record<string, string[]>;
  overviewUpdatedAt?: string;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const singleUserId = (searchParams.get("userId") || "").trim();
    const rawUserIds = (searchParams.get("userIds") || "").trim();
    const requestedUserIdSet = rawUserIds
      ? new Set(
          rawUserIds
            .split(",")
            .map((id) => id.trim())
            .filter(Boolean)
        )
      : null;

    const [dir, lastOnlineMap, overridesData] = await Promise.all([
      readPermanentUserDirectory({ throwOnCloudError: false }),
      readAllUserLastOnline(),
      readUniversalStore<StoredOverviewOverrides>(
        "subject_overviews_overrides",
        "subject_overviews_overrides.json",
        { overrides: {} },
        { skipSeedWrite: true }
      ).catch(() => ({ overrides: {} as Partial<Record<MandatorySubjectCode, SubjectOverviewContent>> })),
    ]);

    const overrides = overridesData?.overrides || {};
    const orderedActiveSubjects = getRecommendedSubjects(SUBJECTS).filter((s) => !s.isComingSoon);

    // Precompute ordered section metadata & valid section IDs for each active mandatory subject
    const validIdsBySubject = new Map<string, Set<string>>();
    const sectionsBySubject: Record<string, OverviewSectionMeta[]> = {};
    for (const subj of orderedActiveSubjects) {
      const code = subj.code as MandatorySubjectCode;
      const meta = overrides[code] || SUBJECT_OVERVIEWS[code];
      const sectionMetaList: OverviewSectionMeta[] =
        meta?.customSections && meta.customSections.length > 0
          ? meta.customSections.map((sec) => ({
              id: sec.id,
              title: sec.title,
              ...(sec.sectionCode ? { sectionCode: sec.sectionCode } : {}),
              ...(sec.partLabel ? { partLabel: sec.partLabel } : {}),
            }))
          : subj.subTopics.map((st) => ({
              id: st.id,
              title: st.name,
            }));
      sectionsBySubject[subj.code] = sectionMetaList;
      validIdsBySubject.set(subj.code, new Set(sectionMetaList.map((s) => s.id)));
    }

    const targetUsers = singleUserId
      ? dir.users.filter((u) => u.id === singleUserId)
      : requestedUserIdSet && requestedUserIdSet.size > 0
      ? dir.users.filter((u) => requestedUserIdSet.has(u.id))
      : dir.users;

    const includeInlineSections = Boolean(singleUserId);
    const nowMs = Date.now();
    const activityByUserId: Record<string, UserActivitySummary> = {};

    await Promise.all(
      targetUsers.map(async (user) => {
        const safeId = safeStorageId(user.id);
        const telemetry = await readUniversalStore<StoredTelemetryLite>(
          `telemetry:${safeId}`,
          `telemetry/${safeId}.json`,
          {},
          { skipSeedWrite: true }
        ).catch(() => ({} as StoredTelemetryLite));

        const completedMap =
          telemetry?.overviewCompletedSections && typeof telemetry.overviewCompletedSections === "object"
            ? telemetry.overviewCompletedSections
            : {};

        const assignedSet =
          Array.isArray(user.assignedSubjects) && user.assignedSubjects.length > 0
            ? new Set<SubjectCode>(user.assignedSubjects)
            : null;

        const userSubjects = orderedActiveSubjects.filter(
          (s) => !assignedSet || assignedSet.has(s.code)
        );

        let totalUnits = 0;
        let completedUnits = 0;
        let completedSubjects = 0;
        const bySubject: Record<string, SubjectOverviewSubjectStatus> = {};

        for (const subj of userSubjects) {
          const validSet = validIdsBySubject.get(subj.code) || new Set<string>();
          const sectionCatalog = sectionsBySubject[subj.code] || [];
          const total = validSet.size;
          const rawIds = Array.isArray(completedMap[subj.code]) ? completedMap[subj.code] : [];
          const completedSectionIds = Array.from(new Set(rawIds)).filter((id) => validSet.has(id));
          const completedSet = new Set(completedSectionIds);
          const completed = completedSectionIds.length;
          const pct = total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0;
          const isComplete = total > 0 && completed >= total;

          totalUnits += total;
          completedUnits += completed;
          if (isComplete) completedSubjects += 1;

          const subjectStatus: SubjectOverviewSubjectStatus = {
            completed,
            total,
            percentage: pct,
            isComplete,
            completedSectionIds,
          };

          if (includeInlineSections) {
            subjectStatus.sections = sectionCatalog.map((sec) => ({
              ...sec,
              completed: completedSet.has(sec.id),
            }));
          }

          bySubject[subj.code] = subjectStatus;
        }

        const overallPct =
          totalUnits > 0 ? Math.min(100, Math.round((completedUnits / totalUnits) * 100)) : 0;

        const onlineRec = lastOnlineMap[user.id];
        const lastOnlineAt = onlineRec?.lastOnlineAt || null;
        const lastOnlineMs = lastOnlineAt ? new Date(lastOnlineAt).getTime() : 0;
        const isOnlineNow =
          Boolean(lastOnlineAt) &&
          Number.isFinite(lastOnlineMs) &&
          nowMs - lastOnlineMs <= ONLINE_NOW_WINDOW_MS;

        const timeBreakdown = computePlatformTimeBreakdown(telemetry);
        const sessionsList = Array.isArray(telemetry?.sessions) ? telemetry.sessions : [];
        const rawScores =
          telemetry?.subjectScores && typeof telemetry.subjectScores === "object"
            ? telemetry.subjectScores
            : {};

        let totalAnswered = 0;
        let scoredSum = 0;
        let hasAnyScored = false;
        const cleanScores: Record<string, { code: string; score: number; hours: number; totalAnswered: number }> = {};

        for (const code of MANDATORY_SUBJECT_CODES) {
          const rec = rawScores[code];
          const answered = Math.max(0, Number(rec?.totalAnswered) || 0);
          const scoreVal = Math.max(0, Number(rec?.score) || 0);
          const hoursVal = Math.max(0, Number(rec?.hours) || 0);
          cleanScores[code] = {
            code,
            score: scoreVal,
            hours: hoursVal,
            totalAnswered: answered,
          };
          totalAnswered += answered;
          if (answered > 0) {
            scoredSum += scoreVal;
            hasAnyScored = true;
          }
        }

        const overallScore =
          totalAnswered > 0 && hasAnyScored
            ? parseFloat((scoredSum / MANDATORY_SUBJECT_CODES.length).toFixed(1))
            : 0;
        const completedMocks = sessionsList.filter((s) => s?.mode === "MOCK").length;
        const botInteractionCount = Math.max(0, Number(telemetry?.botInteractionCount) || 0);
        const hasStarted =
          sessionsList.length > 0 ||
          totalAnswered > 0 ||
          timeBreakdown.totalSeconds > 0 ||
          botInteractionCount > 0 ||
          completedUnits > 0;

        const telemetrySummary: UserTelemetrySummary = {
          overallScore,
          completedMocks,
          totalSessions: sessionsList.length,
          totalAnswered,
          botInteractionCount,
          subjectScores: cleanScores,
          hasStarted,
        };

        activityByUserId[user.id] = {
          userId: user.id,
          lastOnlineAt,
          lastDeviceLabel: onlineRec?.deviceLabel || null,
          isOnlineNow,
          timeBreakdown,
          telemetrySummary,
          overviewProgress: {
            completedUnits,
            totalUnits,
            percentage: overallPct,
            isComplete: totalUnits > 0 && completedUnits >= totalUnits,
            completedSubjects,
            totalSubjects: userSubjects.length,
            updatedAt: telemetry?.overviewUpdatedAt || null,
            bySubject,
          },
        };
      })
    );

    return NextResponse.json(
      { activityByUserId, sectionsBySubject, generatedAt: new Date().toISOString() },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    console.error("GET /api/admin/user-activity error:", err);
    return NextResponse.json(
      { activityByUserId: {}, sectionsBySubject: {}, error: "Unable to load user activity right now." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
