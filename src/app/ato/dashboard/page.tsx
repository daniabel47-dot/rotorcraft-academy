"use client";

import React from "react";
import Link from "next/link";
import { MOCK_ATO_STUDENTS } from "@/lib/data/mockStore";
import { ProfileManager } from "@/lib/profileManager";
import { UserManager } from "@/lib/userManager";
import { AtoStudentSummary, SubjectCode } from "@/types";
import { 
  Building2, 
  Users, 
  FileCheck, 
  Award, 
  TrendingUp, 
  CheckCircle2, 
  AlertCircle, 
  AlertTriangle,
  ArrowRight, 
  ExternalLink, 
  Plus, 
  Ban,
  BookOpen,
  ChevronRight
} from "lucide-react";
import { formatScoreBg, formatStudyDuration } from "@/lib/utils";
import { TelemetryManager } from "@/lib/telemetry";
import { AdminNotificationManager, AdminNotification } from "@/lib/adminNotifications";
import { StudentPerformanceDossierModal } from "@/components/dossier/StudentPerformanceDossierModal";
import { PlatformTimeBreakdownModal } from "@/components/analytics/PlatformTimeBreakdownModal";
import { AtoSubjectReportModal } from "@/components/ato/AtoSubjectReportModal";
import { AddUsersPermissionRequestsBanner } from "@/components/ato/AddUsersPermissionRequestsBanner";
import { SUBJECTS } from "@/lib/data/subjects";
import { Clock, Check, Send, RotateCcw } from "lucide-react";
import {
  OverviewSectionMeta,
  UserActivitySummary,
  formatRelativeOnlineTime,
} from "@/lib/userActivity";

