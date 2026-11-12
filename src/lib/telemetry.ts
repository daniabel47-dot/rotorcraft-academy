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

// Default baseline subject scores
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

export class TelemetryManager {
  private static isBrowser(): boolean {
    return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
  }

  // --- Sub-Topic Performance ---
  public static getSubTopicPerformance(): Record<string, SubTopicPerformance> {
    if (!this.isBrowser()) return { ...MOCK_PERFORMANCE_HISTORY };

    try {
      const raw = localStorage.getItem(STORAGE_KEYS.SUBTOPIC_PERF);
      if (!raw) {
        // Seed baseline
        localStorage.setItem(STORAGE_KEYS.SUBTOPIC_PERF, JSON.stringify(MOCK_PERFORMANCE_HISTORY));
        return { ...MOCK_PERFORMANCE_HISTORY };
      }
      return JSON.parse(raw);
    } catch (e) {
      return { ...MOCK_PERFORMANCE_HISTORY };
    }
  }

  public static getWeakSubTopics(): SubTopicPerformance[] {
    const all = this.getSubTopicPerformance();
    return Object.values(all).filter((t) => t.percentage < 75);
  }

  // Record an answered question (called in Practice, Mock, and Weak-area drill)
  public static recordQuestionAnswer(params: {
    questionId: string;
    subjectCode: SubjectCode;
    subTopicId: string;
    subTopicName: string;
    isCorrect: boolean;
    timeSpentSeconds?: number;
  }) {
    if (!this.isBrowser()) return;

    try {
      const history = this.getSubTopicPerformance();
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
      localStorage.setItem(STORAGE_KEYS.SUBTOPIC_PERF, JSON.stringify(history));

      // Update question-level tracking
      this.recordQuestionHistory(params.questionId, params.isCorrect);

      // Update subject aggregate score
      this.recalculateSubjectScore(params.subjectCode, params.isCorrect, params.timeSpentSeconds || 30);

      // Trigger custom storage event so active dashboard updates in real time
      window.dispatchEvent(new Event("rotorcraft_telemetry_updated"));
    } catch (err) {
      console.error("Failed to record answer telemetry:", err);
    }
  }

  // --- Question History (For targeted drills) ---
  public static getQuestionHistory(): Record<string, QuestionAttemptRecord> {
    if (!this.isBrowser()) return {};
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.QUESTION_HISTORY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  private static recordQuestionHistory(questionId: string, isCorrect: boolean) {
    if (!this.isBrowser()) return;
    try {
      const qHist = this.getQuestionHistory();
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
      localStorage.setItem(STORAGE_KEYS.QUESTION_HISTORY, JSON.stringify(qHist));
    } catch (err) {
      console.error(err);
    }
  }

  // --- Subject Aggregate Scores ---
  public static getSubjectScores(): Record<SubjectCode, SubjectScoreTelemetry> {
    if (!this.isBrowser()) return { ...DEFAULT_SUBJECT_SCORES };
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.SUBJECT_SCORES);
      if (!raw) {
        localStorage.setItem(STORAGE_KEYS.SUBJECT_SCORES, JSON.stringify(DEFAULT_SUBJECT_SCORES));
        return { ...DEFAULT_SUBJECT_SCORES };
      }
      return JSON.parse(raw);
    } catch {
      return { ...DEFAULT_SUBJECT_SCORES };
    }
  }

  private static recalculateSubjectScore(subjectCode: SubjectCode, isCorrect: boolean, timeSpentSeconds: number) {
    if (!this.isBrowser()) return;
    try {
      const scores = this.getSubjectScores();
      const current = scores[subjectCode] || {
        code: subjectCode,
        score: 75,
        hours: 2.0,
        totalAnswered: 0,
      };

      current.totalAnswered += 1;
      // Weighted moving average update: smooth trend based on recent result
      const weight = Math.min(0.2, 1 / current.totalAnswered);
      const targetScore = isCorrect ? 100 : 0;
      current.score = Math.round(current.score * (1 - weight) + targetScore * weight);
      current.hours = parseFloat((current.hours + timeSpentSeconds / 3600).toFixed(2));

      scores[subjectCode] = current;
      localStorage.setItem(STORAGE_KEYS.SUBJECT_SCORES, JSON.stringify(scores));
    } catch (err) {
      console.error(err);
    }
  }

  // --- Test Sessions (Mock exams, practice tests & drills) ---
  public static getTestSessions(): TestSession[] {
    if (!this.isBrowser()) return DEFAULT_TEST_SESSIONS;
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.TEST_SESSIONS);
      if (!raw) {
        localStorage.setItem(STORAGE_KEYS.TEST_SESSIONS, JSON.stringify(DEFAULT_TEST_SESSIONS));
        return DEFAULT_TEST_SESSIONS;
      }
      return JSON.parse(raw);
    } catch {
      return DEFAULT_TEST_SESSIONS;
    }
  }

  // Retrieve test sessions for a subject with chronological order progression delta
  public static getSessionsForSubject(subjectCode: SubjectCode): {
    session: TestSession;
    attemptNumber: number;
    scoreDelta: number | null; // difference from previous most recent attempt
  }[] {
    const all = this.getTestSessions();
    let matching = all.filter((s) => s.subject_code === subjectCode);

    // If none found in storage for this subject, fall back to baseline seeded sessions
    if (matching.length === 0) {
      matching = DEFAULT_TEST_SESSIONS.filter((s) => s.subject_code === subjectCode);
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
    try {
      const sessions = this.getTestSessions();
      sessions.unshift(session); // prepend newest
      localStorage.setItem(STORAGE_KEYS.TEST_SESSIONS, JSON.stringify(sessions));

      // Also update overall stats if mock exam
      if (session.subject_code) {
        const scores = this.getSubjectScores();
        const cur = scores[session.subject_code];
        if (cur) {
          // blend mock exam result strongly
          cur.score = Math.round(cur.score * 0.7 + session.score_percentage * 0.3);
          scores[session.subject_code] = cur;
          localStorage.setItem(STORAGE_KEYS.SUBJECT_SCORES, JSON.stringify(scores));
        }
      }

      window.dispatchEvent(new Event("rotorcraft_telemetry_updated"));
    } catch (err) {
      console.error("Failed to save test session:", err);
    }
  }

  // Overall student average across all 8 subjects
  public static getOverallAverage(): number {
    const scores = this.getSubjectScores();
    const vals = Object.values(scores);
    if (vals.length === 0) return 0;
    const sum = vals.reduce((acc, s) => acc + s.score, 0);
    return parseFloat((sum / vals.length).toFixed(1));
  }

  // Total study hours
  public static getTotalStudyHours(): number {
    const scores = this.getSubjectScores();
    return Object.values(scores).reduce((acc, s) => acc + s.hours, 0);
  }
}
