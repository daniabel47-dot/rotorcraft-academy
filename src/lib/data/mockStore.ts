import { Question, UserProfile, TestSession, SubTopicPerformance, AtoStudentSummary, SubjectCode } from "@/types";
import { INITIAL_QUESTIONS } from "./initialQuestions";
import { SUBJECTS } from "./subjects";
import { ProfileManager } from "../profileManager";
import { UserManager } from "../userManager";

export const MOCK_USERS: Record<string, UserProfile> = {
  student: {
    id: "usr_student_01",
    name: "Christiaan van der Merwe",
    email: "student@rotorcraft.co.za",
    role: "STUDENT",
    ato_id: "ato_heli_pretoria",
    ato_name: "Pretoria Helicopter Training Academy (ATO 0184)",
    access_expires_at: "2027-05-12T00:00:00.000Z",
    active_pass_type: "6_MONTH",
    student_flight_hours: 24.5,
    readiness_status: "APPROACHING",
  },
  ato: {
    id: "usr_ato_01",
    name: "Chief Flight Instructor Mark Thorne",
    email: "cfi@pretoriahelicopters.co.za",
    role: "ATO_MANAGER",
    ato_id: "ato_heli_pretoria",
    ato_name: "Pretoria Helicopter Training Academy (ATO 0184)",
    access_expires_at: "2027-12-31T00:00:00.000Z",
    active_pass_type: "ATO_BUNDLE",
  },
  admin: {
    id: "usr_admin_01",
    name: "Rotorcraft Academy Operations Admin",
    email: "admin@rotorcraftacademy.com",
    role: "ADMIN",
    access_expires_at: "2030-01-01T00:00:00.000Z",
    active_pass_type: "ADMIN",
  },
};

export const MOCK_PERFORMANCE_HISTORY: Record<string, SubTopicPerformance> = {
  // Principles of Flight subtopics
  DISSYMMETRY_OF_LIFT: {
    sub_topic_id: "DISSYMMETRY_OF_LIFT",
    sub_topic_name: "Dissymmetry of Lift & Blade Flapping",
    subject_code: "POF_H",
    total_attempted: 18,
    correct_count: 16,
    percentage: 88,
    status: "PROFICIENT",
  },
  VORTEX_RING_STATE: {
    sub_topic_id: "VORTEX_RING_STATE",
    sub_topic_name: "Vortex Ring State (Settling with Power)",
    subject_code: "POF_H",
    total_attempted: 12,
    correct_count: 8,
    percentage: 66, // Weak area (< 75%)
    status: "WEAK",
  },
  FLIGHT_HAZARDS: {
    sub_topic_id: "FLIGHT_HAZARDS",
    sub_topic_name: "Mast Bumping & Ground Resonance",
    subject_code: "POF_H",
    total_attempted: 15,
    correct_count: 10,
    percentage: 66, // Weak area (< 75%)
    status: "WEAK",
  },
  AUTOROTATION: {
    sub_topic_id: "AUTOROTATION",
    sub_topic_name: "Autorotation Aerodynamics & Flare",
    subject_code: "POF_H",
    total_attempted: 14,
    correct_count: 12,
    percentage: 85,
    status: "PROFICIENT",
  },
  // Aircraft Technical
  DRIVETRAIN: {
    sub_topic_id: "DRIVETRAIN",
    sub_topic_name: "Drivetrain, Gearboxes & Clutches",
    subject_code: "ATG_H",
    total_attempted: 10,
    correct_count: 9,
    percentage: 90,
    status: "PROFICIENT",
  },
  PISTON_POWERPLANT: {
    sub_topic_id: "PISTON_POWERPLANT",
    sub_topic_name: "Piston Powerplants (Lycoming O-320/O-360)",
    subject_code: "ATG_H",
    total_attempted: 16,
    correct_count: 11,
    percentage: 68, // Weak area (< 75%)
    status: "WEAK",
  },
  // Flight Planning
  HEIGHT_VELOCITY: {
    sub_topic_id: "HEIGHT_VELOCITY",
    sub_topic_name: "Height-Velocity Diagram (Dead Man's Curve)",
    subject_code: "FPP_H",
    total_attempted: 15,
    correct_count: 13,
    percentage: 86,
    status: "PROFICIENT",
  },
  WEIGHT_BALANCE_LAT: {
    sub_topic_id: "WEIGHT_BALANCE_LAT",
    sub_topic_name: "Lateral Weight & Balance & Fuel Burn",
    subject_code: "FPP_H",
    total_attempted: 12,
    correct_count: 8,
    percentage: 66, // Weak area (< 75%)
    status: "WEAK",
  },
};

