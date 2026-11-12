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

  // --- Test Sessions (Mock exams & drills) ---
  public static getTestSessions(): TestSession[] {
    if (!this.isBrowser()) return [];
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.TEST_SESSIONS);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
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
