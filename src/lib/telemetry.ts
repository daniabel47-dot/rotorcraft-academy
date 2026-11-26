// Telemetry & Test Performance Persistence Store (LocalStorage + State Synchronization)
import { SubTopicPerformance, SubjectCode, TestSession, Question } from "@/types";
import { MOCK_PERFORMANCE_HISTORY } from "./data/mockStore";
import { SUBJECTS } from "./data/subjects";

const STORAGE_KEYS = {
  SUBTOPIC_PERF: "rotorcraft_subtopic_performance",
  SUBJECT_SCORES: "rotorcraft_subject_scores",
  TEST_SESSIONS: "rotorcraft_test_sessions",
  STUDY_HOURS: "rotorcraft_total_study_hours",
  QUESTION_HISTORY: "rotorcraft_question_history",
};

export interface QuestionAttemptRecord {
  questionId: string;
  attempts: number;
  correctCount: number;
  lastAttemptedAt: string;
}

export interface SubjectScoreTelemetry {
  code: SubjectCode;
  score: number;
  hours: number;
  totalAnswered: number;
}

// Zero-baseline default subject scores for fresh user profiles
export const EMPTY_SUBJECT_SCORES: Record<SubjectCode, SubjectScoreTelemetry> = {
  POF_H: { code: "POF_H", score: 0, hours: 0, totalAnswered: 0 },
  ATG_H: { code: "ATG_H", score: 0, hours: 0, totalAnswered: 0 },
  FPP_H: { code: "FPP_H", score: 0, hours: 0, totalAnswered: 0 },
  ALW_H: { code: "ALW_H", score: 0, hours: 0, totalAnswered: 0 },
  MET_H: { code: "MET_H", score: 0, hours: 0, totalAnswered: 0 },
  HP_H: { code: "HP_H", score: 0, hours: 0, totalAnswered: 0 },
  NAV_H: { code: "NAV_H", score: 0, hours: 0, totalAnswered: 0 },
  COM_H: { code: "COM_H", score: 0, hours: 0, totalAnswered: 0 },
};

// Default baseline subject scores for demo persona (usr_student_01)
const DEFAULT_SUBJECT_SCORES: Record<SubjectCode, SubjectScoreTelemetry> = {
  POF_H: { code: "POF_H", score: 79, hours: 14.5, totalAnswered: 45 },
  ATG_H: { code: "ATG_H", score: 82, hours: 8.2, totalAnswered: 32 },
  FPP_H: { code: "FPP_H", score: 76, hours: 6.0, totalAnswered: 28 },
  ALW_H: { code: "ALW_H", score: 85, hours: 4.8, totalAnswered: 24 },
  MET_H: { code: "MET_H", score: 77, hours: 5.1, totalAnswered: 26 },
  HP_H: { code: "HP_H", score: 84, hours: 3.2, totalAnswered: 18 },
  NAV_H: { code: "NAV_H", score: 75, hours: 7.4, totalAnswered: 30 },
  COM_H: { code: "COM_H", score: 88, hours: 2.8, totalAnswered: 15 },
};

