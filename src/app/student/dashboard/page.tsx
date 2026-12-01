"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SUBJECTS } from "@/lib/data/subjects";
import { ProfileManager } from "@/lib/profileManager";
import { TelemetryManager } from "@/lib/telemetry";
import { SubTopicPerformance, SubjectCode, TestSession, UserProfile } from "@/types";
import { 
  Target, 
  RotateCw, 
  Sparkles, 
  Clock, 
  Award, 
  ChevronRight, 
  BookOpen, 
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  TrendingDown,
  Flame,
  CheckCircle2,
  XCircle,
  Bot,
  Calendar,
  X,
  Play,
  RotateCcw,
  BookOpenCheck,
  AlertCircle,
  Bell
} from "lucide-react";
import { formatScoreBg } from "@/lib/utils";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { SchoolAccessRequestBanner } from "@/components/student/SchoolAccessRequestBanner";
import { StudyRemindersBanner } from "@/components/student/StudyRemindersBanner";
import { formatExamDate, getSubjectScheduleInfo } from "@/lib/studyReminders";

export default function StudentDashboardPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile>(() => ProfileManager.getProfile());

  const [subjectScores, setSubjectScores] = useState<Record<string, { score: number; hours: number; totalAnswered?: number }>>(() => {
    const p = ProfileManager.getProfile();
    return TelemetryManager.getSubjectScores(p?.id);
  });
  const [weakTopics, setWeakTopics] = useState<SubTopicPerformance[]>(() => {
    const p = ProfileManager.getProfile();
    return TelemetryManager.getWeakSubTopics(p?.id);
  });
  const [overallAvg, setOverallAvg] = useState<number>(() => {
    const p = ProfileManager.getProfile();
    return TelemetryManager.getOverallAverage(p?.id);
  });

  const daysRemaining = ProfileManager.getDaysRemaining(profile);
  const isPaused = profile.status === "PAUSED";
  const isRevoked = profile.status === "REVOKED" || profile.status === "SUSPENDED";
  const isExpiringSoon = daysRemaining <= 10 && daysRemaining > 0 && !isPaused && !isRevoked;

  const assignedSubjectCodes = React.useMemo(() => {
    return profile.assignedSubjects && profile.assignedSubjects.length > 0
      ? new Set(profile.assignedSubjects)
      : null;
  }, [profile.assignedSubjects]);

  const visibleSubjects = React.useMemo(() => {
    if (!assignedSubjectCodes) return SUBJECTS;
    return SUBJECTS.filter((s) => assignedSubjectCodes.has(s.code));
  }, [assignedSubjectCodes]);

  // Subject Test Attempts Progression Modal State
  const [selectedSubjectCode, setSelectedSubjectCode] = useState<SubjectCode | null>(null);

  const selectedSubjectObj = visibleSubjects.find((s) => s.code === selectedSubjectCode) || SUBJECTS.find((s) => s.code === selectedSubjectCode);

  const subjectAttempts = React.useMemo(() => {
    if (!selectedSubjectCode) return [];
    return TelemetryManager.getSessionsForSubject(selectedSubjectCode, profile.id);
  }, [selectedSubjectCode, subjectScores, profile.id]);

  const formatDateTime = (iso?: string) => {
    if (!iso) return "Recent session";
    try {
      const d = new Date(iso);
      const datePart = d.toLocaleDateString("en-ZA", { day: "2-digit", month: "short", year: "numeric" });
      const timePart = d.toLocaleTimeString("en-ZA", { hour: "2-digit", minute: "2-digit", hour12: true });
      return `${datePart} at ${timePart}`;
    } catch {
      return iso;
    }
  };

  const handleSubjectExamDateChange = (subjectCode: SubjectCode, newDate: string) => {
    const updatedDates: Partial<Record<SubjectCode, string>> = {
      ...(profile.subjectExamDates || {}),
    };
    if (newDate.trim()) {
      updatedDates[subjectCode] = newDate.trim();
    } else {
      delete updatedDates[subjectCode];
    }
    const saved = ProfileManager.saveProfile({ subjectExamDates: updatedDates });
    setProfile(saved);
  };

  useEffect(() => {
    const syncProfile = () => {
      const p = ProfileManager.getProfile();
      setProfile(p);
      syncTelemetry(p.id);
    };

    const syncTelemetry = (userId?: string) => {
      const uid = userId || ProfileManager.getProfile()?.id;
      const scores = TelemetryManager.getSubjectScores(uid);
      const weaks = TelemetryManager.getWeakSubTopics(uid);
      const avg = TelemetryManager.getOverallAverage(uid);
      setSubjectScores(scores);
      setWeakTopics(weaks);
      setOverallAvg(avg);
    };

    syncProfile();
    syncTelemetry(profile.id);

    // Cross-device sync: pull latest telemetry and profile updates from server
    const activeUid = ProfileManager.getProfile()?.id;
    if (activeUid) {
      TelemetryManager.syncWithServer(activeUid);
      ProfileManager.fetchProfileFromServer(activeUid);
    }

    window.addEventListener("rotorcraft_profile_updated", syncProfile);
    window.addEventListener("rotorcraft_users_updated", syncProfile);
    window.addEventListener("rotorcraft_telemetry_updated", () => syncTelemetry());
    return () => {
      window.removeEventListener("rotorcraft_profile_updated", syncProfile);
      window.removeEventListener("rotorcraft_users_updated", syncProfile);
      window.removeEventListener("rotorcraft_telemetry_updated", () => syncTelemetry());
    };
  }, [profile.id]);

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Top Greetings Banner Canvas */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 shadow-card p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden">
        <div className="relative z-10 max-w-xl">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 uppercase tracking-wider">
              {profile.ato_name || profile.flightSchool || "Pretoria Helicopter Training Academy"}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-indigo-950 dark:text-white tracking-tight">
            Welcome back, {profile.name ? profile.name.trim().split(" ")[0] : "Student"}!
          </h1>
          <p className="mt-1 text-slate-600 dark:text-slate-300 text-xs sm:text-sm">
            Your SACAA PPL(H) theoretical exam preparation trajectory is currently at{" "}
            <span className={`font-bold ${overallAvg >= 75 ? "text-emerald-700 dark:text-emerald-400" : "text-amber-700 dark:text-amber-400"}`}>
              {overallAvg.toFixed(1)}% overall proficiency
            </span> (Exam-Ready Threshold: ≥ 75%).
          </p>
        </div>

        {/* Prominent Active Pass Badge */}
        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="p-3.5 rounded-xl bg-indigo-900 text-white border border-indigo-950 shadow-sm flex items-center gap-3">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold ${
              isRevoked
                ? "bg-red-500/20 text-red-400"
                : isPaused
                ? "bg-amber-500/20 text-amber-400"
                : isExpiringSoon
                ? "bg-amber-500/20 text-amber-400"
                : "bg-cyan-500/20 text-cyan-400"
            }`}>
              <Flame className={`w-5 h-5 ${isRevoked ? "text-red-400" : isPaused ? "text-amber-400" : isExpiringSoon ? "text-amber-400 animate-pulse" : "text-cyan-400 animate-pulse"}`} />
            </div>
            <div>
              <div className="text-[10px] uppercase font-semibold tracking-wider text-slate-300">
                {isRevoked ? "Account Status" : isPaused ? "Pass Status" : "Active Access Pass"}
              </div>
              <div className={`font-mono text-sm font-bold ${
                isRevoked ? "text-red-400" : isPaused ? "text-amber-400" : isExpiringSoon ? "text-amber-400" : "text-cyan-400"
              }`}>
                {isRevoked
                  ? "Access Revoked"
                  : isPaused
                  ? (daysRemaining <= 0 ? "Pass Expired (0d)" : "Pass Paused")
                  : `${daysRemaining} ${daysRemaining === 1 ? "Day" : "Days"} Remaining`}
              </div>
            </div>
          </div>

          <Link
            href="/student/practice"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs shadow-glow transition-all"
          >
            <Sparkles className="w-4 h-4 text-indigo-950" />
            <span>Resume Practice</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Active Daily Study Reminders (Triggered 14 days before each scheduled SACAA subject exam) */}
      <StudyRemindersBanner profile={profile} />

      {/* Flight School Supervision Access Request Banner */}
      {profile && (
        <SchoolAccessRequestBanner
          student={profile}
          onStatusChange={(updated) => setProfile(updated)}
        />
      )}

      {/* Flight School Seat Allocation Request Status Banner */}
      {profile?.seat_request_status === "PENDING" && (
        <div className="rounded-2xl border-2 border-amber-400 bg-amber-50/90 dark:bg-amber-950/40 dark:border-amber-600 p-5 sm:p-6 shadow-md animate-fadeIn">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="p-3 rounded-xl bg-amber-500 text-white shadow-sm flex-shrink-0">
                <Clock className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-200 dark:bg-amber-900/80 text-amber-950 dark:text-amber-200 border border-amber-300 dark:border-amber-700">
                    SEAT REQUEST PENDING
                  </span>
                  <span className="text-xs text-amber-800/60 dark:text-amber-400/60">•</span>
                  <span className="text-xs text-amber-900 dark:text-amber-300 font-bold">
                    {profile.seat_requested_school || profile.flightSchool}
                  </span>
                </div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  Sponsored Student Seat Request Awaiting Flight School Allocation
                </h3>
                <p className="text-xs text-slate-700 dark:text-slate-300 mt-1 max-w-2xl leading-relaxed">
                  Your seat request has been delivered to <strong>{profile.seat_requested_school || profile.flightSchool}</strong>. Your Chief Flight Instructor can allocate your seat from their flight school console. Once approved, your 180-Day SACAA ground theory syllabus will unlock immediately.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 self-end md:self-auto flex-shrink-0">
              <Link
                href="/pricing?checkout=true"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 text-xs font-black transition-all shadow-md"
              >
                <span>Purchase Independent Pass</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {profile?.seat_request_status === "REJECTED" && (
        <div className="rounded-2xl border-2 border-rose-400 bg-rose-50/90 dark:bg-rose-950/40 dark:border-rose-700 p-5 sm:p-6 shadow-md animate-fadeIn">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="p-3 rounded-xl bg-rose-500 text-white shadow-sm flex-shrink-0">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-rose-200 dark:bg-rose-900/80 text-rose-950 dark:text-rose-200 border border-rose-300 dark:border-rose-700">
                    SEAT REQUEST DECLINED
                  </span>
                  <span className="text-xs text-rose-800/60 dark:text-rose-400/60">•</span>
                  <span className="text-xs text-rose-900 dark:text-rose-300 font-bold">
                    {profile.seat_requested_school || profile.flightSchool}
                  </span>
                </div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  Flight School Seat Not Allocated
                </h3>
                <p className="text-xs text-slate-700 dark:text-slate-300 mt-1 max-w-2xl leading-relaxed">
                  Your flight school was unable to allocate a sponsored seat at this time: &ldquo;{profile.seat_rejected_reason || profile.statusReason || "Cohort seat pool at capacity"}&rdquo;. You can purchase a self-funded independent pass to unlock full practice and mock exam engines immediately.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 self-end md:self-auto flex-shrink-0">
              <Link
                href="/pricing?checkout=true"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 text-xs font-black transition-all shadow-md"
              >
                <span>Purchase Independent Pass</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Top-Pinned Compact Weak-Area Alert Banner */}
      {weakTopics.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-950/30 rounded-xl border border-amber-300 dark:border-amber-700/60 p-3.5 sm:p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fadeIn">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-200 dark:bg-amber-900/60 text-amber-900 dark:text-amber-300 flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-xs sm:text-sm text-amber-950 dark:text-amber-200">
                  Targeted Performance Alert: {weakTopics.length} Sub-Topics Scoring Below 75%
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-200 dark:bg-amber-900/80 text-amber-900 dark:text-amber-200 font-bold">
                  NEEDS REVISION
                </span>
              </div>
              <p className="text-xs text-amber-800 dark:text-amber-300/80 mt-0.5">
                You have <strong className="font-bold text-amber-950 dark:text-amber-100">{weakTopics.length} areas</strong> requiring reinforcement to achieve the 75% exam-ready pass mark.
              </p>
            </div>
          </div>

          <Link
            href="/student/weak-area-drill"
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex-shrink-0 transition-colors shadow-sm self-start sm:self-auto"
          >
            <Target className="w-4 h-4" />
            <span>Start Weak-Area Drill</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {/* Subject Progress Grid: clean white cards representing the PPL(H) subjects (PRD 9.5) */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-black text-indigo-950 dark:text-white tracking-tight">
              {visibleSubjects.length} Core PPL(H) Subject Readiness Meters
            </h2>
            <p className="text-xs text-slate-500">
              Pass benchmark: 75% • Official SACAA Question Counts & Time Limits
            </p>
          </div>
          <Link
            href="/student/analytics"
            className="text-xs font-bold text-cyan-600 hover:underline flex items-center gap-1"
          >
            Full Analytics <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {visibleSubjects.map((s) => {
            const data = subjectScores[s.code] || { score: 0, hours: 0, totalAnswered: 0 };
            const hasStarted = (data.totalAnswered && data.totalAnswered > 0) || data.hours > 0;
            const isPassing = data.score >= 75;
            const scheduledDate = profile.subjectExamDates?.[s.code] || "";
            const scheduleInfo = getSubjectScheduleInfo(s.code, scheduledDate || undefined);

            return (
              <div
                key={s.code}
                onClick={() => router.push(`/student/history/${s.code}`)}
                className="bg-canvas-pure rounded-xl border border-canvas-border p-5 shadow-card hover:border-cyan-400 dark:hover:border-cyan-500 hover:shadow-glow transition-all flex flex-col justify-between group cursor-pointer"
                title={`Click to view record of all past test attempts for ${s.name}`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <Link
                      href={`/student/history/${s.code}`}
                      onClick={(e) => e.stopPropagation()}
                      className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-indigo-900 text-cyan-400 hover:bg-cyan-500 hover:text-indigo-950 transition-colors"
                      title={`View test attempt records for ${s.code}`}
                    >
                      {s.code}
                    </Link>
                    {/* Circular Score Gauge */}
                    <div className="flex items-center gap-1 font-mono text-xs font-bold">
                      <span className={`px-2 py-0.5 rounded border text-[11px] ${
                        !hasStarted
                          ? "bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700"
                          : formatScoreBg(data.score)
                      }`}>
                        {data.score}%
                      </span>
                    </div>
                  </div>

                  <Link
                    href={`/student/history/${s.code}`}
                    onClick={(e) => e.stopPropagation()}
                    className="block group/title mb-1"
                    title={`View record of all past test attempts for ${s.name}`}
                  >
                    <h3 className="font-bold text-slate-900 dark:text-white text-sm group-hover/title:text-cyan-600 dark:group-hover/title:text-cyan-400 transition-colors hover:underline">
                      {s.name}
                    </h3>
                  </Link>

                  <p className="text-slate-500 dark:text-slate-400 text-xs mb-3 line-clamp-2">
                    {s.description}
                  </p>

                  <Link
                    href={`/student/history/${s.code}`}
                    onClick={(e) => e.stopPropagation()}
                    className="text-[10px] font-bold text-cyan-600 dark:text-cyan-400 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform mb-3 hover:underline"
                  >
                    <span>View test attempts & score delta</span>
                    <ChevronRight className="w-3 h-3" />
                  </Link>
                </div>

                <div>
                  {/* Progress bar in Electric Cyan */}
                  <div className="mb-2">
                    <div className="flex justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400 mb-1">
                      <span>Moving Avg</span>
                      <span className={
                        !hasStarted
                          ? "text-slate-400 font-bold"
                          : isPassing
                          ? "text-emerald-600 font-bold"
                          : "text-amber-600 font-bold"
                      }>
                        {!hasStarted ? "Not Started" : isPassing ? "Passing" : "Below 75%"}
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-cyan-500 h-2 rounded-full transition-all"
                        style={{ width: `${data.score}%` }}
                      ></div>
                    </div>
                  </div>

                  {/* Per-Subject SACAA Exam Date Picker & Countdown */}
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="mb-3 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-1 text-[10px] font-mono">
                      <span className="font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1 uppercase">
                        <Calendar className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />
                        <span>SACAA Exam Date</span>
                      </span>
                      {scheduleInfo.isScheduled && (
                        <span
                          className={`font-bold px-1.5 py-0.5 rounded ${
                            scheduleInfo.urgency === "URGENT" || scheduleInfo.urgency === "OVERDUE"
                              ? "bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300"
                              : scheduleInfo.urgency === "HIGH"
                              ? "bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300"
                              : scheduleInfo.urgency === "MEDIUM"
                              ? "bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300"
                              : "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                          }`}
                        >
                          {scheduleInfo.isReminderActive && (
                            <Bell className="w-2.5 h-2.5 inline mr-0.5 -mt-0.5" />
                          )}
                          {scheduleInfo.isToday
                            ? "Today"
                            : scheduleInfo.isPastDue
                            ? `${Math.abs(scheduleInfo.daysRemaining || 0)}d past`
                            : `${scheduleInfo.daysRemaining}d left`}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="date"
                        aria-label={`Scheduled SACAA exam date for ${s.name}`}
                        value={scheduledDate}
                        onChange={(e) => handleSubjectExamDateChange(s.code, e.target.value)}
                        className="w-full px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-mono text-slate-800 dark:text-slate-100 focus:outline-none focus:border-cyan-500 cursor-pointer"
                      />
                      {scheduledDate && (
                        <button
                          type="button"
                          onClick={() => handleSubjectExamDateChange(s.code, "")}
                          title={`Clear ${s.code} exam date`}
                          className="p-1 rounded border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                    {scheduleInfo.isReminderActive && (
                      <div className="text-[10px] text-cyan-700 dark:text-cyan-300 font-semibold">
                        Daily study reminder active ({formatExamDate(scheduledDate)})
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-400" />
                      {data.hours} hrs studied
                    </span>

                    <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                      <Link
                        href={`/student/practice?subject=${s.code}`}
                        className="text-cyan-600 dark:text-cyan-400 font-bold hover:underline"
                        title="Practice questions"
                      >
                        Practice
                      </Link>
                      <span>•</span>
                      <Link
                        href={`/student/mock-exam?subject=${s.code}`}
                        className="text-indigo-900 dark:text-indigo-300 font-bold hover:text-cyan-600"
                        title="Timed mock"
                      >
                        Mock
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick Access Tools Strip */}
      <div className="grid md:grid-cols-3 gap-5">
        <Link
          href="/student/practice"
          className="p-5 rounded-2xl bg-canvas-pure border border-canvas-border hover:border-cyan-400 shadow-xs flex items-center gap-4 transition-all group cursor-pointer"
        >
          <div className="w-12 h-12 rounded-xl bg-cyan-50 dark:bg-cyan-950/60 text-cyan-600 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-cyan-600">
              Mode 1
            </div>
            <div className="font-bold text-slate-900 dark:text-white text-sm">
              Unlimited Practice Engine
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Immediate option-by-option rationale & RAG Ground Tutor drawer
            </div>
          </div>
        </Link>

        <Link
          href="/student/mock-exam"
          className="p-5 rounded-2xl bg-canvas-pure border border-canvas-border hover:border-cyan-400 shadow-xs flex items-center gap-4 transition-all group cursor-pointer"
        >
          <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-900 dark:text-cyan-400 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
            <Clock className="w-6 h-6 text-cyan-600" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-indigo-900 dark:text-indigo-300">
              Mode 2
            </div>
            <div className="font-bold text-slate-900 dark:text-white text-sm">
              SACAA Timed Mock Simulator
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              30–45 questions • 45–60 min timer • 75% pass mark
            </div>
          </div>
        </Link>

        <Link
          href="/student/ai-tutor"
          className="p-5 rounded-2xl bg-canvas-pure border border-canvas-border hover:border-cyan-400 shadow-xs flex items-center gap-4 transition-all group cursor-pointer"
        >
          <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
            <Bot className="w-6 h-6 text-emerald-600" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Closed RAG
            </div>
            <div className="font-bold text-slate-900 dark:text-white text-sm">
              RAG Ground Tutor
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              FAA-H-8083-21B & SACAA syllabi citations
            </div>
          </div>
        </Link>
      </div>

      {/* Subject Test Attempts & Score Progression Modal */}
      {selectedSubjectCode && selectedSubjectObj && (
        <ModalPortal
          isOpen={!!(selectedSubjectCode && selectedSubjectObj)}
          onClose={() => setSelectedSubjectCode(null)}
          maxWidth="max-w-3xl"
        >
          <div className="relative p-6 sm:p-7">
            {/* Modal Top Header */}
            <div className="flex items-start justify-between pb-4 mb-5 border-b border-canvas-border">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-indigo-900 text-cyan-400">
                    {selectedSubjectObj.code}
                  </span>
                  <span className="text-xs text-slate-400">•</span>
                  <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    Official Exam Progression Audit
                  </span>
                </div>
                <h3 className="text-xl sm:text-2xl font-black text-indigo-950 dark:text-white tracking-tight">
                  {selectedSubjectObj.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xl leading-relaxed">
                  {selectedSubjectObj.description}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  href={`/student/history/${selectedSubjectObj.code}`}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-cyan-300 dark:border-cyan-800 bg-cyan-50 dark:bg-cyan-950/60 text-xs font-bold text-cyan-700 dark:text-cyan-300 hover:bg-cyan-100 transition-colors"
                >
                  <span>Open Full History Page</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>

                <button
                  onClick={() => setSelectedSubjectCode(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  title="Close Audit Log"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Subject Snapshot Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block mb-0.5">Moving Average</span>
                <span className="font-mono text-2xl font-black text-indigo-950 dark:text-white">
                  {subjectScores[selectedSubjectCode]?.score ?? 0}%
                </span>
                <div className={`text-[10px] font-bold mt-0.5 ${
                  (subjectScores[selectedSubjectCode]?.score ?? 0) >= 75 
                    ? "text-emerald-600 dark:text-emerald-400" 
                    : (subjectAttempts.length > 0 || (subjectScores[selectedSubjectCode]?.totalAnswered ?? 0) > 0)
                    ? "text-amber-600 dark:text-amber-400"
                    : "text-slate-400 dark:text-slate-500"
                }`}>
                  {(subjectScores[selectedSubjectCode]?.score ?? 0) >= 75 
                    ? "Exam-Ready (≥ 75%)" 
                    : (subjectAttempts.length > 0 || (subjectScores[selectedSubjectCode]?.totalAnswered ?? 0) > 0)
                    ? "Below 75% Benchmark"
                    : "Not Started (0%)"}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block mb-0.5">Test Attempts</span>
                <span className="font-mono text-2xl font-black text-slate-800 dark:text-slate-200">
                  {subjectAttempts.length}
                </span>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  Logged in audit telemetry
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block mb-0.5">Study Duration</span>
                <span className="font-mono text-2xl font-black text-cyan-600 dark:text-cyan-400">
                  {subjectScores[selectedSubjectCode]?.hours ?? 0} hrs
                </span>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  Logged ground time
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block mb-0.5">Latest Progression</span>
                {subjectAttempts.length > 0 && subjectAttempts[0].scoreDelta !== null ? (
                  <div>
                    <span className={`font-mono text-2xl font-black flex items-center gap-1 ${
                      subjectAttempts[0].scoreDelta > 0 ? "text-emerald-600 dark:text-emerald-400" : subjectAttempts[0].scoreDelta < 0 ? "text-red-600 dark:text-red-400" : "text-slate-700 dark:text-slate-300"
                    }`}>
                      {subjectAttempts[0].scoreDelta > 0 ? (
                        <>
                          <TrendingUp className="w-5 h-5 text-emerald-600 inline" />
                          +{subjectAttempts[0].scoreDelta}%
                        </>
                      ) : subjectAttempts[0].scoreDelta < 0 ? (
                        <>
                          <TrendingDown className="w-5 h-5 text-red-600 inline" />
                          {subjectAttempts[0].scoreDelta}%
                        </>
                      ) : (
                        "0.0%"
                      )}
                    </span>
                    <div className="text-[10px] font-bold text-slate-500 mt-0.5">
                      {subjectAttempts[0].scoreDelta > 0 ? "Score increase" : subjectAttempts[0].scoreDelta < 0 ? "Score decrease" : "No change"}
                    </div>
                  </div>
                ) : (
                  <div>
                    <span className="font-mono text-lg font-bold text-slate-600 dark:text-slate-400">Baseline</span>
                    <div className="text-[10px] text-slate-500 mt-0.5">First session recorded</div>
                  </div>
                )}
              </div>
            </div>

            {/* Launch Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800">
              <span className="text-xs font-bold text-indigo-950 dark:text-white">Launch New Session for {selectedSubjectObj.shortName}:</span>
              <div className="flex items-center gap-2">
                <Link
                  href={`/student/practice?subject=${selectedSubjectObj.code}`}
                  className="px-3.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs"
                >
                  <BookOpenCheck className="w-3.5 h-3.5" />
                  <span>Start Practice Test</span>
                </Link>
                <Link
                  href={`/student/mock-exam?subject=${selectedSubjectObj.code}`}
                  className="px-3.5 py-1.5 rounded-lg bg-indigo-900 hover:bg-indigo-800 text-cyan-400 font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs"
                >
                  <Clock className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Start Timed Mock</span>
                </Link>
              </div>
            </div>

            {/* Historical Attempts Progression Log */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
                  <Award className="w-4 h-4 text-cyan-600" />
                  Test Attempts & Chronological Progression Audit
                </h4>
                <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 font-semibold">
                  {subjectAttempts.length} Submissions Logged
                </span>
              </div>

              {subjectAttempts.length === 0 ? (
                <div className="p-8 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 text-center text-xs">
                  <Clock className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                  <p className="font-bold text-slate-700 dark:text-slate-300">No test attempts logged yet for this subject.</p>
                  <p className="text-slate-500 dark:text-slate-400 text-[11px] mt-1 mb-4">Complete a Practice Test or Timed Mock to start tracking your score progression.</p>
                  <Link
                    href={`/student/practice?subject=${selectedSubjectObj.code}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-500 text-indigo-950 font-bold text-xs shadow-glow"
                  >
                    <span>Launch First Practice Test</span>
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {subjectAttempts.map((item) => {
                    const isPassed = item.session.score_percentage >= 75;
                    const dateFormatted = formatDateTime(item.session.completed_at);

                    return (
                      <div
                        key={item.session.session_id}
                        className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                      >
                        {/* Left: Attempt Number, Mode, Date */}
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-xs px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                              Attempt #{item.attemptNumber}
                            </span>
                            <span className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded border ${
                              item.session.mode === "MOCK"
                                ? "bg-indigo-900 text-cyan-400 border-indigo-950"
                                : item.session.mode === "PRACTICE"
                                ? "bg-cyan-50 dark:bg-cyan-950/60 text-cyan-900 dark:text-cyan-300 border-cyan-300 dark:border-cyan-800"
                                : "bg-amber-50 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 border-amber-300"
                            }`}>
                              {item.session.mode === "MOCK" ? "SACAA Timed Mock" : item.session.mode === "PRACTICE" ? "Practice Test" : "Weak Area Drill"}
                            </span>
                            <span className="font-mono text-[10px] text-slate-400">
                              {item.session.session_id}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-medium">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            <span>Submitted: {dateFormatted}</span>
                          </div>

                          {/* Subtopic pill breakdown */}
                          {item.session.sub_topic_breakdown && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {Object.entries(item.session.sub_topic_breakdown).slice(0, 2).map(([topName, stats]) => (
                                <span key={topName} className="text-[10px] px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-mono">
                                  {topName.split(" ")[0]}: {Math.round((stats.correct / stats.total) * 100)}%
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Right: Score & Progression Delta */}
                        <div className="flex items-center gap-4 self-end sm:self-auto">
                          {/* Score Metric */}
                          <div className="text-right">
                            <div className="flex items-center gap-2 justify-end">
                              <span className={`text-xl sm:text-2xl font-black font-mono ${isPassed ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>
                                {item.session.score_percentage.toFixed(1)}%
                              </span>
                              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded font-mono ${
                                isPassed ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300" : "bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-300"
                              }`}>
                                {isPassed ? "PASSED" : "FAILED"}
                              </span>
                            </div>
                            <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                              {item.session.answers.filter(a => a.is_correct).length} / {item.session.total_questions} Correct
                            </div>
                          </div>

                          {/* Delta Badge vs Previous Attempt (Green up arrow / Red down arrow) */}
                          <div className="w-36 flex justify-end">
                            {item.scoreDelta !== null ? (
                              item.scoreDelta > 0 ? (
                                <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 font-mono text-xs font-bold">
                                  <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                                  <span>+{item.scoreDelta}%</span>
                                  <span className="text-[9px] uppercase font-sans tracking-tight opacity-75 hidden sm:inline">Increase</span>
                                </div>
                              ) : item.scoreDelta < 0 ? (
                                <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 font-mono text-xs font-bold">
                                  <TrendingDown className="w-4 h-4 text-red-600 dark:text-red-400 flex-shrink-0" />
                                  <span>{item.scoreDelta}%</span>
                                  <span className="text-[9px] uppercase font-sans tracking-tight opacity-75 hidden sm:inline">Decrease</span>
                                </div>
                              ) : (
                                <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 font-mono text-xs font-bold">
                                  <span>— 0.0%</span>
                                </div>
                              )
                            ) : (
                              <div className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 font-mono text-[10px] font-semibold text-center">
                                Initial Baseline
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Modal Bottom Actions */}
            <div className="mt-6 pt-4 border-t border-canvas-border flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedSubjectCode(null)}
                className="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer"
              >
                Close Audit Log
              </button>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
