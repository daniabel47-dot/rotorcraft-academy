export interface OverviewSectionMeta {
  id: string;
  title: string;
  sectionCode?: string;
  partLabel?: string;
}

export interface SubjectOverviewSectionStatus extends OverviewSectionMeta {
  completed: boolean;
}

export interface SubjectOverviewSubjectStatus {
  completed: number;
  total: number;
  percentage: number;
  isComplete: boolean;
  completedSectionIds?: string[];
  sections?: SubjectOverviewSectionStatus[];
}

export type ActivityTimeCategory = "overview" | "practice" | "mock" | "rag" | "other";

export interface ActivitySecondsMap {
  overview: number;
  practice: number;
  mock: number;
  rag: number;
  other: number;
}

export interface PlatformTimeBreakdown {
  totalSeconds: number;
  overviewSeconds: number;
  practiceSeconds: number;
  mockSeconds: number;
  ragSeconds: number;
  otherSeconds: number;
  overviewBySubject?: Record<string, number>;
  updatedAt?: string | null;
}

export interface UserTelemetrySummary {
  overallScore: number;
  completedMocks: number;
  totalSessions: number;
  totalAnswered: number;
  botInteractionCount: number;
  subjectScores: Record<string, { code: string; score: number; hours: number; totalAnswered: number }>;
  hasStarted: boolean;
}

export interface UserActivitySummary {
  userId: string;
  lastOnlineAt: string | null;
  lastDeviceLabel: string | null;
  isOnlineNow: boolean;
  timeBreakdown: PlatformTimeBreakdown;
  telemetrySummary?: UserTelemetrySummary;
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

export interface UserActivityApiResponse {
  activityByUserId: Record<string, UserActivitySummary>;
  sectionsBySubject?: Record<string, OverviewSectionMeta[]>;
  generatedAt?: string;
}

export const EMPTY_TIME_BREAKDOWN: PlatformTimeBreakdown = {
  totalSeconds: 0,
  overviewSeconds: 0,
  practiceSeconds: 0,
  mockSeconds: 0,
  ragSeconds: 0,
  otherSeconds: 0,
  overviewBySubject: {},
  updatedAt: null,
};

/**
 * Resolves the ordered list of section completion statuses for a subject,
 * using either pre-attached `subjectStatus.sections` or combining
 * `sectionsBySubject[subjectCode]` with `subjectStatus.completedSectionIds`.
 */
export function resolveSubjectSections(
  subjectCode: string,
  subjectStatus: SubjectOverviewSubjectStatus | undefined,
  sectionsBySubject?: Record<string, OverviewSectionMeta[]> | null
): SubjectOverviewSectionStatus[] {
  if (!subjectStatus) return [];
  if (Array.isArray(subjectStatus.sections) && subjectStatus.sections.length > 0) {
    return subjectStatus.sections;
  }
  const catalog = sectionsBySubject?.[subjectCode];
  if (!Array.isArray(catalog) || catalog.length === 0) return [];
  const completedSet = new Set(subjectStatus.completedSectionIds || []);
  return catalog.map((sec) => ({
    ...sec,
    completed: completedSet.has(sec.id),
  }));
}

export function formatRelativeOnlineTime(
  iso: string | null | undefined,
  isOnlineNow?: boolean,
  neverLabel: string = "Never"
): string {
  if (isOnlineNow) return "Online now";
  if (!iso) return neverLabel;
  const ms = new Date(iso).getTime();
  if (!Number.isFinite(ms)) return neverLabel;
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return new Date(ms).toLocaleDateString("en-ZA", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export interface RawTelemetryForTimeBreakdown {
  sessions?: Array<{
    mode?: string;
    started_at?: string;
    completed_at?: string;
    answers?: Array<{ time_spent_seconds?: number }>;
  }>;
  overviewStudySeconds?: Record<string, number>;
  activitySeconds?: Partial<ActivitySecondsMap>;
  botInteractionCount?: number;
  totalStudyHours?: number;
  activityUpdatedAt?: string | null;
}

function getSessionDurationSeconds(s: {
  started_at?: string;
  completed_at?: string;
  answers?: Array<{ time_spent_seconds?: number }>;
}): number {
  if (s.completed_at && s.started_at) {
    const diff = (new Date(s.completed_at).getTime() - new Date(s.started_at).getTime()) / 1000;
    if (Number.isFinite(diff) && diff > 0 && diff < 86400) {
      return Math.round(diff);
    }
  }
  if (Array.isArray(s.answers) && s.answers.length > 0) {
    const sum = s.answers.reduce((acc, a) => acc + (Number(a?.time_spent_seconds) || 0), 0);
    if (sum > 0) return Math.round(sum);
  }
  return 0;
}

/**
 * Computes a consistent PlatformTimeBreakdown (Overview, Practice, Mock, RAG, Other, Total)
 * from raw telemetry data, preserving legacy session/bot/overview records without double counting.
 */
export function computePlatformTimeBreakdown(
  raw: RawTelemetryForTimeBreakdown | null | undefined
): PlatformTimeBreakdown {
  if (!raw || typeof raw !== "object") {
    return { ...EMPTY_TIME_BREAKDOWN, overviewBySubject: {} };
  }

  const overviewBySubject: Record<string, number> = {};
  let overviewFromSubjects = 0;
  if (raw.overviewStudySeconds && typeof raw.overviewStudySeconds === "object") {
    for (const [code, val] of Object.entries(raw.overviewStudySeconds)) {
      const secs = Math.round(Number(val) || 0);
      if (secs > 0) {
        overviewBySubject[code] = secs;
        overviewFromSubjects += secs;
      }
    }
  }

  let sessionPracticeSeconds = 0;
  let sessionMockSeconds = 0;
  if (Array.isArray(raw.sessions)) {
    for (const s of raw.sessions) {
      const dur = getSessionDurationSeconds(s);
      if (dur <= 0) continue;
      if (s.mode === "MOCK") {
        sessionMockSeconds += dur;
      } else {
        // PRACTICE and WEAK_DRILL count under Practice
        sessionPracticeSeconds += dur;
      }
    }
  }

  const act = raw.activitySeconds || {};
  const actOverview = Math.max(0, Math.round(Number(act.overview) || 0));
  const actPractice = Math.max(0, Math.round(Number(act.practice) || 0));
  const actMock = Math.max(0, Math.round(Number(act.mock) || 0));
  const actRag = Math.max(0, Math.round(Number(act.rag) || 0));
  const actOther = Math.max(0, Math.round(Number(act.other) || 0));

  // Legacy RAG time was stored in totalStudyHours (60s per bot interaction)
  const legacyRagFromHours = Math.max(0, Math.round((Number(raw.totalStudyHours) || 0) * 3600));
  const legacyRagFromCount = Math.max(0, Math.round((Number(raw.botInteractionCount) || 0) * 60));

  const overviewSeconds = Math.max(overviewFromSubjects, actOverview);
  const practiceSeconds = Math.max(sessionPracticeSeconds, actPractice);
  const mockSeconds = Math.max(sessionMockSeconds, actMock);
  const ragSeconds = Math.max(actRag, legacyRagFromHours, legacyRagFromCount);
  const otherSeconds = actOther;

  const totalSeconds =
    overviewSeconds + practiceSeconds + mockSeconds + ragSeconds + otherSeconds;

  return {
    totalSeconds,
    overviewSeconds,
    practiceSeconds,
    mockSeconds,
    ragSeconds,
    otherSeconds,
    overviewBySubject,
    updatedAt: raw.activityUpdatedAt || null,
  };
}
