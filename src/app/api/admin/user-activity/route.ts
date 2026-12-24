import { NextResponse } from "next/server";
import { readPermanentUserDirectory, safeStorageId } from "@/lib/userStoreServer";
import { readAllUserLastOnline } from "@/lib/sessionServer";
import { readUniversalStore } from "@/lib/universalStore";
import { SUBJECTS } from "@/lib/data/subjects";
import {
  SUBJECT_OVERVIEWS,
  SubjectOverviewContent,
  getRecommendedSubjects,
} from "@/lib/data/subjectOverviews";
import type { MandatorySubjectCode, SubjectCode } from "@/types";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

const ONLINE_NOW_WINDOW_MS = 3 * 60 * 1000;

export interface SubjectOverviewSubjectStatus {
  completed: number;
  total: number;
  percentage: number;
  isComplete: boolean;
}

export interface UserActivitySummary {
  userId: string;
  lastOnlineAt: string | null;
  lastDeviceLabel: string | null;
  isOnlineNow: boolean;
  overviewProgress: {
    completedUnits: number;
    totalUnits: number;
    percentage: number;
    isComplete: boolean;
    completedSubjects: number;
    totalSubjects: number;
    updatedAt: string | null;
    bySubject: Record<string, SubjectOverviewSubjectStatus>;
  };
}

interface StoredOverviewOverrides {
  overrides?: Partial<Record<MandatorySubjectCode, SubjectOverviewContent>>;
}

interface StoredTelemetryLite {
  overviewCompletedSections?: Record<string, string[]>;
  overviewUpdatedAt?: string;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const singleUserId = (searchParams.get("userId") || "").trim();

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

    // Precompute valid section IDs for each active mandatory subject
    const validIdsBySubject = new Map<string, Set<string>>();
    for (const subj of orderedActiveSubjects) {
      const code = subj.code as MandatorySubjectCode;
      const meta = overrides[code] || SUBJECT_OVERVIEWS[code];
      const ids =
        meta?.customSections && meta.customSections.length > 0
          ? meta.customSections.map((sec) => sec.id)
          : subj.subTopics.map((st) => st.id);
      validIdsBySubject.set(subj.code, new Set(ids));
    }

    const targetUsers = singleUserId
      ? dir.users.filter((u) => u.id === singleUserId)
      : dir.users;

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
          const total = validSet.size;
          const rawIds = Array.isArray(completedMap[subj.code]) ? completedMap[subj.code] : [];
          const completed = Array.from(new Set(rawIds)).filter((id) => validSet.has(id)).length;
          const pct = total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0;
          const isComplete = total > 0 && completed >= total;

          totalUnits += total;
          completedUnits += completed;
          if (isComplete) completedSubjects += 1;

          bySubject[subj.code] = {
            completed,
            total,
            percentage: pct,
            isComplete,
          };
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

        activityByUserId[user.id] = {
          userId: user.id,
          lastOnlineAt,
          lastDeviceLabel: onlineRec?.deviceLabel || null,
          isOnlineNow,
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
      { activityByUserId, generatedAt: new Date().toISOString() },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    console.error("GET /api/admin/user-activity error:", err);
    return NextResponse.json(
      { activityByUserId: {}, error: "Unable to load user activity right now." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
