"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { MOCK_ATO_STUDENTS } from "@/lib/data/mockStore";
import { ProfileManager } from "@/lib/profileManager";
import { UserManager } from "@/lib/userManager";
import { TelemetryManager } from "@/lib/telemetry";
import { AtoStudentSummary, UserProfile, SubjectCode } from "@/types";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { StudentPerformanceDossierModal } from "@/components/dossier/StudentPerformanceDossierModal";
import { PlatformTimeBreakdownModal } from "@/components/analytics/PlatformTimeBreakdownModal";
import { 
  Users, 
  UserPlus, 
  Mail, 
  Send, 
  CheckCircle2, 
  Clock, 
  Award, 
  FileCheck, 
  ChevronRight,
  Eye,
  EyeOff,
  Key,
  Sparkles,
  Copy,
  Check,
  X,
  ShieldCheck,
  ExternalLink,
  BookOpen,
  AlertTriangle,
  Edit3,
  Ban,
  UploadCloud,
  FileSpreadsheet,
  Download,
  Lock,
  RotateCcw,
  Building2,
  GraduationCap,
  Calendar,
  Bell
} from "lucide-react";
import { formatScoreBg, formatStudyDuration } from "@/lib/utils";
import { UserTemplateGuideModal } from "@/components/admin/UserTemplateGuideModal";
import { AddUsersPermissionRequestsBanner } from "@/components/ato/AddUsersPermissionRequestsBanner";
import { downloadUserImportTemplate, parseCSVToRows } from "@/lib/userTemplate";
import { formatExamDate, getSubjectScheduleInfo } from "@/lib/studyReminders";
import {
  OverviewSectionMeta,
  UserActivitySummary,
  formatRelativeOnlineTime,
} from "@/lib/userActivity";

const ALL_PPLH_SUBJECTS: { code: SubjectCode; name: string; shortName: string }[] = [
  { code: "POF_H", name: "Helicopter Principles of Flight", shortName: "Principles of Flight" },
  { code: "ALW_H", name: "Air Law", shortName: "Air Law" },
  { code: "COM_H", name: "Radio & Communication (Coming Soon)", shortName: "Radio & Comms (Coming Soon)" },
  { code: "ATG_H", name: "Helicopter Technical & General", shortName: "Technical & General" },
  { code: "HP_H", name: "Human Performance", shortName: "Human Performance" },
  { code: "MET_H", name: "Meteorology", shortName: "Meteorology" },
  { code: "FPP_H", name: "Flight Planning & Performance", shortName: "Flight Planning" },
  { code: "NAV_H", name: "Navigation", shortName: "Navigation" },
];

