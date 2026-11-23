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
  FileSpreadsheet
} from "lucide-react";
import { formatScoreBg } from "@/lib/utils";

const ALL_PPLH_SUBJECTS: { code: SubjectCode; name: string; shortName: string }[] = [
  { code: "POF_H", name: "Principles of Flight — Helicopter", shortName: "Principles of Flight" },
  { code: "ATG_H", name: "Aircraft Technical & General — Helicopter", shortName: "Aircraft Technical" },
  { code: "FPP_H", name: "Flight Planning & Performance — Helicopter", shortName: "Flight Planning" },
  { code: "ALW_H", name: "Air Law & Operational Procedures", shortName: "Air Law" },
  { code: "MET_H", name: "Meteorology", shortName: "Meteorology" },
  { code: "HP_H", name: "Human Performance & Limitations", shortName: "Human Performance" },
  { code: "NAV_H", name: "Navigation & Flight Planning", shortName: "Navigation" },
  { code: "COM_H", name: "Radiotelephony & Communications", shortName: "Radio Comms" },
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

  // Check current logged in ATO instructor & permission
  const [activeAto, setActiveAto] = useState<UserProfile>(() => UserManager.getActiveAtoUser());
  const canAddUsers = activeAto ? activeAto.canAddUsers !== false : true;
  const maxSeats = 10;
  const isSeatLimitReached = students.length >= maxSeats;

  const loadStudents = () => {
    const allUsers = UserManager.getAllUsers();
    // Filter for student cadets (affiliated with Pretoria ATO or general candidates)
    const cadetUsers = allUsers.filter((u) => u.role === "STUDENT");

    const mapped: AtoStudentSummary[] = cadetUsers.map((u) => {
      const existingSummary = MOCK_ATO_STUDENTS.find(
        (s) => s.id === u.id || s.email.toLowerCase() === u.email.toLowerCase()
      );

      const expiry = u.access_expires_at ? new Date(u.access_expires_at).getTime() : 0;
      const diff = expiry - Date.now();
      const daysRemaining = diff <= 0 ? 0 : Math.ceil(diff / (1000 * 60 * 60 * 24));

      // Query real telemetry for this specific user
      const telScores = TelemetryManager.getSubjectScores(u.id);
      const telSessions = TelemetryManager.getTestSessions(u.id);
      const hasRealTelData = telSessions.length > 0 || Object.values(telScores).some((s) => (s.totalAnswered || 0) > 0);

      // Only seed demo cadets retain initial mock scores if they have no real tests yet
      const isDemoSeed = u.id.startsWith("usr_student_0") && existingSummary;

      let overallScore = 0;
      let completedMocks = 0;
      let totalStudyHours = 0;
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

      if (hasRealTelData) {
        overallScore = TelemetryManager.getOverallAverage(u.id);
        completedMocks = telSessions.filter((s) => s.mode === "MOCK").length;
        totalStudyHours = TelemetryManager.getTotalActualStudyHours(u.id);
        Object.entries(telScores).forEach(([code, data]) => {
          subjectScoresMap[code] = data.score;
        });
      } else if (isDemoSeed) {
        overallScore = existingSummary.overallScore;
        completedMocks = existingSummary.completedMocks;
        totalStudyHours = existingSummary.totalStudyHours;
        subjectScoresMap = existingSummary.subject_scores;
      }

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
        readiness_status: u.readiness_status || (hasRealTelData ? (overallScore >= 75 ? "EXAM_READY" : "APPROACHING") : isDemoSeed ? existingSummary.readiness_status : "NOT_READY"),
        subject_scores: subjectScoresMap,
        assignedSubjects: u.assignedSubjects && u.assignedSubjects.length > 0 ? u.assignedSubjects : ALL_PPLH_SUBJECTS.map((s) => s.code),
        status: u.status || "ACTIVE",
        statusReason: u.statusReason,
      };
    });

    setStudents(mapped);
  };

  useEffect(() => {
    loadStudents();
    UserManager.fetchUsersFromServer().then(() => loadStudents());

    const handleSync = () => {
      loadStudents();
      setActiveAto(UserManager.getActiveAtoUser());
    };
    window.addEventListener("rotorcraft_profile_updated", handleSync);
    window.addEventListener("rotorcraft_users_updated", handleSync);
    return () => {
      window.removeEventListener("rotorcraft_profile_updated", handleSync);
      window.removeEventListener("rotorcraft_users_updated", handleSync);
    };
  }, []);

  const handleRevokeStudentAccess = (studentId: string, studentName: string) => {
    if (confirm(`Are you sure you want to revoke ground school access for cadet ${studentName}?`)) {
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

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    setInviteEmailError(null);
    setInviteSubjectError(null);

    if (!canAddUsers) {
      alert("Access Denied: Your ATO account has 'Cant add users' permission and cannot add students/cadets.");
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

    if (inviteSubjects.length === 0) {
      setInviteSubjectError("Please select at least one syllabus subject for this cadet.");
      return;
    }

    if (cleanPassword.length < 6) {
      alert("Password must be at least 6 characters.");
      return;
    }

    const enrolledDateStr = new Date().toISOString().split("T")[0];

    // 1. Create user in UserManager so credentials work across system and admin console
    const createdUser = UserManager.createUser({
      name: cleanName,
      email: cleanEmail,
      password: cleanPassword,
      initialPassword: cleanPassword,
      role: "STUDENT",
      status: "ACTIVE",
      phone: "+27 82 000 0000",
      splNumber: "SACAA-SPL-PENDING",
      flightSchool: activeAto.flightSchool || "Pretoria Helicopter Training Academy [ATO 0184]",
      ato_id: activeAto.ato_id || "ATO_0184",
      ato_name: activeAto.ato_name || "Pretoria Helicopter Training Academy",
      primaryHelicopter: "Robinson R44 Raven II",
      access_expires_at: new Date(Date.now() + 180 * 86400000).toISOString(),
      access_until_revoked: false,
      active_pass_type: "ATO_BUNDLE",
      student_flight_hours: 0,
      readiness_status: "NOT_READY",
      assignedSubjects: inviteSubjects,
    }, activeAto);

    loadStudents();

    // 2. Set dispatched email preview with credentials included
    setDispatchedEmail({
      studentName: cleanName,
      studentEmail: cleanEmail,
      password: cleanPassword,
      enrolledDate: enrolledDateStr,
      passType: "SACAA PPL(H) Ground School Pass (Access Until Revoked)",
      atoName: "Pretoria Helicopter Training Academy (ATO 0184)",
    });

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
      alert("Access Denied: Your ATO account has 'Cant add users' permission and cannot upload or add students/cadets.");
      e.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        if (!text) return;

        const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 0);
        if (lines.length <= 1) {
          alert("CSV is empty or only contains headers.");
          return;
        }

        const headerIndex = lines[0].toLowerCase().includes("email") ? 1 : 0;
        let createdCount = 0;
        let errorCount = 0;

        for (let i = headerIndex; i < lines.length; i++) {
          const row = lines[i].split(",").map((item) => item.replace(/^["']|["']$/g, "").trim());
          if (row.length < 2) continue;

          // Expected format: Name, Email, Password, Phone, SPL Number, Helicopter
          const cadetName = row[0];
          const cadetEmail = row[1];
          const cadetPassword = row[2] || "Rotorcraft2026!";
          const cadetPhone = row[3] || "+27 82 000 0000";
          const cadetSpl = row[4] || "SACAA-SPL-PENDING";
          const cadetHeli = row[5] || "Robinson R44 Raven II";

          if (!cadetEmail || !cadetName || !cadetEmail.includes("@")) {
            errorCount++;
            continue;
          }

          if (UserManager.isEmailTaken(cadetEmail)) {
            errorCount++;
            continue;
          }

          UserManager.createUser({
            name: cadetName,
            email: cadetEmail,
            password: cadetPassword,
            initialPassword: cadetPassword,
            role: "STUDENT",
            status: "ACTIVE",
            phone: cadetPhone,
            splNumber: cadetSpl,
            flightSchool: activeAto.flightSchool || "Pretoria Helicopter Training Academy [ATO 0184]",
            ato_id: activeAto.ato_id || "ATO_0184",
            ato_name: activeAto.ato_name || "Pretoria Helicopter Training Academy",
            primaryHelicopter: cadetHeli,
            access_expires_at: new Date(Date.now() + 180 * 86400000).toISOString(),
            access_until_revoked: false,
            active_pass_type: "ATO_BUNDLE",
            student_flight_hours: 0,
            readiness_status: "NOT_READY",
            assignedSubjects: ALL_PPLH_SUBJECTS.map((s) => s.code),
          }, activeAto);

          createdCount++;
        }

        loadStudents();
        alert(`CSV Upload Processed:\n• ${createdCount} new cadets provisioned with all stats set to 0 and full access to all 8 subjects.\n• ${errorCount > 0 ? `${errorCount} entries skipped (invalid or already registered).` : "All entries imported successfully."}`);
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
      <div className="bg-white rounded-2xl border border-canvas-border p-6 shadow-card flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="font-mono text-xs font-bold text-cyan-600 uppercase tracking-wider block mb-1">
            Flight School Cohort
          </span>
          <h1 className="text-2xl font-black text-indigo-950 tracking-tight">
            Student Roster & License Seat Allocation
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage your enrolled cadets, monitor study validity windows, and issue bulk access passes.
          </p>
        </div>

        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex items-center gap-4 font-mono">
          <div>
            <span className="text-slate-400 block text-[10px] uppercase">Active Seats</span>
            <span className="font-bold text-indigo-950 text-base">{students.length} / 10 Used</span>
          </div>
          <div className="h-8 w-[1px] bg-slate-200"></div>
          <div>
            <span className="text-slate-400 block text-[10px] uppercase">Seats Available</span>
            <span className="font-bold text-cyan-600 text-base">{10 - students.length} Left</span>
          </div>
        </div>
      </div>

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
                ? "Authorized: Can add and provision new PPL(H) student cadets"
                : "Restricted: Cannot add students/cadets (enrollment form locked)"}
            </p>
          </div>
        </div>

        {/* Quick Demo Switcher between ATO with permission and ATO without permission */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs">
          <span className="text-[10px] uppercase font-bold text-slate-400 px-2">Switch ATO:</span>
          <button
            type="button"
            onClick={() => {
              UserManager.setActiveAtoUser("usr_ato_01");
              setActiveAto(UserManager.getActiveAtoUser());
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeAto.id === "usr_ato_01"
                ? "bg-indigo-900 text-cyan-300 shadow-sm"
                : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            Capt. Thorne (Can add users)
          </button>
          <button
            type="button"
            onClick={() => {
              UserManager.setActiveAtoUser("usr_ato_03");
              setActiveAto(UserManager.getActiveAtoUser());
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeAto.id === "usr_ato_03"
                ? "bg-indigo-900 text-cyan-300 shadow-sm"
                : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            Gerhard Botha (Cant add users)
          </button>
        </div>
      </div>

      {/* Invite Cadet Box OR Inaccessible Locked Card */}
      {canAddUsers ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-6 shadow-card">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-indigo-950 dark:text-white flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              Assign Flight School Seat & Provision Cadet Credentials
            </h3>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-cyan-700 dark:text-cyan-400 font-semibold hidden sm:inline">
                180-Day Access Pass • Email Automated
              </span>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-cyan-50 dark:hover:bg-cyan-950/40 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer transition-colors shadow-2xs">
                <UploadCloud className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                <span>Upload Cadets (CSV)</span>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={handleCsvUpload}
                />
              </label>
            </div>
          </div>

          {inviteSuccess && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2 font-semibold animate-fadeIn">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
              <span>Cadet seat created and active! Onboarding email with credentials dispatched successfully.</span>
            </div>
          )}

          {inviteEmailError && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 text-xs flex items-center gap-2 font-semibold animate-fadeIn">
              <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 flex-shrink-0" />
              <span>{inviteEmailError}</span>
            </div>
          )}

          <form onSubmit={handleInvite} className="space-y-4">
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block mb-1">
                  Cadet Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  placeholder="e.g. Johan Botha"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block mb-1">
                  Cadet Email Address <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => {
                    setInviteEmailError(null);
                    setInviteEmail(e.target.value);
                  }}
                  placeholder="cadet@aviation.co.za"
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

            {/* Subject Assignment Checkbox Grid for Cadet */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                    <span>Assigned Syllabus Subjects <span className="text-rose-500">*</span></span>
                  </label>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Select which PPL(H) theoretical subjects apply to this cadet (ATO curriculum governance).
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

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <Mail className="w-4 h-4 text-cyan-600 dark:text-cyan-400 flex-shrink-0" />
                <span>
                  The created password will be <strong>included in the automated onboarding email</strong> dispatched to the cadet.
                </span>
              </div>

              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-cyan-400 font-bold text-xs flex items-center justify-center gap-2 transition-colors shadow-sm self-start sm:self-auto cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Enroll Cadet & Send Credentials</span>
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="bg-red-500/10 dark:bg-red-950/40 rounded-2xl border-2 border-red-500/40 p-6 sm:p-8 text-center space-y-4 animate-fadeIn shadow-card">
          <div className="w-14 h-14 rounded-2xl bg-red-100 dark:bg-red-950 text-red-600 dark:text-red-400 mx-auto flex items-center justify-center shadow-inner">
            <Ban className="w-8 h-8" />
          </div>
          <div className="max-w-md mx-auto space-y-1.5">
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200">
              ACCESS LEVEL: CANT ADD USERS
            </span>
            <h3 className="text-lg font-black text-slate-900 dark:text-white">
              Student / Cadet Enrollment Inaccessible
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Your ATO account (<strong>{activeAto.name}</strong>) has the <strong>&quot;Cant add users&quot;</strong> permission level. You cannot access the student/cadet enrollment form or provision new flight school credentials.
            </p>
          </div>
          <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-red-300 dark:border-red-800/80 text-xs text-red-700 dark:text-red-300 max-w-sm mx-auto font-semibold">
            Contact your Operations Super Admin to enable student/cadet provisioning privileges for this ATO.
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
                  <span className="font-bold text-slate-900 dark:text-slate-100">{dispatchedEmail.atoName} &lt;cfi@pretoriahelicopters.co.za&gt;</span>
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
                      <span>Cadet Access Credentials</span>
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
                  <p className="font-semibold text-slate-800 dark:text-slate-200">Pretoria Helicopter Training Academy Flight Deck</p>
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

      {/* Roster Cards List */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 shadow-card overflow-hidden">
        <div className="p-6 border-b border-canvas-border dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-bold text-indigo-950 dark:text-white text-base">Active Enrolled Cadets ({students.length})</h3>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
            {activeAto.ato_name || activeAto.flightSchool || "Flight Academy Cohort"}
          </span>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {students.length === 0 ? (
            <div className="p-12 text-center text-slate-400 text-xs">
              <Users className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
              <p className="font-semibold text-slate-700 dark:text-slate-300 text-sm">No student cadets enrolled yet.</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Use the enrollment form above to register and invite flight school candidates.</p>
            </div>
          ) : (
            students.map((st) => {
            const isCleared = st.overallScore >= 75;
            const isViewingPassword = viewingPasswordStudentId === st.id;
            const isRevoked = st.status === "REVOKED" || st.status === "SUSPENDED";
            const isPaused = st.status === "PAUSED";
            const daysRemaining = st.daysRemaining ?? 0;

            return (
              <div key={st.id} className="p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDossierStudent(st)}
                      className="font-bold text-slate-900 dark:text-slate-100 text-base hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors flex items-center gap-1.5 cursor-pointer text-left group"
                      title="Click cadet name to view 8-subject performance & test records"
                    >
                      <span className="group-hover:underline">{st.name}</span>
                      <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-cyan-500 opacity-60" />
                    </button>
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
                    {isCleared && (
                      <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300">
                        CLEARED ≥ 75%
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

                  {/* Assigned Subjects Count & Quick Edit for ATO */}
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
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
                  </div>

                  <div className="mt-3 flex items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
                    <span>Mocks: <strong className="text-slate-900 dark:text-white">{st.completedMocks}</strong></span>
                    <span>•</span>
                    <span>Study Time: <strong className="text-slate-900 dark:text-white">{st.totalStudyHours} hrs</strong></span>
                    <span>•</span>
                    <span>Overall: <strong className={isCleared ? "text-emerald-700 dark:text-emerald-400" : "text-amber-700 dark:text-amber-400"}>{st.overallScore.toFixed(1)}%</strong></span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {/* ATO Revoke / Reinstate Controls */}
                  {isRevoked ? (
                    <button
                      type="button"
                      onClick={() => handleReinstateStudentAccess(st.id)}
                      className="px-3 py-1.5 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                      title="Reinstate cadet ground school access"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Reinstate Access</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleRevokeStudentAccess(st.id, st.name)}
                      className="px-3 py-1.5 rounded-xl border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                      title="Revoke cadet ground school access"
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
                    title="Add 30 study days to cadet pass"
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
    </div>

      {/* Edit Cadet Assigned Subjects Modal */}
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

      {/* Student Performance Dossier Modal (8 Core PPL-H Subjects & Test Records) */}
      <StudentPerformanceDossierModal
        student={dossierStudent}
        isOpen={!!dossierStudent}
        onClose={() => setDossierStudent(null)}
      />
    </div>
  );
}
