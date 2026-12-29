"use client";

import React, { useState } from "react";
import { UserProfile, SubjectCode, TestSession, AtoStudentSummary } from "@/types";
import { SUBJECTS } from "@/lib/data/subjects";
import { TelemetryManager, SubjectScoreTelemetry } from "@/lib/telemetry";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { 
  X, 
  Award, 
  CheckCircle2, 
  Circle,
  XCircle, 
  ChevronRight, 
  ChevronLeft, 
  ChevronDown,
  Clock, 
  TrendingUp, 
  TrendingDown, 
  FileText, 
  Layers,
  Building2,
  Calendar,
  Flame,
  ShieldCheck,
  PlaneTakeoff,
  BookOpen,
  Users
} from "lucide-react";
import {
  OverviewSectionMeta,
  UserActivitySummary,
  formatRelativeOnlineTime,
  resolveSubjectSections,
} from "@/lib/userActivity";
import { formatStudyDuration } from "@/lib/utils";
import { PlatformTimeBreakdownModal } from "@/components/analytics/PlatformTimeBreakdownModal";

interface StudentPerformanceDossierModalProps {
  student: UserProfile | AtoStudentSummary | any | null;
  isOpen: boolean;
  onClose: () => void;
  onEditUser?: (user: any) => void;
  activityInfo?: UserActivitySummary | null;
  sectionsBySubject?: Record<string, OverviewSectionMeta[]> | null;
}

