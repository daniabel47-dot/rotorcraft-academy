import { Subject, SubjectCode, UserProfile } from "@/types";
import { SUBJECTS } from "@/lib/data/subjects";
import { getRecommendedSubjects } from "@/lib/data/subjectOverviews";

export interface SubjectScheduleInfo {
  subject: Subject;
  examDate?: string;
  daysRemaining: number | null; // null if not set
  isScheduled: boolean;
  isReminderActive: boolean; // True if exam is within 14 days (0 <= daysRemaining <= 14)
  isToday: boolean;
  isPastDue: boolean; // Exam date is before today
  statusLabel: string;
  urgency: 'URGENT' | 'HIGH' | 'MEDIUM' | 'UPCOMING' | 'OVERDUE' | 'UNSCHEDULED';
}

export interface SubjectReminder {
  subjectCode: SubjectCode;
  subjectName: string;
  shortName: string;
  examDate: string;
  daysRemaining: number;
  isToday: boolean;
  urgency: 'URGENT' | 'HIGH' | 'MEDIUM';
  message: string;
}

/**
 * Calculates continuous days remaining until scheduled exam date.
 * Strictly calculates based on local calendar days.
 * Returns null if no date provided or invalid.
 */
export function getDaysUntilExam(dateStr?: string): number | null {
  if (!dateStr || !dateStr.trim()) return null;
  const parts = dateStr.trim().split("-");
  if (parts.length !== 3) return null;

  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);

  if (isNaN(year) || isNaN(month) || isNaN(day)) return null;

  const examDate = new Date(year, month, day, 23, 59, 59, 999);
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);

  const diffMs = examDate.getTime() - todayStart.getTime();
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  return days;
}

/**
 * Check if the daily study reminder is active for a subject.
 * Reminders activate every day starting 2 weeks (14 days) before the scheduled exam date.
 * Triggers strictly on calendar countdown, regardless of practice or mock scores.
 */
export function isSubjectReminderActive(dateStr?: string): boolean {
  const days = getDaysUntilExam(dateStr);
  if (days === null) return false;
  return days >= 0 && days <= 14;
}

/**
 * Formats date into readable string, e.g. "Sat, 05 Dec 2026"
 */
export function formatExamDate(dateStr?: string): string {
  if (!dateStr || !dateStr.trim()) return "Not scheduled yet";
  const parts = dateStr.trim().split("-");
  if (parts.length !== 3) return dateStr;

  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);

  if (isNaN(year) || isNaN(month) || isNaN(day)) return dateStr;
  const d = new Date(year, month, day);

  return d.toLocaleDateString("en-ZA", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/**
 * Get detailed schedule & reminder status for a single subject.
 */
export function getSubjectScheduleInfo(subjectCode: SubjectCode, dateStr?: string): SubjectScheduleInfo {
  const subject = SUBJECTS.find((s) => s.code === subjectCode) || SUBJECTS[0];
  const days = getDaysUntilExam(dateStr);

  if (days === null) {
    return {
      subject,
      examDate: undefined,
      daysRemaining: null,
      isScheduled: false,
      isReminderActive: false,
      isToday: false,
      isPastDue: false,
      statusLabel: "Not Scheduled",
      urgency: 'UNSCHEDULED',
    };
  }

  const isToday = days === 0;
  const isPastDue = days < 0;
  const isReminderActive = days >= 0 && days <= 14;

  let urgency: SubjectScheduleInfo['urgency'] = 'UPCOMING';
  let statusLabel = `In ${days} days`;

  if (isPastDue) {
    urgency = 'OVERDUE';
    statusLabel = `${Math.abs(days)}d past due`;
  } else if (isToday) {
    urgency = 'URGENT';
    statusLabel = "Exam Today";
  } else if (days <= 3) {
    urgency = 'URGENT';
    statusLabel = `${days} days left (Final prep)`;
  } else if (days <= 7) {
    urgency = 'HIGH';
    statusLabel = `${days} days left (1 week)`;
  } else if (days <= 14) {
    urgency = 'MEDIUM';
    statusLabel = `${days} days left (2 weeks)`;
  } else {
    urgency = 'UPCOMING';
    statusLabel = `${days} days away`;
  }

  return {
    subject,
    examDate: dateStr,
    daysRemaining: days,
    isScheduled: true,
    isReminderActive,
    isToday,
    isPastDue,
    statusLabel,
    urgency,
  };
}

/**
 * Retrieves schedule and countdown state for each assigned SACAA subject for a user.
 * Strictly uses each subject's individual `subjectExamDates[code]` — never assumes all subjects share one date.
 */
export function getAllSubjectSchedules(user?: UserProfile | null): SubjectScheduleInfo[] {
  const subjectDates = user?.subjectExamDates || {};
  const assignedSet =
    user?.assignedSubjects && user.assignedSubjects.length > 0
      ? new Set(user.assignedSubjects)
      : null;

  const orderedSubjects = getRecommendedSubjects(SUBJECTS);
  const subjectsToCheck = assignedSet
    ? orderedSubjects.filter((s) => assignedSet.has(s.code))
    : orderedSubjects;

  return subjectsToCheck.map((subject) => {
    const dateStr = subjectDates[subject.code];
    return getSubjectScheduleInfo(subject.code, dateStr);
  });
}

/**
 * Returns all subjects that are within the 2-week (14-day) study reminder window.
 * Sorted by closest due date first.
 */
export function getActiveStudyReminders(user?: UserProfile | null): SubjectReminder[] {
  const schedules = getAllSubjectSchedules(user);

  return schedules
    .filter((s) => s.isReminderActive && s.examDate && s.daysRemaining !== null)
    .sort((a, b) => (a.daysRemaining ?? 999) - (b.daysRemaining ?? 999))
    .map((s) => {
      const days = s.daysRemaining!;
      const isToday = days === 0;

      let urgency: SubjectReminder['urgency'] = 'MEDIUM';
      let message = `${s.subject.shortName} exam is in ${days} days (${formatExamDate(s.examDate)}). Daily study reminder active.`;

      if (isToday) {
        urgency = 'URGENT';
        message = `${s.subject.shortName} exam is TODAY! Good luck with your SACAA theoretical sitting.`;
      } else if (days <= 3) {
        urgency = 'URGENT';
        message = `Final push: ${s.subject.shortName} exam is in ${days} days! Complete weak area drills and timed mocks today.`;
      } else if (days <= 7) {
        urgency = 'HIGH';
        message = `${s.subject.shortName} exam is in ${days} days (1 week). Review all key formulas and rotary aerodynamic concepts today.`;
      }

      return {
        subjectCode: s.subject.code,
        subjectName: s.subject.name,
        shortName: s.subject.shortName,
        examDate: s.examDate!,
        daysRemaining: days,
        isToday,
        urgency,
        message,
      };
    });
}