export const DEFAULT_TEST_SESSIONS: TestSession[] = [
  // Principles of Flight attempts (progression: 66.7% -> 77.8% -> 83.3%)
  {
    session_id: "MOCK-0821",
    user_id: "usr_student_01",
    mode: "MOCK",
    subject_code: "POF_H",
    started_at: "2026-11-11T15:10:00Z",
    completed_at: "2026-11-11T15:58:30Z",
    time_limit_seconds: 3000,
    total_questions: 6,
    score_percentage: 83.3,
    passed: true,
    answers: [
      { question_id: "POFH-00101", selected_option_id: "B", is_correct: true, time_spent_seconds: 45 },
      { question_id: "POFH-00102", selected_option_id: "A", is_correct: true, time_spent_seconds: 50 },
      { question_id: "POFH-00103", selected_option_id: "C", is_correct: false, time_spent_seconds: 60 },
      { question_id: "POFH-00104", selected_option_id: "B", is_correct: true, time_spent_seconds: 40 },
      { question_id: "POFH-00105", selected_option_id: "D", is_correct: true, time_spent_seconds: 55 },
      { question_id: "POFH-00106", selected_option_id: "A", is_correct: true, time_spent_seconds: 48 },
    ],
    sub_topic_breakdown: {
      "Dissymmetry of Lift & Blade Flapping": { total: 2, correct: 2 },
      "Vortex Ring State (Settling with Power)": { total: 2, correct: 1 },
      "Mast Bumping & Ground Resonance": { total: 2, correct: 2 },
    },
  },
  {
    session_id: "PRAC-0744",
    user_id: "usr_student_01",
    mode: "PRACTICE",
    subject_code: "POF_H",
    started_at: "2026-11-10T13:40:00Z",
    completed_at: "2026-11-10T14:15:10Z",
    time_limit_seconds: 2400,
    total_questions: 6,
    score_percentage: 77.8,
    passed: true,
    answers: [],
    sub_topic_breakdown: {
      "Dissymmetry of Lift & Blade Flapping": { total: 2, correct: 2 },
      "Vortex Ring State (Settling with Power)": { total: 2, correct: 1 },
      "Mast Bumping & Ground Resonance": { total: 2, correct: 1 },
    },
  },
  {
    session_id: "MOCK-0612",
    user_id: "usr_student_01",
    mode: "MOCK",
    subject_code: "POF_H",
    started_at: "2026-11-08T09:00:00Z",
    completed_at: "2026-11-08T09:47:00Z",
    time_limit_seconds: 3000,
    total_questions: 6,
    score_percentage: 66.7,
    passed: false,
    answers: [],
    sub_topic_breakdown: {
      "Dissymmetry of Lift & Blade Flapping": { total: 2, correct: 1 },
      "Vortex Ring State (Settling with Power)": { total: 2, correct: 1 },
      "Mast Bumping & Ground Resonance": { total: 2, correct: 1 },
    },
  },
  // Aircraft Technical & General attempts (87.5% -> 80.0%)
  {
    session_id: "MOCK-0790",
    user_id: "usr_student_01",
    mode: "MOCK",
    subject_code: "ATG_H",
    started_at: "2026-11-11T10:00:00Z",
    completed_at: "2026-11-11T10:42:00Z",
    time_limit_seconds: 2700,
    total_questions: 5,
    score_percentage: 80.0,
    passed: true,
    answers: [],
    sub_topic_breakdown: {
      "Drivetrain, Gearboxes & Clutches": { total: 2, correct: 2 },
      "Piston Powerplants (Lycoming O-320/O-360)": { total: 3, correct: 2 },
    },
  },
  {
    session_id: "PRAC-0655",
    user_id: "usr_student_01",
    mode: "PRACTICE",
    subject_code: "ATG_H",
    started_at: "2026-11-09T14:00:00Z",
    completed_at: "2026-11-09T14:35:00Z",
    time_limit_seconds: 2400,
    total_questions: 5,
    score_percentage: 87.5,
    passed: true,
    answers: [],
    sub_topic_breakdown: {
      "Drivetrain, Gearboxes & Clutches": { total: 2, correct: 2 },
      "Piston Powerplants (Lycoming O-320/O-360)": { total: 3, correct: 2 },
    },
  },
  // Flight Planning & Performance attempts (68.0% -> 76.5%)
  {
    session_id: "PRAC-0801",
    user_id: "usr_student_01",
    mode: "PRACTICE",
    subject_code: "FPP_H",
    started_at: "2026-11-12T08:15:00Z",
    completed_at: "2026-11-12T08:50:00Z",
    time_limit_seconds: 2700,
    total_questions: 5,
    score_percentage: 76.5,
    passed: true,
    answers: [],
    sub_topic_breakdown: {
      "Height-Velocity Diagram (Dead Man's Curve)": { total: 3, correct: 3 },
      "Lateral Weight & Balance & Fuel Burn": { total: 2, correct: 1 },
    },
  },
  {
    session_id: "MOCK-0689",
    user_id: "usr_student_01",
    mode: "MOCK",
    subject_code: "FPP_H",
    started_at: "2026-11-07T11:00:00Z",
    completed_at: "2026-11-07T11:45:00Z",
    time_limit_seconds: 2700,
    total_questions: 5,
    score_percentage: 68.0,
    passed: false,
    answers: [],
    sub_topic_breakdown: {
      "Height-Velocity Diagram (Dead Man's Curve)": { total: 3, correct: 2 },
      "Lateral Weight & Balance & Fuel Burn": { total: 2, correct: 1 },
    },
  },
  // Air Law & Operational Procedures (72.0% -> 80.0% -> 85.0%)
  {
    session_id: "MOCK-0845",
    user_id: "usr_student_01",
    mode: "MOCK",
    subject_code: "ALW_H",
    started_at: "2026-11-11T16:00:00Z",
    completed_at: "2026-11-11T16:38:00Z",
    time_limit_seconds: 2700,
    total_questions: 6,
    score_percentage: 85.0,
    passed: true,
    answers: [],
    sub_topic_breakdown: {
      "General Operating Rules (CAR Part 91)": { total: 3, correct: 3 },
      "Helicopter Specific Operations & Helipads": { total: 3, correct: 2 },
    },
  },
  {
    session_id: "PRAC-0720",
    user_id: "usr_student_01",
    mode: "PRACTICE",
    subject_code: "ALW_H",
    started_at: "2026-11-09T11:00:00Z",
    completed_at: "2026-11-09T11:28:00Z",
    time_limit_seconds: 2400,
    total_questions: 6,
    score_percentage: 80.0,
    passed: true,
    answers: [],
    sub_topic_breakdown: {
      "General Operating Rules (CAR Part 91)": { total: 3, correct: 2 },
      "Helicopter Specific Operations & Helipads": { total: 3, correct: 3 },
    },
  },
  {
    session_id: "PRAC-0580",
    user_id: "usr_student_01",
    mode: "PRACTICE",
    subject_code: "ALW_H",
    started_at: "2026-11-05T14:00:00Z",
    completed_at: "2026-11-05T14:26:00Z",
    time_limit_seconds: 2400,
    total_questions: 5,
    score_percentage: 72.0,
    passed: false,
    answers: [],
    sub_topic_breakdown: {
      "General Operating Rules (CAR Part 91)": { total: 3, correct: 2 },
      "Helicopter Specific Operations & Helipads": { total: 2, correct: 1 },
    },
  },
  // Meteorology — Rotary Wing (71.5% -> 77.0%)
  {
    session_id: "MOCK-0830",
    user_id: "usr_student_01",
    mode: "MOCK",
    subject_code: "MET_H",
    started_at: "2026-11-12T09:10:00Z",
    completed_at: "2026-11-12T09:44:00Z",
    time_limit_seconds: 2400,
    total_questions: 5,
    score_percentage: 77.0,
    passed: true,
    answers: [],
    sub_topic_breakdown: {
      "Fog Classification & Rotor Blade Icing": { total: 3, correct: 2 },
      "Wind Systems, Microbursts & Mountain Waves": { total: 2, correct: 2 },
    },
  },
  {
    session_id: "PRAC-0710",
    user_id: "usr_student_01",
    mode: "PRACTICE",
    subject_code: "MET_H",
    started_at: "2026-11-08T15:00:00Z",
    completed_at: "2026-11-08T15:32:00Z",
    time_limit_seconds: 2400,
    total_questions: 5,
    score_percentage: 71.5,
    passed: false,
    answers: [],
    sub_topic_breakdown: {
      "Fog Classification & Rotor Blade Icing": { total: 3, correct: 2 },
      "Wind Systems, Microbursts & Mountain Waves": { total: 2, correct: 1 },
    },
  },
  // Human Performance & Limitations (78.0% -> 84.0%)
  {
    session_id: "MOCK-0815",
    user_id: "usr_student_01",
    mode: "MOCK",
    subject_code: "HP_H",
    started_at: "2026-11-11T13:50:00Z",
    completed_at: "2026-11-11T14:22:00Z",
    time_limit_seconds: 2400,
    total_questions: 5,
    score_percentage: 84.0,
    passed: true,
    answers: [],
    sub_topic_breakdown: {
      "Vestibular & Visual Illusions": { total: 3, correct: 3 },
      "Aviation Hypoxia & Hyperventilation": { total: 2, correct: 1 },
    },
  },
  {
    session_id: "PRAC-0690",
    user_id: "usr_student_01",
    mode: "PRACTICE",
    subject_code: "HP_H",
    started_at: "2026-11-06T10:00:00Z",
    completed_at: "2026-11-06T10:28:00Z",
    time_limit_seconds: 2400,
    total_questions: 5,
    score_percentage: 78.0,
    passed: true,
    answers: [],
    sub_topic_breakdown: {
      "Vestibular & Visual Illusions": { total: 3, correct: 2 },
      "Aviation Hypoxia & Hyperventilation": { total: 2, correct: 2 },
    },
  },
  // Navigation & Flight Plotting (68.0% -> 75.0%)
  {
    session_id: "MOCK-0810",
    user_id: "usr_student_01",
    mode: "MOCK",
    subject_code: "NAV_H",
    started_at: "2026-11-12T07:00:00Z",
    completed_at: "2026-11-12T07:46:00Z",
    time_limit_seconds: 3000,
    total_questions: 6,
    score_percentage: 75.0,
    passed: true,
    answers: [],
    sub_topic_breakdown: {
      "Magnetism, Variation & Compass Errors": { total: 3, correct: 2 },
      "Dead Reckoning & E6B Computer Navigation": { total: 3, correct: 2 },
    },
  },
  {
    session_id: "PRAC-0705",
    user_id: "usr_student_01",
    mode: "PRACTICE",
    subject_code: "NAV_H",
    started_at: "2026-11-08T11:30:00Z",
    completed_at: "2026-11-08T12:05:00Z",
    time_limit_seconds: 2700,
    total_questions: 6,
    score_percentage: 68.0,
    passed: false,
    answers: [],
    sub_topic_breakdown: {
      "Magnetism, Variation & Compass Errors": { total: 3, correct: 2 },
      "Dead Reckoning & E6B Computer Navigation": { total: 3, correct: 2 },
    },
  },
  // Radiotelephony & Communications (82.5% -> 88.0%)
  {
    session_id: "MOCK-0850",
    user_id: "usr_student_01",
    mode: "MOCK",
    subject_code: "COM_H",
    started_at: "2026-11-12T10:30:00Z",
    completed_at: "2026-11-12T10:55:00Z",
    time_limit_seconds: 2100,
    total_questions: 5,
    score_percentage: 88.0,
    passed: true,
    answers: [],
    sub_topic_breakdown: {
      "Helicopter Aerodrome & Off-Field Callouts": { total: 3, correct: 3 },
      "Emergency Distress & Urgency Phraseology": { total: 2, correct: 1 },
    },
  },
  {
    session_id: "PRAC-0730",
    user_id: "usr_student_01",
    mode: "PRACTICE",
    subject_code: "COM_H",
    started_at: "2026-11-10T16:20:00Z",
    completed_at: "2026-11-10T16:48:00Z",
    time_limit_seconds: 2100,
    total_questions: 5,
    score_percentage: 82.5,
    passed: true,
    answers: [],
    sub_topic_breakdown: {
      "Helicopter Aerodrome & Off-Field Callouts": { total: 3, correct: 2 },
      "Emergency Distress & Urgency Phraseology": { total: 2, correct: 2 },
    },
  },
];

