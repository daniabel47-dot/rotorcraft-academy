"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { SUBJECTS } from "@/lib/data/subjects";
import { TelemetryManager } from "@/lib/telemetry";
import { ProfileManager } from "@/lib/profileManager";
import { SubjectCode, TestSession, UserProfile } from "@/types";
import { formatExamDate, getSubjectScheduleInfo } from "@/lib/studyReminders";
import { formatStudyDuration } from "@/lib/utils";
import { 
  ArrowLeft, 
  Bell,
  Calendar, 
  Clock, 
  TrendingUp, 
  TrendingDown, 
  CheckCircle2, 
  XCircle, 
  BookOpenCheck, 
  RotateCcw, 
  Play, 
  Target, 
  Award,
  ChevronRight,
  ShieldCheck,
  AlertTriangle,
  History,
  FileText,
  X
} from "lucide-react";
import { formatScoreBg } from "@/lib/utils";

export default function SubjectHistoryPage() {
  const params = useParams();
  const router = useRouter();

  const rawCode = (params?.subjectCode as string)?.toUpperCase() as SubjectCode;
  const currentSubject = SUBJECTS.find((s) => s.code === rawCode) || SUBJECTS[0];

  const [profile, setProfile] = useState<UserProfile>(() => ProfileManager.getProfile());
  const [dateSavedToast, setDateSavedToast] = useState(false);
  const [attempts, setAttempts] = useState<
    { session: TestSession; attemptNumber: number; scoreDelta: number | null }[]
  >([]);
  const [subjectScores, setSubjectScores] = useState<Record<string, { score: number; hours: number }>>({});

  useEffect(() => {
    const syncData = () => {
      const p = ProfileManager.getProfile();
      setProfile(p);
      const activeUid = p?.id;
      const list = TelemetryManager.getSessionsForSubject(currentSubject.code, activeUid);
      setAttempts(list);
      const scores = TelemetryManager.getSubjectScores(activeUid);
      setSubjectScores(scores);
    };

    syncData();
    window.addEventListener("rotorcraft_telemetry_updated", syncData);
    window.addEventListener("rotorcraft_profile_updated", syncData);
    return () => {
      window.removeEventListener("rotorcraft_telemetry_updated", syncData);
      window.removeEventListener("rotorcraft_profile_updated", syncData);
    };
  }, [currentSubject.code]);

  const subjectExamDate = profile.subjectExamDates?.[currentSubject.code] || "";
  const scheduleInfo = getSubjectScheduleInfo(currentSubject.code, subjectExamDate || undefined);

  const handleExamDateChange = (newDate: string) => {
    const updatedDates: Partial<Record<SubjectCode, string>> = {
      ...(profile.subjectExamDates || {}),
    };
    if (newDate.trim()) {
      updatedDates[currentSubject.code] = newDate.trim();
    } else {
      delete updatedDates[currentSubject.code];
    }
    const saved = ProfileManager.saveProfile({ subjectExamDates: updatedDates });
    setProfile(saved);
    setDateSavedToast(true);
    setTimeout(() => setDateSavedToast(false), 2500);
  };

  const formatDateTime = (iso?: string) => {
    if (!iso) return "Recent Session";
    try {
      const d = new Date(iso);
      const datePart = d.toLocaleDateString("en-ZA", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
      const timePart = d.toLocaleTimeString("en-ZA", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
      return `${datePart} at ${timePart}`;
    } catch {
      return iso;
    }
  };

  const subjectData = subjectScores[currentSubject.code] || { score: 0, hours: 0 };
  const isPassing = subjectData.score >= 75;

  const totalAttempts = attempts.length;
  const passedAttempts = attempts.filter((a) => a.session.passed).length;
  const latestAttempt = attempts[0];
  const bestAttempt = attempts.reduce<number>((max, a) => Math.max(max, a.session.score_percentage), 0);

  return (
    <div className="space-y-8 animate-fadeIn pb-12">
      {/* Breadcrumb Navigation & Back Link */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <Link href="/student/dashboard" className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors">
            Study Overview
          </Link>
          <span>/</span>
          <Link href="/student/analytics" className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors">
            Readiness Analytics
          </Link>
          <span>/</span>
          <span className="font-mono font-bold text-cyan-600 dark:text-cyan-400">{currentSubject.code} History</span>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Link
            href={`/student/subject/${currentSubject.code}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-cyan-300 dark:border-cyan-800 bg-cyan-50 dark:bg-cyan-950/50 text-xs font-bold text-cyan-800 dark:text-cyan-300 hover:bg-cyan-100 transition-all shadow-2xs"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Subject Overview</span>
          </Link>
          <Link
            href="/student/analytics"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-cyan-600 hover:border-cyan-400 transition-all shadow-2xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Analytics</span>
          </Link>
        </div>
      </div>

      {/* Main Subject Header Banner */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-6 sm:p-8 shadow-card flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 relative overflow-hidden">
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-xs font-bold px-2.5 py-1 rounded bg-indigo-900 text-cyan-400 border border-indigo-950">
              {currentSubject.code}
            </span>
            <span className="text-xs font-mono font-bold text-slate-500 dark:text-slate-400">
              SACAA PPL(H) Ground School
            </span>
            {currentSubject.isComingSoon ? (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700 font-bold uppercase">
                Coming Soon
              </span>
            ) : (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 font-bold">
                Benchmark ≥ 75%
              </span>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-indigo-950 dark:text-white tracking-tight">
            {currentSubject.name}
          </h1>

          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {currentSubject.isComingSoon
              ? "Coming soon — approved SACAA study resources, practice tests, and timed mock exams for this subject are currently in preparation."
              : currentSubject.description}
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-500 dark:text-slate-400 font-mono">
            <span>Official SACAA: <strong>{currentSubject.sacaaQuestionCount} Questions</strong></span>
            <span>•</span>
            <span>Time Limit: <strong>{currentSubject.timeLimitMinutes} Minutes</strong></span>
            <span>•</span>
            <span>Moving Mastery: <strong className={isPassing ? "text-emerald-600" : totalAttempts > 0 ? "text-amber-600" : "text-slate-500"}>{subjectData.score}% {totalAttempts === 0 && "(Not Started)"}</strong></span>
          </div>

          {/* Individual Subject Scheduled SACAA Exam Date & Reminder Trigger */}
          <div className="pt-3 mt-2 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-cyan-600 dark:text-cyan-400 flex-shrink-0" />
              <label
                htmlFor="subject-sacaa-exam-date"
                className="text-xs font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap"
              >
                Scheduled SACAA Exam Date ({currentSubject.code}):
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                id="subject-sacaa-exam-date"
                type="date"
                value={subjectExamDate}
                onChange={(e) => handleExamDateChange(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 cursor-pointer"
              />
              {subjectExamDate && (
                <button
                  type="button"
                  onClick={() => handleExamDateChange("")}
                  title="Clear scheduled exam date"
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-600 hover:border-rose-300 transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              {scheduleInfo.isScheduled ? (
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono font-bold border ${
                    scheduleInfo.urgency === "URGENT" || scheduleInfo.urgency === "OVERDUE"
                      ? "bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-700"
                      : scheduleInfo.urgency === "HIGH"
                      ? "bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700"
                      : scheduleInfo.urgency === "MEDIUM"
                      ? "bg-cyan-50 dark:bg-cyan-950/60 text-cyan-800 dark:text-cyan-300 border-cyan-300 dark:border-cyan-700"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                  }`}
                >
                  {scheduleInfo.isReminderActive && <Bell className="w-3 h-3 animate-pulse" />}
                  <span>
                    {scheduleInfo.isReminderActive
                      ? `Daily Reminder Active • ${scheduleInfo.statusLabel}`
                      : scheduleInfo.statusLabel}
                  </span>
                </span>
              ) : (
                <span className="text-[11px] text-slate-400 dark:text-slate-500">
                  Set date to activate 14-day daily study reminders
                </span>
              )}
              {dateSavedToast && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 animate-fadeIn">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Saved
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Quick Launch Buttons */}
        <div className="flex flex-wrap sm:flex-col gap-2.5 w-full lg:w-auto">
          <Link
            href={`/student/practice?subject=${currentSubject.code}`}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs shadow-sm transition-all text-center"
          >
            <BookOpenCheck className="w-4 h-4" />
            <span>Launch Practice Test</span>
          </Link>

          <Link
            href={`/student/mock-exam?subject=${currentSubject.code}`}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-cyan-400 font-bold text-xs shadow-sm transition-all text-center border border-indigo-950"
          >
            <Clock className="w-4 h-4" />
            <span>Take SACAA Timed Mock</span>
          </Link>
        </div>
      </div>

      {/* 8-Subject Navigation Pills (Allow fast hopping between subjects) */}
      <div className="bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-canvas-border dark:border-slate-800 shadow-2xs overflow-x-auto">
        <div className="flex items-center gap-1.5 min-w-max">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-2">
            Switch Subject:
          </span>
          {SUBJECTS.map((s) => {
            const isSelected = s.code === currentSubject.code;
            const score = subjectScores[s.code]?.score ?? 0;
            return (
              <button
                key={s.code}
                onClick={() => router.push(`/student/history/${s.code}`)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-2 ${
                  isSelected
                    ? "bg-cyan-500 text-indigo-950 font-bold shadow-xs"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <span>{s.code}</span>
                <span className={`text-[10px] font-mono px-1 rounded ${
                  isSelected ? "bg-indigo-950 text-cyan-300" : "bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                }`}>
                  {score}%
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Key Metric Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-canvas-border dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs mb-1.5">
            <span>Recorded Test Attempts</span>
            <History className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
          </div>
          <div className="text-2xl font-black font-mono text-indigo-950 dark:text-white">
            {totalAttempts} {totalAttempts === 1 ? "Session" : "Sessions"}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            {passedAttempts} passed (≥ 75%)
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-canvas-border dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs mb-1.5">
            <span>Moving Proficiency</span>
            <Award className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
          </div>
          <div className={`text-2xl font-black font-mono ${isPassing ? "text-emerald-600" : "text-amber-600"}`}>
            {subjectData.score}%
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            {isPassing ? "Exam-Ready benchmark met" : "Requires revision below 75%"}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-canvas-border dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs mb-1.5">
            <span>Latest Attempt Score</span>
            {latestAttempt && latestAttempt.scoreDelta !== null && latestAttempt.scoreDelta > 0 ? (
              <TrendingUp className="w-4 h-4 text-emerald-600" />
            ) : latestAttempt && latestAttempt.scoreDelta !== null && latestAttempt.scoreDelta < 0 ? (
              <TrendingDown className="w-4 h-4 text-rose-600" />
            ) : (
              <Clock className="w-4 h-4 text-cyan-600" />
            )}
          </div>
          <div className="text-2xl font-black font-mono text-indigo-950 dark:text-white">
            {latestAttempt ? `${latestAttempt.session.score_percentage.toFixed(1)}%` : "N/A"}
          </div>
          <div className="text-[11px] mt-1 font-semibold flex items-center gap-1">
            {latestAttempt && latestAttempt.scoreDelta !== null ? (
              latestAttempt.scoreDelta > 0 ? (
                <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
                  <TrendingUp className="w-3 h-3" /> +{latestAttempt.scoreDelta}% vs previous
                </span>
              ) : latestAttempt.scoreDelta < 0 ? (
                <span className="text-rose-600 dark:text-rose-400 flex items-center gap-0.5">
                  <TrendingDown className="w-3 h-3" /> {latestAttempt.scoreDelta}% vs previous
                </span>
              ) : (
                <span className="text-slate-500">±0.0% unchanged</span>
              )
            ) : (
              <span className="text-slate-500">First recorded session</span>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-canvas-border dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs mb-1.5">
            <span>Highest Score Logged</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black font-mono text-emerald-700 dark:text-emerald-400">
            {bestAttempt > 0 ? `${bestAttempt.toFixed(1)}%` : "N/A"}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-mono">
            {formatStudyDuration(
              Math.max(
                TelemetryManager.getActualStudySecondsForSubject(currentSubject.code, profile?.id),
                Math.round((subjectData.hours || 0) * 3600)
              )
            )}{" "}
            total study
          </div>
        </div>
      </div>

      {/* Chronological Test Attempts Log */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 shadow-card overflow-hidden">
        <div className="p-6 border-b border-canvas-border dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-indigo-950 dark:text-white flex items-center gap-2">
              <History className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
              <span>Record of All Past Test Attempts ({attempts.length})</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Chronological log of submissions, submission timestamp, score percentage, and performance delta.
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs font-mono">
            <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-semibold">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span>
              Pass ≥ 75%
            </span>
            <span className="flex items-center gap-1.5 text-amber-700 dark:text-amber-400 font-semibold">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block"></span>
              Needs Revision &lt; 75%
            </span>
          </div>
        </div>

        {attempts.length > 0 ? (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {attempts.map(({ session, attemptNumber, scoreDelta }) => {
              const passed = session.passed;
              const isMock = session.mode === "MOCK";
              const isFirstAttempt = scoreDelta === null;

              return (
                <div
                  key={session.session_id}
                  className="p-6 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5"
                >
                  {/* Left: Attempt details */}
                  <div className="space-y-2 max-w-xl">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded bg-indigo-900 text-cyan-300">
                        Attempt #{attemptNumber}
                      </span>

                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded ${
                          isMock
                            ? "bg-purple-100 dark:bg-purple-950/80 text-purple-800 dark:text-purple-300"
                            : "bg-cyan-100 dark:bg-cyan-950/80 text-cyan-800 dark:text-cyan-300"
                        }`}
                      >
                        {isMock ? <Clock className="w-3 h-3" /> : <BookOpenCheck className="w-3 h-3" />}
                        <span>{isMock ? "SACAA Timed Mock" : "Practice Mode Test"}</span>
                      </span>

                      <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                        ID: {session.session_id}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                      <Calendar className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span>
                        Submitted on <strong>{formatDateTime(session.completed_at || session.started_at)}</strong>
                      </span>
                      <span>•</span>
                      <span>{session.total_questions} Questions Tested</span>
                    </div>

                    {/* Subtopic Breakdown preview if available */}
                    {session.sub_topic_breakdown && Object.keys(session.sub_topic_breakdown).length > 0 && (
                      <div className="pt-2 flex flex-wrap gap-2 text-[11px]">
                        {Object.entries(session.sub_topic_breakdown).map(([name, stat]) => {
                          const pct = Math.round((stat.correct / stat.total) * 100);
                          const good = pct >= 75;
                          return (
                            <div
                              key={name}
                              className={`px-2 py-1 rounded-md border text-[10px] font-mono flex items-center gap-1.5 ${
                                good
                                  ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300"
                                  : "bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300"
                              }`}
                            >
                              <span className="truncate max-w-[200px]">{name}:</span>
                              <strong>{stat.correct}/{stat.total} ({pct}%)</strong>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Right: Scores & Delta Badge */}
                  <div className="flex flex-wrap items-center gap-4 self-stretch sm:self-auto justify-between sm:justify-end">
                    {/* Progression Score Delta Badge */}
                    <div className="text-right">
                      <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 block mb-0.5">
                        Performance Delta
                      </span>

                      {isFirstAttempt ? (
                        <span className="inline-flex items-center gap-1 text-xs font-mono font-semibold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                          Baseline Test
                        </span>
                      ) : scoreDelta !== null && scoreDelta > 0 ? (
                        <span className="inline-flex items-center gap-1 text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700">
                          <TrendingUp className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 stroke-[2.5]" />
                          <span>+{scoreDelta.toFixed(1)}%</span>
                        </span>
                      ) : scoreDelta !== null && scoreDelta < 0 ? (
                        <span className="inline-flex items-center gap-1 text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-700">
                          <TrendingDown className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 stroke-[2.5]" />
                          <span>{scoreDelta.toFixed(1)}%</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-mono font-semibold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                          ±0.0% unchanged
                        </span>
                      )}
                    </div>

                    {/* Final Score Gauge */}
                    <div className="text-right">
                      <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 block mb-0.5">
                        Result
                      </span>
                      <div className="flex items-center gap-2">
                        <span className={`text-xl font-black font-mono px-3 py-1 rounded-lg border ${formatScoreBg(session.score_percentage)}`}>
                          {session.score_percentage.toFixed(1)}%
                        </span>
                      </div>
                    </div>

                    {/* Pass/Fail Pill */}
                    <div className="text-right">
                      <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 block mb-0.5">
                        Status
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold ${
                          passed
                            ? "bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300"
                            : "bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300"
                        }`}
                      >
                        {passed ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                        <span>{passed ? "CLEARED" : "REVISION"}</span>
                      </span>
                    </div>

                    {/* Retake Button */}
                    <Link
                      href={isMock ? `/student/mock-exam?subject=${currentSubject.code}` : `/student/practice?subject=${currentSubject.code}`}
                      className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-cyan-400 hover:text-cyan-600 dark:hover:text-cyan-400 text-slate-500 transition-colors"
                      title={isMock ? "Retake Timed Mock" : "Retake Practice Test"}
                    >
                      <RotateCcw className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-12 text-center text-slate-500 dark:text-slate-400 space-y-4">
            <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 flex items-center justify-center mx-auto">
              <History className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-slate-800 dark:text-slate-200 text-sm">
                No past test sessions recorded for {currentSubject.name} yet
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
                Once you complete your first Practice Mode drill or SACAA Timed Mock exam, your scores, submission timestamps, and progress trajectory will appear here automatically.
              </p>
            </div>

            <div className="pt-2 flex justify-center gap-3">
              <Link
                href={`/student/practice?subject=${currentSubject.code}`}
                className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs inline-flex items-center gap-1.5 shadow-sm transition-all"
              >
                <BookOpenCheck className="w-4 h-4" />
                <span>Start Practice Test</span>
              </Link>
              <Link
                href={`/student/mock-exam?subject=${currentSubject.code}`}
                className="px-4 py-2 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-cyan-400 font-bold text-xs inline-flex items-center gap-1.5 shadow-sm transition-all"
              >
                <Clock className="w-4 h-4" />
                <span>Start SACAA Timed Mock</span>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