export default function AtoStudentsPage() {
  const [students, setStudents] = useState<AtoStudentSummary[]>([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [invitePassword, setInvitePassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [inviteSuccess, setInviteSuccess] = useState(false);
  const [dispatchedEmail, setDispatchedEmail] = useState<{
    studentName: string;
    studentEmail: string;
    password: string;
    enrolledDate: string;
    passType: string;
    atoName: string;
  } | null>(null);
  const [hasCopiedEmail, setHasCopiedEmail] = useState(false);
  const [hasCopiedCreds, setHasCopiedCreds] = useState(false);
  const [viewingPasswordStudentId, setViewingPasswordStudentId] = useState<string | null>(null);
  const [dossierStudent, setDossierStudent] = useState<AtoStudentSummary | UserProfile | any | null>(null);

  // Subject Management & Validation State
  const [inviteEmailError, setInviteEmailError] = useState<string | null>(null);
  const [inviteSubjectError, setInviteSubjectError] = useState<string | null>(null);
  const [inviteSubjects, setInviteSubjects] = useState<SubjectCode[]>(() => ALL_PPLH_SUBJECTS.map((s) => s.code));
  const [subjectModalStudent, setSubjectModalStudent] = useState<AtoStudentSummary | null>(null);
  const [editingStudentSubjects, setEditingStudentSubjects] = useState<SubjectCode[]>([]);
  const [subjectSuccessMsg, setSubjectSuccessMsg] = useState<string | null>(null);

  // Target SACAA Exam Dates Modal State (ATO editable for non-independent students)
  const [examDatesModalStudent, setExamDatesModalStudent] = useState<AtoStudentSummary | null>(null);
  const [editingStudentExamDates, setEditingStudentExamDates] = useState<Partial<Record<SubjectCode, string>>>({});
  const [examDatesSuccessMsg, setExamDatesSuccessMsg] = useState<string | null>(null);

  // User Import Template & Role Keys Guide Modal State
  const [isGuideModalOpen, setIsGuideModalOpen] = useState(false);

  // Check current logged in ATO instructor & permission (STRICT: must be explicitly true)
  const [activeAto, setActiveAto] = useState<UserProfile>(() => UserManager.getActiveAtoUser());
  const canAddUsers = UserManager.canUserAddUsers(activeAto);
  const isSuperAto = UserManager.isSuperAto(activeAto);
  const [inviteAtoCanAddUsers, setInviteAtoCanAddUsers] = useState(false);
  const [permissionRequestToast, setPermissionRequestToast] = useState<string | null>(null);

  // Seat Stats & Quota Management State
  const [seatStats, setSeatStats] = useState(() => UserManager.getAtoSeatStats(activeAto));
  const [activeRosterTab, setActiveRosterTab] = useState<"STUDENTS" | "ATO_STAFF">("STUDENTS");
  const [inviteRole, setInviteRole] = useState<"STUDENT" | "ATO_MANAGER">("STUDENT");

  // Seat Increase Request Modal States
  const [isSeatIncreaseModalOpen, setIsSeatIncreaseModalOpen] = useState(false);
  const [reqStudentSeats, setReqStudentSeats] = useState<number>(10);
  const [reqAtoSeats, setReqAtoSeats] = useState<number>(5);
  const [reqReason, setReqReason] = useState<string>("");
  const [isSubmittingSeatReq, setIsSubmittingSeatReq] = useState(false);

  // Student Seat Requests (Students who registered and asked to be added to school's seats)
  const [seatRequests, setSeatRequests] = useState<UserProfile[]>([]);

  // Affiliated Independent Students (Registered with school but pending access approval)
  const [affiliatedStudents, setAffiliatedStudents] = useState<UserProfile[]>([]);

  // Live Online Status & Study Overview Completion Tracking for ATO Cohort & Staff
  const [activityByUserId, setActivityByUserId] = useState<Record<string, UserActivitySummary>>({});
  const activityRef = React.useRef<Record<string, UserActivitySummary>>({});
  const [sectionsBySubject, setSectionsBySubject] = useState<Record<string, OverviewSectionMeta[]>>({});
  const [isRefreshingActivity, setIsRefreshingActivity] = useState(false);
  const [timeBreakdownStudent, setTimeBreakdownStudent] = useState<AtoStudentSummary | null>(null);

  const buildMappedRosterStudents = (
    currentAto: ReturnType<typeof UserManager.getActiveAtoUser>,
    actMap: Record<string, UserActivitySummary>
  ): AtoStudentSummary[] => {
    const cadetUsers = UserManager.getStudentsForAto(currentAto);

    return cadetUsers.map((u) => {
      const expiry = u.access_expires_at ? new Date(u.access_expires_at).getTime() : 0;
      const diff = expiry - Date.now();
      const daysRemaining = diff <= 0 ? 0 : Math.ceil(diff / (1000 * 60 * 60 * 24));

      const serverAct = actMap[u.id];
      const serverTel = serverAct?.telemetrySummary;
      const serverTimeSecs = serverAct?.timeBreakdown?.totalSeconds || 0;

      // Query real telemetry for this specific user (server authoritative + local fallback)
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
        POF_H: 0,
        ATG_H: 0,
        FPP_H: 0,
        ALW_H: 0,
        MET_H: 0,
        HP_H: 0,
        NAV_H: 0,
        COM_H: 0,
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
        assignedSubjects: u.assignedSubjects && u.assignedSubjects.length > 0 ? u.assignedSubjects : ALL_PPLH_SUBJECTS.map((s) => s.code),
        isGraduated: u.isGraduated,
        graduatedAt: u.graduatedAt,
        graduatedBy: u.graduatedBy,
        subjectExamDates: u.subjectExamDates || {},
        status: u.status || "ACTIVE",
        statusReason: u.statusReason,
        flightSchool: u.flightSchool || u.ato_name,
        ato_id: u.ato_id,
        isIndependentStudent: u.isIndependentStudent,
        ato_access_status: u.ato_access_status,
      };
    });
  };

  const fetchRosterActivity = async (userIds: string[]) => {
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
          const currentAto = UserManager.getActiveAtoUser();
          setStudents(buildMappedRosterStudents(currentAto, data.activityByUserId));
        }
        if (data?.sectionsBySubject && typeof data.sectionsBySubject === "object") {
          setSectionsBySubject(data.sectionsBySubject);
        }
      }
    } catch {
      // non-fatal
    }
  };

  const handleRefreshActivity = async () => {
    setIsRefreshingActivity(true);
    try {
      const ids = [
        ...students.map((s) => s.id),
        ...(seatStats.allAtoStaff || []).map((st) => st.id),
      ];
      await fetchRosterActivity(ids);
    } finally {
      setIsRefreshingActivity(false);
    }
  };

  const loadStudents = () => {
    const currentAto = UserManager.getActiveAtoUser();
    setActiveAto(currentAto);
    const nextSeatStats = UserManager.getAtoSeatStats(currentAto);
    setSeatStats(nextSeatStats);

    const mapped = buildMappedRosterStudents(currentAto, activityRef.current);

    setStudents(mapped);
    setSeatRequests(UserManager.getPendingSeatRequests(currentAto));
    setAffiliatedStudents(UserManager.getAffiliatedIndependentStudents(currentAto));
    fetchRosterActivity([
      ...mapped.map((s) => s.id),
      ...(nextSeatStats.allAtoStaff || []).map((st) => st.id),
    ]);
  };

  const handleGraduateAndReallocate = (student: AtoStudentSummary) => {
    if (!seatStats.entitlements?.features.instantSeatReallocation) {
      setPermissionRequestToast(
        "Instant Seat Reallocation for graduated students requires Flight School Pro or Academy Enterprise."
      );
      setTimeout(() => setPermissionRequestToast(null), 5000);
      return;
    }
    const res = UserManager.graduateStudentAndFreeSeat(student.id, activeAto);
    if (!res.success) {
      setPermissionRequestToast(res.error || "Unable to reallocate seat.");
      setTimeout(() => setPermissionRequestToast(null), 5000);
      return;
    }
    loadStudents();
    setPermissionRequestToast(
      `${student.name} marked as Graduated! 1 active student seat has been instantly freed and returned to your school pool.`
    );
    setTimeout(() => setPermissionRequestToast(null), 5000);
  };

  const handleAcceptSeat = (student: UserProfile) => {
    if (!UserManager.canUserAddUsers(activeAto)) {
      alert("Access Denied: Your account does not have 'Can add users' permission.");
      return;
    }
    const freshStats = UserManager.getAtoSeatStats(activeAto);
    if (freshStats.isStudentSeatLimitReached) {
      alert(
        `Student Seat Limit Reached (${freshStats.studentSeatsUsed} / ${freshStats.studentSeatsTotal}). You cannot accept or add more students until additional seats are approved by Admin.`
      );
      setIsSeatIncreaseModalOpen(true);
      return;
    }
    try {
      UserManager.acceptSeatRequest(student.id, activeAto);
      loadStudents();
    } catch (err: any) {
      alert(err?.message || "Cannot allocate seat: student seat limit reached.");
      setIsSeatIncreaseModalOpen(true);
    }
  };

  const handleRejectSeat = (student: UserProfile) => {
    if (!UserManager.canUserAddUsers(activeAto)) {
      alert("Access Denied: Your account does not have 'Can add users' permission.");
      return;
    }
    const reason = prompt(
      `Enter reason for rejecting seat request from ${student.name}:`,
      "Flight school student cohort seat capacity reached"
    );
    if (reason === null) return;
    UserManager.rejectSeatRequest(student.id, reason);
    loadStudents();
  };

  const handleRequestAddUsersAccess = () => {
    if (!activeAto?.id) return;
    const updated = UserManager.requestAddUsersPermission(activeAto.id);
    if (updated) {
      setActiveAto(updated);
      setPermissionRequestToast("Your request for 'Can add users' access has been sent to your Super ATO for approval.");
      setTimeout(() => setPermissionRequestToast(null), 5000);
    }
  };

  const handleSendAccessRequest = (student: UserProfile) => {
    UserManager.requestStudentSupervision(student.id, activeAto);
    loadStudents();
  };

  useEffect(() => {
    loadStudents();
    UserManager.fetchUsersFromServer().then(() => loadStudents());

    const interval = setInterval(() => {
      const currentAto = UserManager.getActiveAtoUser();
      const cadets = UserManager.getStudentsForAto(currentAto);
      const stats = UserManager.getAtoSeatStats(currentAto);
      fetchRosterActivity([
        ...cadets.map((u) => u.id),
        ...(stats.allAtoStaff || []).map((st) => st.id),
      ]);
    }, 45_000);

    const handleSync = () => {
      loadStudents();
      setActiveAto(UserManager.getActiveAtoUser());
    };
    window.addEventListener("rotorcraft_profile_updated", handleSync);
    window.addEventListener("rotorcraft_users_updated", handleSync);
    return () => {
      clearInterval(interval);
      window.removeEventListener("rotorcraft_profile_updated", handleSync);
      window.removeEventListener("rotorcraft_users_updated", handleSync);
    };
  }, []);

  const handleRevokeStudentAccess = (studentId: string, studentName: string) => {
    if (confirm(`Are you sure you want to revoke ground school access for student ${studentName}?`)) {
      UserManager.setUserStatus(studentId, "REVOKED", "Access revoked by flight school instructor (ATO 0184).");
      loadStudents();
    }
  };

  const handleReinstateStudentAccess = (studentId: string) => {
    UserManager.setUserStatus(studentId, "ACTIVE");
    loadStudents();
  };

  const generateSuggestedPassword = () => {
    const prefixes = ["Rotor", "Heli", "Flight", "Alpha", "Sierra", "Tango", "Zulu"];
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const num = Math.floor(100 + Math.random() * 900);
    const specialChars = ["!", "#", "@", "$", "*"];
    const special = specialChars[Math.floor(Math.random() * specialChars.length)];
    const pass = `${prefix}${special}${num}`;
    setInvitePassword(pass);
    setShowPassword(true);
  };

  const handleSubmitSeatIncrease = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqReason.trim()) {
      alert("Please provide an operational justification for the seat increase request.");
      return;
    }
    setIsSubmittingSeatReq(true);
    setTimeout(() => {
      UserManager.requestSeatIncrease(activeAto.id, reqStudentSeats, reqAtoSeats, reqReason);
      setIsSubmittingSeatReq(false);
      setIsSeatIncreaseModalOpen(false);
      loadStudents();
      alert(`Seat increase request (+${reqStudentSeats} Student Seats, +${reqAtoSeats} ATO Staff Seats) submitted to Rotorcraft Superadmin.`);
    }, 500);
  };

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    setInviteEmailError(null);
    setInviteSubjectError(null);

    if (!canAddUsers) {
      alert("Access Denied: Your ATO account has 'Cant add users' permission and cannot add students or staff.");
      return;
    }

    if (inviteRole === "STUDENT" && seatStats.isStudentSeatLimitReached) {
      alert(`Student Seat Limit Reached: Your flight school has utilized all ${seatStats.studentSeatsTotal} dedicated student seats. Please request a seat increase from Rotorcraft Superadmin.`);
      return;
    }

    if (inviteRole === "ATO_MANAGER" && seatStats.isAtoSeatLimitReached) {
      alert(`ATO Staff Seat Limit Reached: Your flight school has utilized all ${seatStats.atoSeatsTotal} allocated ATO staff seats (max 20 default). Please request an ATO seat increase from Rotorcraft Superadmin.`);
      return;
    }

    const cleanName = inviteName.trim();
    const cleanEmail = inviteEmail.trim().toLowerCase();
    const cleanPassword = invitePassword.trim();

    if (!cleanEmail || !cleanName || !cleanPassword) return;

    if (UserManager.isEmailTaken(cleanEmail)) {
      setInviteEmailError("A user with this email address already exists. Emails must be strictly unique.");
      return;
    }

    if (inviteRole === "STUDENT" && inviteSubjects.length === 0) {
      setInviteSubjectError("Please select at least one syllabus subject for this cadet.");
      return;
    }

    if (cleanPassword.length < 6) {
      alert("Password must be at least 6 characters.");
      return;
    }

    const enrolledDateStr = new Date().toISOString().split("T")[0];
    const resolvedAtoSchool = (activeAto.flightSchool || activeAto.ato_name || "").trim();

    // 1. Create user in UserManager so credentials work across system and admin console
    try {
      if (inviteRole === "ATO_MANAGER") {
        UserManager.createUser({
          name: cleanName,
          email: cleanEmail,
          password: cleanPassword,
          initialPassword: cleanPassword,
          role: "ATO_MANAGER",
          status: "ACTIVE",
          phone: "+27 82 000 0000",
          flightSchool: resolvedAtoSchool,
          ato_id: activeAto.ato_id,
          ato_name: resolvedAtoSchool,
          operatingAirfield: activeAto.operatingAirfield,
          primaryHelicopter: "Robinson R44 Raven II",
          access_expires_at: new Date(Date.now() + 365 * 86400000).toISOString(),
          access_until_revoked: true,
          active_pass_type: "ATO_BUNDLE",
          canAddUsers: inviteAtoCanAddUsers,
          canAccessLiveChat: false,
          canUseLiveSupportChat: true,
        }, activeAto);
        setInviteAtoCanAddUsers(false);

        loadStudents();

        // 2. Set dispatched email preview with credentials included
        setDispatchedEmail({
          studentName: cleanName,
          studentEmail: cleanEmail,
          password: cleanPassword,
          enrolledDate: enrolledDateStr,
          passType: "ATO Flight Instructor & Staff Console Access (Until Revoked)",
          atoName: resolvedAtoSchool || activeAto.name,
        });
      } else {
        UserManager.createUser({
          name: cleanName,
          email: cleanEmail,
          password: cleanPassword,
          initialPassword: cleanPassword,
          role: "STUDENT",
          status: "ACTIVE",
          phone: "+27 82 000 0000",
          splNumber: "SACAA-SPL-PENDING",
          flightSchool: resolvedAtoSchool,
          ato_id: activeAto.ato_id,
          ato_name: resolvedAtoSchool,
          primaryHelicopter: "Robinson R44 Raven II",
          access_expires_at: "2099-12-31T23:59:59Z",
          access_until_revoked: true,
          active_pass_type: "ATO_BUNDLE",
          isIndependentStudent: false,
          ato_access_status: "APPROVED",
          student_flight_hours: 0,
          readiness_status: "NOT_STARTED",
          assignedSubjects: inviteSubjects,
          canAccessLiveChat: false,
          canUseLiveSupportChat: true,
        }, activeAto);

        loadStudents();

        // 2. Set dispatched email preview with credentials included
        setDispatchedEmail({
          studentName: cleanName,
          studentEmail: cleanEmail,
          password: cleanPassword,
          enrolledDate: enrolledDateStr,
          passType: "SACAA PPL(H) Ground School Pass (180-Day Active Seat)",
          atoName: resolvedAtoSchool || activeAto.name,
        });
      }
    } catch (err: any) {
      alert(err?.message || "Could not create user. Please check your school's available seats.");
      return;
    }

    setInviteEmail("");
    setInviteName("");
    setInvitePassword("");
    setInviteSuccess(true);
    setInviteSubjects(ALL_PPLH_SUBJECTS.map((s) => s.code));
    setTimeout(() => setInviteSuccess(false), 5000);
  };

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!canAddUsers) {
      alert("Access Denied: Your ATO account has 'Cant add users' permission and cannot upload or add students.");
      e.target.value = "";
      return;
    }

    const freshSeatStats = UserManager.getAtoSeatStats(activeAto);
    if (freshSeatStats.isStudentSeatLimitReached) {
      alert(
        `Student Seat Limit Reached (${freshSeatStats.studentSeatsUsed} / ${freshSeatStats.studentSeatsTotal}). You are blocked from uploading or adding more students until additional seats are approved by Admin.`
      );
      e.target.value = "";
      setIsSeatIncreaseModalOpen(true);
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        if (!text) return;

        // Use RFC-4180 parser and filter out '#' comment lines
        const rawRows: string[][] = parseCSVToRows(text);
        const nonCommentRows: string[][] = rawRows.filter((r: string[]) => r.length > 0 && !r[0]?.startsWith("#"));

        if (nonCommentRows.length <= 1) {
          alert("CSV is empty or only contains headers/comments.");
          return;
        }

        // Dynamically detect header row and column mapping
        let headerRowIndex = -1;
        const colMap: Record<string, number> = {};

        for (let i = 0; i < nonCommentRows.length; i++) {
          const rowLower = nonCommentRows[i].map((c: string) => c.toLowerCase());
          if (rowLower.some((c: string) => c.includes("email") || c.includes("name"))) {
            headerRowIndex = i;
            rowLower.forEach((col: string, idx: number) => {
              if (col.includes("name") && !col.includes("school") && !col.includes("ato")) colMap["name"] = idx;
              else if (col.includes("email")) colMap["email"] = idx;
              else if (col.includes("password")) colMap["password"] = idx;
              else if (col.includes("phone")) colMap["phone"] = idx;
              else if (col.includes("spl")) colMap["splNumber"] = idx;
              else if (col.includes("heli") || col.includes("aircraft")) colMap["helicopter"] = idx;
              else if (col.includes("subject")) colMap["assignedSubjects"] = idx;
            });
            break;
          }
        }

        const dataStartIndex = headerRowIndex !== -1 ? headerRowIndex + 1 : 0;
        let createdCount = 0;
        let errorCount = 0;

        for (let i = dataStartIndex; i < nonCommentRows.length; i++) {
          const row = nonCommentRows[i];
          if (row.length < 2) continue;

          let cadetName = "";
          let cadetEmail = "";
          let cadetPassword = "Rotorcraft2026!";
          let cadetPhone = "+27 82 000 0000";
          let cadetSpl = "SACAA-SPL-PENDING";
          let cadetHeli = "Robinson R44 Raven II";
          let cadetSubjects: SubjectCode[] = ALL_PPLH_SUBJECTS.map((s) => s.code);

          if (headerRowIndex !== -1 && Object.keys(colMap).length >= 2) {
            cadetName = colMap["name"] !== undefined ? row[colMap["name"]] : row[0];
            cadetEmail = colMap["email"] !== undefined ? row[colMap["email"]] : row[1];
            cadetPassword = colMap["password"] !== undefined ? (row[colMap["password"]] || "Rotorcraft2026!") : (row[2] || "Rotorcraft2026!");
            cadetPhone = colMap["phone"] !== undefined ? (row[colMap["phone"]] || "+27 82 000 0000") : (row[3] || "+27 82 000 0000");
            cadetSpl = colMap["splNumber"] !== undefined ? (row[colMap["splNumber"]] || "SACAA-SPL-PENDING") : (row[4] || "SACAA-SPL-PENDING");
            cadetHeli = colMap["helicopter"] !== undefined ? (row[colMap["helicopter"]] || "Robinson R44 Raven II") : (row[5] || "Robinson R44 Raven II");

            if (colMap["assignedSubjects"] !== undefined && row[colMap["assignedSubjects"]]) {
              const subStr = row[colMap["assignedSubjects"]].trim();
              if (subStr.toUpperCase() !== "ALL") {
                const subCodes = subStr.split(/[;:]/).map((s: string) => s.trim().toUpperCase() as SubjectCode).filter((s: SubjectCode) => ALL_PPLH_SUBJECTS.some((sub) => sub.code === s));
                if (subCodes.length > 0) {
                  cadetSubjects = subCodes;
                }
              }
            }
          } else {
            // Positional fallback for standard student row: Name, Email, Password, Phone, SPL Number, Helicopter
            cadetName = row[0];
            cadetEmail = row[1];
            cadetPassword = row[2] || "Rotorcraft2026!";
            cadetPhone = row[3] || "+27 82 000 0000";
            cadetSpl = row[4] || "SACAA-SPL-PENDING";
            cadetHeli = row[5] || "Robinson R44 Raven II";
          }

          if (!cadetEmail || !cadetName || !cadetEmail.includes("@")) {
            errorCount++;
            continue;
          }

          if (UserManager.isEmailTaken(cadetEmail)) {
            errorCount++;
            continue;
          }

          const csvSchool = (activeAto.flightSchool || activeAto.ato_name || "").trim();
          try {
            UserManager.createUser({
              name: cadetName,
              email: cadetEmail,
              password: cadetPassword,
              initialPassword: cadetPassword,
              role: "STUDENT",
              status: "ACTIVE",
              phone: cadetPhone,
              splNumber: cadetSpl,
              flightSchool: csvSchool,
              ato_id: activeAto.ato_id,
              ato_name: csvSchool,
              primaryHelicopter: cadetHeli,
              access_expires_at: "2099-12-31T23:59:59Z",
              access_until_revoked: true,
              active_pass_type: "ATO_BUNDLE",
              isIndependentStudent: false,
              ato_access_status: "APPROVED",
              student_flight_hours: 0,
              readiness_status: "NOT_STARTED",
              assignedSubjects: cadetSubjects,
              canAccessLiveChat: false,
              canUseLiveSupportChat: true,
            }, activeAto);

            createdCount++;
          } catch (rowErr: any) {
            errorCount++;
            if (String(rowErr?.message || "").toLowerCase().includes("seat limit")) {
              alert(`CSV Upload stopped early: ${rowErr.message}`);
              break;
            }
          }
        }

        loadStudents();
        alert(`CSV Upload Processed:\n• ${createdCount} new students provisioned with all stats set to 0 and full access to assigned subjects.\n• ${errorCount > 0 ? `${errorCount} entries skipped (invalid or already registered).` : "All entries imported successfully."}`);
      } catch (err: any) {
        alert("Failed to process CSV file: " + (err.message || "Unknown error"));
      } finally {
        e.target.value = "";
      }
    };
    reader.readAsText(file);
  };

  const handleOpenSubjectModal = (student: AtoStudentSummary) => {
    setSubjectModalStudent(student);
    const existingUser = UserManager.getUserById(student.id);
    const subjects = existingUser?.assignedSubjects || student.assignedSubjects || ALL_PPLH_SUBJECTS.map((s) => s.code);
    setEditingStudentSubjects(subjects);
    setSubjectSuccessMsg(null);
  };

  const handleSaveStudentSubjects = () => {
    if (!subjectModalStudent) return;
    if (editingStudentSubjects.length === 0) {
      alert("Please select at least one syllabus subject for this cadet.");
      return;
    }

    // Update UserManager
    UserManager.updateUser(subjectModalStudent.id, {
      assignedSubjects: editingStudentSubjects,
    });

    // Update local state
    setStudents((prev) =>
      prev.map((s) =>
        s.id === subjectModalStudent.id
          ? { ...s, assignedSubjects: editingStudentSubjects }
          : s
      )
    );

    setSubjectSuccessMsg(`Subjects successfully updated for ${subjectModalStudent.name}`);
    setTimeout(() => {
      setSubjectModalStudent(null);
      setSubjectSuccessMsg(null);
    }, 1200);
  };

  const handleOpenExamDatesModal = (student: AtoStudentSummary) => {
    setExamDatesModalStudent(student);
    const existingUser = UserManager.getUserById(student.id);
    setEditingStudentExamDates({ ...(existingUser?.subjectExamDates || student.subjectExamDates || {}) });
    setExamDatesSuccessMsg(null);
  };

  const handleSaveStudentExamDates = () => {
    if (!examDatesModalStudent) return;
    // Independent students manage their own target SACAA exam dates
    if (examDatesModalStudent.isIndependentStudent) {
      return;
    }

    const cleanedDates: Partial<Record<SubjectCode, string>> = {};
    Object.entries(editingStudentExamDates).forEach(([code, dateVal]) => {
      if (dateVal && dateVal.trim()) {
        cleanedDates[code as SubjectCode] = dateVal.trim();
      }
    });

    UserManager.updateUser(examDatesModalStudent.id, {
      subjectExamDates: cleanedDates,
    });

    setStudents((prev) =>
      prev.map((s) =>
        s.id === examDatesModalStudent.id
          ? { ...s, subjectExamDates: cleanedDates }
          : s
      )
    );

    setExamDatesSuccessMsg(`Target SACAA exam dates saved for ${examDatesModalStudent.name}. Daily 14-day study reminders are now active.`);
    setTimeout(() => {
      setExamDatesModalStudent(null);
      setExamDatesSuccessMsg(null);
    }, 1400);
  };

  const handleCopyCredentials = () => {
    if (!dispatchedEmail) return;
    const text = `Username / Email: ${dispatchedEmail.studentEmail}\nPassword: ${dispatchedEmail.password}\nPortal URL: https://rotorcraftacademy.co.za/login`;
    navigator.clipboard.writeText(text);
    setHasCopiedCreds(true);
    setTimeout(() => setHasCopiedCreds(false), 3000);
  };

  const handleCopyEmailText = () => {
    if (!dispatchedEmail) return;
    const emailContent = `Subject: Official Welcome & Portal Login Credentials — SACAA PPL(H) Ground School
From: Pretoria Helicopter Training Academy <cfi@pretoriahelicopters.co.za>
To: ${dispatchedEmail.studentName} <${dispatchedEmail.studentEmail}>

Dear ${dispatchedEmail.studentName},

Welcome to Pretoria Helicopter Training Academy's SACAA PPL(H) Ground School portal. Your flight school has provisioned your active ground theory seat under a 180-Day Access Pass.

Your Portal Login Credentials:
------------------------------------------
Portal URL: https://rotorcraftacademy.co.za/login
Username / Email: ${dispatchedEmail.studentEmail}
Temporary Password: ${dispatchedEmail.password}
Access Validity: 180 Days Active SACAA Ground Theory Pass
------------------------------------------

Please log in, review your 8 SACAA subject readiness meters, and begin your practice tests and timed mock exams.

Safe flying,
Pretoria Helicopter Training Academy (ATO 0184)`;
    navigator.clipboard.writeText(emailContent);
    setHasCopiedEmail(true);
    setTimeout(() => setHasCopiedEmail(false), 3000);
  };

  return (
    <div className="space-y-8 animate-fadeIn pb-12">
      {/* Top Banner */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-6 shadow-card flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="font-mono text-xs font-bold text-cyan-600 uppercase tracking-wider block mb-1">
            Flight School Cohort
          </span>
          <h1 className="text-2xl font-black text-indigo-950 dark:text-white tracking-tight">
            Student Roster &amp; License Seat Allocation
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage your enrolled students, monitor study validity windows, and issue bulk access passes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 text-xs flex items-center gap-4 font-mono">
            <div>
              <span className="text-slate-400 block text-[10px] uppercase">Student Seats</span>
              <span className="font-bold text-indigo-950 dark:text-white text-base">
                {seatStats.studentSeatsUsed} / {seatStats.studentSeatsTotal}
              </span>
            </div>
            <div className="h-8 w-[1px] bg-slate-200 dark:bg-slate-700"></div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase">ATO Staff (Max 20)</span>
              <span className="font-bold text-cyan-600 dark:text-cyan-400 text-base">
                {seatStats.atoSeatsUsed} / {seatStats.atoSeatsTotal}
              </span>
            </div>
          </div>

          {canAddUsers && (
            <button
              type="button"
              onClick={() => setIsSeatIncreaseModalOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-850 text-cyan-300 text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
              title="Request additional student or ATO staff seats from Rotorcraft Superadmin"
            >
              <Users className="w-3.5 h-3.5" />
              <span>Request Seats</span>
            </button>
          )}
        </div>
      </div>

      {/* Super ATO: Pending "Can Add Users" Permission Requests Banner */}
      <AddUsersPermissionRequestsBanner actor={activeAto} onResolved={loadStudents} />

      {/* Confirmation Toast for Add-Users Access Request */}
      {permissionRequestToast && (
        <div className="p-3.5 rounded-xl bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-300 dark:border-cyan-700 text-cyan-950 dark:text-cyan-100 text-xs font-bold flex items-center justify-between gap-2 animate-fadeIn">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-cyan-600 dark:text-cyan-400 flex-shrink-0" />
            <span>{permissionRequestToast}</span>
          </div>
          <button
            type="button"
            onClick={() => setPermissionRequestToast(null)}
            className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Pending Seat Quota Increase Banner */}
      {activeAto.seat_increase_status === "PENDING" && (
        <div className="p-4 rounded-xl bg-amber-500/10 border-2 border-amber-500/40 text-amber-900 dark:text-amber-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fadeIn">
          <div className="flex items-center gap-2.5">
            <Clock className="w-5 h-5 text-amber-500 flex-shrink-0" />
            <div>
              <span className="font-bold text-sm">Seat Quota Increase Request Pending Superadmin Authorization</span>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                Requested: <strong>+{activeAto.seat_increase_student_seats || 0} Student Seats</strong> and <strong>+{activeAto.seat_increase_ato_seats || 0} ATO Staff Seats</strong>. Under review by Rotorcraft Superadmin.
              </p>
            </div>
          </div>
          <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/40 uppercase whitespace-nowrap self-start sm:self-auto">
            Pending Superadmin Review
          </span>
        </div>
      )}

      {/* Active ATO Instructor Persona & Access Level Indicator */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-canvas-border dark:border-slate-800 shadow-sm">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm ${
            canAddUsers
              ? "bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800"
              : "bg-red-100 dark:bg-red-950/80 text-red-800 dark:text-red-300 border border-red-300 dark:border-red-800"
          }`}>
            {activeAto.avatarInitials || "AT"}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-sm text-slate-900 dark:text-white">{activeAto.name}</span>
              <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                canAddUsers
                  ? "bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800"
                  : "bg-rose-100 dark:bg-rose-950/80 text-rose-800 dark:text-rose-300 border-rose-300 dark:border-rose-800"
              }`}>
                {canAddUsers ? "Can add users (Authorized)" : "Cant add users (Restricted)"}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
              {canAddUsers 
                ? "Authorized: Can add and provision new PPL(H) students"
                : "Restricted: Cannot add students (enrollment form locked)"}
            </p>
          </div>
        </div>

      </div>

      {/* Invite Student / ATO Staff Box OR Inaccessible Locked Card */}
      {canAddUsers ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-6 shadow-card space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-indigo-950 dark:text-white flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                <span>
                  {inviteRole === "ATO_MANAGER"
                    ? "Assign ATO Staff / Flight Instructor Console Credentials"
                    : "Assign Flight School Seat & Provision Student Credentials"}
                </span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {inviteRole === "ATO_MANAGER"
                  ? "Flight instructors and ATO managers can supervise student progress and sign off reports (up to 20 seats)."
                  : "Provision a dedicated student ground school pass under your flight school's allocation."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-mono text-cyan-700 dark:text-cyan-400 font-semibold hidden md:inline">
                {inviteRole === "ATO_MANAGER" ? "ATO Staff Profile • Email Automated" : "180-Day Access Pass • Email Automated"}
              </span>
              <button
                type="button"
                onClick={() => setIsGuideModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-cyan-300 dark:border-cyan-800 bg-cyan-50 dark:bg-cyan-950/60 hover:bg-cyan-100 dark:hover:bg-cyan-900/60 text-cyan-800 dark:text-cyan-300 text-xs font-bold cursor-pointer transition-colors shadow-2xs"
                title="View User Keys (Role) and Template Column Documentation"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                <span>Template Guide</span>
              </button>
              <button
                type="button"
                onClick={downloadUserImportTemplate}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-850 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer transition-colors shadow-2xs"
                title="Download rotorcraft_user_import_template.csv"
              >
                <Download className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
                <span>Download Template</span>
              </button>
              <label
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors shadow-2xs ${
                  seatStats.isStudentSeatLimitReached
                    ? "border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 cursor-not-allowed opacity-75"
                    : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-850 hover:bg-cyan-50 dark:hover:bg-cyan-950/40 text-slate-700 dark:text-slate-200 cursor-pointer"
                }`}
                title={
                  seatStats.isStudentSeatLimitReached
                    ? "Student seat limit reached — request additional seats from Admin"
                    : "Bulk upload students from CSV"
                }
              >
                <UploadCloud className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                <span>
                  {seatStats.isStudentSeatLimitReached
                    ? "CSV Blocked (Seats Full)"
                    : "Upload Students (CSV)"}
                </span>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  disabled={seatStats.isStudentSeatLimitReached}
                  className="hidden"
                  onChange={handleCsvUpload}
                />
              </label>
            </div>
          </div>

          {/* Role Selector Pill Toggle */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 px-1">
              Select Profile Role to Provision:
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setInviteRole("STUDENT")}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  inviteRole === "STUDENT"
                    ? "bg-indigo-900 text-cyan-300 shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Student ({seatStats.studentSeatsUsed} / {seatStats.studentSeatsTotal})</span>
              </button>
              <button
                type="button"
                onClick={() => setInviteRole("ATO_MANAGER")}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  inviteRole === "ATO_MANAGER"
                    ? "bg-indigo-900 text-cyan-300 shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Other ATO Staff / Instructor ({seatStats.atoSeatsUsed} / {seatStats.atoSeatsTotal})</span>
              </button>
            </div>
          </div>

          {((inviteRole === "STUDENT" && seatStats.isStudentSeatLimitReached) ||
            (inviteRole === "ATO_MANAGER" && seatStats.isAtoSeatLimitReached)) && (
            <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/50 border-2 border-rose-300 dark:border-rose-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fadeIn">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-xl bg-rose-500/20 text-rose-600 dark:text-rose-400 flex-shrink-0">
                  <Ban className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-black text-rose-900 dark:text-rose-200 uppercase tracking-wider">
                    {inviteRole === "STUDENT"
                      ? `Student Seat Limit Reached (${seatStats.studentSeatsUsed} / ${seatStats.studentSeatsTotal})`
                      : `ATO Staff Seat Limit Reached (${seatStats.atoSeatsUsed} / ${seatStats.atoSeatsTotal})`}
                  </h4>
                  <p className="text-xs text-rose-800 dark:text-rose-300 mt-0.5">
                    Your flight school has used all allocated{" "}
                    {inviteRole === "STUDENT" ? "student" : "ATO staff"} seats. Adding new{" "}
                    {inviteRole === "STUDENT" ? "students" : "ATO staff"} is blocked until additional seats are approved by Rotorcraft Admin.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsSeatIncreaseModalOpen(true)}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs flex-shrink-0 transition-colors cursor-pointer shadow-sm"
              >
                Request More Seats from Admin
              </button>
            </div>
          )}

          {inviteSuccess && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2 font-semibold animate-fadeIn">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
              <span>
                {inviteRole === "ATO_MANAGER" ? "ATO Staff member" : "Student seat"} created and active! Onboarding email with credentials dispatched successfully.
              </span>
            </div>
          )}

          {inviteEmailError && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 text-xs flex items-center gap-2 font-semibold animate-fadeIn">
              <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 flex-shrink-0" />
              <span>{inviteEmailError}</span>
            </div>
          )}

          <form
            onSubmit={handleInvite}
            className={`space-y-4 ${
              (inviteRole === "STUDENT" && seatStats.isStudentSeatLimitReached) ||
              (inviteRole === "ATO_MANAGER" && seatStats.isAtoSeatLimitReached)
                ? "opacity-50 pointer-events-none select-none"
                : ""
            }`}
          >
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block mb-1">
                  {inviteRole === "ATO_MANAGER" ? "Instructor / Staff Full Name" : "Student Full Name"} <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  placeholder={inviteRole === "ATO_MANAGER" ? "e.g. Capt. Liam Botha" : "e.g. Johan Botha"}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block mb-1">
                  {inviteRole === "ATO_MANAGER" ? "Instructor Aviation Email" : "Student Email Address"} <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => {
                    setInviteEmailError(null);
                    setInviteEmail(e.target.value);
                  }}
                  placeholder={inviteRole === "ATO_MANAGER" ? "instructor@flyheli.co.za" : "student@aviation.co.za"}
                  className={`w-full px-3.5 py-2.5 rounded-xl border ${
                    inviteEmailError
                      ? "border-red-500 ring-1 ring-red-500 bg-red-50/20"
                      : "border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  } text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500`}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                    User Password <span className="text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={generateSuggestedPassword}
                    className="text-[10px] text-cyan-600 dark:text-cyan-400 font-bold hover:underline flex items-center gap-1"
                    title="Generate a secure temporary password"
                  >
                    <Sparkles className="w-3 h-3 text-cyan-500" />
                    <span>Generate</span>
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={invitePassword}
                    onChange={(e) => setInvitePassword(e.target.value)}
                    placeholder="Enter or generate password..."
                    className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-mono bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    title={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Subject Assignment Checkbox Grid for Student ONLY */}
            {inviteRole === "STUDENT" ? (
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                      <span>Assigned Syllabus Subjects <span className="text-rose-500">*</span></span>
                    </label>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Select which PPL(H) theoretical subjects apply to this student (ATO curriculum governance).
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setInviteSubjects(ALL_PPLH_SUBJECTS.map((s) => s.code))}
                      className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 text-slate-700 dark:text-slate-200 text-[10px] font-bold cursor-pointer transition-colors"
                    >
                      Select All (8)
                    </button>
                    <button
                      type="button"
                      onClick={() => setInviteSubjects([])}
                      className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 text-slate-700 dark:text-slate-200 text-[10px] font-bold cursor-pointer transition-colors"
                    >
                      Clear All
                    </button>
                  </div>
                </div>

                {inviteSubjectError && (
                  <div className="p-2 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 text-[11px] font-semibold flex items-center gap-1.5 animate-fadeIn">
                    <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>{inviteSubjectError}</span>
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                  {ALL_PPLH_SUBJECTS.map((sub) => {
                    const isChecked = inviteSubjects.includes(sub.code);
                    return (
                      <label
                        key={sub.code}
                        className={`p-2 rounded-xl border text-xs flex items-center gap-2 transition-all cursor-pointer ${
                          isChecked
                            ? "border-cyan-500/60 bg-cyan-50/50 dark:bg-cyan-950/30 text-slate-900 dark:text-slate-100 font-semibold"
                            : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-400 opacity-60"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            setInviteSubjectError(null);
                            const next = e.target.checked
                              ? [...inviteSubjects, sub.code]
                              : inviteSubjects.filter((c) => c !== sub.code);
                            setInviteSubjects(next);
                          }}
                          className="w-3.5 h-3.5 rounded text-cyan-600 focus:ring-cyan-500 border-slate-300"
                        />
                        <span className="truncate text-[11px]">{sub.shortName}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="p-3.5 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900 text-xs text-indigo-950 dark:text-indigo-200 flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-cyan-600 flex-shrink-0 mt-0.5" />
                  <p className="text-[11px] leading-relaxed">
                    <strong>ATO Staff Authorization:</strong> This account receives Flight Instructor &amp; Flight School supervisor privileges to review student test metrics, audit study progress, and sign off SACAA clearance reports. (Consumes 1 of your 20 ATO seats).
                  </p>
                </div>
                <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 cursor-pointer text-xs">
                  <input
                    type="checkbox"
                    checked={inviteAtoCanAddUsers}
                    onChange={(e) => setInviteAtoCanAddUsers(e.target.checked)}
                    className="w-4 h-4 rounded text-cyan-600 focus:ring-cyan-500 border-slate-300"
                  />
                  <div>
                    <span className="font-bold text-slate-800 dark:text-slate-100 block">
                      Allow this ATO staff member to add users (&ldquo;Can add users&rdquo;)
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Leave unchecked for read-only instructor supervision. They can request access from a Super ATO later.
                    </span>
                  </div>
                </label>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <Mail className="w-4 h-4 text-cyan-600 dark:text-cyan-400 flex-shrink-0" />
                <span>
                  The created password will be <strong>included in the automated onboarding email</strong> dispatched to the recipient.
                </span>
              </div>

              <button
                type="submit"
                disabled={
                  (inviteRole === "STUDENT" && seatStats.isStudentSeatLimitReached) ||
                  (inviteRole === "ATO_MANAGER" && seatStats.isAtoSeatLimitReached)
                }
                className="px-6 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-cyan-400 font-bold text-xs flex items-center justify-center gap-2 transition-colors shadow-sm self-start sm:self-auto cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>
                  {(inviteRole === "STUDENT" && seatStats.isStudentSeatLimitReached) ||
                  (inviteRole === "ATO_MANAGER" && seatStats.isAtoSeatLimitReached)
                    ? "Seat Limit Reached — Blocked"
                    : inviteRole === "ATO_MANAGER"
                    ? "Enroll ATO Staff & Send Credentials"
                    : "Enroll Student & Send Credentials"}
                </span>
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="bg-slate-50 dark:bg-slate-900/80 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-fadeIn shadow-xs">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-rose-100 dark:bg-rose-950/80 text-rose-600 dark:text-rose-400 flex items-center justify-center flex-shrink-0 border border-rose-200 dark:border-rose-800">
              <Lock className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  Adding Users Requires Super ATO Authorization
                </h3>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-rose-100 dark:bg-rose-900/70 text-rose-800 dark:text-rose-200">
                  CANT ADD USERS
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                Your account (<strong>{activeAto.name}</strong>) does not have permission to add or enroll users. Request access below and your flight school&apos;s Super ATO can approve it immediately.
              </p>
              {activeAto.add_users_request_status === "DENIED" && (
                <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                  Previous request was declined{activeAto.add_users_denied_by ? ` by ${activeAto.add_users_denied_by}` : ""}. You may submit a new request if needed.
                </p>
              )}
            </div>
          </div>

          <div className="flex-shrink-0 self-stretch sm:self-center flex items-center">
            {activeAto.add_users_request_status === "PENDING" ? (
              <span className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-100 dark:bg-amber-950/70 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-xs font-bold font-mono">
                <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 animate-pulse" />
                <span>Request Pending Super ATO Approval</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={handleRequestAddUsersAccess}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-black text-xs shadow-sm transition-all cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>
                  {activeAto.add_users_request_status === "DENIED"
                    ? "Request Add-Users Access Again"
                    : "Request Add-Users Access from Super ATO"}
                </span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Dispatched Email Preview Modal */}
      {dispatchedEmail && (
        <ModalPortal isOpen={!!dispatchedEmail} onClose={() => setDispatchedEmail(null)} maxWidth="max-w-xl">
          <div className="relative overflow-hidden">
            {/* Header */}
            <div className="p-5 border-b border-canvas-border dark:border-slate-800 flex items-center justify-between bg-cyan-50/60 dark:bg-cyan-950/30">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-cyan-100 dark:bg-cyan-900/60 text-cyan-700 dark:text-cyan-300 flex items-center justify-center font-bold">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                    Official Onboarding Email Dispatched
                  </h3>
                  <div className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Credentials included in dispatched message</span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setDispatchedEmail(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Email Canvas Preview */}
            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
              {/* Email Envelope Meta */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs space-y-1.5 font-mono">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">FROM:</span>
                  <span className="font-bold text-slate-900 dark:text-slate-100">{dispatchedEmail.atoName} &lt;{activeAto.email || "cfi@rotorcraftacademy.co.za"}&gt;</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">TO:</span>
                  <span className="font-bold text-slate-900 dark:text-slate-100">{dispatchedEmail.studentName} &lt;{dispatchedEmail.studentEmail}&gt;</span>
                </div>
                <div className="flex items-center justify-between border-t border-slate-200 dark:border-slate-700 pt-1.5">
                  <span className="text-slate-500 dark:text-slate-400">SUBJECT:</span>
                  <span className="font-semibold text-indigo-950 dark:text-cyan-300">Official Welcome & SACAA PPL(H) Portal Login Credentials</span>
                </div>
              </div>

              {/* Email Body Content */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs space-y-3 leading-relaxed text-slate-700 dark:text-slate-300">
                <p>
                  Dear <strong>{dispatchedEmail.studentName}</strong>,
                </p>
                <p>
                  Welcome to <strong>{dispatchedEmail.atoName}</strong>. Your flight instructor has enrolled you into the SACAA PPL(H) Ground School examination preparation platform under an active <strong>180-Day License Seat</strong>.
                </p>

                {/* Highlighted Credentials Box */}
                <div className="my-3 p-4 rounded-xl bg-indigo-950 text-white border border-indigo-900 space-y-2.5">
                  <div className="flex items-center justify-between border-b border-indigo-900 pb-2">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-cyan-400 font-bold flex items-center gap-1.5">
                      <Key className="w-3.5 h-3.5" />
                      <span>Student Access Credentials</span>
                    </span>
                    <button
                      onClick={handleCopyCredentials}
                      className="px-2 py-0.5 rounded bg-indigo-900 hover:bg-indigo-850 text-cyan-300 text-[10px] font-bold flex items-center gap-1 transition-colors border border-indigo-800"
                    >
                      {hasCopiedCreds ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>{hasCopiedCreds ? "Copied!" : "Copy Creds"}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase block">Portal URL</span>
                      <span className="text-cyan-300 font-bold">https://rotorcraftacademy.co.za/login</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase block">Username / Email</span>
                      <span className="text-white font-bold">{dispatchedEmail.studentEmail}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase block">Initial Password</span>
                      <span className="text-amber-300 font-bold bg-indigo-900/80 px-1.5 py-0.5 rounded border border-indigo-800 inline-block">
                        {dispatchedEmail.password}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase block">Access Duration</span>
                      <span className="text-emerald-400 font-bold">180 Days Active</span>
                    </div>
                  </div>
                </div>

                <p>
                  You may log in immediately to complete your ground syllabus diagnostics, practice mode drills, and official SACAA timed mock examinations.
                </p>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                  <p>Safe flying & rotary theory excellence,</p>
                  <p className="font-semibold text-slate-800 dark:text-slate-200">{dispatchedEmail.atoName} Flight Deck</p>
                </div>
              </div>
            </div>

            {/* Modal Footer Actions */}
            <div className="p-4 border-t border-canvas-border dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleCopyEmailText}
                className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 transition-colors"
              >
                {hasCopiedEmail ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-500" />}
                <span>{hasCopiedEmail ? "Email Copied!" : "Copy Full Email"}</span>
              </button>

              <button
                type="button"
                onClick={() => setDispatchedEmail(null)}
                className="px-5 py-2 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-cyan-400 text-xs font-bold transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* Student Seat Allocation Requests (Pending School Approval) — Only visible if authorized to add users */}
      {canAddUsers && seatRequests.length > 0 && (
        <div className="bg-canvas-pure dark:bg-slate-900 rounded-2xl border-2 border-cyan-400 dark:border-cyan-600 p-5 sm:p-6 shadow-sm space-y-4 animate-fadeIn">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-cyan-100 dark:bg-cyan-950/80 text-cyan-800 dark:text-cyan-300 border border-cyan-300 dark:border-cyan-700">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">
                    Student Seat Allocation Requests ({seatRequests.length})
                  </h3>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-cyan-100 dark:bg-cyan-900/60 text-cyan-800 dark:text-cyan-300 border border-cyan-300 dark:border-cyan-700">
                    AWAITING ATO APPROVAL
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  These enrolled students requested to join your flight school&apos;s active seat pool during sign-up. Accept to allocate an active ground school seat, or reject if they are not recognized.
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-3">
            {seatRequests.map((req) => (
              <div
                key={req.id}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-cyan-50/30 dark:bg-slate-950/60 flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-900 text-cyan-300 font-bold text-xs flex items-center justify-center border border-indigo-700">
                    {req.avatarInitials || "CD"}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-slate-900 dark:text-white">{req.name}</span>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-amber-600" />
                        <span>Seat Requested</span>
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                      {req.email} • SPL: {req.splNumber || "SACAA-SPL-PENDING"} • {req.primaryHelicopter || "Robinson R44"} • Requested {req.seat_requested_at ? new Date(req.seat_requested_at).toLocaleDateString("en-ZA") : "Recently"}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleRejectSeat(req)}
                    className="px-3.5 py-1.5 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                    title="Reject seat request"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>

                  <button
                    type="button"
                    disabled={seatStats.isStudentSeatLimitReached}
                    onClick={() => handleAcceptSeat(req)}
                    className={`px-4 py-1.5 rounded-xl font-black text-xs flex items-center gap-1.5 transition-colors shadow-sm ${
                      seatStats.isStudentSeatLimitReached
                        ? "bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed"
                        : "bg-cyan-500 hover:bg-cyan-400 text-indigo-950 cursor-pointer"
                    }`}
                    title={
                      seatStats.isStudentSeatLimitReached
                        ? "Student seat limit reached — request additional seats from Admin"
                        : "Accept and allocate an active 180-day seat"
                    }
                  >
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                    <span>
                      {seatStats.isStudentSeatLimitReached
                        ? "No Seats Available"
                        : "Accept & Allocate Seat"}
                    </span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Affiliated Independent Candidates (Pending Supervision Consent) */}
      {affiliatedStudents.length > 0 && (
        <div className="bg-canvas-pure dark:bg-slate-900 rounded-2xl border-2 border-amber-300 dark:border-amber-800/80 p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">
                    Affiliated Independent Candidates ({affiliatedStudents.length})
                  </h3>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
                    SUPERVISION CONSENT REQUIRED
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  These candidates registered independently and selected your flight school as their training base. To respect candidate privacy, their study metrics remain private until they approve your access request.
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-3">
            {affiliatedStudents.map((cand) => {
              const status = cand.ato_access_status || "NONE";
              const isRequested = status === "REQUESTED";
              const isDenied = status === "DENIED";

              return (
                <div
                  key={cand.id}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300 font-bold text-xs flex items-center justify-center border border-cyan-300 dark:border-cyan-800">
                      {cand.avatarInitials || "DH"}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-slate-900 dark:text-white">{cand.name}</span>
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300">
                          STUDENT (INDEPENDENT)
                        </span>
                        {status === "NONE" && (
                          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center gap-1">
                            <Lock className="w-3 h-3 text-slate-500" />
                            Private / Unlinked
                          </span>
                        )}
                        {isRequested && (
                          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700 flex items-center gap-1">
                            <Clock className="w-3 h-3 text-amber-600" />
                            Request Pending Student Approval
                          </span>
                        )}
                        {isDenied && (
                          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-700 flex items-center gap-1">
                            <Lock className="w-3 h-3 text-rose-500" />
                            Access Denied by Student (Private)
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                        {cand.email} • SPL: {cand.splNumber || "SACAA-SPL-PENDING"} • {cand.primaryHelicopter || "Robinson R44"}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {status === "NONE" && (
                      <button
                        type="button"
                        onClick={() => handleSendAccessRequest(cand)}
                        className="px-3.5 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Send Access Request</span>
                      </button>
                    )}
                    {isRequested && (
                      <button
                        type="button"
                        onClick={() => handleSendAccessRequest(cand)}
                        className="px-3.5 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                        title="Resend access notification to candidate"
                      >
                        <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                        <span>Resend Request</span>
                      </button>
                    )}
                    {isDenied && (
                      <button
                        type="button"
                        onClick={() => handleSendAccessRequest(cand)}
                        className="px-3.5 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 dark:bg-amber-950 dark:hover:bg-amber-900 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                        title="Re-request candidate consent"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Re-request Access</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Roster Cards List */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 shadow-card overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-canvas-border dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveRosterTab("STUDENTS")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                activeRosterTab === "STUDENTS"
                  ? "bg-indigo-900 text-cyan-300 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Enrolled Students ({students.length} / {seatStats.studentSeatsTotal})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveRosterTab("ATO_STAFF")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                activeRosterTab === "ATO_STAFF"
                  ? "bg-indigo-900 text-cyan-300 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>ATO Instructors &amp; Staff ({seatStats.allAtoStaff.length} / {seatStats.atoSeatsTotal})</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {(() => {
              const onlineStudents = students.filter((s) => activityByUserId[s.id]?.isOnlineNow).length;
              const onlineStaff = (seatStats.allAtoStaff || []).filter((st) => activityByUserId[st.id]?.isOnlineNow).length;
              const onlineTotal = activeRosterTab === "STUDENTS" ? onlineStudents : onlineStaff;
              return (
                <span
                  className={`inline-flex items-center gap-1.5 font-mono text-[10px] font-bold px-2.5 py-1 rounded-full border ${
                    onlineTotal > 0
                      ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      onlineTotal > 0 ? "bg-emerald-500 animate-pulse" : "bg-slate-400"
                    }`}
                  />
                  {onlineTotal} Online Now
                </span>
              );
            })()}
            <button
              type="button"
              onClick={handleRefreshActivity}
              disabled={isRefreshingActivity}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
              title="Refresh live online status and Study Overview progress"
            >
              <RotateCcw className={`w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 ${isRefreshingActivity ? "animate-spin" : ""}`} />
              <span>{isRefreshingActivity ? "Syncing..." : "Refresh Activity"}</span>
            </button>
            <button
              type="button"
              onClick={() => setIsSeatIncreaseModalOpen(true)}
              className="px-3.5 py-1.5 rounded-lg border border-cyan-400/40 bg-cyan-50 dark:bg-cyan-950/60 hover:bg-cyan-100 dark:hover:bg-cyan-900 text-cyan-800 dark:text-cyan-300 text-xs font-bold transition-colors cursor-pointer"
            >
              Request Quota Increase
            </button>
          </div>
        </div>

        {activeRosterTab === "STUDENTS" ? (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {students.length === 0 ? (
              <div className="p-12 text-center text-slate-400 text-xs">
                <Users className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                <p className="font-semibold text-slate-700 dark:text-slate-300 text-sm">No students enrolled yet.</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Use the enrollment form above to register and invite flight school candidates.</p>
              </div>
            ) : (
            students.map((st) => {
            const isCleared = st.overallScore >= 75;
            const isViewingPassword = viewingPasswordStudentId === st.id;
            const isRevoked = st.status === "REVOKED" || st.status === "SUSPENDED";
            const isPaused = st.status === "PAUSED";
            const daysRemaining = st.daysRemaining ?? 0;
            const act = activityByUserId[st.id];
            const lastOnlineLabel = formatRelativeOnlineTime(act?.lastOnlineAt, act?.isOnlineNow, "Never signed in");
            const ov = act?.overviewProgress;

            return (
              <div key={st.id} className="p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDossierStudent(st)}
                      className="font-bold text-slate-900 dark:text-slate-100 text-base hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors flex items-center gap-1.5 cursor-pointer text-left group"
                      title="Click student name to view 8-subject performance, Study Overview sections & test records"
                    >
                      <span className="group-hover:underline">{st.name}</span>
                      <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-cyan-500 opacity-60" />
                    </button>
                    <span
                      className={`inline-flex items-center gap-1.5 text-[10px] font-bold font-mono px-2 py-0.5 rounded-full border ${
                        act?.isOnlineNow
                          ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700"
                      }`}
                      title={
                        act?.lastOnlineAt
                          ? `Last online: ${new Date(act.lastOnlineAt).toLocaleString()}${act.lastDeviceLabel ? ` • ${act.lastDeviceLabel}` : ""}`
                          : "No recorded sign-in yet"
                      }
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          act?.isOnlineNow
                            ? "bg-emerald-500 animate-pulse"
                            : act?.lastOnlineAt
                            ? "bg-cyan-500/70"
                            : "bg-slate-300 dark:bg-slate-600"
                        }`}
                      />
                      <span>{act?.isOnlineNow ? "Online now" : `Last online: ${lastOnlineLabel}`}</span>
                    </span>
                    {st.isIndependentStudent && (
                      <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-950/80 text-purple-800 dark:text-purple-300 border border-purple-300 dark:border-purple-700">
                        INDEPENDENT LINK
                      </span>
                    )}
                    {st.isGraduated && (
                      <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950/80 text-indigo-800 dark:text-cyan-300 border border-indigo-300 dark:border-indigo-700 inline-flex items-center gap-1">
                        <GraduationCap className="w-3 h-3" />
                        <span>GRADUATED • SEAT REALLOCATED</span>
                      </span>
                    )}
                    {isRevoked ? (
                      <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-red-100 dark:bg-red-950/80 text-red-800 dark:text-red-300">
                        REVOKED
                      </span>
                    ) : isPaused ? (
                      <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300">
                        {daysRemaining <= 0 ? "EXPIRED (0 DAYS) • PAUSED" : "PAUSED"}
                      </span>
                    ) : daysRemaining <= 10 && daysRemaining > 0 ? (
                      <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 animate-pulse border border-amber-300 dark:border-amber-800">
                        EXPIRING SOON: {daysRemaining}d LEFT
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300">
                        ACTIVE • {daysRemaining} DAYS REMAINING
                      </span>
                    )}
                    {isCleared ? (
                      <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300">
                        EXAM READY (≥ 75%)
                      </span>
                    ) : (!TelemetryManager.hasStudentStarted(st) || st.readiness_status === "NOT_STARTED") ? (
                      <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                        NOT STARTED
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                        IN TRAINING
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                    {st.email} • Enrolled on {st.enrolledDate} • {isRevoked ? "Access Revoked" : isPaused ? (daysRemaining <= 0 ? "Pass Expired (0 Days Remaining)" : "Pass Paused") : `${daysRemaining} Days Remaining`}
                  </div>

                  {/* Password Display / Resend for ATO Instructor */}
                  {st.password && (
                    <div className="mt-2 inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs">
                      <Key className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">Created Password:</span>
                      <span className="font-mono font-bold text-indigo-950 dark:text-cyan-300">
                        {isViewingPassword ? st.password : "••••••••"}
                      </span>
                      <button
                        onClick={() => setViewingPasswordStudentId(isViewingPassword ? null : st.id)}
                        className="text-[10px] text-cyan-700 dark:text-cyan-400 hover:underline font-semibold ml-1 cursor-pointer"
                      >
                        {isViewingPassword ? "Hide" : "Show"}
                      </button>
                    </div>
                  )}

                  {/* Assigned Subjects Count, Quick Edit & Target SACAA Exam Dates for ATO */}
                  <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-100 dark:bg-cyan-950/80 text-cyan-800 dark:text-cyan-300 border border-cyan-300 dark:border-cyan-800">
                      {(st.assignedSubjects || ALL_PPLH_SUBJECTS.map((s) => s.code)).length} of 8 Subjects Active
                    </span>
                    <button
                      type="button"
                      onClick={() => handleOpenSubjectModal(st)}
                      className="text-[11px] font-bold text-cyan-700 dark:text-cyan-400 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Edit Subjects</span>
                    </button>
                    <span className="text-slate-300 dark:text-slate-700">•</span>
                    <button
                      type="button"
                      onClick={() => handleOpenExamDatesModal(st)}
                      className="text-[11px] font-bold text-indigo-800 dark:text-cyan-300 hover:text-cyan-600 hover:underline flex items-center gap-1 cursor-pointer"
                      title={
                        st.isIndependentStudent
                          ? "Independent student — view scheduled SACAA exam dates (student self-managed)"
                          : "Set or update target SACAA exam dates for this student's study reminders"
                      }
                    >
                      <Calendar className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />
                      <span>
                        {st.isIndependentStudent
                          ? `Exam Dates (${Object.values(st.subjectExamDates || {}).filter(Boolean).length}/8 · Self-Managed)`
                          : `Set Exam Dates (${Object.values(st.subjectExamDates || {}).filter(Boolean).length}/8)`}
                      </span>
                    </button>
                  </div>

                  {/* Study Overviews Completion Status (Clickable to inspect completed sections) */}
                  {ov && (
                    <button
                      type="button"
                      onClick={() => setDossierStudent(st)}
                      className="mt-2.5 w-full max-w-sm text-left px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/60 hover:border-cyan-400 dark:hover:border-cyan-500 transition-colors cursor-pointer group"
                      title="Click to inspect which Study Overview sections this student has completed"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                        <span className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-200 group-hover:text-cyan-600 dark:group-hover:text-cyan-400">
                          <BookOpen className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                          <span>
                            {ov.isComplete
                              ? "All Study Overviews Completed ✓"
                              : `Study Overviews: ${ov.completedSubjects}/${ov.totalSubjects} Subjects (${ov.completedUnits}/${ov.totalUnits} Sections)`}
                          </span>
                        </span>
                        <span
                          className={`font-bold ${
                            ov.isComplete
                              ? "text-emerald-600 dark:text-emerald-400"
                              : ov.percentage > 0
                              ? "text-cyan-600 dark:text-cyan-400"
                              : "text-slate-400"
                          }`}
                        >
                          {ov.percentage}%
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden mt-1.5">
                        <div
                          className={`h-full rounded-full transition-all ${
                            ov.isComplete
                              ? "bg-emerald-500"
                              : ov.percentage > 0
                              ? "bg-cyan-500"
                              : "bg-slate-300 dark:bg-slate-600"
                          }`}
                          style={{ width: `${ov.percentage}%` }}
                        />
                      </div>
                    </button>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-400">
                    <span>Mocks: <strong className="text-slate-900 dark:text-white">{st.completedMocks}</strong></span>
                    <span>•</span>
                    <button
                      type="button"
                      onClick={() => setTimeBreakdownStudent(st)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 hover:bg-cyan-50 dark:bg-slate-800 dark:hover:bg-cyan-950/60 border border-slate-200 hover:border-cyan-300 dark:border-slate-700 dark:hover:border-cyan-700 text-xs font-mono text-slate-700 hover:text-cyan-700 dark:text-slate-200 dark:hover:text-cyan-300 transition-colors cursor-pointer"
                      title="Click to inspect detailed platform time breakdown (Overview, Practice, Mock, RAG)"
                    >
                      <Clock className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />
                      <span>
                        Platform Time:{" "}
                        <strong className="text-slate-900 dark:text-white">
                          {formatStudyDuration(
                            act?.timeBreakdown?.totalSeconds ||
                              Math.round((st.totalStudyHours || 0) * 3600)
                          )}
                        </strong>
                      </span>
                    </button>
                    <span>•</span>
                    <span>Overall: <strong className={isCleared ? "text-emerald-700 dark:text-emerald-400" : "text-amber-700 dark:text-amber-400"}>{st.overallScore.toFixed(1)}%</strong></span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {/* Pro+ Instant Seat Reallocation for Graduated Students */}
                  {!st.isGraduated && !st.isIndependentStudent && (
                    seatStats.entitlements?.features.instantSeatReallocation ? (
                      <button
                        type="button"
                        onClick={() => handleGraduateAndReallocate(st)}
                        className="px-3 py-1.5 rounded-xl border border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 text-indigo-800 dark:text-cyan-300 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                        title="Mark student as graduated and instantly return their seat to your active student pool"
                      >
                        <GraduationCap className="w-3.5 h-3.5" />
                        <span>Graduate &amp; Free Seat</span>
                      </button>
                    ) : (
                      <span
                        className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-400 text-[11px] font-semibold inline-flex items-center gap-1"
                        title="Upgrade to Flight School Pro or Academy Enterprise to unlock Instant Seat Reallocation for graduated students"
                      >
                        <Lock className="w-3 h-3 text-amber-500" />
                        <span>Reallocate Seat (Pro)</span>
                      </span>
                    )
                  )}

                  {/* ATO Revoke / Reinstate Controls */}
                  {isRevoked ? (
                    <button
                      type="button"
                      onClick={() => handleReinstateStudentAccess(st.id)}
                      className="px-3 py-1.5 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                      title="Reinstate student ground school access"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Reinstate Access</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleRevokeStudentAccess(st.id, st.name)}
                      className="px-3 py-1.5 rounded-xl border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                      title="Revoke student ground school access"
                    >
                      <Ban className="w-3.5 h-3.5 text-red-600" />
                      <span>Revoke</span>
                    </button>
                  )}

                  {/* Quick Pass Extension: Add +30 Days */}
                  <button
                    type="button"
                    onClick={() => {
                      UserManager.extendAccess(st.id, 30);
                      loadStudents();
                    }}
                    className="px-3 py-1.5 rounded-xl border border-cyan-500/50 bg-cyan-50 dark:bg-cyan-950/40 hover:bg-cyan-100 dark:hover:bg-cyan-900/60 text-cyan-800 dark:text-cyan-300 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                    title="Add 30 study days to student pass"
                  >
                    <Clock className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                    <span>+30 Days</span>
                  </button>

                  {st.password && (
                    <button
                      onClick={() => {
                        setDispatchedEmail({
                          studentName: st.name,
                          studentEmail: st.email,
                          password: st.password || "",
                          enrolledDate: st.enrolledDate,
                          passType: "SACAA PPL(H) Ground School Pass (Access Until Revoked)",
                          atoName: "Pretoria Helicopter Training Academy (ATO 0184)",
                        });
                      }}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                      title="View Dispatched Onboarding Credential Email"
                    >
                      <Mail className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                      <span>View Email</span>
                    </button>
                  )}

                  {/* View Subject Performance & Test Records Button */}
                  <button
                    type="button"
                    onClick={() => setDossierStudent(st)}
                    className="px-3 py-1.5 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-950 dark:text-cyan-300 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                    title="View 8-subject performance & test attempt records"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                    <span>Subject Records</span>
                  </button>

                  {isCleared && (
                    <Link
                      href={`/ato/reports?studentId=${st.id}`}
                      className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all"
                    >
                      <FileCheck className="w-4 h-4" />
                      <span>View Sign-Off</span>
                    </Link>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    ) : (
      <div className="divide-y divide-slate-100 dark:divide-slate-800">
        {seatStats.allAtoStaff.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            <ShieldCheck className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
            <p className="font-semibold text-slate-700 dark:text-slate-300 text-sm">No ATO instructors or staff registered.</p>
            <p className="text-[11px] text-slate-400 mt-0.5">You can add up to {seatStats.atoSeatsTotal} ATO staff profiles (max 20 default) using the enrollment form above.</p>
          </div>
        ) : (
          seatStats.allAtoStaff.map((staff) => {
            const isCurrent = staff.id === activeAto.id;
            const staffAct = activityByUserId[staff.id];
            const staffOnlineLabel = formatRelativeOnlineTime(
              staffAct?.lastOnlineAt,
              staffAct?.isOnlineNow,
              "Never signed in"
            );
            return (
              <div key={staff.id} className="p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 font-bold text-sm flex items-center justify-center border border-indigo-200 dark:border-indigo-800">
                    {staff.avatarInitials || staff.name?.slice(0, 2).toUpperCase() || "AT"}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-900 dark:text-white text-sm">{staff.name}</span>
                      <span
                        className={`inline-flex items-center gap-1.5 text-[10px] font-bold font-mono px-2 py-0.5 rounded-full border ${
                          staffAct?.isOnlineNow
                            ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700"
                        }`}
                        title={
                          staffAct?.lastOnlineAt
                            ? `Last online: ${new Date(staffAct.lastOnlineAt).toLocaleString()}${staffAct.lastDeviceLabel ? ` • ${staffAct.lastDeviceLabel}` : ""}`
                            : "No recorded sign-in yet"
                        }
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            staffAct?.isOnlineNow
                              ? "bg-emerald-500 animate-pulse"
                              : staffAct?.lastOnlineAt
                              ? "bg-cyan-500/70"
                              : "bg-slate-300 dark:bg-slate-600"
                          }`}
                        />
                        <span>{staffAct?.isOnlineNow ? "Online now" : `Last online: ${staffOnlineLabel}`}</span>
                      </span>
                      {isCurrent && (
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300 border border-cyan-300 dark:border-cyan-800">
                          Current Active Manager
                        </span>
                      )}
                      {staff.companyTitle && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-cyan-300 border border-indigo-200 dark:border-indigo-800">
                          {staff.companyTitle}
                        </span>
                      )}
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        ATO_MANAGER
                      </span>
                      <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                        UserManager.canUserAddUsers(staff)
                          ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800"
                          : "bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border-rose-300 dark:border-rose-800"
                      }`}>
                        {UserManager.canUserAddUsers(staff) ? "Can add users" : "Cant add users"}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 font-mono mt-1 flex flex-wrap items-center gap-3">
                      <span>{staff.email}</span>
                      {staff.cfiLicenseNumber && (
                        <>
                          <span>•</span>
                          <span>{staff.cfiLicenseNumber}</span>
                        </>
                      )}
                      {staff.operatingAirfield && (
                        <>
                          <span>•</span>
                          <span>{staff.operatingAirfield}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  {isSuperAto && !isCurrent && (
                    <button
                      type="button"
                      onClick={() => {
                        if (UserManager.canUserAddUsers(staff)) {
                          UserManager.updateUser(staff.id, { canAddUsers: false });
                        } else {
                          UserManager.approveAddUsersPermission(staff.id, activeAto);
                        }
                        loadStudents();
                      }}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                        UserManager.canUserAddUsers(staff)
                          ? "border-rose-300 dark:border-rose-800 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300"
                          : "border-emerald-300 dark:border-emerald-800 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300"
                      }`}
                    >
                      {UserManager.canUserAddUsers(staff) ? "Revoke Add-Users" : "Grant Add-Users"}
                    </button>
                  )}
                  <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-lg border border-emerald-300 dark:border-emerald-800">
                    Active Pass
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    )}
  </div>

      {/* Edit Student Assigned Subjects Modal */}
      {subjectModalStudent && (
        <ModalPortal isOpen={!!subjectModalStudent} onClose={() => setSubjectModalStudent(null)} maxWidth="max-w-xl">
          <div className="relative p-6 bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 shadow-2xl">
            <button
              type="button"
              onClick={() => setSubjectModalStudent(null)}
              className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              title="Close (Esc)"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5 mb-1">
              <div className="w-8 h-8 rounded-xl bg-cyan-100 dark:bg-cyan-950/80 text-cyan-700 dark:text-cyan-300 flex items-center justify-center font-bold">
                <BookOpen className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">
                  Manage Syllabus Subjects
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                  {subjectModalStudent.name} • {subjectModalStudent.email}
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 my-4 leading-relaxed">
              Select which ground school subjects apply to this cadet. Unselected subjects will be immediately removed from the student’s portal, diagnostics, practice sessions, and mock exams.
            </p>

            {subjectSuccessMsg && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2 font-semibold animate-fadeIn">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                <span>{subjectSuccessMsg}</span>
              </div>
            )}

            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">
                Active Subjects ({editingStudentSubjects.length} of 8)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingStudentSubjects(ALL_PPLH_SUBJECTS.map((s) => s.code))}
                  className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 text-[10px] font-bold transition-colors cursor-pointer"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={() => setEditingStudentSubjects([])}
                  className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 text-[10px] font-bold transition-colors cursor-pointer"
                >
                  Clear All
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-6">
              {ALL_PPLH_SUBJECTS.map((sub) => {
                const isChecked = editingStudentSubjects.includes(sub.code);
                return (
                  <label
                    key={sub.code}
                    className={`p-3 rounded-xl border text-xs flex items-center gap-3 transition-all cursor-pointer ${
                      isChecked
                        ? "border-cyan-500/70 bg-cyan-50/60 dark:bg-cyan-950/40 text-slate-900 dark:text-white font-semibold"
                        : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-400 opacity-60"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={(e) => {
                        const next = e.target.checked
                          ? [...editingStudentSubjects, sub.code]
                          : editingStudentSubjects.filter((c) => c !== sub.code);
                        setEditingStudentSubjects(next);
                      }}
                      className="w-4 h-4 rounded text-cyan-600 focus:ring-cyan-500 border-slate-300"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="font-mono text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 mr-1.5">
                        {sub.code}
                      </span>
                      <span className="text-xs truncate">{sub.shortName}</span>
                    </div>
                  </label>
                );
              })}
            </div>

            <div className="pt-4 border-t border-canvas-border dark:border-slate-800 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setSubjectModalStudent(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveStudentSubjects}
                className="px-5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-black text-xs shadow-glow transition-all cursor-pointer"
              >
                Save Subject Assignments
              </button>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* Target SACAA Exam Dates Scheduling Modal (ATO editable for non-independent students) */}
      {examDatesModalStudent && (
        <ModalPortal
          isOpen={!!examDatesModalStudent}
          onClose={() => setExamDatesModalStudent(null)}
          maxWidth="max-w-2xl"
        >
          <div className="p-6 sm:p-7 max-h-[86vh] overflow-y-auto">
            <div className="flex items-start justify-between pb-4 mb-4 border-b border-canvas-border dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-900 text-cyan-400 uppercase">
                    SACAA Exam Schedule &amp; Study Reminders
                  </span>
                  {examDatesModalStudent.isIndependentStudent && (
                    <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-950/80 text-purple-800 dark:text-purple-300 border border-purple-300 dark:border-purple-700">
                      INDEPENDENT STUDENT · READ-ONLY
                    </span>
                  )}
                </div>
                <h3 className="text-lg font-black text-indigo-950 dark:text-white tracking-tight">
                  Target SACAA Exam Dates — {examDatesModalStudent.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Listed in the recommended 1 → 8 SACAA syllabus sequence. Daily study reminders activate automatically 14 days before each scheduled sitting.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExamDatesModalStudent(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {examDatesModalStudent.isIndependentStudent && (
              <div className="mb-4 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-xs flex items-start gap-2.5">
                <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                <div>
                  <strong>Independent Student Schedule:</strong> {examDatesModalStudent.name} holds an independent pass and manages their own target SACAA exam dates from their Study Overview page. ATOs can view their schedule here, while ATO-enrolled students can be scheduled directly by instructors.
                </div>
              </div>
            )}

            {examDatesSuccessMsg && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                <span>{examDatesSuccessMsg}</span>
              </div>
            )}

            <div className="space-y-2.5 mb-6">
              {ALL_PPLH_SUBJECTS.map((sub, idx) => {
                const isAssigned = (
                  examDatesModalStudent.assignedSubjects || ALL_PPLH_SUBJECTS.map((s) => s.code)
                ).includes(sub.code);
                const dateValue = editingStudentExamDates[sub.code] || "";
                const scheduleInfo = getSubjectScheduleInfo(sub.code, dateValue || undefined);

                return (
                  <div
                    key={sub.code}
                    className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isAssigned
                        ? "border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40"
                        : "border-slate-200/60 dark:border-slate-800/60 bg-slate-50/30 dark:bg-slate-900/40 opacity-60"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-7 h-7 rounded-lg bg-indigo-900 text-cyan-400 font-mono text-[11px] font-black flex items-center justify-center flex-shrink-0">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[10px] font-bold text-slate-500 dark:text-slate-400">
                            {sub.code}
                          </span>
                          {!isAssigned && (
                            <span className="font-mono text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                              UNASSIGNED
                            </span>
                          )}
                          {scheduleInfo.isReminderActive && (
                            <span className="font-mono text-[9px] font-bold px-1.5 py-0.5 rounded bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300 inline-flex items-center gap-0.5">
                              <Bell className="w-2.5 h-2.5" />
                              14d Reminder
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {sub.name}
                        </div>
                        {scheduleInfo.isScheduled && (
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                            {formatExamDate(dateValue)} • {scheduleInfo.statusLabel}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <input
                        type="date"
                        disabled={Boolean(examDatesModalStudent.isIndependentStudent)}
                        value={dateValue}
                        aria-label={`Target SACAA exam date for ${sub.name}`}
                        onChange={(e) => {
                          const val = e.target.value;
                          setEditingStudentExamDates((prev) => {
                            const next = { ...prev };
                            if (val.trim()) next[sub.code] = val.trim();
                            else delete next[sub.code];
                            return next;
                          });
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono text-slate-800 dark:text-slate-100 focus:outline-none focus:border-cyan-500 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                      />
                      {dateValue && !examDatesModalStudent.isIndependentStudent && (
                        <button
                          type="button"
                          onClick={() =>
                            setEditingStudentExamDates((prev) => {
                              const next = { ...prev };
                              delete next[sub.code];
                              return next;
                            })
                          }
                          title={`Clear ${sub.name} exam date`}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-4 border-t border-canvas-border dark:border-slate-800 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setExamDatesModalStudent(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                {examDatesModalStudent.isIndependentStudent ? "Close" : "Cancel"}
              </button>
              {!examDatesModalStudent.isIndependentStudent && (
                <button
                  type="button"
                  onClick={handleSaveStudentExamDates}
                  className="px-5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-black text-xs shadow-glow transition-all cursor-pointer"
                >
                  Save Target Exam Dates
                </button>
              )}
            </div>
          </div>
        </ModalPortal>
      )}

      {/* Student Performance Dossier Modal (8 Core PPL-H Subjects & Test Records) */}
      <StudentPerformanceDossierModal
        student={dossierStudent}
        isOpen={!!dossierStudent}
        onClose={() => setDossierStudent(null)}
        activityInfo={dossierStudent ? activityByUserId[dossierStudent.id] || null : null}
        sectionsBySubject={sectionsBySubject}
      />

      {/* User Import Template & Role Keys Guide Modal */}
      <UserTemplateGuideModal
        isOpen={isGuideModalOpen}
        onClose={() => setIsGuideModalOpen(false)}
      />

      {/* Seat Increase Request Modal (Superadmin) */}
      <ModalPortal isOpen={isSeatIncreaseModalOpen} onClose={() => setIsSeatIncreaseModalOpen(false)} maxWidth="max-w-lg">
        <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 shadow-2xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-cyan-100 dark:bg-cyan-950/80 text-cyan-700 dark:text-cyan-300 flex items-center justify-center font-bold">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  Request Seat Quota Increase
                </h3>
                <p className="text-[11px] text-slate-500 font-mono">
                  Submitted to Rotorcraft Academy Superadmin
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsSeatIncreaseModalOpen(false)}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
            <strong>Superadmin Policy:</strong> Flight schools cannot self-expand quotas. All seat increases for dedicated student passes or instructor profiles are reviewed and authorized by Rotorcraft Superadmin.
          </div>

          <form onSubmit={handleSubmitSeatIncrease} className="space-y-4 pt-1">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase block mb-1">
                  Additional Student Seats
                </label>
                <input
                  type="number"
                  min={0}
                  max={200}
                  value={reqStudentSeats}
                  onChange={(e) => setReqStudentSeats(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-full text-xs font-mono px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  required
                />
                <span className="text-[10px] text-slate-400 block mt-0.5">
                  Current: {seatStats.studentSeatsTotal} (Used: {seatStats.studentSeatsUsed})
                </span>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase block mb-1">
                  Additional ATO Staff Seats
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={reqAtoSeats}
                  onChange={(e) => setReqAtoSeats(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-full text-xs font-mono px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  required
                />
                <span className="text-[10px] text-slate-400 block mt-0.5">
                  Current: {seatStats.atoSeatsTotal} (Max 20 default)
                </span>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase block mb-1">
                Operational Reason &amp; Intake Details <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={3}
                required
                value={reqReason}
                onChange={(e) => setReqReason(e.target.value)}
                placeholder="e.g. New cohort intake starting next month with 8 new cadets..."
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsSeatIncreaseModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmittingSeatReq || (reqStudentSeats === 0 && reqAtoSeats === 0)}
                className="px-5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSubmittingSeatReq ? "Submitting..." : "Submit to Superadmin"}</span>
              </button>
            </div>
          </form>
        </div>
      </ModalPortal>

      {/* Platform Time Breakdown Modal (Click on Platform Time) */}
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