// Seeded sessions and scores for ATO cadet roster personas (usr_student_02, usr_student_03, usr_student_04)
export const CADET_SEEDED_SESSIONS: Record<string, TestSession[]> = {
  usr_student_01: DEFAULT_TEST_SESSIONS,
  usr_student_02: [
    {
      session_id: "MOCK-NK-01",
      user_id: "usr_student_02",
      mode: "MOCK",
      subject_code: "POF_H",
      started_at: "2026-11-12T14:00:00Z",
      completed_at: "2026-11-12T14:48:00Z",
      time_limit_seconds: 3000,
      total_questions: 6,
      score_percentage: 84.0,
      passed: true,
      answers: [],
      sub_topic_breakdown: {
        "Dissymmetry of Lift & Blade Flapping": { total: 2, correct: 2 },
        "Vortex Ring State (Settling with Power)": { total: 2, correct: 2 },
        "Mast Bumping & Ground Resonance": { total: 2, correct: 1 },
      },
    },
    {
      session_id: "PRAC-NK-02",
      user_id: "usr_student_02",
      mode: "PRACTICE",
      subject_code: "POF_H",
      started_at: "2026-11-09T10:15:00Z",
      completed_at: "2026-11-09T10:45:00Z",
      time_limit_seconds: 2400,
      total_questions: 6,
      score_percentage: 80.0,
      passed: true,
      answers: [],
      sub_topic_breakdown: {
        "Dissymmetry of Lift & Blade Flapping": { total: 2, correct: 2 },
        "Vortex Ring State (Settling with Power)": { total: 2, correct: 1 },
        "Mast Bumping & Ground Resonance": { total: 2, correct: 2 },
      },
    },
    {
      session_id: "MOCK-NK-03",
      user_id: "usr_student_02",
      mode: "MOCK",
      subject_code: "ATG_H",
      started_at: "2026-11-11T11:00:00Z",
      completed_at: "2026-11-11T11:42:00Z",
      time_limit_seconds: 2700,
      total_questions: 5,
      score_percentage: 85.0,
      passed: true,
      answers: [],
      sub_topic_breakdown: {
        "Drivetrain, Gearboxes & Clutches": { total: 3, correct: 3 },
        "Piston Powerplants (Lycoming O-320/O-360)": { total: 2, correct: 1 },
      },
    },
    {
      session_id: "MOCK-NK-04",
      user_id: "usr_student_02",
      mode: "MOCK",
      subject_code: "FPP_H",
      started_at: "2026-11-10T09:30:00Z",
      completed_at: "2026-11-10T10:12:00Z",
      time_limit_seconds: 2700,
      total_questions: 5,
      score_percentage: 78.0,
      passed: true,
      answers: [],
      sub_topic_breakdown: {
        "Height-Velocity Diagram (Dead Man's Curve)": { total: 3, correct: 2 },
        "Lateral Weight & Balance & Fuel Burn": { total: 2, correct: 2 },
      },
    },
    {
      session_id: "MOCK-NK-05",
      user_id: "usr_student_02",
      mode: "MOCK",
      subject_code: "ALW_H",
      started_at: "2026-11-12T08:00:00Z",
      completed_at: "2026-11-12T08:40:00Z",
      time_limit_seconds: 2700,
      total_questions: 6,
      score_percentage: 88.0,
      passed: true,
      answers: [],
      sub_topic_breakdown: {
        "General Operating Rules (CAR Part 91)": { total: 3, correct: 3 },
        "Helicopter Specific Operations & Helipads": { total: 3, correct: 2 },
      },
    },
    {
      session_id: "MOCK-NK-06",
      user_id: "usr_student_02",
      mode: "MOCK",
      subject_code: "MET_H",
      started_at: "2026-11-11T15:00:00Z",
      completed_at: "2026-11-11T15:38:00Z",
      time_limit_seconds: 2400,
      total_questions: 5,
      score_percentage: 80.0,
      passed: true,
      answers: [],
      sub_topic_breakdown: {
        "Fog Classification & Rotor Blade Icing": { total: 3, correct: 2 },
        "Wind Systems, Microbursts & Mountain Waves": { total: 2, correct: 2 },
      },
    },
    {
      session_id: "MOCK-NK-07",
      user_id: "usr_student_02",
      mode: "MOCK",
      subject_code: "HP_H",
      started_at: "2026-11-08T13:00:00Z",
      completed_at: "2026-11-08T13:30:00Z",
      time_limit_seconds: 2400,
      total_questions: 5,
      score_percentage: 86.0,
      passed: true,
      answers: [],
      sub_topic_breakdown: {
        "Vestibular & Visual Illusions": { total: 3, correct: 3 },
        "Aviation Hypoxia & Hyperventilation": { total: 2, correct: 1 },
      },
    },
    {
      session_id: "MOCK-NK-08",
      user_id: "usr_student_02",
      mode: "MOCK",
      subject_code: "NAV_H",
      started_at: "2026-11-10T14:00:00Z",
      completed_at: "2026-11-10T14:45:00Z",
      time_limit_seconds: 3000,
      total_questions: 6,
      score_percentage: 79.0,
      passed: true,
      answers: [],
      sub_topic_breakdown: {
        "Magnetism, Variation & Compass Errors": { total: 3, correct: 2 },
        "Dead Reckoning & E6B Computer Navigation": { total: 3, correct: 3 },
      },
    },
    {
      session_id: "MOCK-NK-09",
      user_id: "usr_student_02",
      mode: "MOCK",
      subject_code: "COM_H",
      started_at: "2026-11-12T16:00:00Z",
      completed_at: "2026-11-12T16:25:00Z",
      time_limit_seconds: 2100,
      total_questions: 5,
      score_percentage: 92.0,
      passed: true,
      answers: [],
      sub_topic_breakdown: {
        "Helicopter Aerodrome & Off-Field Callouts": { total: 3, correct: 3 },
        "Emergency Distress & Urgency Phraseology": { total: 2, correct: 2 },
      },
    },
  ],
  usr_student_03: [
    {
      session_id: "MOCK-LO-01",
      user_id: "usr_student_03",
      mode: "MOCK",
      subject_code: "POF_H",
      started_at: "2026-11-10T11:00:00Z",
      completed_at: "2026-11-10T11:50:00Z",
      time_limit_seconds: 3000,
      total_questions: 6,
      score_percentage: 64.0,
      passed: false,
      answers: [],
      sub_topic_breakdown: {
        "Dissymmetry of Lift & Blade Flapping": { total: 2, correct: 1 },
        "Vortex Ring State (Settling with Power)": { total: 2, correct: 1 },
        "Mast Bumping & Ground Resonance": { total: 2, correct: 1 },
      },
    },
    {
      session_id: "PRAC-LO-02",
      user_id: "usr_student_03",
      mode: "PRACTICE",
      subject_code: "POF_H",
      started_at: "2026-11-06T14:30:00Z",
      completed_at: "2026-11-06T15:05:00Z",
      time_limit_seconds: 2400,
      total_questions: 6,
      score_percentage: 58.0,
      passed: false,
      answers: [],
      sub_topic_breakdown: {
        "Dissymmetry of Lift & Blade Flapping": { total: 2, correct: 1 },
        "Vortex Ring State (Settling with Power)": { total: 2, correct: 1 },
        "Mast Bumping & Ground Resonance": { total: 2, correct: 0 },
      },
    },
    {
      session_id: "MOCK-LO-03",
      user_id: "usr_student_03",
      mode: "MOCK",
      subject_code: "ATG_H",
      started_at: "2026-11-08T10:00:00Z",
      completed_at: "2026-11-08T10:45:00Z",
      time_limit_seconds: 2700,
      total_questions: 5,
      score_percentage: 70.0,
      passed: false,
      answers: [],
      sub_topic_breakdown: {
        "Drivetrain, Gearboxes & Clutches": { total: 2, correct: 2 },
        "Piston Powerplants (Lycoming O-320/O-360)": { total: 3, correct: 1 },
      },
    },
    {
      session_id: "MOCK-LO-04",
      user_id: "usr_student_03",
      mode: "MOCK",
      subject_code: "FPP_H",
      started_at: "2026-11-09T13:00:00Z",
      completed_at: "2026-11-09T13:45:00Z",
      time_limit_seconds: 2700,
      total_questions: 5,
      score_percentage: 62.0,
      passed: false,
      answers: [],
      sub_topic_breakdown: {
        "Height-Velocity Diagram (Dead Man's Curve)": { total: 3, correct: 1 },
        "Lateral Weight & Balance & Fuel Burn": { total: 2, correct: 1 },
      },
    },
    {
      session_id: "MOCK-LO-05",
      user_id: "usr_student_03",
      mode: "MOCK",
      subject_code: "ALW_H",
      started_at: "2026-11-11T16:00:00Z",
      completed_at: "2026-11-11T16:40:00Z",
      time_limit_seconds: 2700,
      total_questions: 6,
      score_percentage: 74.0,
      passed: false,
      answers: [],
      sub_topic_breakdown: {
        "General Operating Rules (CAR Part 91)": { total: 3, correct: 2 },
        "Helicopter Specific Operations & Helipads": { total: 3, correct: 2 },
      },
    },
    {
      session_id: "MOCK-LO-06",
      user_id: "usr_student_03",
      mode: "MOCK",
      subject_code: "MET_H",
      started_at: "2026-11-07T09:00:00Z",
      completed_at: "2026-11-07T09:35:00Z",
      time_limit_seconds: 2400,
      total_questions: 5,
      score_percentage: 66.0,
      passed: false,
      answers: [],
      sub_topic_breakdown: {
        "Fog Classification & Rotor Blade Icing": { total: 3, correct: 2 },
        "Wind Systems, Microbursts & Mountain Waves": { total: 2, correct: 1 },
      },
    },
    {
      session_id: "MOCK-LO-07",
      user_id: "usr_student_03",
      mode: "MOCK",
      subject_code: "HP_H",
      started_at: "2026-11-11T14:00:00Z",
      completed_at: "2026-11-11T14:30:00Z",
      time_limit_seconds: 2400,
      total_questions: 5,
      score_percentage: 75.0,
      passed: true,
      answers: [],
      sub_topic_breakdown: {
        "Vestibular & Visual Illusions": { total: 3, correct: 2 },
        "Aviation Hypoxia & Hyperventilation": { total: 2, correct: 2 },
      },
    },
    {
      session_id: "MOCK-LO-08",
      user_id: "usr_student_03",
      mode: "MOCK",
      subject_code: "NAV_H",
      started_at: "2026-11-12T10:00:00Z",
      completed_at: "2026-11-12T10:48:00Z",
      time_limit_seconds: 3000,
      total_questions: 6,
      score_percentage: 60.0,
      passed: false,
      answers: [],
      sub_topic_breakdown: {
        "Magnetism, Variation & Compass Errors": { total: 3, correct: 1 },
        "Dead Reckoning & E6B Computer Navigation": { total: 3, correct: 2 },
      },
    },
    {
      session_id: "MOCK-LO-09",
      user_id: "usr_student_03",
      mode: "MOCK",
      subject_code: "COM_H",
      started_at: "2026-11-10T15:00:00Z",
      completed_at: "2026-11-10T15:25:00Z",
      time_limit_seconds: 2100,
      total_questions: 5,
      score_percentage: 76.0,
      passed: true,
      answers: [],
      sub_topic_breakdown: {
        "Helicopter Aerodrome & Off-Field Callouts": { total: 3, correct: 2 },
        "Emergency Distress & Urgency Phraseology": { total: 2, correct: 2 },
      },
    },
  ],
  usr_student_04: [
    {
      session_id: "MOCK-PD-01",
      user_id: "usr_student_04",
      mode: "MOCK",
      subject_code: "POF_H",
      started_at: "2026-11-11T13:00:00Z",
      completed_at: "2026-11-11T13:46:00Z",
      time_limit_seconds: 3000,
      total_questions: 6,
      score_percentage: 72.0,
      passed: false,
      answers: [],
      sub_topic_breakdown: {
        "Dissymmetry of Lift & Blade Flapping": { total: 2, correct: 2 },
        "Vortex Ring State (Settling with Power)": { total: 2, correct: 1 },
        "Mast Bumping & Ground Resonance": { total: 2, correct: 1 },
      },
    },
    {
      session_id: "PRAC-PD-02",
      user_id: "usr_student_04",
      mode: "PRACTICE",
      subject_code: "POF_H",
      started_at: "2026-11-08T10:00:00Z",
      completed_at: "2026-11-08T10:35:00Z",
      time_limit_seconds: 2400,
      total_questions: 6,
      score_percentage: 68.0,
      passed: false,
      answers: [],
      sub_topic_breakdown: {
        "Dissymmetry of Lift & Blade Flapping": { total: 2, correct: 1 },
        "Vortex Ring State (Settling with Power)": { total: 2, correct: 1 },
        "Mast Bumping & Ground Resonance": { total: 2, correct: 1 },
      },
    },
    {
      session_id: "MOCK-PD-03",
      user_id: "usr_student_04",
      mode: "MOCK",
      subject_code: "ATG_H",
      started_at: "2026-11-10T10:00:00Z",
      completed_at: "2026-11-10T10:40:00Z",
      time_limit_seconds: 2700,
      total_questions: 5,
      score_percentage: 76.0,
      passed: true,
      answers: [],
      sub_topic_breakdown: {
        "Drivetrain, Gearboxes & Clutches": { total: 2, correct: 2 },
        "Piston Powerplants (Lycoming O-320/O-360)": { total: 3, correct: 2 },
      },
    },
    {
      session_id: "MOCK-PD-04",
      user_id: "usr_student_04",
      mode: "MOCK",
      subject_code: "FPP_H",
      started_at: "2026-11-09T11:00:00Z",
      completed_at: "2026-11-09T11:42:00Z",
      time_limit_seconds: 2700,
      total_questions: 5,
      score_percentage: 70.0,
      passed: false,
      answers: [],
      sub_topic_breakdown: {
        "Height-Velocity Diagram (Dead Man's Curve)": { total: 3, correct: 2 },
        "Lateral Weight & Balance & Fuel Burn": { total: 2, correct: 1 },
      },
    },
    {
      session_id: "MOCK-PD-05",
      user_id: "usr_student_04",
      mode: "MOCK",
      subject_code: "ALW_H",
      started_at: "2026-11-12T09:00:00Z",
      completed_at: "2026-11-12T09:38:00Z",
      time_limit_seconds: 2700,
      total_questions: 6,
      score_percentage: 80.0,
      passed: true,
      answers: [],
      sub_topic_breakdown: {
        "General Operating Rules (CAR Part 91)": { total: 3, correct: 2 },
        "Helicopter Specific Operations & Helipads": { total: 3, correct: 3 },
      },
    },
    {
      session_id: "MOCK-PD-06",
      user_id: "usr_student_04",
      mode: "MOCK",
      subject_code: "MET_H",
      started_at: "2026-11-11T16:00:00Z",
      completed_at: "2026-11-11T16:35:00Z",
      time_limit_seconds: 2400,
      total_questions: 5,
      score_percentage: 74.0,
      passed: false,
      answers: [],
      sub_topic_breakdown: {
        "Fog Classification & Rotor Blade Icing": { total: 3, correct: 2 },
        "Wind Systems, Microbursts & Mountain Waves": { total: 2, correct: 1 },
      },
    },
    {
      session_id: "MOCK-PD-07",
      user_id: "usr_student_04",
      mode: "MOCK",
      subject_code: "HP_H",
      started_at: "2026-11-10T14:30:00Z",
      completed_at: "2026-11-10T15:00:00Z",
      time_limit_seconds: 2400,
      total_questions: 5,
      score_percentage: 78.0,
      passed: true,
      answers: [],
      sub_topic_breakdown: {
        "Vestibular & Visual Illusions": { total: 3, correct: 2 },
        "Aviation Hypoxia & Hyperventilation": { total: 2, correct: 2 },
      },
    },
    {
      session_id: "MOCK-PD-08",
      user_id: "usr_student_04",
      mode: "MOCK",
      subject_code: "NAV_H",
      started_at: "2026-11-09T08:00:00Z",
      completed_at: "2026-11-09T08:44:00Z",
      time_limit_seconds: 3000,
      total_questions: 6,
      score_percentage: 71.0,
      passed: false,
      answers: [],
      sub_topic_breakdown: {
        "Magnetism, Variation & Compass Errors": { total: 3, correct: 2 },
        "Dead Reckoning & E6B Computer Navigation": { total: 3, correct: 2 },
      },
    },
    {
      session_id: "MOCK-PD-09",
      user_id: "usr_student_04",
      mode: "MOCK",
      subject_code: "COM_H",
      started_at: "2026-11-12T11:00:00Z",
      completed_at: "2026-11-12T11:22:00Z",
      time_limit_seconds: 2100,
      total_questions: 5,
      score_percentage: 82.0,
      passed: true,
      answers: [],
      sub_topic_breakdown: {
        "Helicopter Aerodrome & Off-Field Callouts": { total: 3, correct: 3 },
        "Emergency Distress & Urgency Phraseology": { total: 2, correct: 1 },
      },
    },
  ],
};