export default function AtoDashboardPage() {
  const [students, setStudents] = React.useState<AtoStudentSummary[]>([]);
  const [activeAto, setActiveAto] = React.useState(() => UserManager.getActiveAtoUser());
  const [seatStats, setSeatStats] = React.useState(() => UserManager.getAtoSeatStats());
  const [dossierStudent, setDossierStudent] = React.useState<any | null>(null);
  const [timeBreakdownStudent, setTimeBreakdownStudent] = React.useState<AtoStudentSummary | null>(null);
  const [selectedSubjectCode, setSelectedSubjectCode] = React.useState<SubjectCode | null>(null);
  const [showAllSubjects, setShowAllSubjects] = React.useState(false);
  const [pendingRequests, setPendingRequests] = React.useState<AdminNotification[]>([]);
  const [toastMessage, setToastMessage] = React.useState<string | null>(null);
  const [activityByUserId, setActivityByUserId] = React.useState<Record<string, UserActivitySummary>>({});
  const activityRef = React.useRef<Record<string, UserActivitySummary>>({});
  const [sectionsBySubject, setSectionsBySubject] = React.useState<Record<string, OverviewSectionMeta[]>>({});
  const [isRefreshingActivity, setIsRefreshingActivity] = React.useState(false);
  const canAddStudents = UserManager.canUserAddUsers(activeAto);

  const buildMappedStudents = React.useCallback(
    (ato: ReturnType<typeof UserManager.getActiveAtoUser>, actMap: Record<string, UserActivitySummary>): AtoStudentSummary[] => {
      const cadetUsers = UserManager.getStudentsForAto(ato);

      return cadetUsers.map((u) => {
        const expiry = u.access_expires_at ? new Date(u.access_expires_at).getTime() : 0;
        const diff = expiry - Date.now();
        const daysRemaining = diff <= 0 ? 0 : Math.ceil(diff / (1000 * 60 * 60 * 24));

        const serverAct = actMap[u.id];
        const serverTel = serverAct?.telemetrySummary;
        const serverTimeSecs = serverAct?.timeBreakdown?.totalSeconds || 0;

        const telScores = TelemetryManager.getSubjectScores(u.id);
        const telSessions = TelemetryManager.getTestSessions(u.id);
        const localAnswered = Object.values(telScores).reduce((acc, s) => acc + (s.totalAnswered || 0), 0);
        const localHasTests = telSessions.length > 0 || localAnswered > 0;
        const serverHasTests = Boolean(serverTel && (serverTel.totalSessions > 0 || serverTel.totalAnswered > 0));
        const localTimeSecs = TelemetryManager.getTotalActualStudySeconds(u.id);
        const totalStudySeconds = Math.max(serverTimeSecs, localTimeSecs);

        // Only genuine demo seed accounts retain initial mock scores if they have no real tests yet
        const isDemoSeed = UserManager.isDemoUser(u) && MOCK_ATO_STUDENTS.some((s) => s.id === u.id);
        const demoSummary = isDemoSeed ? MOCK_ATO_STUDENTS.find((s) => s.id === u.id) : undefined;

        let overallScore = 0;
        let completedMocks = 0;
        let totalStudyHours =
          totalStudySeconds > 0 ? parseFloat((totalStudySeconds / 3600).toFixed(2)) : 0;
        let subjectScoresMap: Record<string, number> = {
          POF_H: 0, ATG_H: 0, FPP_H: 0, ALW_H: 0, MET_H: 0, HP_H: 0, NAV_H: 0, COM_H: 0,
        };

        if (serverHasTests && (!localHasTests || (serverTel!.totalAnswered >= localAnswered && serverTel!.totalSessions >= telSessions.length))) {
          overallScore = serverTel!.overallScore;
          completedMocks = serverTel!.completedMocks;
          Object.entries(serverTel!.subjectScores || {}).forEach(([code, data]) => {
            subjectScoresMap[code] = data.score;
          });
        } else if (localHasTests) {
          overallScore = TelemetryManager.getOverallAverage(u.id);
          completedMocks = telSessions.filter((s) => s.mode === "MOCK").length;
          Object.entries(telScores).forEach(([code, data]) => {
            subjectScoresMap[code] = data.score;
          });
        } else if (isDemoSeed && demoSummary) {
          overallScore = demoSummary.overallScore;
          completedMocks = demoSummary.completedMocks;
          if (totalStudyHours <= 0) totalStudyHours = demoSummary.totalStudyHours;
          subjectScoresMap = demoSummary.subject_scores;
        }

        const hasStarted =
          Boolean(serverTel?.hasStarted) ||
          totalStudySeconds > 0 ||
          TelemetryManager.hasStudentStarted({
            id: u.id,
            overallScore,
            completedMocks,
            totalStudyHours,
            subject_scores: subjectScoresMap,
          });

        const computedReadiness: 'NOT_STARTED' | 'NOT_READY' | 'APPROACHING' | 'EXAM_READY' =
          !hasStarted
            ? "NOT_STARTED"
            : overallScore >= 75
            ? "EXAM_READY"
            : "APPROACHING";

        return {
          id: u.id,
          name: u.name,
          email: u.email,
          password: u.password || u.initialPassword,
          enrolledDate: u.createdAt ? u.createdAt.split("T")[0] : "2026-11-13",
          daysRemaining,
          overallScore,
          completedMocks,
          totalStudyHours,
          readiness_status: !hasStarted ? "NOT_STARTED" : (u.readiness_status || computedReadiness),
          subject_scores: subjectScoresMap,
          assignedSubjects: u.assignedSubjects && u.assignedSubjects.length > 0 ? u.assignedSubjects : [],
          status: u.status || "ACTIVE",
          statusReason: u.statusReason,
          flightSchool: u.flightSchool || u.ato_name,
          ato_id: u.ato_id,
        };
      });
    },
    []
  );

  const fetchCohortActivity = React.useCallback(
    async (userIds: string[]) => {
      const cleanIds = Array.from(new Set(userIds.filter(Boolean)));
      if (cleanIds.length === 0) return;
      try {
        const res = await fetch(
          `/api/admin/user-activity?userIds=${encodeURIComponent(cleanIds.join(","))}`,
          { cache: "no-store" }
        );
        if (res.ok) {
          const data = await res.json();
          if (data?.activityByUserId && typeof data.activityByUserId === "object") {
            activityRef.current = data.activityByUserId;
            setActivityByUserId(data.activityByUserId);
            const ato = UserManager.getActiveAtoUser();
            setStudents(buildMappedStudents(ato, data.activityByUserId));
          }
          if (data?.sectionsBySubject && typeof data.sectionsBySubject === "object") {
            setSectionsBySubject(data.sectionsBySubject);
          }
        }
      } catch {
        // non-fatal
      }
    },
    [buildMappedStudents]
  );

  const handleRefreshActivity = async () => {
    setIsRefreshingActivity(true);
    try {
      const ids = [
        ...students.map((s) => s.id),
        ...(seatStats.allAtoStaff || []).map((st) => st.id),
      ];
      await fetchCohortActivity(ids);
    } finally {
      setIsRefreshingActivity(false);
    }
  };

  const handleRequestAddUsersFromDashboard = () => {
    if (!activeAto?.id) return;
    const updated = UserManager.requestAddUsersPermission(activeAto.id);
    if (updated) {
      setActiveAto(updated);
      setToastMessage("Add-Users access request sent to your Super ATO for approval.");
      setTimeout(() => setToastMessage(null), 5000);
    }
  };

  React.useEffect(() => {
    const sync = () => {
      const ato = UserManager.getActiveAtoUser();
      setActiveAto(ato);
      const nextSeatStats = UserManager.getAtoSeatStats(ato);
      setSeatStats(nextSeatStats);
      setPendingRequests(AdminNotificationManager.getPendingExtensionRequests(ato?.flightSchool || ato?.ato_name));

      const mapped = buildMappedStudents(ato, activityRef.current);
      setStudents(mapped);
      const activityIds = [
        ...mapped.map((s) => s.id),
        ...(nextSeatStats.allAtoStaff || []).map((st) => st.id),
      ];
      fetchCohortActivity(activityIds);
    };

    sync();
    const interval = setInterval(() => {
      const ato = UserManager.getActiveAtoUser();
      const cadetUsers = UserManager.getStudentsForAto(ato);
      const stats = UserManager.getAtoSeatStats(ato);
      fetchCohortActivity([
        ...cadetUsers.map((u) => u.id),
        ...(stats.allAtoStaff || []).map((st) => st.id),
      ]);
    }, 45_000);

    window.addEventListener("rotorcraft_telemetry_updated", sync);
    window.addEventListener("rotorcraft_profile_updated", sync);
    window.addEventListener("rotorcraft_users_updated", sync);
    window.addEventListener("rotorcraft_admin_notifications_updated", sync);
    return () => {
      clearInterval(interval);
      window.removeEventListener("rotorcraft_telemetry_updated", sync);
      window.removeEventListener("rotorcraft_profile_updated", sync);
      window.removeEventListener("rotorcraft_users_updated", sync);
      window.removeEventListener("rotorcraft_admin_notifications_updated", sync);
    };
  }, [fetchCohortActivity]);

  const handleApproveExtension = (req: AdminNotification) => {
    const userIdentifier = req.userId || req.userEmail || req.userName;
    if (!userIdentifier) return;
    const days = req.requestedDays || 30;
    UserManager.extendAccess(userIdentifier, days);
    AdminNotificationManager.resolveExtensionRequest(req.id);
    AdminNotificationManager.resolvePassExpiredNotification(userIdentifier);
    setToastMessage(`Approved! Added +${days} days (${req.requestedPeriod || `${days}d`}) to ${req.userName || "Student"}'s pass.`);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const totalStudents = students.length;
  const avgCohortScore = totalStudents > 0
    ? (students.reduce((acc, s) => acc + s.overallScore, 0) / totalStudents).toFixed(1)
    : "0.0";
  const totalMocks = students.reduce((acc, s) => acc + s.completedMocks, 0);
  const clearedStudents = students.filter((s) => s.readiness_status === "EXAM_READY").length;
  const onlineStudentsCount = students.filter((s) => activityByUserId[s.id]?.isOnlineNow).length;
  const overviewsCompletedStudentsCount = students.filter(
    (s) => activityByUserId[s.id]?.overviewProgress?.isComplete
  ).length;

  const subjectDeficitAnalysis = React.useMemo(() => {
    if (students.length === 0) return [];
    return SUBJECTS.map((subj) => {
      const studentPerformances = students.map((s) => ({
        id: s.id,
        name: s.name,
        email: s.email,
        score: s.subject_scores[subj.code] ?? 0,
        isBelow: (s.subject_scores[subj.code] ?? 0) < 75,
        studentRef: s,
      }));
      const failingStudents = studentPerformances.filter((sp) => sp.isBelow);
      const totalScoreSum = studentPerformances.reduce((acc, sp) => acc + sp.score, 0);
      const avgScore = students.length > 0 ? parseFloat((totalScoreSum / students.length).toFixed(1)) : 0;
      return {
        code: subj.code,
        name: subj.name,
        shortName: subj.shortName,
        isComingSoon: Boolean(subj.isComingSoon),
        avgScore,
        failingStudents: subj.isComingSoon ? [] : failingStudents,
        failingCount: subj.isComingSoon ? 0 : failingStudents.length,
        totalStudents: students.length,
        isDeficit: !subj.isComingSoon && failingStudents.length > 0,
      };
    });
  }, [students]);

  const deficitSubjects = React.useMemo(() => {
    return subjectDeficitAnalysis.filter((s) => s.isDeficit);
  }, [subjectDeficitAnalysis]);

  const displayedSubjects = showAllSubjects ? subjectDeficitAnalysis : deficitSubjects;

  return (
    <div className="space-y-8 animate-fadeIn pb-12">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl border border-canvas-border p-6 sm:p-8 shadow-card flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-indigo-900 text-cyan-400">
              {activeAto.ato_id ? activeAto.ato_id.replace("_", " ") : "ATO"}
            </span>
            <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-100 text-cyan-900 uppercase">
              {seatStats.entitlements?.definition.name || "Student Cohort Pass"}
            </span>
            <span className="text-xs text-slate-500 font-semibold">Chief Flight Instructor Console</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-indigo-950 tracking-tight">
            {activeAto.flightSchool || activeAto.ato_name || "Pretoria Helicopter Training Academy"}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            SACAA PPL(H) Ground School Students Progress & Readiness Certification
          </p>
        </div>

        <div className="flex items-center gap-3">
          {canAddStudents ? (
            <Link
              href="/ato/students"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-cyan-400 font-bold text-xs transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Invite New Student</span>
            </Link>
          ) : activeAto.add_users_request_status === "PENDING" ? (
            <span className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 font-bold text-xs border border-amber-300 dark:border-amber-700 font-mono">
              <Clock className="w-3.5 h-3.5 text-amber-600 animate-pulse" />
              <span>Add-Users Request Pending</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={handleRequestAddUsersFromDashboard}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-cyan-300 font-bold text-xs transition-colors shadow-sm cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Request Add-Users Access</span>
            </button>
          )}

          <Link
            href="/ato/reports"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs transition-colors shadow-sm"
          >
            <FileCheck className="w-4 h-4" />
            <span>Export Clearance PDFs</span>
          </Link>
        </div>
      </div>

      {/* Super ATO: Pending "Can Add Users" Permission Requests Banner */}
      <AddUsersPermissionRequestsBanner actor={activeAto} />

      {/* Success Feedback Toast */}
      {toastMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-center gap-2 shadow-sm animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Pending Student Pass Extension Requests Banner (Flagged by Students) */}
      {pendingRequests.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-950/40 rounded-2xl border-2 border-amber-400 dark:border-amber-700 p-5 shadow-sm space-y-3 animate-fadeIn">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-amber-500 text-indigo-950 font-bold">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-amber-950 dark:text-amber-200">
                  {pendingRequests.length} Pending Student Pass Extension {pendingRequests.length === 1 ? "Request" : "Requests"}
                </h3>
                <p className="text-xs text-amber-800 dark:text-amber-300">
                  Student ground theory access requires Chief Flight Instructor approval.
                </p>
              </div>
            </div>
            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-amber-200 dark:bg-amber-900 text-amber-900 dark:text-amber-100">
              Action Required
            </span>
          </div>

          <div className="space-y-2">
            {pendingRequests.map((req) => (
              <div
                key={req.id}
                className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-slate-900 dark:text-white text-sm">
                      {req.userName}
                    </span>
                    <span className="font-mono text-[11px] text-slate-400">
                      ({req.userEmail})
                    </span>
                    <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                      Requested: {req.requestedPeriod || `+${req.requestedDays || 30} Days`}
                    </span>
                  </div>
                  {req.reason && (
                    <div className="text-slate-600 dark:text-slate-300 italic bg-amber-50/60 dark:bg-amber-950/20 p-2 rounded-lg border border-amber-100 dark:border-amber-900/40">
                      Student Reason: &ldquo;{req.reason}&rdquo;
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => handleApproveExtension(req)}
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Approve &amp; Extend ({req.requestedPeriod || `+${req.requestedDays || 30}d`})</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Overview Analytics (PRD 9.5) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-canvas-border shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-2">
            <span>Enrolled Students</span>
            <Users className="w-4 h-4 text-cyan-600" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <div className="font-mono text-3xl font-black text-indigo-950">{seatStats.studentSeatsUsed}</div>
            <span
              className={`inline-flex items-center gap-1.5 font-mono text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                onlineStudentsCount > 0
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-slate-100 text-slate-500 border-slate-200"
              }`}
              title="Students currently active on the platform"
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  onlineStudentsCount > 0 ? "bg-emerald-500 animate-pulse" : "bg-slate-400"
                }`}
              />
              {onlineStudentsCount} Online
            </span>
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {seatStats.studentSeatsUsed} of {seatStats.studentSeatsTotal} students • {seatStats.atoSeatsUsed} of {seatStats.unlimitedInstructors ? "Unlimited" : seatStats.atoSeatsTotal} ATOs • {overviewsCompletedStudentsCount}/{totalStudents} overviews done
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-canvas-border shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-2">
            <span>Cohort Average Pass Rate</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="font-mono text-3xl font-black text-emerald-600">{avgCohortScore}%</div>
          <div className="text-[11px] text-slate-400 mt-1 flex items-center justify-between">
            <span>CAA Benchmark: ≥ 75.0%</span>
            {deficitSubjects.length > 0 && (
              <span className="text-amber-600 font-bold">({deficitSubjects.length} &lt; 75%)</span>
            )}
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-canvas-border shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-2">
            <span>Timed Mocks Logged</span>
            <Award className="w-4 h-4 text-indigo-900" />
          </div>
          <div className="font-mono text-3xl font-black text-indigo-950">{totalMocks}</div>
          <div className="text-[11px] text-slate-400 mt-1">Full 8-subject simulations</div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-canvas-border shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-2">
            <span>Ready for CAA Exam</span>
            <CheckCircle2 className="w-4 h-4 text-cyan-500" />
          </div>
          <div className="font-mono text-3xl font-black text-cyan-600">{clearedStudents} / {totalStudents}</div>
          <div className="text-[11px] text-emerald-600 font-semibold mt-1">Eligible for CFI clearance</div>
        </div>
      </div>

      {/* Syllabus Deficit Focus Areas (< 75% Benchmark) */}
      {students.length > 0 && (
        <div className="bg-white rounded-2xl border border-canvas-border shadow-card overflow-hidden">
          <div className="p-6 border-b border-canvas-border flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/50">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-600 border border-amber-200 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-indigo-950">
                    Syllabus Deficit Focus Areas
                  </h2>
                  <span className={`font-mono text-xs font-bold px-2 py-0.5 rounded border ${
                    deficitSubjects.length > 0
                      ? "bg-amber-100 text-amber-800 border-amber-200"
                      : "bg-emerald-100 text-emerald-800 border-emerald-200"
                  }`}>
                    {deficitSubjects.length > 0 ? `${deficitSubjects.length} of 8 Subjects < 75%` : "All 8 Subjects ≥ 75%"}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  PPL(H) theoretical ground school subjects where students are currently scoring below the 75% SACAA exam benchmark.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-center">
              <button
                type="button"
                onClick={() => setShowAllSubjects(false)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  !showAllSubjects
                    ? "bg-indigo-900 text-cyan-400 shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                Deficits Only ({deficitSubjects.length})
              </button>
              <button
                type="button"
                onClick={() => setShowAllSubjects(true)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  showAllSubjects
                    ? "bg-indigo-900 text-cyan-400 shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                All 8 Subjects
              </button>
            </div>
          </div>

          {displayedSubjects.length === 0 ? (
            <div className="p-8 text-center bg-emerald-50/20">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
              <p className="font-bold text-sm text-emerald-950">Zero Deficit Areas Identified</p>
              <p className="text-xs text-emerald-700 mt-1 max-w-md mx-auto">
                All enrolled students are currently achieving or exceeding the mandatory 75% SACAA benchmark in all 8 PPL(H) subjects.
              </p>
            </div>
          ) : (
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {displayedSubjects.map((subj) => {
                if (subj.isComingSoon) {
                  return (
                    <div
                      key={subj.code}
                      className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 flex flex-col justify-between opacity-80"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-slate-200 text-slate-600 border border-slate-300">
                            {subj.code}
                          </span>
                          <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200 uppercase">
                            Coming Soon
                          </span>
                        </div>
                        <h3 className="font-bold text-slate-600 text-xs leading-snug line-clamp-1 mb-2.5" title={subj.name}>
                          {subj.shortName || subj.name}
                        </h3>
                        <p className="text-[11px] text-slate-400 leading-relaxed mb-3">
                          Approved study &amp; exam resources coming soon.
                        </p>
                      </div>
                      <div className="pt-2.5 border-t border-slate-200/70 flex items-center justify-between text-[11px]">
                        <span className="text-slate-400 font-medium">Awaiting resources</span>
                        <span className="font-mono text-[10px] font-bold text-amber-700 uppercase">
                          Coming Soon
                        </span>
                      </div>
                    </div>
                  );
                }
                return (
                <div
                  key={subj.code}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedSubjectCode(subj.code)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedSubjectCode(subj.code);
                    }
                  }}
                  className={`rounded-xl border p-4 flex flex-col justify-between transition-all cursor-pointer group hover:shadow-md hover:scale-[1.01] ${
                    subj.failingCount > 0
                      ? "bg-white border-amber-200/90 hover:border-amber-400 shadow-xs"
                      : "bg-emerald-50/20 border-emerald-200 hover:border-emerald-400 shadow-xs"
                  }`}
                  title={`Click to open full ${subj.name} diagnostic report`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                        {subj.code}
                      </span>
                      <span
                        className={`font-mono text-xs font-bold px-2 py-0.5 rounded border ${
                          subj.avgScore >= 75
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-amber-50 text-amber-700 border-amber-200"
                        }`}
                      >
                        {subj.avgScore.toFixed(1)}% Avg
                      </span>
                    </div>

                    <h3 className="font-bold text-slate-900 text-xs leading-snug line-clamp-1 mb-2.5 group-hover:text-indigo-900 transition-colors" title={subj.name}>
                      {subj.shortName || subj.name}
                    </h3>

                    {/* Progress Bar with 75% benchmark marker */}
                    <div className="space-y-1 mb-3">
                      <div className="relative w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            subj.avgScore >= 75 ? "bg-emerald-500" : "bg-amber-500"
                          }`}
                          style={{ width: `${Math.min(subj.avgScore, 100)}%` }}
                        />
                        <div
                          className="absolute top-0 bottom-0 w-0.5 bg-rose-500 z-10"
                          style={{ left: "75%" }}
                          title="SACAA 75% Pass Benchmark"
                        />
                      </div>
                      <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                        <span>0%</span>
                        <span className="text-rose-500 font-bold">75% Benchmark</span>
                        <span>100%</span>
                      </div>
                    </div>
                  </div>

                  {/* Clean Status & Click Indicator (Individual student names and scores removed from blocks) */}
                  <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px]">
                    {subj.failingCount > 0 ? (
                      <span className="flex items-center gap-1 font-semibold text-rose-700">
                        <AlertCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        <span>{subj.failingCount} of {subj.totalStudents} Students &lt; 75%</span>
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 font-semibold text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>All Students Cleared</span>
                      </span>
                    )}

                    <span className="text-[10px] font-bold text-cyan-700 group-hover:text-indigo-900 inline-flex items-center gap-0.5 transition-colors">
                      <span>Full Report</span>
                      <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Student Roster Data Table (PRD 9.5) */}
      <div className="bg-white rounded-2xl border border-canvas-border shadow-card overflow-hidden">
        <div className="p-6 border-b border-canvas-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-indigo-950">
                Active Student Cohort Roster & Sign-off Eligibility
              </h2>
              <span
                className={`inline-flex items-center gap-1.5 font-mono text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                  onlineStudentsCount > 0
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-slate-100 text-slate-500 border-slate-200"
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    onlineStudentsCount > 0 ? "bg-emerald-500 animate-pulse" : "bg-slate-400"
                  }`}
                />
                {onlineStudentsCount} Online Now
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Live online status, Study Overview completion, and automatic clearance certification (overall average ≥ 75%).
            </p>
          </div>
          <div className="flex items-center gap-3 self-start sm:self-center">
            <button
              type="button"
              onClick={handleRefreshActivity}
              disabled={isRefreshingActivity}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs transition-colors cursor-pointer disabled:opacity-60"
              title="Refresh live online status and Study Overview progress"
            >
              <RotateCcw className={`w-3.5 h-3.5 text-cyan-600 ${isRefreshingActivity ? "animate-spin" : ""}`} />
              <span>{isRefreshingActivity ? "Refreshing..." : "Refresh Activity"}</span>
            </button>
            <Link
              href="/ato/reports"
              className="text-xs font-bold text-cyan-600 hover:underline flex items-center gap-1"
            >
              Batch Clearance <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider text-[11px]">
                <th className="py-3.5 px-6">Student</th>
                <th className="py-3.5 px-4">Online &amp; Overviews</th>
                <th className="py-3.5 px-4">Pass Expiry</th>
                <th className="py-3.5 px-4 text-center">Mocks</th>
                <th className="py-3.5 px-4 text-center">Study Time</th>
                <th className="py-3.5 px-4 text-center">Overall Avg</th>
                <th className="py-3.5 px-4 text-center">Subjects &lt; 75%</th>
                <th className="py-3.5 px-4 text-center">CAA Status</th>
                <th className="py-3.5 px-6 text-right">Clearance Sign-off</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-500">
                    <Users className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                    <p className="font-semibold text-sm text-slate-700">No Students Currently Enrolled</p>
                    <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                      Students enrolled under {activeAto.flightSchool || activeAto.ato_name || "this ATO"} will appear here with real-time pass readiness, study hours, and exam clearance status.
                    </p>
                    {canAddStudents && (
                      <Link
                        href="/ato/students"
                        className="inline-flex items-center gap-1.5 mt-4 px-3.5 py-1.5 rounded-lg bg-indigo-900 hover:bg-indigo-800 text-cyan-400 font-bold text-xs transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Enroll First Student</span>
                      </Link>
                    )}
                  </td>
                </tr>
              ) : (
                students.map((student) => {
                const isCleared = student.overallScore >= 75;
                const hasStarted = student.readiness_status !== "NOT_STARTED" && TelemetryManager.hasStudentStarted(student);
                const deficitList = SUBJECTS.filter(
                  (subj) => (student.subject_scores[subj.code] ?? 0) < 75
                );
                const act = activityByUserId[student.id];
                const lastOnlineLabel = formatRelativeOnlineTime(act?.lastOnlineAt, act?.isOnlineNow, "Never");
                const ov = act?.overviewProgress;
                return (
                  <tr key={student.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-4 px-6">
                      <button
                        type="button"
                        onClick={() => setDossierStudent(student)}
                        className="font-bold text-slate-900 text-sm hover:text-cyan-600 transition-colors flex items-center gap-1.5 cursor-pointer text-left group"
                        title="Click student name to view 8-subject performance, Study Overview sections & test records"
                      >
                        <span className="group-hover:underline">{student.name}</span>
                        <ExternalLink className="w-3 h-3 text-slate-400 group-hover:text-cyan-500 opacity-60" />
                      </button>
                      <div className="text-[11px] text-slate-500 font-mono">{student.email}</div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="space-y-1.5 min-w-[155px]">
                        <div
                          className="flex items-center gap-1.5 text-[11px]"
                          title={
                            act?.lastOnlineAt
                              ? `Last online: ${new Date(act.lastOnlineAt).toLocaleString()}${act.lastDeviceLabel ? ` • ${act.lastDeviceLabel}` : ""}`
                              : "No recorded sign-in yet"
                          }
                        >
                          <span
                            className={`w-2 h-2 rounded-full flex-shrink-0 ${
                              act?.isOnlineNow
                                ? "bg-emerald-500 animate-pulse"
                                : act?.lastOnlineAt
                                ? "bg-cyan-500/70"
                                : "bg-slate-300"
                            }`}
                          />
                          <span
                            className={`font-mono font-bold ${
                              act?.isOnlineNow
                                ? "text-emerald-600"
                                : act?.lastOnlineAt
                                ? "text-slate-700"
                                : "text-slate-400"
                            }`}
                          >
                            {lastOnlineLabel}
                          </span>
                        </div>

                        {ov ? (
                          <button
                            type="button"
                            onClick={() => setDossierStudent(student)}
                            className="w-full text-left group cursor-pointer"
                            title="Click to inspect per-subject Study Overview sections in Student Dossier"
                          >
                            <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                              <span className="flex items-center gap-1 font-bold text-slate-600 group-hover:text-cyan-600">
                                <BookOpen className="w-3 h-3 text-cyan-600" />
                                <span>
                                  {ov.isComplete
                                    ? "Overviews Done ✓"
                                    : `Overviews ${ov.completedSubjects}/${ov.totalSubjects}`}
                                </span>
                              </span>
                              <span
                                className={`font-bold ${
                                  ov.isComplete
                                    ? "text-emerald-600"
                                    : ov.percentage > 0
                                    ? "text-cyan-600"
                                    : "text-slate-400"
                                }`}
                              >
                                {ov.percentage}%
                              </span>
                            </div>
                            <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden mt-1">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  ov.isComplete
                                    ? "bg-emerald-500"
                                    : ov.percentage > 0
                                    ? "bg-cyan-500"
                                    : "bg-slate-300"
                                }`}
                                style={{ width: `${ov.percentage}%` }}
                              />
                            </div>
                          </button>
                        ) : (
                          <div className="text-[10px] text-slate-400 font-mono">
                            Loading overviews...
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="py-4 px-4 font-mono text-slate-600">
                      {student.daysRemaining} days left
                    </td>
                    <td className="py-4 px-4 text-center font-mono font-bold text-slate-800">
                      {student.completedMocks}
                    </td>
                    <td className="py-4 px-4 text-center font-mono text-slate-600">
                      <button
                        type="button"
                        onClick={() => setTimeBreakdownStudent(student)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-cyan-50 border border-slate-200 hover:border-cyan-300 text-xs font-mono font-bold text-slate-700 hover:text-cyan-700 transition-colors cursor-pointer whitespace-nowrap"
                        title="Click to view detailed platform time breakdown (Overview, Practice, Mock, RAG)"
                      >
                        <Clock className="w-3 h-3 text-cyan-600 flex-shrink-0" />
                        <span>
                          {formatStudyDuration(
                            act?.timeBreakdown?.totalSeconds ||
                              Math.round((student.totalStudyHours || 0) * 3600)
                          )}
                        </span>
                      </button>
                    </td>
                    <td className="py-4 px-4 text-center">
                      <span className={`font-mono font-bold text-xs px-2.5 py-1 rounded border ${formatScoreBg(student.overallScore)}`}>
                        {student.overallScore.toFixed(1)}%
                      </span>
                    </td>
                    <td className="py-4 px-4 text-center">
                      {deficitList.length === 0 ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" /> All 8 ≥ 75%
                        </span>
                      ) : deficitList.length === 8 ? (
                        <button
                          type="button"
                          onClick={() => setDossierStudent(student)}
                          className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 px-2 py-0.5 rounded border border-rose-200 transition-colors cursor-pointer"
                          title="Click to view dossier with all 8 subject scores"
                        >
                          <AlertTriangle className="w-3 h-3 text-rose-500" /> All 8 Subjects (&lt;75%)
                        </button>
                      ) : (
                        <div className="flex flex-wrap items-center justify-center gap-1 max-w-[220px] mx-auto">
                          {deficitList.map((d) => {
                            const sc = student.subject_scores[d.code] ?? 0;
                            return (
                              <button
                                key={d.code}
                                type="button"
                                onClick={() => setDossierStudent(student)}
                                title={`${d.name}: ${sc}% (Click to view dossier)`}
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 transition-colors cursor-pointer"
                              >
                                <span>{d.code.replace("_H", "")}</span>
                                <span className="text-amber-600">{sc}%</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </td>
                    <td className="py-4 px-4 text-center">
                      {isCleared ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" /> EXAM READY
                        </span>
                      ) : !hasStarted ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 bg-slate-100 dark:bg-slate-800 dark:text-slate-300 px-2.5 py-0.5 rounded-full border border-slate-200 dark:border-slate-700">
                          <Clock className="w-3 h-3 text-slate-400" /> NOT STARTED
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                          <AlertCircle className="w-3 h-3" /> IN TRAINING
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-6 text-right">
                      {isCleared ? (
                        <Link
                          href={`/ato/reports?studentId=${student.id}`}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs transition-colors shadow-xs"
                        >
                          <FileCheck className="w-3.5 h-3.5" />
                          <span>Export PDF Sign-Off</span>
                        </Link>
                      ) : (
                        <span className="text-[11px] text-slate-400 italic">
                          Locked (&lt;75%)
                        </span>
                      )}
                    </td>
                  </tr>
                );
              }))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Student Performance Dossier Modal (8 Core PPL-H Subjects & Test Records) */}
      <StudentPerformanceDossierModal
        student={dossierStudent}
        isOpen={!!dossierStudent}
        onClose={() => setDossierStudent(null)}
        activityInfo={dossierStudent ? activityByUserId[dossierStudent.id] || null : null}
        sectionsBySubject={sectionsBySubject}
      />

      {/* Full Subject Performance & Diagnostic Report Modal */}
      <AtoSubjectReportModal
        subjectCode={selectedSubjectCode}
        isOpen={!!selectedSubjectCode}
        onClose={() => setSelectedSubjectCode(null)}
        students={students}
        flightSchoolName={activeAto.flightSchool || activeAto.ato_name}
        onOpenDossier={(st) => setDossierStudent(st)}
      />

      {/* Platform Time Breakdown Modal (Click on Study Time) */}
      <PlatformTimeBreakdownModal
        isOpen={!!timeBreakdownStudent}
        onClose={() => setTimeBreakdownStudent(null)}
        userName={timeBreakdownStudent?.name || "Student"}
        userEmail={timeBreakdownStudent?.email}
        userRole="STUDENT"
        activityInfo={timeBreakdownStudent ? activityByUserId[timeBreakdownStudent.id] || null : null}
      />
    </div>
  );
}
