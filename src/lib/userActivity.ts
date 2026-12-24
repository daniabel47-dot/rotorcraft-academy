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

export interface UserActivityApiResponse {
  activityByUserId: Record<string, UserActivitySummary>;
  sectionsBySubject?: Record<string, OverviewSectionMeta[]>;
  generatedAt?: string;
}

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