export function StudentPerformanceDossierModal({
  student,
  isOpen,
  onClose,
  onEditUser,
  activityInfo,
  sectionsBySubject,
}: StudentPerformanceDossierModalProps) {
  const [selectedSubjectCode, setSelectedSubjectCode] = useState<SubjectCode | null>(null);
  const [expandedOverviewSubject, setExpandedOverviewSubject] = useState<string | null>(null);
  const [sectionFilter, setSectionFilter] = useState<"ALL" | "COMPLETED" | "REMAINING">("ALL");
  const [fetchedActivity, setFetchedActivity] = useState<UserActivitySummary | null>(null);
  const [fetchedSectionsCatalog, setFetchedSectionsCatalog] = useState<Record<string, OverviewSectionMeta[]> | null>(null);
  const [isTimeBreakdownOpen, setIsTimeBreakdownOpen] = useState(false);
  const [, setTelemetryVersion] = useState(0);

  React.useEffect(() => {
    if (!isOpen) {
      setSelectedSubjectCode(null);
      setExpandedOverviewSubject(null);
      setSectionFilter("ALL");
      setFetchedActivity(null);
      setFetchedSectionsCatalog(null);
      setIsTimeBreakdownOpen(false);
      return;
    }

    const uid = student?.id;
    if (!uid) return;
    let cancelled = false;

    // Always pull the student's authoritative server telemetry (sessions, scores, activity breakdown)
    TelemetryManager.hydrateFromServerReadOnly(uid).then((ok) => {
      if (!cancelled && ok) {
        setTelemetryVersion((v) => v + 1);
      }
    });

    const hasInlineSections = Boolean(
      activityInfo?.overviewProgress?.bySubject &&
        Object.values(activityInfo.overviewProgress.bySubject).some(
          (st) => Array.isArray(st.sections) && st.sections.length > 0
        )
    );
    const hasCatalog = Boolean(sectionsBySubject && Object.keys(sectionsBySubject).length > 0);

    if (activityInfo && (hasInlineSections || hasCatalog)) {
      setFetchedActivity(activityInfo);
      return () => {
        cancelled = true;
      };
    }

    fetch(`/api/admin/user-activity?userId=${encodeURIComponent(uid)}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled) {
          if (data?.activityByUserId?.[uid]) {
            setFetchedActivity(data.activityByUserId[uid]);
          }
          if (data?.sectionsBySubject && typeof data.sectionsBySubject === "object") {
            setFetchedSectionsCatalog(data.sectionsBySubject);
          }
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isOpen, student?.id, activityInfo, sectionsBySubject]);

  const effectiveActivity = fetchedActivity || activityInfo || null;
  const effectiveSectionsCatalog = sectionsBySubject || fetchedSectionsCatalog || null;

  if (!student) return null;

  const studentId = student.id;
  const studentName = student.name || "Student";
  const studentEmail = student.email || "";
  const initials = student.avatarInitials || (studentName ? studentName.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2) : "XX");
  const splNumber = student.splNumber || (studentId ? `SACAA-SPL-${studentId.replace(/[^0-9]/g, "").padStart(6, "0")}` : "SACAA-SPL-084920");
  const flightSchool = student.flightSchool || student.ato_name || "Pretoria Helicopter Training Academy (ATO 0184)";
  const status = student.status || "ACTIVE";
  const isStudent = student.role === "STUDENT" || (!student.role && !student.isStaff);
  const daysRemaining = student.daysRemaining !== undefined 
    ? student.daysRemaining 
    : (student.access_expires_at ? Math.max(0, Math.ceil((new Date(student.access_expires_at).getTime() - Date.now()) / 86400000)) : 154);

  const subjectScores = TelemetryManager.getSubjectScores(studentId);
  const allSessions = TelemetryManager.getTestSessions(studentId);

  // If student object carries explicit subject scores (e.g. from AtoStudentSummary) and telemetry is 0, merge them
  if (student.subject_scores) {
    Object.entries(student.subject_scores).forEach(([code, val]) => {
      const sc = code as SubjectCode;
      if ((!subjectScores[sc] || subjectScores[sc].score === 0) && typeof val === "number" && val > 0) {
        subjectScores[sc] = {
          code: sc,
          score: val,
          hours: Math.round((val / 10) * 10) / 10,
          totalAnswered: Math.round(val * 0.4),
        };
      }
    });
  }

  // Calculate student overall score
  const scoresArray = Object.values(subjectScores) as SubjectScoreTelemetry[];
  const totalQuestionsAnswered = scoresArray.reduce((acc, s) => acc + (s.totalAnswered || 0), 0);
  const overallAvg = totalQuestionsAnswered > 0 && scoresArray.length > 0 
    ? Math.round(scoresArray.reduce((acc, s) => acc + s.score, 0) / scoresArray.length) 
    : (student.overallScore !== undefined ? Math.round(student.overallScore) : 0);

  const selectedSubject = selectedSubjectCode 
    ? SUBJECTS.find((s) => s.code === selectedSubjectCode) 
    : null;

  // Filter test attempts for selected subject with chronological progression delta
  const subjectAttempts = selectedSubjectCode
    ? TelemetryManager.getSessionsForSubject(selectedSubjectCode, studentId)
    : [];

  return (
    <ModalPortal isOpen={isOpen} onClose={onClose} maxWidth="max-w-4xl">
      <div className="p-6 sm:p-8 max-h-[88vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky -top-6 sm:-top-8 bg-canvas-pure dark:bg-slate-900 z-30 pt-1 pb-4 mb-5 border-b border-canvas-border dark:border-slate-800 flex items-start justify-between shadow-xs">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-indigo-900 border-2 border-cyan-500/40 text-cyan-400 flex items-center justify-center font-bold text-lg font-mono shadow-inner flex-shrink-0">
              {initials}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  {studentName}
                </h2>
                <span className={`font-mono text-xs font-bold px-2 py-0.5 rounded ${
                  isStudent
                    ? "bg-indigo-100 dark:bg-indigo-950/80 text-indigo-800 dark:text-indigo-300"
                    : "bg-purple-100 dark:bg-purple-950/80 text-purple-800 dark:text-purple-300 border border-purple-200 dark:border-purple-800"
                }`}>
                  {isStudent ? splNumber : student.role === "ADMIN" ? "Company Administrator" : "ATO Staff & CFI"}
                </span>
                <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                  status === "ACTIVE" 
                    ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700"
                    : status === "PAUSED"
                    ? "bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700"
                    : "bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-300 border border-red-300 dark:border-red-700"
                }`}>
                  {status}
                </span>
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex flex-wrap items-center gap-3">
                <span className="font-medium">{studentEmail}</span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                  {flightSchool}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1 font-mono font-bold text-cyan-600 dark:text-cyan-400">
                  {isStudent ? (
                    <>
                      <Flame className="w-3.5 h-3.5" />
                      {daysRemaining} Days Validity Left
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                      Master Administrative Access
                    </>
                  )}
                </span>
                {effectiveActivity && (
                  <>
                    <span>•</span>
                    <span
                      className={`inline-flex items-center gap-1.5 font-mono text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                        effectiveActivity.isOnlineNow
                          ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                      }`}
                      title={
                        effectiveActivity.lastOnlineAt
                          ? `Last online: ${new Date(effectiveActivity.lastOnlineAt).toLocaleString()}${effectiveActivity.lastDeviceLabel ? ` (${effectiveActivity.lastDeviceLabel})` : ""}`
                          : "User has not signed in yet"
                      }
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          effectiveActivity.isOnlineNow
                            ? "bg-emerald-500 animate-pulse"
                            : effectiveActivity.lastOnlineAt
                            ? "bg-slate-400"
                            : "bg-slate-300 dark:bg-slate-600"
                        }`}
                      />
                      <span>
                        {effectiveActivity.isOnlineNow
                          ? "Online now"
                          : `Last online: ${formatRelativeOnlineTime(effectiveActivity.lastOnlineAt, false, "Never signed in")}`}
                      </span>
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            title="Close dossier"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!isStudent ? (
          <div className="space-y-6 animate-fadeIn">
            {/* Informational Banner */}
            <div className="p-4 rounded-2xl bg-indigo-50/80 dark:bg-slate-800/80 border border-indigo-200/80 dark:border-slate-700 flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-indigo-900 text-cyan-400 flex items-center justify-center flex-shrink-0 shadow-xs">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="text-xs space-y-1">
                <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <span>Administrative &amp; Management Profile</span>
                  <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-cyan-100 dark:bg-cyan-950 text-cyan-900 dark:text-cyan-300 font-bold border border-cyan-300 dark:border-cyan-800">
                    {student.role === "ADMIN" ? "COMPANY / PLATFORM ADMIN" : "ATO MANAGER & CFI"}
                  </span>
                </div>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  Admins and flight school managers oversee seat allocations, user credentials, and platform governance. Administrators do not write exams, take PPL(H) mock tests, or require SACAA student readiness analytics.
                </p>
              </div>
            </div>

            {/* Admin Metric Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block mb-0.5">Platform Role</span>
                <span className="font-mono text-base font-black text-indigo-950 dark:text-cyan-400 block truncate">
                  {student.role === "ADMIN" ? "Company Admin" : "ATO Manager"}
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">Management Authority</span>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block mb-0.5">User Provisioning</span>
                <span className={`font-mono text-base font-black block truncate ${student.canAddUsers !== false ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"}`}>
                  {student.canAddUsers !== false ? "Authorized" : "Restricted"}
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">
                  {student.canAddUsers !== false ? "Can enroll & provision users" : "Read-only access"}
                </span>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block mb-0.5">Affiliated School</span>
                <span className="font-semibold text-xs text-slate-900 dark:text-white block truncate" title={flightSchool}>
                  {flightSchool}
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">Independent Organization</span>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block mb-0.5">Test Analytics</span>
                <span className="font-mono text-base font-black text-purple-600 dark:text-purple-400 block">
                  Exempt (Staff)
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">Student tests not required</span>
              </div>
            </div>

            {/* Administrative Governance Overview Panel */}
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Administrative Profile &amp; Access Entitlements
              </h3>

              <div className="grid sm:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Administrator Name</span>
                  <div className="font-semibold text-slate-900 dark:text-slate-100">{studentName}</div>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Account Email</span>
                  <div className="font-mono text-slate-900 dark:text-slate-100">{studentEmail}</div>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Organization Affiliation</span>
                  <div className="font-semibold text-slate-900 dark:text-slate-100">{flightSchool}</div>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Contact Phone</span>
                  <div className="font-mono text-slate-900 dark:text-slate-100">{student.phone || "Not specified"}</div>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Account Status</span>
                  <div className="flex items-center gap-2">
                    <span className="inline-block w-2 h-2 rounded-full bg-emerald-500"></span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">{status}</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Access Entitlement</span>
                  <div className="font-medium text-slate-700 dark:text-slate-300">Administrative Full Access (Staff License)</div>
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="pt-4 border-t border-canvas-border dark:border-slate-800 flex items-center justify-between">
              {onEditUser && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onEditUser(student);
                  }}
                  className="px-4 py-2 rounded-xl bg-indigo-900 hover:bg-indigo-850 text-cyan-400 font-bold text-xs flex items-center gap-2 transition-colors cursor-pointer shadow-xs"
                >
                  <Building2 className="w-4 h-4" />
                  <span>Configure Admin Profile &amp; Permissions</span>
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer ml-auto"
              >
                Close
              </button>
            </div>
          </div>
        ) : selectedSubject ? (
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <button
                type="button"
                onClick={() => setSelectedSubjectCode(null)}
                className="inline-flex items-center gap-1 text-xs font-bold text-cyan-600 dark:text-cyan-400 hover:underline cursor-pointer self-start"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>← Back to 8-Subject Overview</span>
              </button>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                  {selectedSubject.code} Detailed Test Records
                </span>
              </div>
            </div>

            {/* Quick Horizontal Subject Selector */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-4 scrollbar-none">
              {SUBJECTS.map((sub) => {
                if (sub.isComingSoon) {
                  return (
                    <span
                      key={sub.code}
                      title={`${sub.name} — Coming Soon`}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/40 text-slate-400 border border-dashed border-slate-200 dark:border-slate-700 cursor-not-allowed"
                    >
                      <span>{sub.shortName}</span>
                      <span className="font-mono text-[9px] uppercase font-bold text-amber-700 dark:text-amber-400">
                        Coming Soon
                      </span>
                    </span>
                  );
                }
                const isSelected = selectedSubjectCode === sub.code;
                const score = subjectScores[sub.code]?.score || 0;
                return (
                  <button
                    key={sub.code}
                    type="button"
                    onClick={() => setSelectedSubjectCode(sub.code)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                      isSelected
                        ? "bg-indigo-900 text-cyan-400 font-bold shadow-xs border border-indigo-950"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 border border-transparent"
                    }`}
                  >
                    <span>{sub.shortName}</span>
                    <span className={`font-mono text-[10px] px-1 rounded ${
                      isSelected
                        ? "bg-cyan-500/20 text-cyan-300"
                        : score >= 75
                        ? "text-emerald-700 dark:text-emerald-400"
                        : "text-amber-700 dark:text-amber-400"
                    }`}>
                      {score}%
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Selected Subject Summary Card */}
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 mb-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-indigo-900 text-cyan-400">
                      {selectedSubject.code}
                    </span>
                    <span className="text-xs text-slate-400">•</span>
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                      {selectedSubject.subTopics.length} Sub-topics in Syllabus
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    {selectedSubject.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xl">
                    {selectedSubject.description}
                  </p>
                </div>
                <div className="flex items-center gap-4 flex-shrink-0">
                  <div className="text-right">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Current Mastery</span>
                    <span className={`font-mono text-2xl font-black ${
                      (subjectScores[selectedSubject.code]?.score || 0) >= 75
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-amber-600 dark:text-amber-400"
                    }`}>
                      {subjectScores[selectedSubject.code]?.score || 0}%
                    </span>
                  </div>
                  <div className="text-right border-l border-slate-200 dark:border-slate-700 pl-4">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Study Duration</span>
                    <span className="font-mono text-2xl font-black text-cyan-600 dark:text-cyan-400">
                      {formatStudyDuration(TelemetryManager.getActualStudySecondsForSubject(selectedSubject.code, studentId))}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Study Overview Sections Breakdown for Selected Subject */}
            {(() => {
              const subjOv = effectiveActivity?.overviewProgress?.bySubject?.[selectedSubject.code];
              const sections = resolveSubjectSections(selectedSubject.code, subjOv, effectiveSectionsCatalog);
              if (!subjOv || sections.length === 0) return null;
              return (
                <div className="mb-6 p-4 rounded-2xl bg-slate-50 dark:bg-slate-850/80 border border-slate-200 dark:border-slate-800">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                        Study Overview Sections ({subjOv.completed}/{subjOv.total} Completed)
                      </h4>
                    </div>
                    <span
                      className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                        subjOv.isComplete
                          ? "bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700"
                          : subjOv.completed > 0
                          ? "bg-cyan-100 dark:bg-cyan-950/70 text-cyan-800 dark:text-cyan-300 border-cyan-300 dark:border-cyan-700"
                          : "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-700"
                      }`}
                    >
                      {subjOv.isComplete ? "OVERVIEW COMPLETE ✓" : `${subjOv.percentage}%`}
                    </span>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2">
                    {sections.map((sec, idx) => (
                      <div
                        key={sec.id}
                        className={`px-3 py-2 rounded-xl border text-xs flex items-start gap-2 ${
                          sec.completed
                            ? "bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/70 text-emerald-900 dark:text-emerald-200"
                            : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400"
                        }`}
                      >
                        {sec.completed ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="w-4 h-4 text-slate-300 dark:text-slate-600 flex-shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-mono text-[10px] font-bold text-slate-400 dark:text-slate-500">
                              {sec.sectionCode || `#${idx + 1}`}
                            </span>
                            {sec.partLabel && (
                              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 truncate max-w-[160px]">
                                {sec.partLabel}
                              </span>
                            )}
                          </div>
                          <div className={`font-semibold leading-snug ${sec.completed ? "text-emerald-950 dark:text-emerald-100" : "text-slate-700 dark:text-slate-300"}`}>
                            {sec.title}
                          </div>
                        </div>
                        <span
                          className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded flex-shrink-0 ${
                            sec.completed
                              ? "bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500"
                          }`}
                        >
                          {sec.completed ? "Done" : "Pending"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* Test Attempts List */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2 flex items-center justify-between">
                <span>Logged Test Attempts & Progression Records ({subjectAttempts.length} Sessions)</span>
                <span className="text-[10px] font-mono text-slate-400">Strictly Telemetry Verified</span>
              </h4>

              {subjectAttempts.length === 0 ? (
                <div className="p-8 text-center rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 text-xs space-y-2">
                  <BookOpen className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="font-semibold text-slate-700 dark:text-slate-300">
                    No dedicated exam sessions recorded for {selectedSubject.shortName} yet.
                  </p>
                  <p className="text-[11px] text-slate-500 max-w-md mx-auto">
                    When this student completes practice tests, mock exams, or weak-area drills in this subject, their attempt scores, progression deltas, and subtopic breakdowns will automatically appear here.
                  </p>
                </div>
              ) : (
                subjectAttempts.map(({ session, attemptNumber, scoreDelta }) => {
                  const isPass = session.score_percentage >= 75;
                  const dateFormatted = session.started_at ? new Date(session.started_at).toLocaleDateString("en-ZA", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  }) : "Session Record";

                  return (
                    <div
                      key={session.session_id || attemptNumber}
                      className="p-4 rounded-xl border border-canvas-border dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-3.5">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5 ${
                          isPass 
                            ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400"
                            : "bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400"
                        }`}>
                          {isPass ? <CheckCircle2 className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-indigo-900 text-cyan-400">
                              Attempt #{attemptNumber}
                            </span>
                            <span className="font-mono text-xs text-slate-500">
                              {session.session_id}
                            </span>
                            <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                              session.mode === "MOCK"
                                ? "bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-cyan-300"
                                : session.mode === "WEAK_DRILL"
                                ? "bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300"
                                : "bg-cyan-100 dark:bg-cyan-950/80 text-cyan-800 dark:text-cyan-300"
                            }`}>
                              {session.mode}
                            </span>
                            <span className="text-[11px] text-slate-400 font-mono flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {dateFormatted}
                            </span>
                            {session.total_questions && (
                              <span className="text-[11px] text-slate-400 font-mono">
                                • {session.total_questions} Questions
                              </span>
                            )}
                          </div>

                          {/* Subtopic performance tags if available */}
                          {session.sub_topic_breakdown && (
                            <div className="flex flex-wrap gap-1.5 mt-2">
                              {Object.entries(session.sub_topic_breakdown).map(([topic, stats]: [string, any]) => (
                                <span
                                  key={topic}
                                  className={`text-[10px] px-2 py-0.5 rounded border font-mono ${
                                    (stats.correct / stats.total) >= 0.75
                                      ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300"
                                      : "bg-red-50 dark:bg-red-950/40 border-red-300 dark:border-red-800 text-red-800 dark:text-red-300"
                                  }`}
                                >
                                  {topic}: {stats.correct}/{stats.total}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-4 flex-shrink-0 self-end md:self-auto">
                        {scoreDelta !== null && (
                          <div className={`text-right flex items-center gap-1 font-mono text-xs font-bold ${
                            scoreDelta > 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : scoreDelta < 0
                              ? "text-red-600 dark:text-red-400"
                              : "text-slate-400"
                          }`}>
                            {scoreDelta > 0 ? (
                              <TrendingUp className="w-3.5 h-3.5" />
                            ) : scoreDelta < 0 ? (
                              <TrendingDown className="w-3.5 h-3.5" />
                            ) : null}
                            <span>{scoreDelta > 0 ? `+${scoreDelta}%` : `${scoreDelta}%`}</span>
                          </div>
                        )}

                        <div className="text-right">
                          <div className={`font-mono text-xl font-black ${
                            isPass ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"
                          }`}>
                            {session.score_percentage}%
                          </div>
                          <span className={`text-[10px] font-bold uppercase tracking-wider ${
                            isPass ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400"
                          }`}>
                            {isPass ? "PASSED (≥75%)" : "FAILED"}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Bottom Actions for Subject Detailed Test Records */}
            <div className="mt-6 pt-4 border-t border-canvas-border dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setSelectedSubjectCode(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer flex items-center gap-1.5"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Back to 8-Subject Overview</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer flex items-center gap-1.5"
              >
                <X className="w-4 h-4" />
                <span>Close Dossier</span>
              </button>
            </div>
          </div>
        ) : (
          <div>
            {/* Top Metric Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 mb-6">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block mb-0.5">Overall Proficiency</span>
                <span className={`font-mono text-2xl font-black ${overallAvg >= 75 ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"}`}>
                  {overallAvg}%
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">Official SACAA Threshold: 75%</span>
              </div>

              <button
                type="button"
                onClick={() => setIsTimeBreakdownOpen(true)}
                className="p-4 rounded-xl bg-slate-50 hover:bg-cyan-50/70 dark:bg-slate-850 dark:hover:bg-cyan-950/30 border border-slate-200 hover:border-cyan-300 dark:border-slate-800 dark:hover:border-cyan-700 text-left transition-colors cursor-pointer group"
                title="Click to inspect detailed platform time breakdown (Overview, Practice, Mock, RAG)"
              >
                <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 flex items-center justify-between gap-1 mb-0.5">
                  <span>Total Platform Time</span>
                  <ChevronRight className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 group-hover:translate-x-0.5 transition-transform" />
                </span>
                <span className="font-mono text-2xl font-black text-cyan-600 dark:text-cyan-400">
                  {formatStudyDuration(
                    Math.max(
                      effectiveActivity?.timeBreakdown?.totalSeconds || 0,
                      TelemetryManager.getTotalActualStudySeconds(studentId)
                    )
                  )}
                </span>
                <span className="text-[10px] text-cyan-700 dark:text-cyan-400 font-semibold block mt-0.5">
                  Click for Overview, Practice, Mock &amp; RAG
                </span>
              </button>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block mb-0.5">Completed Sessions</span>
                <span className="font-mono text-2xl font-black text-slate-900 dark:text-white">
                  {allSessions.length} Tests
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">Mocks, Drills & Practice</span>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block mb-0.5">Passing Subjects</span>
                <span className="font-mono text-2xl font-black text-emerald-600 dark:text-emerald-400">
                  {SUBJECTS.filter((s) => (subjectScores[s.code]?.score || 0) >= 75).length} / 8
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">Core PPL(H) Syllabi</span>
              </div>
            </div>

            {/* Study Overviews Completion Status (Admin & ATO Visibility with Per-Section Drilldown) */}
            {effectiveActivity?.overviewProgress && (
              <div className="mb-6 p-4 rounded-2xl bg-slate-50 dark:bg-slate-850/80 border border-slate-200 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <BookOpen className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                      Foundational Study Overviews Progress
                    </h3>
                    <span
                      className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                        effectiveActivity.overviewProgress.isComplete
                          ? "bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700"
                          : effectiveActivity.overviewProgress.percentage > 0
                          ? "bg-cyan-100 dark:bg-cyan-950/70 text-cyan-800 dark:text-cyan-300 border-cyan-300 dark:border-cyan-700"
                          : "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-700"
                      }`}
                    >
                      {effectiveActivity.overviewProgress.isComplete
                        ? "ALL OVERVIEWS COMPLETED ✓"
                        : `${effectiveActivity.overviewProgress.completedUnits}/${effectiveActivity.overviewProgress.totalUnits} Sections (${effectiveActivity.overviewProgress.percentage}%)`}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      {effectiveActivity.overviewProgress.completedSubjects} / {effectiveActivity.overviewProgress.totalSubjects} Subjects Done
                    </span>
                  </div>
                </div>

                <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-2.5">
                  Click any subject below to see which exact Study Overview sections have been completed.
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {SUBJECTS.filter((s) => !s.isComingSoon && effectiveActivity.overviewProgress.bySubject[s.code]).map((sub) => {
                    const st = effectiveActivity.overviewProgress.bySubject[sub.code];
                    const isExpanded = expandedOverviewSubject === sub.code;
                    return (
                      <button
                        key={sub.code}
                        type="button"
                        onClick={() => {
                          setExpandedOverviewSubject(isExpanded ? null : sub.code);
                          setSectionFilter("ALL");
                        }}
                        className={`px-2.5 py-2 rounded-xl border text-[11px] flex items-center justify-between gap-1.5 transition-all cursor-pointer text-left ${
                          isExpanded
                            ? "ring-2 ring-cyan-500/70 border-cyan-500 bg-cyan-50 dark:bg-cyan-950/50 text-indigo-950 dark:text-cyan-100 shadow-xs"
                            : st.isComplete
                            ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-300 hover:border-emerald-400"
                            : st.completed > 0
                            ? "bg-cyan-50/70 dark:bg-cyan-950/30 border-cyan-200 dark:border-cyan-800/60 text-cyan-900 dark:text-cyan-200 hover:border-cyan-400"
                            : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:border-slate-400"
                        }`}
                        title={`Click to view completed sections for ${sub.name}`}
                      >
                        <span className="font-bold truncate">{sub.shortName}</span>
                        <span className="font-mono text-[10px] font-bold flex items-center gap-1 flex-shrink-0">
                          {st.isComplete ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                              <span>Done</span>
                            </>
                          ) : (
                            <span>
                              {st.completed}/{st.total}
                            </span>
                          )}
                          <ChevronDown
                            className={`w-3 h-3 transition-transform ${
                              isExpanded ? "rotate-180 text-cyan-600 dark:text-cyan-400" : "opacity-60"
                            }`}
                          />
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Expanded Per-Section Checklist Drawer */}
                {expandedOverviewSubject && (() => {
                  const expSubj = SUBJECTS.find((s) => s.code === expandedOverviewSubject);
                  const expStatus = effectiveActivity.overviewProgress.bySubject[expandedOverviewSubject];
                  const allSections = resolveSubjectSections(
                    expandedOverviewSubject,
                    expStatus,
                    effectiveSectionsCatalog
                  );
                  if (!expSubj || !expStatus) return null;

                  const completedCount = allSections.filter((s) => s.completed).length;
                  const remainingCount = allSections.length - completedCount;
                  const filteredSections = allSections.filter((s) =>
                    sectionFilter === "COMPLETED"
                      ? s.completed
                      : sectionFilter === "REMAINING"
                      ? !s.completed
                      : true
                  );

                  return (
                    <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700/80 animate-fadeIn">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-900 text-cyan-400">
                            {expSubj.code}
                          </span>
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            {expSubj.name} — Section Checklist
                          </span>
                          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                            ({expStatus.completed}/{expStatus.total} • {expStatus.percentage}%)
                          </span>
                        </div>

                        <div className="flex items-center gap-1">
                          {(
                            [
                              { key: "ALL", label: `All (${allSections.length})` },
                              { key: "COMPLETED", label: `Completed (${completedCount})` },
                              { key: "REMAINING", label: `Remaining (${remainingCount})` },
                            ] as const
                          ).map((tab) => (
                            <button
                              key={tab.key}
                              type="button"
                              onClick={() => setSectionFilter(tab.key)}
                              className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-colors cursor-pointer ${
                                sectionFilter === tab.key
                                  ? "bg-indigo-900 text-cyan-300"
                                  : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                              }`}
                            >
                              {tab.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {allSections.length === 0 ? (
                        <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 text-center">
                          Loading section breakdown...
                        </div>
                      ) : filteredSections.length === 0 ? (
                        <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 text-center">
                          {sectionFilter === "COMPLETED"
                            ? "No sections completed in this subject yet."
                            : "All sections in this subject have been completed!"}
                        </div>
                      ) : (
                        <div className="grid sm:grid-cols-2 gap-1.5 max-h-60 overflow-y-auto pr-1">
                          {filteredSections.map((sec, idx) => (
                            <div
                              key={sec.id}
                              className={`px-2.5 py-2 rounded-lg border text-[11px] flex items-start gap-2 ${
                                sec.completed
                                  ? "bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/70"
                                  : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                              }`}
                            >
                              {sec.completed ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0 mt-0.5" />
                              ) : (
                                <Circle className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 flex-shrink-0 mt-0.5" />
                              )}
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-mono text-[10px] font-bold text-slate-400 dark:text-slate-500">
                                    {sec.sectionCode || `#${idx + 1}`}
                                  </span>
                                  {sec.partLabel && (
                                    <span className="text-[9px] font-mono px-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 truncate max-w-[140px]">
                                      {sec.partLabel}
                                    </span>
                                  )}
                                </div>
                                <div
                                  className={`font-semibold leading-snug ${
                                    sec.completed
                                      ? "text-emerald-950 dark:text-emerald-100"
                                      : "text-slate-700 dark:text-slate-300"
                                  }`}
                                >
                                  {sec.title}
                                </div>
                              </div>
                              <span
                                className={`font-mono text-[9px] font-bold px-1.5 py-0.5 rounded flex-shrink-0 ${
                                  sec.completed
                                    ? "bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300"
                                    : "bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500"
                                }`}
                              >
                                {sec.completed ? "Done" : "Pending"}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}

            {/* Instruction Tip */}
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                8 Core PPL(H) Subject Readiness (Click Any Subject to View Test Records)
              </h3>
              <span className="text-[11px] font-medium text-cyan-600 dark:text-cyan-400">
                Interactive Drilldown Active
              </span>
            </div>

            {/* 8 Subjects Grid */}
            <div className="grid sm:grid-cols-2 gap-3.5">
              {SUBJECTS.map((sub) => {
                if (sub.isComingSoon) {
                  return (
                    <div
                      key={sub.code}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 opacity-75 text-left"
                    >
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div>
                          <div className="flex items-center gap-1.5 mb-1">
                            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                              {sub.code}
                            </span>
                          </div>
                          <h4 className="font-bold text-sm text-slate-600 dark:text-slate-400">
                            {sub.shortName}
                          </h4>
                        </div>
                        <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 uppercase">
                          Coming Soon
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-2">
                        Resources coming soon
                      </div>
                    </div>
                  );
                }
                const scoreData = subjectScores[sub.code] || { score: 0, hours: 0, totalAnswered: 0 };
                const attemptsCount = allSessions.filter((s: TestSession) => s.subject_code === sub.code).length;
                const hasStarted = attemptsCount > 0 || (scoreData.totalAnswered && scoreData.totalAnswered > 0) || scoreData.score > 0;
                const isPassing = scoreData.score >= 75;

                return (
                  <button
                    key={sub.code}
                    type="button"
                    onClick={() => setSelectedSubjectCode(sub.code)}
                    className="p-4 rounded-xl border border-canvas-border dark:border-slate-800 bg-canvas-pure dark:bg-slate-900 hover:border-cyan-500 dark:hover:border-cyan-400 transition-all text-left shadow-xs hover:shadow-card cursor-pointer group"
                  >
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div>
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            {sub.code}
                          </span>
                          <span className="text-[11px] font-semibold text-slate-400">
                            {sub.subTopics.length} Sub-topics
                          </span>
                        </div>
                        <h4 className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors">
                          {sub.shortName}
                        </h4>
                      </div>

                      <div className="text-right flex-shrink-0">
                        <span className={`font-mono text-xl font-black ${
                          !hasStarted
                            ? "text-slate-400 dark:text-slate-500"
                            : isPassing 
                            ? "text-emerald-600 dark:text-emerald-400" 
                            : "text-amber-600 dark:text-amber-400"
                        }`}>
                          {scoreData.score}%
                        </span>
                        <div className={`text-[10px] font-bold uppercase ${
                          !hasStarted
                            ? "text-slate-400 dark:text-slate-500"
                            : isPassing 
                            ? "text-emerald-700 dark:text-emerald-400" 
                            : "text-amber-700 dark:text-amber-400"
                        }`}>
                          {!hasStarted ? "Not Started" : isPassing ? "Exam Ready" : "Below 75%"}
                        </div>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 mb-2.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          !hasStarted ? "bg-slate-300 dark:bg-slate-700" : isPassing ? "bg-emerald-500" : "bg-amber-500"
                        }`}
                        style={{ width: `${Math.min(100, scoreData.score)}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
                      <span>{attemptsCount} Test Attempt{attemptsCount === 1 ? "" : "s"} Logged</span>
                      <span className="flex items-center gap-1 text-cyan-600 dark:text-cyan-400 font-bold group-hover:translate-x-0.5 transition-transform">
                        <span>View Test Records</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Bottom Actions for Dossier Overview */}
            <div className="mt-6 pt-4 border-t border-canvas-border dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer flex items-center gap-1.5"
              >
                <X className="w-4 h-4" />
                <span>Close Dossier</span>
              </button>
            </div>
          </div>
        )}
      </div>
      <PlatformTimeBreakdownModal
        isOpen={isTimeBreakdownOpen}
        onClose={() => setIsTimeBreakdownOpen(false)}
        userName={studentName}
        userEmail={studentEmail}
        userRole={student.role || "STUDENT"}
        activityInfo={effectiveActivity}
        timeBreakdown={
          (effectiveActivity?.timeBreakdown?.totalSeconds || 0) >=
          TelemetryManager.getTotalActualStudySeconds(studentId)
            ? effectiveActivity?.timeBreakdown
            : TelemetryManager.getPlatformTimeBreakdown(studentId)
        }
      />
    </ModalPortal>
  );
}