const SEEDED_STUDENT_SUBJECT_SCORES: Record<string, Record<SubjectCode, SubjectScoreTelemetry>> = {
  usr_student_01: DEFAULT_SUBJECT_SCORES,
  usr_student_02: {
    POF_H: { code: "POF_H", score: 84, hours: 16.0, totalAnswered: 52 },
    ATG_H: { code: "ATG_H", score: 85, hours: 10.5, totalAnswered: 44 },
    FPP_H: { code: "FPP_H", score: 78, hours: 7.2, totalAnswered: 35 },
    ALW_H: { code: "ALW_H", score: 88, hours: 6.0, totalAnswered: 30 },
    MET_H: { code: "MET_H", score: 80, hours: 6.8, totalAnswered: 32 },
    HP_H: { code: "HP_H", score: 86, hours: 4.5, totalAnswered: 22 },
    NAV_H: { code: "NAV_H", score: 79, hours: 9.0, totalAnswered: 38 },
    COM_H: { code: "COM_H", score: 92, hours: 3.5, totalAnswered: 18 },
  },
  usr_student_03: {
    POF_H: { code: "POF_H", score: 64, hours: 6.0, totalAnswered: 22 },
    ATG_H: { code: "ATG_H", score: 70, hours: 4.5, totalAnswered: 18 },
    FPP_H: { code: "FPP_H", score: 62, hours: 3.8, totalAnswered: 15 },
    ALW_H: { code: "ALW_H", score: 74, hours: 3.2, totalAnswered: 16 },
    MET_H: { code: "MET_H", score: 66, hours: 3.5, totalAnswered: 14 },
    HP_H: { code: "HP_H", score: 75, hours: 2.2, totalAnswered: 12 },
    NAV_H: { code: "NAV_H", score: 60, hours: 4.0, totalAnswered: 16 },
    COM_H: { code: "COM_H", score: 76, hours: 2.0, totalAnswered: 10 },
  },
  usr_student_04: {
    POF_H: { code: "POF_H", score: 72, hours: 11.0, totalAnswered: 36 },
    ATG_H: { code: "ATG_H", score: 76, hours: 7.5, totalAnswered: 28 },
    FPP_H: { code: "FPP_H", score: 70, hours: 5.5, totalAnswered: 24 },
    ALW_H: { code: "ALW_H", score: 80, hours: 4.2, totalAnswered: 20 },
    MET_H: { code: "MET_H", score: 74, hours: 4.8, totalAnswered: 22 },
    HP_H: { code: "HP_H", score: 78, hours: 3.0, totalAnswered: 16 },
    NAV_H: { code: "NAV_H", score: 71, hours: 6.5, totalAnswered: 26 },
    COM_H: { code: "COM_H", score: 82, hours: 2.5, totalAnswered: 14 },
  },
};

