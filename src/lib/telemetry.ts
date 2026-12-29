// Telemetry & Test Performance Persistence Store (LocalStorage + Server Synchronization)
import { MandatorySubjectCode, SubTopicPerformance, SubjectCode, TestSession } from "@/types";
import { MANDATORY_SUBJECT_CODES, isMandatorySubjectCode } from "./data/subjects";
import {
  ActivitySecondsMap,
  ActivityTimeCategory,
  PlatformTimeBreakdown,
  computePlatformTimeBreakdown,
} from "./userActivity";

const STORAGE_KEYS = {
  SUBTOPIC_PERF: "rotorcraft_subtopic_performance",
  SUBJECT_SCORES: "rotorcraft_subject_scores",
  TEST_SESSIONS: "rotorcraft_test_sessions",
  STUDY_HOURS: "rotorcraft_total_study_hours",
  QUESTION_HISTORY: "rotorcraft_question_history",
  OVERVIEW_STUDY_SECONDS: "rotorcraft_overview_study_seconds",
  ACTIVITY_SECONDS: "rotorcraft_activity_seconds",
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

// Zero-baseline default subject scores for the 8 mandatory SACAA PPL(H) subjects ONLY
export const EMPTY_SUBJECT_SCORES: Record<MandatorySubjectCode, SubjectScoreTelemetry> = {
  POF_H: { code: "POF_H", score: 0, hours: 0, totalAnswered: 0 },
  ATG_H: { code: "ATG_H", score: 0, hours: 0, totalAnswered: 0 },
  FPP_H: { code: "FPP_H", score: 0, hours: 0, totalAnswered: 0 },
  ALW_H: { code: "ALW_H", score: 0, hours: 0, totalAnswered: 0 },
  MET_H: { code: "MET_H", score: 0, hours: 0, totalAnswered: 0 },
  HP_H: { code: "HP_H", score: 0, hours: 0, totalAnswered: 0 },
  NAV_H: { code: "NAV_H", score: 0, hours: 0, totalAnswered: 0 },
  COM_H: { code: "COM_H", score: 0, hours: 0, totalAnswered: 0 },
};

// All demo sessions removed
export const DEFAULT_TEST_SESSIONS: TestSession[] = [];
export const CADET_SEEDED_SESSIONS: Record<string, TestSession[]> = {};

export class TelemetryManager {
  private static isBrowser(): boolean {
    return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
  }

  private static getActiveUserId(): string {
    if (!this.isBrowser()) return "";
    try {
      const raw = localStorage.getItem("rotorcraft_user_profile");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.id) return parsed.id;
      }
    } catch {}
    return "";
  }

  private static getUserKey(baseKey: string, userId?: string): string {
    const uid = userId || this.getActiveUserId();
    return `${baseKey}_${uid}`;
  }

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
    if (!this.isBrowser() || !uid) return {};

    try {
      const key = this.getUserKey(STORAGE_KEYS.SUBTOPIC_PERF, uid);
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  public static getWeakSubTopics(userId?: string): SubTopicPerformance[] {
    const all = this.getSubTopicPerformance(userId);
    return Object.values(all).filter(
      (t) =>
        isMandatorySubjectCode(t.subject_code) &&
        (t.total_attempted || 0) > 0 &&
        t.percentage < 75
    );
  }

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
    if (!uid) return;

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

      this.recordQuestionHistory(params.questionId, params.isCorrect, uid);
      this.recalculateSubjectScore(params.subjectCode, params.isCorrect, params.timeSpentSeconds || 30, uid);

      // Sync sub-topic performance, question history, and subject scores universally to server
      fetch("/api/telemetry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        keepalive: true,
        body: JSON.stringify({
          userId: uid,
          subTopicPerformance: history,
          questionHistory: this.getQuestionHistory(uid),
          subjectScores: this.getSubjectScores(uid),
        }),
      }).catch(() => {});

      window.dispatchEvent(new Event("rotorcraft_telemetry_updated"));
    } catch (err) {
      console.error("Failed to record answer telemetry:", err);
    }
  }

  // --- Question History ---
  public static getQuestionHistory(userId?: string): Record<string, QuestionAttemptRecord> {
    if (!this.isBrowser()) return {};
    const uid = userId || this.getActiveUserId();
    if (!uid) return {};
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
    if (!uid) return;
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
    if (!this.isBrowser() || !uid) {
      return { ...EMPTY_SUBJECT_SCORES };
    }
    try {
      const key = this.getUserKey(STORAGE_KEYS.SUBJECT_SCORES, uid);
      const raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw);
      return { ...EMPTY_SUBJECT_SCORES };
    } catch {
      return { ...EMPTY_SUBJECT_SCORES };
    }
  }

  private static recalculateSubjectScore(subjectCode: SubjectCode, isCorrect: boolean, timeSpentSeconds: number, userId?: string) {
    if (!this.isBrowser()) return;
    // Optional / non-mandatory subjects NEVER affect SACAA readiness scores or sign-off sheet calculations!
    if (!isMandatorySubjectCode(subjectCode)) return;
    const uid = userId || this.getActiveUserId();
    if (!uid) return;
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

  // --- Test Sessions ---
  public static getTestSessions(userId?: string): TestSession[] {
    const uid = userId || this.getActiveUserId();
    if (!this.isBrowser() || !uid) return [];
    try {
      const key = this.getUserKey(STORAGE_KEYS.TEST_SESSIONS, uid);
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  public static getSessionsForSubject(subjectCode: SubjectCode, userId?: string): {
    session: TestSession;
    attemptNumber: number;
    scoreDelta: number | null;
  }[] {
    const uid = userId || this.getActiveUserId();
    const all = this.getTestSessions(uid);
    const matching = all.filter((s) => s.subject_code === subjectCode);
    if (matching.length === 0) return [];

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

    return withDelta.reverse();
  }

  public static saveTestSession(session: TestSession) {
    if (!this.isBrowser()) return;
    const uid = session.user_id || this.getActiveUserId();
    if (!uid) return;
    try {
      const sessions = this.getTestSessions(uid);
      sessions.unshift(session);
      localStorage.setItem(this.getUserKey(STORAGE_KEYS.TEST_SESSIONS, uid), JSON.stringify(sessions));

      if (session.subject_code && isMandatorySubjectCode(session.subject_code)) {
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

      fetch("/api/telemetry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        keepalive: true,
        body: JSON.stringify({
          userId: uid,
          session,
          subjectScores: this.getSubjectScores(uid),
          subTopicPerformance: this.getSubTopicPerformance(uid),
          questionHistory: this.getQuestionHistory(uid),
          botInteractionCount: this.getBotInteractionCount(uid),
        }),
      }).catch(() => {});
    } catch (err) {
      console.error("Failed to save test session:", err);
    }
  }

  public static async syncWithServer(userId?: string): Promise<void> {
    if (!this.isBrowser()) return;
    const uid = userId || this.getActiveUserId();
    if (!uid) return;
    try {
      const res = await fetch(`/api/telemetry?userId=${encodeURIComponent(uid)}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        if (!data || typeof data !== "object") return;

        let localHadExtra = false;
        const localSessions = this.getTestSessions(uid);
        const serverSessions: TestSession[] = Array.isArray(data.sessions) ? data.sessions : [];

        if (serverSessions.length > 0 || localSessions.length > 0) {
          const sessionMap = new Map<string, TestSession>();
          serverSessions.forEach((s: TestSession) => {
            if (s?.session_id) sessionMap.set(s.session_id, s);
          });
          localSessions.forEach((s: TestSession) => {
            if (s?.session_id) {
              if (!sessionMap.has(s.session_id)) localHadExtra = true;
              sessionMap.set(s.session_id, s);
            }
          });
          const merged = Array.from(sessionMap.values()).sort(
            (a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime()
          );
          localStorage.setItem(this.getUserKey(STORAGE_KEYS.TEST_SESSIONS, uid), JSON.stringify(merged));
        }

        if (data.subjectScores && typeof data.subjectScores === "object") {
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
                } else if ((localSubj.totalAnswered || 0) > (serverScore.totalAnswered || 0)) {
                  localHadExtra = true;
                }
              }
              localStorage.setItem(key, JSON.stringify(mergedScores));
            } catch {
              localStorage.setItem(key, JSON.stringify(data.subjectScores));
            }
          }
        }

        if (data.subTopicPerformance && typeof data.subTopicPerformance === "object") {
          const existingSub = this.getSubTopicPerformance(uid);
          const mergedSub = { ...data.subTopicPerformance, ...existingSub };
          for (const [subId, serverItem] of Object.entries(data.subTopicPerformance as Record<string, SubTopicPerformance>)) {
            const localItem = existingSub[subId];
            if (!localItem || (serverItem.total_attempted || 0) >= (localItem.total_attempted || 0)) {
              mergedSub[subId] = serverItem;
            } else if ((localItem.total_attempted || 0) > (serverItem.total_attempted || 0)) {
              localHadExtra = true;
            }
          }
          if (Object.keys(mergedSub).length > Object.keys(data.subTopicPerformance).length) {
            localHadExtra = true;
          }
          localStorage.setItem(this.getUserKey(STORAGE_KEYS.SUBTOPIC_PERF, uid), JSON.stringify(mergedSub));
        }

        if (data.questionHistory && typeof data.questionHistory === "object") {
          const existingHist = this.getQuestionHistory(uid);
          const mergedHist = { ...data.questionHistory, ...existingHist };
          for (const [qId, serverRec] of Object.entries(data.questionHistory as Record<string, QuestionAttemptRecord>)) {
            const localRec = existingHist[qId];
            if (!localRec || (serverRec.attempts || 0) >= (localRec.attempts || 0)) {
              mergedHist[qId] = serverRec;
            } else if ((localRec.attempts || 0) > (serverRec.attempts || 0)) {
              localHadExtra = true;
            }
          }
          if (Object.keys(mergedHist).length > Object.keys(data.questionHistory).length) {
            localHadExtra = true;
          }
          localStorage.setItem(this.getUserKey(STORAGE_KEYS.QUESTION_HISTORY, uid), JSON.stringify(mergedHist));
        }

        const localBot = this.getBotInteractionCount(uid);
        if (typeof data.botInteractionCount === "number") {
          if (localBot > data.botInteractionCount) localHadExtra = true;
          localStorage.setItem(
            `rotorcraft_bot_queries_${uid}`,
            String(Math.max(localBot, data.botInteractionCount))
          );
        }

        const hoursKey = this.getUserKey(STORAGE_KEYS.STUDY_HOURS, uid);
        const localHours = parseFloat(localStorage.getItem(hoursKey) || "0") || 0;
        if (typeof data.totalStudyHours === "number" && !Number.isNaN(data.totalStudyHours)) {
          if (localHours > data.totalStudyHours) localHadExtra = true;
          localStorage.setItem(hoursKey, Math.max(localHours, data.totalStudyHours).toFixed(2));
        }

        // Sync Study Overview & Interactive Module study time (counts toward study time, NEVER affects scores)
        const localOverview = this.getOverviewStudySecondsMap(uid);
        if (data.overviewStudySeconds && typeof data.overviewStudySeconds === "object") {
          const mergedOverview: Record<string, number> = { ...localOverview };
          for (const [subjCode, serverSecsRaw] of Object.entries(
            data.overviewStudySeconds as Record<string, unknown>
          )) {
            const serverSecs = Number(serverSecsRaw) || 0;
            const localSecs = mergedOverview[subjCode] || 0;
            if (serverSecs >= localSecs) {
              mergedOverview[subjCode] = Math.round(serverSecs);
            } else if (localSecs > serverSecs) {
              localHadExtra = true;
            }
          }
          for (const [subjCode, localSecs] of Object.entries(localOverview)) {
            const serverSecs = Number((data.overviewStudySeconds as Record<string, unknown>)[subjCode]) || 0;
            if (localSecs > serverSecs) localHadExtra = true;
          }
          localStorage.setItem(
            this.getUserKey(STORAGE_KEYS.OVERVIEW_STUDY_SECONDS, uid),
            JSON.stringify(mergedOverview)
          );
        } else if (Object.keys(localOverview).length > 0) {
          localHadExtra = true;
        }

        // Sync categorized platform activity seconds (overview, practice, mock, rag, other)
        const localAct = this.getActivitySecondsMap(uid);
        const serverActRaw =
          data.activitySeconds && typeof data.activitySeconds === "object"
            ? (data.activitySeconds as Partial<ActivitySecondsMap>)
            : null;
        if (serverActRaw) {
          const mergedAct: ActivitySecondsMap = { ...localAct };
          const cats: ActivityTimeCategory[] = ["overview", "practice", "mock", "rag", "other"];
          for (const cat of cats) {
            const sVal = Math.max(0, Math.round(Number(serverActRaw[cat]) || 0));
            const lVal = Math.max(0, Math.round(Number(localAct[cat]) || 0));
            if (sVal >= lVal) {
              mergedAct[cat] = sVal;
            } else if (lVal > sVal) {
              localHadExtra = true;
            }
          }
          localStorage.setItem(
            this.getUserKey(STORAGE_KEYS.ACTIVITY_SECONDS, uid),
            JSON.stringify(mergedAct)
          );
        } else if (Object.values(localAct).some((v) => v > 0)) {
          localHadExtra = true;
        }

        // Sync Study Overview section completion checklists between server and localStorage
        const safeUid = uid.replace(/[^a-zA-Z0-9_-]/g, "_");
        const serverCompletedMap =
          data.overviewCompletedSections && typeof data.overviewCompletedSections === "object"
            ? (data.overviewCompletedSections as Record<string, string[]>)
            : {};
        const localCompletedToPush: Record<string, string[]> = {};
        let overviewChanged = false;
        for (const subjCode of MANDATORY_SUBJECT_CODES) {
          const storageKey = `rotorcraft_overview_reviewed_v1:${safeUid}:${subjCode}`;
          let localIds: string[] = [];
          try {
            const rawLocal = localStorage.getItem(storageKey);
            if (rawLocal) {
              const parsed = JSON.parse(rawLocal);
              if (Array.isArray(parsed)) {
                localIds = parsed.filter((x): x is string => typeof x === "string");
              }
            }
          } catch {}
          const serverIds = Array.isArray(serverCompletedMap[subjCode])
            ? serverCompletedMap[subjCode].filter((x): x is string => typeof x === "string")
            : [];
          const mergedSet = new Set<string>([...serverIds, ...localIds]);
          const mergedIds = Array.from(mergedSet);
          if (mergedIds.length > localIds.length) {
            try {
              localStorage.setItem(storageKey, JSON.stringify(mergedIds));
              overviewChanged = true;
            } catch {}
          }
          if (mergedIds.length > serverIds.length) {
            localCompletedToPush[subjCode] = mergedIds;
          }
        }
        if (overviewChanged) {
          window.dispatchEvent(new Event("rotorcraft_overview_progress_updated"));
        }
        if (Object.keys(localCompletedToPush).length > 0) {
          fetch("/api/telemetry", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            cache: "no-store",
            keepalive: true,
            body: JSON.stringify({
              userId: uid,
              overviewCompletedSections: localCompletedToPush,
            }),
          }).catch(() => {});
        }

        if (localHadExtra) {
          fetch("/api/telemetry", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            cache: "no-store",
            keepalive: true,
            body: JSON.stringify({
              userId: uid,
              sessions: this.getTestSessions(uid),
              subjectScores: this.getSubjectScores(uid),
              subTopicPerformance: this.getSubTopicPerformance(uid),
              questionHistory: this.getQuestionHistory(uid),
              botInteractionCount: this.getBotInteractionCount(uid),
              totalStudyHours: parseFloat(localStorage.getItem(hoursKey) || "0") || 0,
              overviewStudySeconds: this.getOverviewStudySecondsMap(uid),
              activitySeconds: this.getActivitySecondsMap(uid),
            }),
          }).catch(() => {});
        }

        window.dispatchEvent(new Event("rotorcraft_telemetry_updated"));
      }
    } catch {}
  }

  /**
   * Read-only hydration for Admin and ATO portals inspecting another user's telemetry.
   * Pulls authoritative server telemetry into local cache without ever posting back.
   */
  public static async hydrateFromServerReadOnly(userId: string): Promise<boolean> {
    if (!this.isBrowser() || !userId) return false;
    try {
      const res = await fetch(`/api/telemetry?userId=${encodeURIComponent(userId)}`, {
        cache: "no-store",
      });
      if (!res.ok) return false;
      const data = await res.json();
      if (!data || typeof data !== "object") return false;

      if (Array.isArray(data.sessions)) {
        const sorted = [...data.sessions].sort(
          (a: TestSession, b: TestSession) =>
            new Date(b.started_at || 0).getTime() - new Date(a.started_at || 0).getTime()
        );
        localStorage.setItem(this.getUserKey(STORAGE_KEYS.TEST_SESSIONS, userId), JSON.stringify(sorted));
      }
      if (data.subjectScores && typeof data.subjectScores === "object") {
        localStorage.setItem(
          this.getUserKey(STORAGE_KEYS.SUBJECT_SCORES, userId),
          JSON.stringify(data.subjectScores)
        );
      }
      if (data.subTopicPerformance && typeof data.subTopicPerformance === "object") {
        localStorage.setItem(
          this.getUserKey(STORAGE_KEYS.SUBTOPIC_PERF, userId),
          JSON.stringify(data.subTopicPerformance)
        );
      }
      if (data.questionHistory && typeof data.questionHistory === "object") {
        localStorage.setItem(
          this.getUserKey(STORAGE_KEYS.QUESTION_HISTORY, userId),
          JSON.stringify(data.questionHistory)
        );
      }
      if (typeof data.botInteractionCount === "number") {
        localStorage.setItem(`rotorcraft_bot_queries_${userId}`, String(data.botInteractionCount));
      }
      if (typeof data.totalStudyHours === "number" && !Number.isNaN(data.totalStudyHours)) {
        localStorage.setItem(
          this.getUserKey(STORAGE_KEYS.STUDY_HOURS, userId),
          data.totalStudyHours.toFixed(2)
        );
      }
      if (data.overviewStudySeconds && typeof data.overviewStudySeconds === "object") {
        localStorage.setItem(
          this.getUserKey(STORAGE_KEYS.OVERVIEW_STUDY_SECONDS, userId),
          JSON.stringify(data.overviewStudySeconds)
        );
      }
      if (data.activitySeconds && typeof data.activitySeconds === "object") {
        localStorage.setItem(
          this.getUserKey(STORAGE_KEYS.ACTIVITY_SECONDS, userId),
          JSON.stringify({
            overview: Math.max(0, Math.round(Number(data.activitySeconds.overview) || 0)),
            practice: Math.max(0, Math.round(Number(data.activitySeconds.practice) || 0)),
            mock: Math.max(0, Math.round(Number(data.activitySeconds.mock) || 0)),
            rag: Math.max(0, Math.round(Number(data.activitySeconds.rag) || 0)),
            other: Math.max(0, Math.round(Number(data.activitySeconds.other) || 0)),
          })
        );
      }

      window.dispatchEvent(new Event("rotorcraft_telemetry_updated"));
      return true;
    } catch {
      return false;
    }
  }

  // --- Categorized Active Platform Time Tracking (Overview, Practice, Mock, RAG, Other) ---
  public static getActivitySecondsMap(userId?: string): ActivitySecondsMap {
    const empty: ActivitySecondsMap = { overview: 0, practice: 0, mock: 0, rag: 0, other: 0 };
    const uid = userId || this.getActiveUserId();
    if (!this.isBrowser() || !uid) return empty;
    try {
      const raw = localStorage.getItem(this.getUserKey(STORAGE_KEYS.ACTIVITY_SECONDS, uid));
      if (!raw) return empty;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return empty;
      return {
        overview: Math.max(0, Math.round(Number(parsed.overview) || 0)),
        practice: Math.max(0, Math.round(Number(parsed.practice) || 0)),
        mock: Math.max(0, Math.round(Number(parsed.mock) || 0)),
        rag: Math.max(0, Math.round(Number(parsed.rag) || 0)),
        other: Math.max(0, Math.round(Number(parsed.other) || 0)),
      };
    } catch {
      return empty;
    }
  }

  /**
   * Logs active visible time spent in a platform category (overview, practice, mock, rag, other).
   * NEVER touches exam scores or question mastery metrics.
   */
  public static recordActivityTime(
    category: ActivityTimeCategory,
    secondsSpent: number,
    userId?: string
  ): void {
    if (!this.isBrowser()) return;
    const uid = userId || this.getActiveUserId();
    if (!uid || !category) return;
    const clampedSeconds = Math.round(Number(secondsSpent) || 0);
    if (clampedSeconds <= 0 || clampedSeconds > 3600) return;

    try {
      const map = this.getActivitySecondsMap(uid);
      map[category] = (map[category] || 0) + clampedSeconds;
      localStorage.setItem(
        this.getUserKey(STORAGE_KEYS.ACTIVITY_SECONDS, uid),
        JSON.stringify(map)
      );

      fetch("/api/telemetry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        keepalive: true,
        body: JSON.stringify({
          userId: uid,
          activitySeconds: map,
          activitySecondsDelta: { [category]: clampedSeconds },
        }),
      }).catch(() => {});

      window.dispatchEvent(new Event("rotorcraft_telemetry_updated"));
    } catch (err) {
      console.error("Failed to record activity time:", err);
    }
  }

  public static getPlatformTimeBreakdown(userId?: string): PlatformTimeBreakdown {
    const uid = userId || this.getActiveUserId();
    if (!this.isBrowser() || !uid) {
      return computePlatformTimeBreakdown(null);
    }
    const hoursKey = this.getUserKey(STORAGE_KEYS.STUDY_HOURS, uid);
    const totalStudyHours = parseFloat(localStorage.getItem(hoursKey) || "0") || 0;
    return computePlatformTimeBreakdown({
      sessions: this.getTestSessions(uid),
      overviewStudySeconds: this.getOverviewStudySecondsMap(uid),
      activitySeconds: this.getActivitySecondsMap(uid),
      botInteractionCount: this.getBotInteractionCount(uid),
      totalStudyHours,
    });
  }

  // --- Study Overview & Interactive Module Study Time (Counts toward Study Time, NEVER affects Scores) ---
  public static getOverviewStudySecondsMap(userId?: string): Record<string, number> {
    const uid = userId || this.getActiveUserId();
    if (!this.isBrowser() || !uid) return {};
    try {
      const raw = localStorage.getItem(this.getUserKey(STORAGE_KEYS.OVERVIEW_STUDY_SECONDS, uid));
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return {};
      const clean: Record<string, number> = {};
      for (const [k, v] of Object.entries(parsed)) {
        const num = Number(v);
        if (Number.isFinite(num) && num > 0) {
          clean[k] = Math.round(num);
        }
      }
      return clean;
    } catch {
      return {};
    }
  }

  public static getOverviewStudySecondsForSubject(subjectCode: SubjectCode, userId?: string): number {
    const map = this.getOverviewStudySecondsMap(userId);
    return map[subjectCode] || 0;
  }

  public static getTotalOverviewStudySeconds(userId?: string): number {
    const map = this.getOverviewStudySecondsMap(userId);
    return Object.values(map).reduce((acc, secs) => acc + (Number(secs) || 0), 0);
  }

  /**
   * Logs active study time spent in a Subject Study Overview or its interactive modules
   * (calculators, labs, scenario drills, quick checks, key terms, notes).
   *
   * IMPORTANT GOVERNANCE INVARIANT:
   * This method ONLY updates study time (`overviewStudySeconds`). It NEVER touches
   * `subjectScores`, `totalAnswered`, `subTopicPerformance`, `questionHistory`, or
   * `sessions` — guaranteeing interactive overview modules NEVER affect overall or subject scores.
   */
  public static recordOverviewStudyTime(
    subjectCode: SubjectCode,
    secondsSpent: number,
    userId?: string
  ): void {
    if (!this.isBrowser()) return;
    const uid = userId || this.getActiveUserId();
    if (!uid || !subjectCode) return;
    const clampedSeconds = Math.round(Number(secondsSpent) || 0);
    if (clampedSeconds <= 0 || clampedSeconds > 3600) return;

    try {
      const map = this.getOverviewStudySecondsMap(uid);
      map[subjectCode] = (map[subjectCode] || 0) + clampedSeconds;
      localStorage.setItem(
        this.getUserKey(STORAGE_KEYS.OVERVIEW_STUDY_SECONDS, uid),
        JSON.stringify(map)
      );

      const actMap = this.getActivitySecondsMap(uid);
      actMap.overview = Math.max(
        (actMap.overview || 0) + clampedSeconds,
        Object.values(map).reduce((acc, s) => acc + (Number(s) || 0), 0)
      );
      localStorage.setItem(
        this.getUserKey(STORAGE_KEYS.ACTIVITY_SECONDS, uid),
        JSON.stringify(actMap)
      );

      fetch("/api/telemetry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        keepalive: true,
        body: JSON.stringify({
          userId: uid,
          overviewStudySeconds: map,
          activitySeconds: actMap,
          activitySecondsDelta: { overview: clampedSeconds },
        }),
      }).catch(() => {});

      window.dispatchEvent(new Event("rotorcraft_telemetry_updated"));
    } catch (err) {
      console.error("Failed to record overview study time:", err);
    }
  }

  public static getActualStudySecondsForSubject(subjectCode: SubjectCode, userId?: string): number {
    const uid = userId || this.getActiveUserId();
    const sessions = this.getTestSessions(uid).filter((s) => s.subject_code === subjectCode);
    let totalSeconds = this.getOverviewStudySecondsForSubject(subjectCode, uid);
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
    return Math.max(0, Math.round(totalSeconds));
  }

  public static getActualStudyDurationForSubject(subjectCode: SubjectCode, userId?: string): number {
    const totalSeconds = this.getActualStudySecondsForSubject(subjectCode, userId);
    if (totalSeconds <= 0) return 0;
    return parseFloat((totalSeconds / 3600).toFixed(1));
  }

  public static getTotalActualStudySeconds(userId?: string): number {
    return this.getPlatformTimeBreakdown(userId).totalSeconds;
  }

  public static getTotalActualStudyHours(userId?: string): number {
    const totalSeconds = this.getTotalActualStudySeconds(userId);
    if (totalSeconds <= 0) return 0;
    return parseFloat((totalSeconds / 3600).toFixed(2));
  }

  public static getOverallAverage(userId?: string): number {
    const scores = this.getSubjectScores(userId);
    // Strictly average ONLY the 8 mandatory SACAA PPL(H) subjects from graded exam/practice questions.
    // Optional subjects and Study Overview interactive modules NEVER affect Readiness % or Sign-Off.
    const mandatoryVals = MANDATORY_SUBJECT_CODES.map(
      (code) => scores[code] || EMPTY_SUBJECT_SCORES[code]
    );
    const totalAnswered = mandatoryVals.reduce((acc, s) => acc + (s.totalAnswered || 0), 0);
    if (totalAnswered === 0) return 0;
    const scoredVals = mandatoryVals.filter((s) => (s.totalAnswered || 0) > 0);
    if (scoredVals.length === 0) return 0;
    const sum = scoredVals.reduce((acc, s) => acc + s.score, 0);
    return parseFloat((sum / MANDATORY_SUBJECT_CODES.length).toFixed(1));
  }

  public static getTotalStudyHours(userId?: string): number {
    const scores = this.getSubjectScores(userId);
    const questionHours = Object.values(scores).reduce((acc, s) => acc + s.hours, 0);
    const overviewHours = this.getTotalOverviewStudySeconds(userId) / 3600;
    return parseFloat((questionHours + overviewHours).toFixed(2));
  }

  // --- RAG Ground Tutor Interaction Tracking ---
  public static getBotInteractionCount(userId?: string): number {
    const uid = userId || this.getActiveUserId();
    if (!this.isBrowser() || !uid) return 0;
    try {
      const raw = localStorage.getItem(`rotorcraft_bot_queries_${uid}`);
      return raw ? parseInt(raw, 10) || 0 : 0;
    } catch {
      return 0;
    }
  }

  public static recordBotInteraction(userId?: string, secondsSpent: number = 60): void {
    const uid = userId || this.getActiveUserId();
    if (!this.isBrowser() || !uid) return;
    try {
      const current = this.getBotInteractionCount(uid);
      const nextCount = current + 1;
      localStorage.setItem(`rotorcraft_bot_queries_${uid}`, String(nextCount));

      const hoursKey = this.getUserKey(STORAGE_KEYS.STUDY_HOURS, uid);
      const rawHours = localStorage.getItem(hoursKey);
      const prevHours = rawHours ? parseFloat(rawHours) || 0 : 0;
      const nextHours = parseFloat((prevHours + secondsSpent / 3600).toFixed(2));
      localStorage.setItem(hoursKey, nextHours.toFixed(2));

      fetch("/api/telemetry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        keepalive: true,
        body: JSON.stringify({
          userId: uid,
          botInteractionCount: nextCount,
          totalStudyHours: nextHours,
        }),
      }).catch(() => {});

      window.dispatchEvent(new Event("rotorcraft_telemetry_updated"));
    } catch {
      // safe fallback
    }
  }

  public static hasStudentStarted(studentOrId: any): boolean {
    const id = typeof studentOrId === "string" ? studentOrId : studentOrId?.id;
    if (!id) return false;

    if (typeof studentOrId === "object" && studentOrId !== null) {
      if ((studentOrId.completedMocks || 0) > 0) return true;
      if ((studentOrId.totalStudyHours || 0) > 0) return true;
      if ((studentOrId.overallScore || 0) > 0) return true;
      if (studentOrId.subject_scores && Object.values(studentOrId.subject_scores).some((score: any) => Number(score) > 0)) {
        return true;
      }
    }

    const sessions = this.getTestSessions(id);
    if (sessions && sessions.length > 0) return true;

    const scores = this.getSubjectScores(id);
    const hasAnswered = Object.values(scores).some(
      (s) => (s.totalAnswered || 0) > 0 || (s.hours || 0) > 0 || (s.score || 0) > 0
    );
    if (hasAnswered) return true;

    if (this.getTotalActualStudyHours(id) > 0) return true;
    if (this.getBotInteractionCount(id) > 0) return true;

    return false;
  }
}

export const TelemetryStore = TelemetryManager;
