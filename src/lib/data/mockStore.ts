import { UserProfile, SubTopicPerformance, AtoStudentSummary } from "@/types";
import { SUPER_ADMIN_USER } from "../userManager";

// All demo profiles and mock performance data have been removed.
export const MOCK_USERS: Record<string, UserProfile> = {
  admin: SUPER_ADMIN_USER,
};

export const MOCK_PERFORMANCE_HISTORY: Record<string, SubTopicPerformance> = {};

export const MOCK_ATO_STUDENTS: AtoStudentSummary[] = [];

const CUSTOM_ATO_STUDENTS_KEY = "rotorcraft_custom_ato_students";

export function getCustomAtoStudents(): AtoStudentSummary[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(CUSTOM_ATO_STUDENTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveCustomAtoStudent(student: AtoStudentSummary) {
  if (typeof window === "undefined") return;
  try {
    const custom = getCustomAtoStudents();
    const filtered = custom.filter((s) => s.id !== student.id);
    localStorage.setItem(CUSTOM_ATO_STUDENTS_KEY, JSON.stringify([student, ...filtered]));
    window.dispatchEvent(new Event("rotorcraft_users_updated"));
  } catch (err) {
    console.error("Failed to save custom ATO student:", err);
  }
}

export function getAtoStudents(): AtoStudentSummary[] {
  return getCustomAtoStudents();
}