export class TelemetryManager {
  private static isBrowser(): boolean {
    return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
  }

  private static getActiveUserId(): string {
    if (!this.isBrowser()) return "usr_student_01";
    try {
      const raw = localStorage.getItem("rotorcraft_user_profile");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.id) return parsed.id;
      }
    } catch {}
    return "usr_student_01";
  }

  private static getUserKey(baseKey: string, userId?: string): string {
    const uid = userId || this.getActiveUserId();
    return `${baseKey}_${uid}`;
  }

  /**
   * Explicitly initializes a new user's telemetry to strictly 0 across all 8 subjects.
   * Access to all subjects is granted with 0% score and 0 study hours until they start practicing.
   */
  public static initZeroTelemetry(userId: string) {
    if (!userId) return;
    if (this.isBrowser()) {
      try {
        localStorage.setItem(this.getUserKey(STORAGE_KEYS.SUBJECT_SCORES, userId), JSON.stringify(EMPTY_SUBJECT_SCORES));
        localStorage.setItem(this.getUserKey(STORAGE_KEYS.TEST_SESSIONS, userId), JSON.stringify([]));
        localStorage.setItem(this.getUserKey(STORAGE_KEYS.SUBTOPIC_PERF, userId), JSON.stringify({}));
        localStorage.setItem(this.getUserKey(STORAGE_KEYS.QUESTION_HISTORY, userId), JSON.stringify({}));
        window.dispatchEvent(new Event("rotorcraft_telemetry_updated"));

        fetch("/api/telemetry", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId,
            sessions: [],
            subjectScores: EMPTY_SUBJECT_SCORES,
          }),
        }).catch(() => {});
      } catch (err) {
        console.error("Failed to init zero telemetry:", err);
      }
    }
  }

  // --- Sub-Topic Performance ---
  public static getSubTopicPerformance(userId?: string): Record<string, SubTopicPerformance> {
    const uid = userId || this.getActiveUserId();
    if (!this.isBrowser()) {
      return uid === "usr_student_01" ? { ...MOCK_PERFORMANCE_HISTORY } : {};
    }

    try {
      const key = this.getUserKey(STORAGE_KEYS.SUBTOPIC_PERF, uid);
      const raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw);

      if (uid === "usr_student_01") {
        const legacy = localStorage.getItem(STORAGE_KEYS.SUBTOPIC_PERF);
        if (legacy) return JSON.parse(legacy);
        return { ...MOCK_PERFORMANCE_HISTORY };
      }

      // New users start completely clean with 0 subtopic records
      return {};
    } catch (e) {
      return uid === "usr_student_01" ? { ...MOCK_PERFORMANCE_HISTORY } : {};
    }
  }

  public static getWeakSubTopics(userId?: string): SubTopicPerformance[] {
    const all = this.getSubTopicPerformance(userId);
    return Object.values(all).filter((t) => (t.total_attempted || 0) > 0 && t.percentage < 75);
  }

  // Record an answered question (called in Practice, Mock, and Weak-area drill)
  public static recordQuestionAnswer(params: {
    questionId: string;
    subjectCode: SubjectCode;
    subTopicId: string;
    subTopicName: string;
    isCorrect: boolean;
    timeSpentSeconds?: number;
    userId?: string;
  }) {
    if (!this.isBrowser()) return;
    const uid = params.userId || this.getActiveUserId();

    try {
      const history = this.getSubTopicPerformance(uid);
      const existing = history[params.subTopicId] || {
        sub_topic_id: params.subTopicId,
        sub_topic_name: params.subTopicName,
        subject_code: params.subjectCode,
        total_attempted: 0,
        correct_count: 0,
        percentage: 0,
        status: "WEAK",
      };

      existing.total_attempted += 1;
      if (params.isCorrect) {
        existing.correct_count += 1;
      }
      existing.percentage = Math.round((existing.correct_count / existing.total_attempted) * 100);
      existing.status = existing.percentage >= 75 ? "PROFICIENT" : "WEAK";

      history[params.subTopicId] = existing;
      localStorage.setItem(this.getUserKey(STORAGE_KEYS.SUBTOPIC_PERF, uid), JSON.stringify(history));

      // Update question-level tracking
      this.recordQuestionHistory(params.questionId, params.isCorrect, uid);

      // Update subject aggregate score
      this.recalculateSubjectScore(params.subjectCode, params.isCorrect, params.timeSpentSeconds || 30, uid);

      // Trigger custom storage event so active dashboard updates in real time
      window.dispatchEvent(new Event("rotorcraft_telemetry_updated"));
    } catch (err) {
      console.error("Failed to record answer telemetry:", err);
    }
  }

  // --- Question History (For targeted drills) ---
  public static getQuestionHistory(userId?: string): Record<string, QuestionAttemptRecord> {
    if (!this.isBrowser()) return {};
    const uid = userId || this.getActiveUserId();
    try {
      const raw = localStorage.getItem(this.getUserKey(STORAGE_KEYS.QUESTION_HISTORY, uid));
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  private static recordQuestionHistory(questionId: string, isCorrect: boolean, userId?: string) {
    if (!this.isBrowser()) return;
    const uid = userId || this.getActiveUserId();
    try {
      const qHist = this.getQuestionHistory(uid);
      const item = qHist[questionId] || {
        questionId,
        attempts: 0,
        correctCount: 0,
        lastAttemptedAt: new Date().toISOString(),
      };
      item.attempts += 1;
      if (isCorrect) item.correctCount += 1;
      item.lastAttemptedAt = new Date().toISOString();
      qHist[questionId] = item;
      localStorage.setItem(this.getUserKey(STORAGE_KEYS.QUESTION_HISTORY, uid), JSON.stringify(qHist));
    } catch (err) {
      console.error(err);
    }
  }

  // --- Subject Aggregate Scores ---
  public static getSubjectScores(userId?: string): Record<SubjectCode, SubjectScoreTelemetry> {
    const uid = userId || this.getActiveUserId();
    if (!this.isBrowser()) {
      if (SEEDED_STUDENT_SUBJECT_SCORES[uid]) {
        return { ...SEEDED_STUDENT_SUBJECT_SCORES[uid] };
      }
      return uid === "usr_student_01" ? { ...DEFAULT_SUBJECT_SCORES } : { ...EMPTY_SUBJECT_SCORES };
    }
    try {
      const key = this.getUserKey(STORAGE_KEYS.SUBJECT_SCORES, uid);
      const raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw);

      if (SEEDED_STUDENT_SUBJECT_SCORES[uid]) {
        return { ...SEEDED_STUDENT_SUBJECT_SCORES[uid] };
      }

      if (uid === "usr_student_01") {
        const legacy = localStorage.getItem(STORAGE_KEYS.SUBJECT_SCORES);
        if (legacy) return JSON.parse(legacy);
        return { ...DEFAULT_SUBJECT_SCORES };
      }

      // New users have strictly 0 baseline for all subjects until tests are taken
      return { ...EMPTY_SUBJECT_SCORES };
    } catch {
      if (SEEDED_STUDENT_SUBJECT_SCORES[uid]) {
        return { ...SEEDED_STUDENT_SUBJECT_SCORES[uid] };
      }
      return uid === "usr_student_01" ? { ...DEFAULT_SUBJECT_SCORES } : { ...EMPTY_SUBJECT_SCORES };
    }
  }

  private static recalculateSubjectScore(subjectCode: SubjectCode, isCorrect: boolean, timeSpentSeconds: number, userId?: string) {
    if (!this.isBrowser()) return;
    const uid = userId || this.getActiveUserId();
    try {
      const scores = this.getSubjectScores(uid);
      const current = scores[subjectCode] || {
        code: subjectCode,
        score: 0,
        hours: 0,
        totalAnswered: 0,
      };

      current.totalAnswered = (current.totalAnswered || 0) + 1;
      const weight = Math.min(0.2, 1 / current.totalAnswered);
      const targetScore = isCorrect ? 100 : 0;
      current.score = Math.round(current.score * (1 - weight) + targetScore * weight);
      current.hours = parseFloat((current.hours + timeSpentSeconds / 3600).toFixed(2));

      scores[subjectCode] = current;
      localStorage.setItem(this.getUserKey(STORAGE_KEYS.SUBJECT_SCORES, uid), JSON.stringify(scores));
    } catch (err) {
      console.error(err);
    }
  }

  // --- Test Sessions (Mock exams, practice tests & drills) ---
  public static getTestSessions(userId?: string): TestSession[] {
    const uid = userId || this.getActiveUserId();
    if (!this.isBrowser()) {
      if (CADET_SEEDED_SESSIONS[uid]) {
        return CADET_SEEDED_SESSIONS[uid];
      }
      return uid === "usr_student_01" ? DEFAULT_TEST_SESSIONS : [];
    }
    try {
      const key = this.getUserKey(STORAGE_KEYS.TEST_SESSIONS, uid);
      const raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw);

      if (CADET_SEEDED_SESSIONS[uid]) {
        return CADET_SEEDED_SESSIONS[uid];
      }

      if (uid === "usr_student_01") {
        const legacy = localStorage.getItem(STORAGE_KEYS.TEST_SESSIONS);
        if (legacy) return JSON.parse(legacy);
        return DEFAULT_TEST_SESSIONS;
      }

      return [];
    } catch {
      if (CADET_SEEDED_SESSIONS[uid]) {
        return CADET_SEEDED_SESSIONS[uid];
      }
      return uid === "usr_student_01" ? DEFAULT_TEST_SESSIONS : [];
    }
  }

  // Retrieve test sessions for a subject with chronological order progression delta
  public static getSessionsForSubject(subjectCode: SubjectCode, userId?: string): {
    session: TestSession;
    attemptNumber: number;
    scoreDelta: number | null; // difference from previous most recent attempt
  }[] {
    const uid = userId || this.getActiveUserId();
    const all = this.getTestSessions(uid);
    let matching = all.filter((s) => s.subject_code === subjectCode);

    // If none found in storage for this subject, fall back to seeded sessions if available
    if (matching.length === 0) {
      if (CADET_SEEDED_SESSIONS[uid]) {
        matching = CADET_SEEDED_SESSIONS[uid].filter((s) => s.subject_code === subjectCode);
      } else if (uid === "usr_student_01") {
        matching = DEFAULT_TEST_SESSIONS.filter((s) => s.subject_code === subjectCode);
      } else {
        return [];
      }
    }

    // Sort chronologically (oldest to newest) to accurately compute the progression delta
    const chronological = [...matching].sort(
      (a, b) => new Date(a.completed_at || a.started_at || "").getTime() - new Date(b.completed_at || b.started_at || "").getTime()
    );

    const withDelta = chronological.map((session, idx) => {
      let scoreDelta: number | null = null;
      if (idx > 0) {
        const prevScore = chronological[idx - 1].score_percentage;
        scoreDelta = parseFloat((session.score_percentage - prevScore).toFixed(1));
      }
      return {
        session,
        attemptNumber: idx + 1,
        scoreDelta,
      };
    });

    // Return newest first for chronological timeline display
    return withDelta.reverse();
  }

  public static saveTestSession(session: TestSession) {
    if (!this.isBrowser()) return;
    const uid = session.user_id || this.getActiveUserId();
    try {
      const sessions = this.getTestSessions(uid);
      sessions.unshift(session); // prepend newest
      localStorage.setItem(this.getUserKey(STORAGE_KEYS.TEST_SESSIONS, uid), JSON.stringify(sessions));

      // Also update overall stats if mock exam
      if (session.subject_code) {
        const scores = this.getSubjectScores(uid);
        const cur = scores[session.subject_code];
        if (cur) {
          cur.score = (cur.totalAnswered || 0) > 0
            ? Math.round(cur.score * 0.7 + session.score_percentage * 0.3)
            : Math.round(session.score_percentage);
          scores[session.subject_code] = cur;
          localStorage.setItem(this.getUserKey(STORAGE_KEYS.SUBJECT_SCORES, uid), JSON.stringify(scores));
        }
      }

      window.dispatchEvent(new Event("rotorcraft_telemetry_updated"));

      // Asynchronously sync test session and updated scores to server for cross-device persistence
      fetch("/api/telemetry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: uid,
          session,
          subjectScores: this.getSubjectScores(uid),
        }),
      }).catch(() => {});
    } catch (err) {
      console.error("Failed to save test session:", err);
    }
  }

  // Cross-device telemetry synchronizer: merges server-persisted test sessions with local storage
  public static async syncWithServer(userId?: string): Promise<void> {
    if (!this.isBrowser()) return;
    const uid = userId || this.getActiveUserId();
    try {
      const res = await fetch(`/api/telemetry?userId=${encodeURIComponent(uid)}`);
      if (res.ok) {
        const data = await res.json();
        if (data && Array.isArray(data.sessions) && data.sessions.length > 0) {
          const localSessions = this.getTestSessions(uid);
          const sessionMap = new Map<string, TestSession>();
          data.sessions.forEach((s: TestSession) => sessionMap.set(s.session_id, s));
          localSessions.forEach((s: TestSession) => sessionMap.set(s.session_id, s));
          const merged = Array.from(sessionMap.values()).sort(
            (a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime()
          );
          localStorage.setItem(this.getUserKey(STORAGE_KEYS.TEST_SESSIONS, uid), JSON.stringify(merged));

          if (data.subjectScores) {
            const key = this.getUserKey(STORAGE_KEYS.SUBJECT_SCORES, uid);
            const raw = localStorage.getItem(key);
            if (!raw) {
              localStorage.setItem(key, JSON.stringify(data.subjectScores));
            } else {
              try {
                const localParsed = JSON.parse(raw);
                const mergedScores = { ...localParsed };
                for (const [subj, serverScore] of Object.entries(data.subjectScores as Record<SubjectCode, SubjectScoreTelemetry>)) {
                  const localSubj = mergedScores[subj as SubjectCode];
                  if (!localSubj || (serverScore.totalAnswered || 0) >= (localSubj.totalAnswered || 0)) {
                    mergedScores[subj as SubjectCode] = serverScore;
                  }
                }
                localStorage.setItem(key, JSON.stringify(mergedScores));
              } catch {
                localStorage.setItem(key, JSON.stringify(data.subjectScores));
              }
            }
          }

          window.dispatchEvent(new Event("rotorcraft_telemetry_updated"));
        }
      }
    } catch {}
  }

  // Strictly calculate study duration based upon actual time spent on the platform completing Practice, Drill or Mock
  public static getActualStudyDurationForSubject(subjectCode: SubjectCode, userId?: string): number {
    const uid = userId || this.getActiveUserId();
    const sessions = this.getTestSessions(uid).filter((s) => s.subject_code === subjectCode);
    if (sessions.length === 0) return 0;
    let totalSeconds = 0;
    for (const s of sessions) {
      if (s.completed_at && s.started_at) {
        const diff = (new Date(s.completed_at).getTime() - new Date(s.started_at).getTime()) / 1000;
        if (diff > 0 && diff < 86400) {
          totalSeconds += diff;
          continue;
        }
      }
      if (s.answers && s.answers.length > 0) {
        totalSeconds += s.answers.reduce((acc, a) => acc + (a.time_spent_seconds || 0), 0);
      } else {
        totalSeconds += 1200;
      }
    }
    return parseFloat((totalSeconds / 3600).toFixed(1));
  }

  // Total actual study hours strictly verified from telemetry
  public static getTotalActualStudyHours(userId?: string): number {
    const uid = userId || this.getActiveUserId();
    const sessions = this.getTestSessions(uid);
    if (sessions.length === 0) return 0;
    let totalSeconds = 0;
    for (const s of sessions) {
      if (s.completed_at && s.started_at) {
        const diff = (new Date(s.completed_at).getTime() - new Date(s.started_at).getTime()) / 1000;
        if (diff > 0 && diff < 86400) {
          totalSeconds += diff;
          continue;
        }
      }
      if (s.answers && s.answers.length > 0) {
        totalSeconds += s.answers.reduce((acc, a) => acc + (a.time_spent_seconds || 0), 0);
      } else {
        totalSeconds += 1200;
      }
    }
    return parseFloat((totalSeconds / 3600).toFixed(1));
  }

  // Overall student average across all 8 subjects
  public static getOverallAverage(userId?: string): number {
    const scores = this.getSubjectScores(userId);
    const vals = Object.values(scores);
    const totalAnswered = vals.reduce((acc, s) => acc + (s.totalAnswered || 0), 0);
    if (totalAnswered === 0) return 0;
    const scoredVals = vals.filter((s) => (s.totalAnswered || 0) > 0);
    if (scoredVals.length === 0) return 0;
    const sum = scoredVals.reduce((acc, s) => acc + s.score, 0);
    return parseFloat((sum / vals.length).toFixed(1));
  }

  // Total study hours
  public static getTotalStudyHours(userId?: string): number {
    const scores = this.getSubjectScores(userId);
    return Object.values(scores).reduce((acc, s) => acc + s.hours, 0);
  }

  // --- Bot / AI Ground Tutor Interaction Tracking ---
  public static getBotInteractionCount(userId?: string): number {
    const uid = userId || this.getActiveUserId();
    if (!this.isBrowser()) return 0;
    try {
      const raw = localStorage.getItem(`rotorcraft_bot_queries_${uid}`);
      return raw ? parseInt(raw, 10) || 0 : 0;
    } catch {
      return 0;
    }
  }

  public static recordBotInteraction(userId?: string, secondsSpent: number = 60): void {
    const uid = userId || this.getActiveUserId();
    if (!this.isBrowser()) return;
    try {
      const current = this.getBotInteractionCount(uid);
      localStorage.setItem(`rotorcraft_bot_queries_${uid}`, String(current + 1));

      // Increment study hours for tutor time
      const hoursKey = this.getUserKey(STORAGE_KEYS.STUDY_HOURS, uid);
      const rawHours = localStorage.getItem(hoursKey);
      const prevHours = rawHours ? parseFloat(rawHours) || 0 : 0;
      localStorage.setItem(hoursKey, (prevHours + secondsSpent / 3600).toFixed(2));

      window.dispatchEvent(new Event("rotorcraft_telemetry_updated"));
    } catch {
      // safe fallback
    }
  }

  // Checks whether a student has completed any exercises or logged any practice, drill, mock, or bot time
  public static hasStudentStarted(studentOrId: any): boolean {
    const id = typeof studentOrId === "string" ? studentOrId : studentOrId?.id;
    if (!id) return false;

    // 1. Check summary object properties if provided
    if (typeof studentOrId === "object" && studentOrId !== null) {
      if ((studentOrId.completedMocks || 0) > 0) return true;
      if ((studentOrId.totalStudyHours || 0) > 0) return true;
      if ((studentOrId.overallScore || 0) > 0) return true;
      if (studentOrId.subject_scores && Object.values(studentOrId.subject_scores).some((score: any) => Number(score) > 0)) {
        return true;
      }
    }

    // 2. Check Telemetry test sessions (Mock exams, practice tests, and weak-area drills)
    const sessions = this.getTestSessions(id);
    if (sessions && sessions.length > 0) return true;

    // 3. Check Telemetry subject scores & answered questions
    const scores = this.getSubjectScores(id);
    const hasAnswered = Object.values(scores).some(
      (s) => (s.totalAnswered || 0) > 0 || (s.hours || 0) > 0 || (s.score || 0) > 0
    );
    if (hasAnswered) return true;

    // 4. Check actual study duration
    if (this.getTotalActualStudyHours(id) > 0) return true;

    // 5. Check AI Ground Tutor bot interactions
    if (this.getBotInteractionCount(id) > 0) return true;

    return false;
  }
}

export const TelemetryStore = TelemetryManager;
