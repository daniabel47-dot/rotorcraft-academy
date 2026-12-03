"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SUBJECTS } from "@/lib/data/subjects";
import {
  STUDY_PHASES,
  SubjectOverviewProgress,
  getRecommendedSubjects,
  getSequenceNumber,
  getSubjectOverviewMeta,
} from "@/lib/data/subjectOverviews";
import { ProfileManager } from "@/lib/profileManager";
import { TelemetryManager } from "@/lib/telemetry";
import { LOGIN_ONLY_PUBLIC_MODE } from "@/lib/siteMode";
import { SubTopicPerformance, SubjectCode, UserProfile } from "@/types";
import {
  Target,
  Sparkles,
  Clock,
  ChevronRight,
  BookOpen,
  AlertTriangle,
  ArrowRight,
  Flame,
  Bot,
  Calendar,
  X,
  AlertCircle,
  Bell,
  Compass,
  CheckCircle2,
  BarChart3,
  GraduationCap,
  Layers,
} from "lucide-react";
import { SchoolAccessRequestBanner } from "@/components/student/SchoolAccessRequestBanner";
import { StudyRemindersBanner } from "@/components/student/StudyRemindersBanner";
import { formatExamDate, getSubjectScheduleInfo } from "@/lib/studyReminders";

export default function StudentStudyOverviewPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile>(() => ProfileManager.getProfile());
  const [weakTopics, setWeakTopics] = useState<SubTopicPerformance[]>(() => {
    const p = ProfileManager.getProfile();
    return TelemetryManager.getWeakSubTopics(p?.id);
  });
  const [selectedPhase, setSelectedPhase] = useState<0 | 1 | 2 | 3 | 4>(0);
  const [reviewedCounts, setReviewedCounts] = useState<Record<string, number>>({});
  const [savedDateCode, setSavedDateCode] = useState<SubjectCode | null>(null);

  const daysRemaining = ProfileManager.getDaysRemaining(profile);
  const isPaused = profile.status === "PAUSED";
  const isRevoked = profile.status === "REVOKED" || profile.status === "SUSPENDED";
  const isExpiringSoon = daysRemaining <= 10 && daysRemaining > 0 && !isPaused && !isRevoked;

  const assignedSubjectCodes = useMemo(() => {
    return profile.assignedSubjects && profile.assignedSubjects.length > 0
      ? new Set(profile.assignedSubjects)
      : null;
  }, [profile.assignedSubjects]);

  // Always order subjects strictly by the recommended 1 → 8 SACAA study sequence
  const orderedSubjects = useMemo(() => {
    const recommended = getRecommendedSubjects(SUBJECTS);
    if (!assignedSubjectCodes) return recommended;
    return recommended.filter((s) => assignedSubjectCodes.has(s.code));
  }, [assignedSubjectCodes]);

  const filteredSubjects = useMemo(() => {
    if (selectedPhase === 0) return orderedSubjects;
    return orderedSubjects.filter((s) => {
      const meta = getSubjectOverviewMeta(s.code);
      return meta?.phaseNumber === selectedPhase;
    });
  }, [orderedSubjects, selectedPhase]);

  const scheduledCount = useMemo(() => {
    return orderedSubjects.filter((s) => Boolean(profile.subjectExamDates?.[s.code])).length;
  }, [orderedSubjects, profile.subjectExamDates]);

  const nextScheduledSubject = useMemo(() => {
    const upcoming = orderedSubjects
      .map((s) => ({
        subject: s,
        meta: getSubjectOverviewMeta(s.code),
        schedule: getSubjectScheduleInfo(s.code, profile.subjectExamDates?.[s.code]),
      }))
      .filter((item) => item.schedule.isScheduled && item.schedule.daysRemaining !== null && item.schedule.daysRemaining >= 0)
      .sort((a, b) => (a.schedule.daysRemaining ?? 999) - (b.schedule.daysRemaining ?? 999));

    return upcoming[0] || null;
  }, [orderedSubjects, profile.subjectExamDates]);

  const refreshReviewedCounts = React.useCallback((uid?: string) => {
    const map: Record<string, number> = {};
    SUBJECTS.forEach((s) => {
      map[s.code] = SubjectOverviewProgress.getReviewedIds(uid, s.code).length;
    });
    setReviewedCounts(map);
  }, []);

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
    setSavedDateCode(subjectCode);
    setTimeout(() => {
      setSavedDateCode((prev) => (prev === subjectCode ? null : prev));
    }, 2000);
  };

  useEffect(() => {
    const syncProfile = () => {
      const p = ProfileManager.getProfile();
      setProfile(p);
      setWeakTopics(TelemetryManager.getWeakSubTopics(p?.id));
      refreshReviewedCounts(p?.id);
    };

    const syncTelemetry = () => {
      const uid = ProfileManager.getProfile()?.id;
      setWeakTopics(TelemetryManager.getWeakSubTopics(uid));
    };

    const syncOverviewProgress = () => {
      const uid = ProfileManager.getProfile()?.id;
      refreshReviewedCounts(uid);
    };

    syncProfile();

    const activeUid = ProfileManager.getProfile()?.id;
    if (activeUid) {
      TelemetryManager.syncWithServer(activeUid);
      ProfileManager.fetchProfileFromServer(activeUid);
    }

    const handleSubjectsUpdated = () => {
      syncProfile();
    };

    window.addEventListener("rotorcraft_profile_updated", syncProfile);
    window.addEventListener("rotorcraft_users_updated", syncProfile);
    window.addEventListener("rotorcraft_telemetry_updated", syncTelemetry);
    window.addEventListener("rotorcraft_overview_progress_updated", syncOverviewProgress);
    window.addEventListener("rotorcraft_overviews_updated", handleSubjectsUpdated);
    window.addEventListener("rotorcraft_subjects_updated", handleSubjectsUpdated);
    return () => {
      window.removeEventListener("rotorcraft_profile_updated", syncProfile);
      window.removeEventListener("rotorcraft_users_updated", syncProfile);
      window.removeEventListener("rotorcraft_telemetry_updated", syncTelemetry);
      window.removeEventListener("rotorcraft_overview_progress_updated", syncOverviewProgress);
      window.removeEventListener("rotorcraft_overviews_updated", handleSubjectsUpdated);
      window.removeEventListener("rotorcraft_subjects_updated", handleSubjectsUpdated);
    };
  }, [profile.id, refreshReviewedCounts]);

  const firstName = profile.name ? profile.name.trim().split(" ")[0] : "Student";
  const isIndependent = Boolean(profile.isIndependentStudent);

  return (
    <div className="space-y-8 animate-fadeIn pb-10">
      {/* Top Study Overview Header */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 shadow-card p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        <div className="max-w-2xl space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-cyan-700 dark:text-cyan-400">
              <Compass className="w-3.5 h-3.5" />
              <span>Study Overview</span>
            </span>
            <span className="text-slate-300 dark:text-slate-600">•</span>
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              {profile.ato_name || profile.flightSchool || "SACAA PPL(H) Ground School"}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-indigo-950 dark:text-white tracking-tight">
            Welcome back, {firstName}
          </h1>

          <p className="text-slate-600 dark:text-slate-300 text-xs sm:text-sm leading-relaxed">
            Follow the recommended <strong className="text-slate-900 dark:text-white">8-subject SACAA PPL(H) study sequence</strong> below. The order is structured to optimize knowledge intake so your ground theory directly reinforces each stage of your helicopter flight exercises.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium">
              <Calendar className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
              <span>
                <strong className="font-mono">{scheduledCount}/{orderedSubjects.length}</strong> SACAA Exam Dates Scheduled
              </span>
            </span>

            {nextScheduledSubject ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cyan-50 dark:bg-cyan-950/50 border border-cyan-200 dark:border-cyan-800 text-cyan-900 dark:text-cyan-300 font-semibold">
                <Bell className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                <span>
                  Next Exam: {nextScheduledSubject.meta?.displayTitle || nextScheduledSubject.subject.shortName} (
                  {nextScheduledSubject.schedule.isToday
                    ? "Today"
                    : `${nextScheduledSubject.schedule.daysRemaining}d`}
                  )
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                <span>
                  {isIndependent
                    ? "Add target exam dates below to activate automatic 14-day study reminders."
                    : "Set your target exam dates below — your ATO can also schedule them for you."}
                </span>
              </span>
            )}
          </div>
        </div>

        {/* Right Side: Active Pass Badge & Primary Quick Link */}
        <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto flex-shrink-0">
          <div className="p-3.5 rounded-xl bg-indigo-900 text-white border border-indigo-950 shadow-sm flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold flex-shrink-0 ${
                isRevoked
                  ? "bg-red-500/20 text-red-400"
                  : isPaused || isExpiringSoon
                  ? "bg-amber-500/20 text-amber-400"
                  : "bg-cyan-500/20 text-cyan-400"
              }`}
            >
              <Flame
                className={`w-5 h-5 ${
                  isRevoked
                    ? "text-red-400"
                    : isPaused
                    ? "text-amber-400"
                    : isExpiringSoon
                    ? "text-amber-400 animate-pulse"
                    : "text-cyan-400"
                }`}
              />
            </div>
            <div>
              <div className="text-[10px] uppercase font-semibold tracking-wider text-slate-300">
                {isRevoked ? "Account Status" : isPaused ? "Pass Status" : "Active Access Pass"}
              </div>
              <div
                className={`font-mono text-sm font-bold ${
                  isRevoked
                    ? "text-red-400"
                    : isPaused || isExpiringSoon
                    ? "text-amber-400"
                    : "text-cyan-400"
                }`}
              >
                {isRevoked
                  ? "Access Revoked"
                  : isPaused
                  ? daysRemaining <= 0
                    ? "Pass Expired (0d)"
                    : "Pass Paused"
                  : `${daysRemaining} ${daysRemaining === 1 ? "Day" : "Days"} Remaining`}
              </div>
            </div>
          </div>

          <Link
            href={`/student/subject/${
              orderedSubjects.find((s) => !s.isComingSoon)?.code || "ALW_H"
            }`}
            className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs shadow-glow transition-all"
          >
            <BookOpen className="w-4 h-4 text-indigo-950" />
            <span>Start First Active Overview</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Active Daily Study Reminders (Triggered 14 days before each scheduled SACAA subject exam) */}
      <StudyRemindersBanner profile={profile} />

      {/* Flight School Supervision Access Request Banner */}
      {profile && (
        <SchoolAccessRequestBanner
          student={profile}
          onStatusChange={(updated) => setProfile(updated)}
        />
      )}

      {/* Flight School Seat Allocation Request Status Banners */}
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
                  Your seat request has been delivered to{" "}
                  <strong>{profile.seat_requested_school || profile.flightSchool}</strong>. Your Chief Flight Instructor can allocate your seat from their flight school console.
                </p>
              </div>
            </div>

            {!LOGIN_ONLY_PUBLIC_MODE && (
              <div className="flex items-center gap-2.5 self-end md:self-auto flex-shrink-0">
                <Link
                  href="/pricing?checkout=true"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 text-xs font-black transition-all shadow-md"
                >
                  <span>Purchase Independent Pass</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            )}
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
                  Your flight school was unable to allocate a sponsored seat at this time: &ldquo;
                  {profile.seat_rejected_reason || profile.statusReason || "Cohort seat pool at capacity"}&rdquo;.
                </p>
              </div>
            </div>

            {!LOGIN_ONLY_PUBLIC_MODE && (
              <div className="flex items-center gap-2.5 self-end md:self-auto flex-shrink-0">
                <Link
                  href="/pricing?checkout=true"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 text-xs font-black transition-all shadow-md"
                >
                  <span>Purchase Independent Pass</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Compact Weak-Area Alert Banner (only shown if student has weak subtopics in telemetry) */}
      {weakTopics.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-950/30 rounded-xl border border-amber-300 dark:border-amber-700/60 p-3.5 sm:p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fadeIn">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-200 dark:bg-amber-900/60 text-amber-900 dark:text-amber-300 flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-bold text-xs sm:text-sm text-amber-950 dark:text-amber-200">
                  {weakTopics.length} Sub-Topics Currently Below 75%
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-200 dark:bg-amber-900/80 text-amber-900 dark:text-amber-200 font-bold">
                  WEAK-AREA DRILL AVAILABLE
                </span>
              </div>
              <p className="text-xs text-amber-800 dark:text-amber-300/80 mt-0.5">
                Reinforce flagged topics anytime via the automated Weak-Area Drill or review full scores in Readiness Analytics.
              </p>
            </div>
          </div>

          <Link
            href="/student/weak-area-drill"
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex-shrink-0 transition-colors shadow-sm self-start sm:self-auto"
          >
            <Target className="w-4 h-4" />
            <span>Weak-Area Drill</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {/* Recommended Study Sequence Section */}
      <section className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-cyan-700 dark:text-cyan-400 mb-1">
              <GraduationCap className="w-3.5 h-3.5" />
              <span>Recommended SACAA Syllabus Order</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-indigo-950 dark:text-white tracking-tight">
              Flight-Aligned Study Sequence (1 → {orderedSubjects.length})
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-3xl">
              Select any subject to open its <strong className="text-slate-800 dark:text-slate-200">Subject Overview</strong> guide. Set your target SACAA exam dates directly on each step to activate automatic 14-day study reminders
              {!isIndependent && " — your ATO can also update these dates for your training schedule"}.
            </p>
          </div>

          {/* Phase Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 bg-white dark:bg-slate-900 p-1.5 rounded-xl border border-canvas-border dark:border-slate-800 shadow-2xs self-start md:self-auto">
            <button
              type="button"
              onClick={() => setSelectedPhase(0)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                selectedPhase === 0
                  ? "bg-indigo-900 text-cyan-400 shadow-xs"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              All 8
            </button>
            {STUDY_PHASES.map((p) => (
              <button
                key={p.phase}
                type="button"
                onClick={() => setSelectedPhase(p.phase)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                  selectedPhase === p.phase
                    ? "bg-indigo-900 text-cyan-400 shadow-xs"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
                title={p.description}
              >
                Phase {p.phase}
              </button>
            ))}
          </div>
        </div>

        {/* 4-Phase Flight Alignment Legend */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {STUDY_PHASES.map((phase) => {
            const isSelected = selectedPhase === phase.phase;
            return (
              <button
                key={phase.phase}
                type="button"
                onClick={() => setSelectedPhase(isSelected ? 0 : phase.phase)}
                className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                  isSelected
                    ? "bg-indigo-900 text-white border-indigo-950 shadow-sm"
                    : "bg-white dark:bg-slate-900 border-canvas-border dark:border-slate-800 hover:border-cyan-400/70"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span
                    className={`font-mono text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                      isSelected
                        ? "bg-cyan-500 text-indigo-950"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    {phase.steps}
                  </span>
                  <span
                    className={`text-[10px] font-semibold ${
                      isSelected ? "text-cyan-300" : "text-slate-400"
                    }`}
                  >
                    {isSelected ? "Filtered" : "Filter"}
                  </span>
                </div>
                <div
                  className={`text-xs font-bold ${
                    isSelected ? "text-white" : "text-slate-900 dark:text-white"
                  }`}
                >
                  {phase.title}
                </div>
                <p
                  className={`text-[11px] mt-1 leading-snug ${
                    isSelected ? "text-slate-300" : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  {phase.description}
                </p>
              </button>
            );
          })}
        </div>

        {/* Ordered Subject Cards (1 → 8) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filteredSubjects.map((s) => {
            const meta = getSubjectOverviewMeta(s.code);
            const seqNum = meta?.sequenceNumber ?? getSequenceNumber(s.code) ?? 0;
            const displayTitle = meta?.displayTitle || s.name;
            const totalUnits = meta?.customSections?.length || s.subTopics.length;
            const reviewedUnits = Math.min(reviewedCounts[s.code] || 0, totalUnits);
            const overviewPct = totalUnits > 0 ? Math.round((reviewedUnits / totalUnits) * 100) : 0;

            const scheduledDate = profile.subjectExamDates?.[s.code] || "";
            const scheduleInfo = getSubjectScheduleInfo(s.code, scheduledDate || undefined);
            const justSaved = savedDateCode === s.code;

            if (s.isComingSoon) {
              return (
                <div
                  key={s.code}
                  className="bg-slate-50/90 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs opacity-85 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-mono text-base font-black flex items-center justify-center flex-shrink-0">
                          {String(seqNum).padStart(2, "0")}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                              {s.code}
                            </span>
                            {meta && (
                              <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                                {meta.phaseLabel}
                              </span>
                            )}
                          </div>
                          <h3 className="font-black text-base sm:text-lg text-slate-700 dark:text-slate-300 leading-snug">
                            {displayTitle}
                          </h3>
                        </div>
                      </div>

                      <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700 uppercase flex-shrink-0">
                        <Clock className="w-3 h-3" />
                        Coming Soon
                      </span>
                    </div>

                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2">
                      {meta?.whyThisOrder || s.description}
                    </p>
                  </div>

                  <div className="space-y-3 pt-1">
                    <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2.5">
                      <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0" />
                      <span className="font-medium leading-snug">
                        Coming soon — approved textbook materials, overview notes, practice questions, and mock exams are currently in preparation.
                      </span>
                    </div>

                    <div className="pt-3 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-slate-400">
                        {totalUnits} syllabus units planned
                      </span>
                      <span className="font-mono text-[11px] font-bold text-amber-700 dark:text-amber-400 uppercase">
                        Coming Soon
                      </span>
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={s.code}
                onClick={() => router.push(`/student/subject/${s.code}`)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    router.push(`/student/subject/${s.code}`);
                  }
                }}
                className="bg-canvas-pure dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-5 sm:p-6 shadow-card hover:border-cyan-500 dark:hover:border-cyan-400 hover:shadow-cardHover transition-all flex flex-col justify-between gap-4 group cursor-pointer"
                title={`Open Subject Overview for ${displayTitle}`}
              >
                {/* Card Header & Subject Details */}
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-xl bg-indigo-900 text-cyan-400 font-mono text-base font-black flex items-center justify-center flex-shrink-0 shadow-xs group-hover:bg-cyan-500 group-hover:text-indigo-950 transition-colors">
                        {String(seqNum).padStart(2, "0")}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                          <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            {s.code}
                          </span>
                          {meta && (
                            <span className="text-[10px] font-semibold text-cyan-700 dark:text-cyan-400 truncate">
                              {meta.phaseLabel}
                            </span>
                          )}
                        </div>
                        <h3 className="font-black text-base sm:text-lg text-slate-900 dark:text-white group-hover:text-cyan-700 dark:group-hover:text-cyan-400 transition-colors leading-snug">
                          {displayTitle}
                        </h3>
                      </div>
                    </div>

                    <div className="flex-shrink-0 text-right hidden sm:block">
                      <span className="font-mono text-[10px] font-bold px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 block">
                        {s.sacaaQuestionCount} Qs • {s.timeLimitMinutes}m
                      </span>
                    </div>
                  </div>

                  {/* Flight Exercise Alignment Callout */}
                  {meta?.flightExerciseAlignment && (
                    <div className="flex items-start gap-2 px-3 py-2 rounded-xl bg-cyan-50/70 dark:bg-cyan-950/30 border border-cyan-200/70 dark:border-cyan-900/60 text-[11px] text-cyan-950 dark:text-cyan-200">
                      <Compass className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 flex-shrink-0 mt-0.5" />
                      <span className="font-medium leading-snug">{meta.flightExerciseAlignment}</span>
                    </div>
                  )}

                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                    {meta?.whyThisOrder || s.description}
                  </p>
                </div>

                {/* Bottom Interactive Section: Overview Reading Progress + Target SACAA Exam Date */}
                <div className="space-y-3.5 pt-1">
                  {/* Overview Reading Progress Bar */}
                  <div>
                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400 mb-1.5">
                      <span className="flex items-center gap-1.5 font-sans font-semibold text-slate-600 dark:text-slate-300">
                        <Layers className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                        <span>Overview Checklist</span>
                      </span>
                      <span
                        className={
                          overviewPct === 100
                            ? "text-emerald-600 dark:text-emerald-400 font-bold"
                            : "text-slate-600 dark:text-slate-300 font-bold"
                        }
                      >
                        {reviewedUnits}/{totalUnits} topics reviewed
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-1.5 rounded-full transition-all duration-300 ${
                          overviewPct === 100 ? "bg-emerald-500" : "bg-cyan-500"
                        }`}
                        style={{ width: `${overviewPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Per-Subject Target SACAA Exam Date Input */}
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-mono font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 uppercase">
                        <Calendar className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                        <span>Target SACAA Exam Date</span>
                      </span>

                      {justSaved ? (
                        <span className="font-mono text-[10px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          Saved
                        </span>
                      ) : scheduleInfo.isScheduled ? (
                        <span
                          className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded ${
                            scheduleInfo.urgency === "URGENT" || scheduleInfo.urgency === "OVERDUE"
                              ? "bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300"
                              : scheduleInfo.urgency === "HIGH"
                              ? "bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300"
                              : scheduleInfo.urgency === "MEDIUM"
                              ? "bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300"
                              : "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200"
                          }`}
                        >
                          {scheduleInfo.isReminderActive && (
                            <Bell className="w-2.5 h-2.5 inline mr-1 -mt-0.5" />
                          )}
                          {scheduleInfo.isToday
                            ? "Exam Today"
                            : scheduleInfo.isPastDue
                            ? `${Math.abs(scheduleInfo.daysRemaining || 0)}d past`
                            : `${scheduleInfo.daysRemaining}d left`}
                        </span>
                      ) : (
                        <span className="text-[10px] font-mono text-slate-400">
                          14-day reminder
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        id={`exam-date-${s.code}`}
                        type="date"
                        aria-label={`Target SACAA exam date for ${displayTitle}`}
                        value={scheduledDate}
                        onChange={(e) => handleSubjectExamDateChange(s.code, e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono text-slate-800 dark:text-slate-100 focus:outline-none focus:border-cyan-500 cursor-pointer"
                      />
                      {scheduledDate && (
                        <button
                          type="button"
                          onClick={() => handleSubjectExamDateChange(s.code, "")}
                          title={`Clear target exam date for ${displayTitle}`}
                          aria-label={`Clear target exam date for ${displayTitle}`}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-600 hover:border-rose-300 cursor-pointer transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {scheduleInfo.isReminderActive && (
                      <div className="text-[11px] text-cyan-700 dark:text-cyan-300 font-semibold flex items-center gap-1.5">
                        <Bell className="w-3 h-3 flex-shrink-0" />
                        <span>Daily study reminder active ({formatExamDate(scheduledDate)})</span>
                      </div>
                    )}
                  </div>

                  {/* Card Footer: Strictly Opens Subject Overview */}
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {totalUnits} syllabus units
                    </span>

                    <Link
                      href={`/student/subject/${s.code}`}
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-700 dark:text-cyan-400 group-hover:translate-x-0.5 transition-transform"
                    >
                      <span>Open Subject Overview</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Quick Study Tools Strip */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Exam Prep &amp; Performance Tools
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            href="/student/practice"
            className="p-4 rounded-xl bg-canvas-pure dark:bg-slate-900 border border-canvas-border dark:border-slate-800 hover:border-cyan-400 shadow-xs flex items-center gap-3.5 transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-cyan-50 dark:bg-cyan-950/60 text-cyan-600 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm truncate">
                Practice Mode
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Untimed topic study &amp; rationales
              </div>
            </div>
          </Link>

          <Link
            href="/student/mock-exam"
            className="p-4 rounded-xl bg-canvas-pure dark:bg-slate-900 border border-canvas-border dark:border-slate-800 hover:border-cyan-400 shadow-xs flex items-center gap-3.5 transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-900 dark:text-cyan-400 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
              <Clock className="w-5 h-5 text-cyan-600" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm truncate">
                SACAA Timed Mock
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Official question counts &amp; timer
              </div>
            </div>
          </Link>

          <Link
            href="/student/ai-tutor"
            className="p-4 rounded-xl bg-canvas-pure dark:bg-slate-900 border border-canvas-border dark:border-slate-800 hover:border-cyan-400 shadow-xs flex items-center gap-3.5 transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
              <Bot className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm truncate">
                RAG Ground Tutor
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Helicopter manual citations
              </div>
            </div>
          </Link>

          <Link
            href="/student/analytics"
            className="p-4 rounded-xl bg-canvas-pure dark:bg-slate-900 border border-canvas-border dark:border-slate-800 hover:border-cyan-400 shadow-xs flex items-center gap-3.5 transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-cyan-400 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm truncate">
                Readiness Analytics
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Past exam history &amp; scores
              </div>
            </div>
          </Link>
        </div>
      </section>
    </div>
  );
}