export const MOCK_ATO_STUDENTS: AtoStudentSummary[] = [
  {
    id: "usr_student_01",
    name: "Christiaan van der Merwe",
    email: "student@rotorcraft.co.za",
    enrolledDate: "2026-09-15",
    daysRemaining: 154,
    overallScore: 78.5,
    completedMocks: 14,
    totalStudyHours: 42.5,
    readiness_status: "EXAM_READY",
    subject_scores: {
      POF_H: 79,
      ATG_H: 82,
      FPP_H: 76,
      ALW_H: 85,
      MET_H: 77,
      HP_H: 84,
      NAV_H: 75,
      COM_H: 88,
    },
  },
  {
    id: "usr_student_02",
    name: "Nandi Khumalo",
    email: "nandi.k@aviation.co.za",
    enrolledDate: "2026-10-01",
    daysRemaining: 168,
    overallScore: 82.0,
    completedMocks: 18,
    totalStudyHours: 51.0,
    readiness_status: "EXAM_READY",
    subject_scores: {
      POF_H: 84,
      ATG_H: 85,
      FPP_H: 78,
      ALW_H: 88,
      MET_H: 80,
      HP_H: 86,
      NAV_H: 79,
      COM_H: 92,
    },
  },
  {
    id: "usr_student_03",
    name: "Liam O'Connor",
    email: "liam.oc@outlook.com",
    enrolledDate: "2026-10-20",
    daysRemaining: 178,
    overallScore: 68.2,
    completedMocks: 6,
    totalStudyHours: 18.5,
    readiness_status: "NOT_READY",
    subject_scores: {
      POF_H: 64,
      ATG_H: 70,
      FPP_H: 62,
      ALW_H: 74,
      MET_H: 66,
      HP_H: 75,
      NAV_H: 60,
      COM_H: 76,
    },
  },
  {
    id: "usr_student_04",
    name: "Pieter Du Plessis",
    email: "p.duplessis@flyheli.co.za",
    enrolledDate: "2026-08-10",
    daysRemaining: 88,
    overallScore: 73.8,
    completedMocks: 11,
    totalStudyHours: 36.0,
    readiness_status: "APPROACHING",
    subject_scores: {
      POF_H: 72,
      ATG_H: 76,
      FPP_H: 70,
      ALW_H: 80,
      MET_H: 74,
      HP_H: 78,
      NAV_H: 71,
      COM_H: 82,
    },
  },
];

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
  if (typeof window === "undefined") return MOCK_ATO_STUDENTS;
  try {
    const profile = ProfileManager.getProfile();
    const custom = getCustomAtoStudents();

    // Check if the current context is a non-demo admin or non-demo ATO
    const isDemo = UserManager.isDemoAdminActive();
    const current = UserManager.getCurrentUser();
    const isNonDemoAto = current && current.role === "ATO_MANAGER" && !UserManager.isDemoUser(current);

    if (!isDemo || isNonDemoAto) {
      // For a non-demo admin or non-demo ATO, do NOT return MOCK_ATO_STUDENTS!
      return custom;
    }

    const base = MOCK_ATO_STUDENTS.map((s, idx) =>
      (idx === 0 || s.id === "usr_student_01") && profile?.id === "usr_student_01"
        ? {
            ...s,
            name: profile.name || s.name,
            email: profile.email || s.email,
          }
        : s
    );
    return [...custom, ...base];
  } catch {
    return MOCK_ATO_STUDENTS;
  }
}
