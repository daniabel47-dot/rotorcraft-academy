"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ProfileManager } from "@/lib/profileManager";
import { UserManager, INITIAL_SYSTEM_USERS } from "@/lib/userManager";
import { openContactAtoModal } from "@/components/student/ContactAtoModal";
import { SUBJECTS } from "@/lib/data/subjects";
import { getRecommendedSubjects, getSubjectOverviewMeta } from "@/lib/data/subjectOverviews";
import { formatExamDate, getSubjectScheduleInfo } from "@/lib/studyReminders";
import { ThemeToggle } from "@/components/ThemeToggle";
import { SubjectCode, UserProfile } from "@/types";
import { 
  User, 
  Bell,
  X,
  ShieldCheck, 
  Flame, 
  Building2, 
  Clock, 
  CreditCard, 
  Lock,
  LogOut,
  Edit3,
  CheckCircle2,
  Calendar,
  Compass,
  Phone,
  Mail,
  Award,
  Sun,
  Moon,
  Sparkles,
  Save,
  RotateCcw,
  Zap,
  PauseCircle,
  ExternalLink,
  Layers,
  ArrowRight
} from "lucide-react";

const ATO_OPTIONS = [
  "Henley Air Flight Training",
];

const HELICOPTER_TYPES = [
  "Robinson R22 Beta II",
  "Robinson R44 Raven II",
  "Bell 206B JetRanger",
  "Guimbal Cabri G2",
  "Airbus H125 (AS350 B3e)",
  "Schweizer S300C",
];

export default function StudentAccountPage() {
  const [profile, setProfile] = useState<UserProfile>(() => ProfileManager.getProfile());
  const [isEditing, setIsEditing] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const daysRemaining = ProfileManager.getDaysRemaining(profile);
  const isExpiringSoon = daysRemaining <= 10 && daysRemaining > 0 && profile.status === "ACTIVE";
  const isPaused = profile.status === "PAUSED" || daysRemaining <= 0;

  // Form states
  const [name, setName] = useState(profile.name || "");
  const [email, setEmail] = useState(profile.email || "");
  const [phone, setPhone] = useState(profile.phone || "");
  const [splNumber, setSplNumber] = useState(profile.splNumber || "");
  const [flightSchool, setFlightSchool] = useState(profile.flightSchool || ATO_OPTIONS[0]);
  const [primaryHelicopter, setPrimaryHelicopter] = useState(profile.primaryHelicopter || HELICOPTER_TYPES[1]);
  const [targetExamDate, setTargetExamDate] = useState(profile.targetExamDate || "");
  const [targetPassMark, setTargetPassMark] = useState(profile.targetPassMark || 85);
  const [studentFlightHours, setStudentFlightHours] = useState(profile.student_flight_hours ?? 0);
  const [bio, setBio] = useState(profile.bio || "");

  useEffect(() => {
    const sync = () => {
      const p = ProfileManager.getProfile();
      setProfile(p);
      setName(p.name || "");
      setEmail(p.email || "");
      setPhone(p.phone || "");
      setSplNumber(p.splNumber || "");
      setFlightSchool(p.flightSchool || ATO_OPTIONS[0]);
      setPrimaryHelicopter(p.primaryHelicopter || HELICOPTER_TYPES[1]);
      setTargetExamDate(p.targetExamDate || "");
      setTargetPassMark(p.targetPassMark || 85);
      setStudentFlightHours(p.student_flight_hours ?? 0);
      setBio(p.bio || "");
    };

    sync();
    window.addEventListener("rotorcraft_profile_updated", sync);
    window.addEventListener("rotorcraft_users_updated", sync);
    return () => {
      window.removeEventListener("rotorcraft_profile_updated", sync);
      window.removeEventListener("rotorcraft_users_updated", sync);
    };
  }, []);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();

    if (profile.role === "ADMIN") {
      // Admins only save personal info, never student pilot fields
      const updated = ProfileManager.saveProfile({
        name,
        email,
        phone,
        bio,
      });
      setProfile(updated);
      setIsEditing(false);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 5000);
      return;
    }

    const updated = ProfileManager.saveProfile({
      name,
      email,
      phone,
      splNumber,
      flightSchool: profile.flightSchool || ATO_OPTIONS[0],
      ato_name: profile.ato_name || (profile.flightSchool || ATO_OPTIONS[0]).replace(/\s*\[.*\]$/, ""),
      primaryHelicopter,
      targetExamDate,
      targetPassMark: Number(targetPassMark),
      student_flight_hours: Number(studentFlightHours),
      bio,
    });

    setProfile(updated);
    setIsEditing(false);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 5000);
  };

  const handleCancel = () => {
    setName(profile.name || "");
    setEmail(profile.email || "");
    setPhone(profile.phone || "");
    setSplNumber(profile.splNumber || "");
    setFlightSchool(profile.flightSchool || ATO_OPTIONS[0]);
    setPrimaryHelicopter(profile.primaryHelicopter || HELICOPTER_TYPES[1]);
    setTargetExamDate(profile.targetExamDate || "");
    setTargetPassMark(profile.targetPassMark || 85);
    setStudentFlightHours(profile.student_flight_hours ?? 0);
    setBio(profile.bio || "");
    setIsEditing(false);
  };

  const isAdmin = profile.role === "ADMIN";
  const isAtoManager = profile.role === "ATO_MANAGER";

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fadeIn pb-12">
      {/* Admin Role Awareness Banner */}
      {isAdmin && (
        <div className="p-5 rounded-2xl bg-gradient-to-r from-indigo-950 via-indigo-900 to-indigo-950 border-2 border-cyan-400/50 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-5 animate-fadeIn">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-400 flex items-center justify-center flex-shrink-0 mt-0.5">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-400 text-indigo-950 uppercase">
                  Super Admin Session
                </span>
                <span className="text-xs text-cyan-300 font-semibold">• Platform Operations Account</span>
              </div>
              <h2 className="text-base font-black text-white mt-1">
                You are currently viewing the Student Portal as an Administrator ({profile.name})
              </h2>
              <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
                Student credentials (SACAA SPL License number, logged flight training hours, training aircraft endorsements, and ground theory study targets) do not apply to administrator accounts. Manage administrator settings below.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 self-stretch md:self-auto shrink-0">
            <Link
              href="/admin/account"
              className="flex-1 md:flex-none px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-glow"
            >
              <span>Admin Settings & Security →</span>
            </Link>
          </div>
        </div>
      )}

      {/* ATO Manager Role Awareness Banner */}
      {isAtoManager && (
        <div className="p-5 rounded-2xl bg-indigo-900/40 border border-cyan-500/30 text-white shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-4 animate-fadeIn">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center flex-shrink-0 mt-0.5">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                ATO Instructor Profile Active
              </div>
              <div className="text-sm font-black text-white mt-0.5">
                Flight School Supervision Account ({profile.name})
              </div>
              <p className="text-xs text-slate-300 mt-1 max-w-2xl">
                Flight school seat allocations, student cohort rosters, and ATO operations are managed in your ATO Supervision Portal.
              </p>
            </div>
          </div>
          <div className="shrink-0">
            <Link
              href="/ato/account"
              className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-sm"
            >
              <span>ATO School Settings →</span>
            </Link>
          </div>
        </div>
      )}

      {/* Top Banner with Edit & Mode Actions */}
      <div className="bg-white rounded-2xl border border-canvas-border p-6 sm:p-8 shadow-card flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className={`font-mono text-xs font-bold px-2 py-0.5 rounded uppercase ${
              isAdmin ? "bg-amber-100 text-amber-900" : isAtoManager ? "bg-cyan-100 text-cyan-900" : "bg-cyan-100 text-cyan-900"
            }`}>
              {isAdmin ? "Platform Operations" : isAtoManager ? "Flight School Instructor" : "Pilot Credentials"}
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className={`text-xs font-semibold ${isAdmin ? "text-indigo-700" : isAtoManager ? "text-cyan-700" : "text-emerald-700"}`}>
              {isAdmin ? "Operations Super Administrator" : isAtoManager ? "SACAA Certified Ground Instructor" : "Verified SACAA PPL(H) Candidate"}
            </span>
          </div>
          <h1 className="text-2xl font-black text-indigo-950 tracking-tight">
            {isAdmin ? "Administrator Session Profile" : isAtoManager ? "Flight Instructor Profile" : "Student Profile & Operations Settings"}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {isAdmin 
              ? "System profile settings. To manage administrator security, question bank access, and platform permissions, visit Administrator Settings."
              : isAtoManager
              ? "Ground school instructor credentials and flight school affiliation."
              : "Manage your personal pilot credentials, training helicopter type endorsement, and flight deck visual theme."}
          </p>
        </div>

        {!isEditing && (
          <div className="flex items-center gap-3 w-full sm:w-auto">
            {isAdmin ? (
              <Link
                href="/admin/account"
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-white font-bold text-xs shadow-sm transition-all"
              >
                <ShieldCheck className="w-4 h-4 text-cyan-400" />
                <span>Admin Settings Console</span>
              </Link>
            ) : (
              <button
                onClick={() => setIsEditing(true)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs shadow-glow transition-all"
              >
                <Edit3 className="w-4 h-4" />
                <span>Edit Profile</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Display Appearance (Day / Night Mode) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-5 sm:p-6 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-indigo-950/80 border border-amber-200/80 dark:border-indigo-800/80 text-amber-500 dark:text-cyan-400 flex items-center justify-center flex-shrink-0">
            <Sun className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-indigo-950 dark:text-white">
              Display Appearance (Day / Night Mode)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Choose between bright Day Mode and low-glare Night Mode for your cockpit study environment.
            </p>
          </div>
        </div>
        <div className="flex-shrink-0 self-start sm:self-center">
          <ThemeToggle variant="segmented" />
        </div>
      </div>

      {/* Save Success Alert */}
      {saveSuccess && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-semibold flex items-center justify-between gap-3 animate-fadeIn">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
            <span>Profile successfully updated! Your details are synchronized across all system portals.</span>
          </div>
          <button onClick={() => setSaveSuccess(false)} className="text-emerald-700 hover:text-emerald-950 font-bold">
            ×
          </button>
        </div>
      )}

      {/* Profile Card / Form */}
      <div className="bg-white rounded-2xl border border-canvas-border p-6 sm:p-8 shadow-card space-y-6">
        <form onSubmit={handleSaveProfile} className="space-y-6">
          {/* Header Profile Info */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-canvas-border">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-indigo-900 text-cyan-400 flex items-center justify-center font-bold text-2xl border-2 border-cyan-400/40 shadow-sm flex-shrink-0">
                {profile.avatarInitials || (isAdmin ? "RO" : "CM")}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl sm:text-2xl font-black text-indigo-950 tracking-tight">
                    {profile.name}
                  </h2>
                  <span className={`text-[10px] font-bold font-mono px-2 py-0.5 rounded ${
                    isAdmin
                      ? "bg-indigo-100 text-indigo-800"
                      : isAtoManager
                      ? "bg-cyan-100 text-cyan-800"
                      : "bg-emerald-100 text-emerald-800"
                  }`}>
                    {isAdmin ? "SUPER ADMIN" : isAtoManager ? "ATO INSTRUCTOR" : "SPL ACTIVE"}
                  </span>
                </div>
                <div className="text-xs text-slate-500 font-mono mt-0.5 flex flex-wrap items-center gap-2">
                  <span>{profile.email}</span>
                  <span>•</span>
                  <span className="text-cyan-700 font-semibold">
                    {isAdmin 
                      ? (profile.flightSchool || "Operations HQ") 
                      : isAtoManager 
                      ? (profile.cfiLicenseNumber || profile.flightSchool || "ATO Staff") 
                      : (profile.splNumber || "SACAA Candidate")}
                  </span>
                </div>
              </div>
            </div>

            {isEditing && (
              <div className="flex items-center gap-2 self-end sm:self-auto">
                <button
                  type="button"
                  onClick={handleCancel}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-colors"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Changes</span>
                </button>
              </div>
            )}
          </div>

          {/* Section 1: Personal & Contact Information */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
              <User className="w-4 h-4 text-cyan-600" />
              <span>Personal & Contact Information</span>
            </h3>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                  Full Name
                </label>
                {isEditing ? (
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900 bg-white focus:outline-none focus:border-cyan-500"
                  />
                ) : (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900">
                    {profile.name}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                  Email Address
                </label>
                {isEditing ? (
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900 bg-white focus:outline-none focus:border-cyan-500"
                  />
                ) : (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    <span>{profile.email}</span>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                  Phone / Mobile Number
                </label>
                {isEditing ? (
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+27 82 000 0000"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900 bg-white focus:outline-none focus:border-cyan-500"
                  />
                ) : (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span>{profile.phone || "Not specified"}</span>
                  </div>
                )}
              </div>

              {/* Admin vs Student distinction for Field 4 */}
              {isAdmin ? (
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                    System Role / Authority
                  </label>
                  <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-xs font-mono font-bold text-indigo-900 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-cyan-600" />
                    <span>OPERATIONS SUPER ADMIN</span>
                  </div>
                </div>
              ) : isAtoManager ? (
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                    CFI / Instructor License #
                  </label>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono font-bold text-cyan-800">
                    {profile.cfiLicenseNumber || "SACAA-CPL-H-VERIFIED"}
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                    SACAA Student Pilot License (SPL)
                  </label>
                  {isEditing ? (
                    <input
                      type="text"
                      value={splNumber}
                      onChange={(e) => setSplNumber(e.target.value)}
                      placeholder="SACAA-SPL-XXXXXX"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-mono font-bold text-slate-900 bg-white focus:outline-none focus:border-cyan-500"
                    />
                  ) : (
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono font-bold text-cyan-800">
                      {profile.splNumber || "Not Issued / Pending"}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Section 2: Aviation Academy & Flight Endorsements (Students) vs Operations Authority (Admins) */}
          {isAdmin ? (
            <div className="space-y-4 pt-4 border-t border-canvas-border">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-cyan-600" />
                <span>Platform Governance & Operations Authority</span>
              </h3>

              <div className="p-4 rounded-xl bg-indigo-50/50 border border-indigo-200 text-xs text-indigo-950 space-y-3">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Operations Division</span>
                    <span className="font-bold text-slate-900 text-xs mt-0.5 block">{profile.flightSchool || "Rotorcraft Academy Operations HQ"}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">User Provisioning</span>
                    <span className="font-bold text-emerald-700 text-xs mt-0.5 block">Authorized (Admins, ATOs, Students)</span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed pt-2 border-t border-indigo-100">
                  Student training criteria (SPL licenses, dual/solo logged flight hours, and helicopter type endorsements) do not apply to administrator profiles. To manage administrator passwords, security, and system configuration, use Administrator Settings.
                </p>
                <div className="pt-1">
                  <Link
                    href="/admin/account"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-700 hover:text-cyan-900 underline"
                  >
                    <span>Manage Administrator Settings in Console</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4 pt-4 border-t border-canvas-border">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                <Compass className="w-4 h-4 text-cyan-600" />
                <span>Aviation Academy & Training Helicopter Endorsement</span>
              </h3>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                      Enrolled Flight School (ATO)
                    </label>
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                      <Lock className="w-2.5 h-2.5 text-slate-500" /> Super Admin Controlled
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-100/90 border border-slate-200 text-xs font-bold text-slate-800 flex items-center justify-between shadow-2xs">
                    <div className="flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-indigo-900 shrink-0" />
                      <span>{profile.flightSchool || ATO_OPTIONS[0]}</span>
                    </div>
                    <span title="Locked: Flight school affiliation can only be changed by Super Admin">
                      <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Enrolled flight school cannot be modified by students. Contact your flight school administrator or Super Admin for seat reassignments.
                  </p>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                    Primary Training Helicopter
                  </label>
                  {isEditing ? (
                    <select
                      value={primaryHelicopter}
                      onChange={(e) => setPrimaryHelicopter(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900 bg-white focus:outline-none focus:border-cyan-500"
                    >
                      {HELICOPTER_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900">
                      🚁 {profile.primaryHelicopter || "Not specified (Click Edit to Select)"}
                    </div>
                  )}
                </div>

                <div className="md:col-span-2 pt-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-2.5">
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-cyan-600" />
                      <span>Individual SACAA Subject Exam Dates (Triggers 14-Day Daily Study Reminders)</span>
                    </label>
                    <span className="text-[10px] font-mono text-slate-400">
                      Auto-saves per subject
                    </span>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {(profile.assignedSubjects && profile.assignedSubjects.length > 0
                      ? getRecommendedSubjects(SUBJECTS).filter((s) => profile.assignedSubjects!.includes(s.code))
                      : getRecommendedSubjects(SUBJECTS)
                    ).map((sub) => {
                      const subDate = profile.subjectExamDates?.[sub.code] || "";
                      const sched = getSubjectScheduleInfo(sub.code, subDate || undefined);
                      const meta = getSubjectOverviewMeta(sub.code);
                      if (sub.isComingSoon) {
                        return (
                          <div
                            key={sub.code}
                            className="p-3 rounded-xl bg-slate-100/80 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 opacity-75 space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 flex-shrink-0">
                                  {meta ? String(meta.sequenceNumber).padStart(2, "0") : sub.code}
                                </span>
                                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 truncate">
                                  {meta?.displayTitle || sub.shortName}
                                </span>
                              </div>
                              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 uppercase flex-shrink-0">
                                Coming Soon
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-400 dark:text-slate-500 py-1">
                              Resources coming soon
                            </div>
                          </div>
                        );
                      }
                      return (
                        <div
                          key={sub.code}
                          className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-900 text-cyan-400 flex-shrink-0">
                                {meta ? String(meta.sequenceNumber).padStart(2, "0") : sub.code}
                              </span>
                              <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                                {meta?.displayTitle || sub.shortName}
                              </span>
                            </div>
                            {sched.isScheduled && (
                              <span
                                className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded flex-shrink-0 ${
                                  sched.urgency === "URGENT" || sched.urgency === "OVERDUE"
                                    ? "bg-rose-100 text-rose-700"
                                    : sched.urgency === "HIGH"
                                    ? "bg-amber-100 text-amber-800"
                                    : sched.urgency === "MEDIUM"
                                    ? "bg-cyan-100 text-cyan-800"
                                    : "bg-slate-200 text-slate-600"
                                }`}
                              >
                                {sched.isReminderActive && <Bell className="w-2.5 h-2.5 inline mr-0.5" />}
                                {sched.statusLabel}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="date"
                              value={subDate}
                              onChange={(e) => {
                                const nextDates: Partial<Record<SubjectCode, string>> = {
                                  ...(profile.subjectExamDates || {}),
                                };
                                if (e.target.value.trim()) {
                                  nextDates[sub.code] = e.target.value.trim();
                                } else {
                                  delete nextDates[sub.code];
                                }
                                const saved = ProfileManager.saveProfile({ subjectExamDates: nextDates });
                                setProfile(saved);
                              }}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500 cursor-pointer"
                            />
                            {subDate && (
                              <button
                                type="button"
                                onClick={() => {
                                  const nextDates: Partial<Record<SubjectCode, string>> = {
                                    ...(profile.subjectExamDates || {}),
                                  };
                                  delete nextDates[sub.code];
                                  const saved = ProfileManager.saveProfile({ subjectExamDates: nextDates });
                                  setProfile(saved);
                                }}
                                title={`Clear ${sub.shortName} exam date`}
                                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-600 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                          {sched.isReminderActive && (
                            <p className="text-[10px] text-cyan-700 dark:text-cyan-300 font-semibold">
                              Daily reminder active • {formatExamDate(subDate)}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                    Target Pass Mark (%)
                  </label>
                  {isEditing ? (
                    <input
                      type="number"
                      min={75}
                      max={100}
                      value={targetPassMark}
                      onChange={(e) => setTargetPassMark(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900 bg-white focus:outline-none focus:border-cyan-500"
                    />
                  ) : (
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-emerald-700 flex items-center gap-2">
                      <Award className="w-4 h-4 text-emerald-600" />
                      <span>{profile.targetPassMark || 85}% (SACAA Min: 75%)</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Section 3: Pilot Biography / Notes */}
          <div className="space-y-2 pt-4 border-t border-canvas-border">
            <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider">
              {isAdmin ? "Administrator Operations Profile & Focus Notes" : "Pilot Biography & Theoretical Focus Areas"}
            </label>
            {isEditing ? (
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder={isAdmin ? "System operational notes..." : "Share your rotorcraft flight training goals, logged hours, or specific ground school objectives..."}
                className="w-full p-3 rounded-xl border border-slate-300 text-xs font-medium text-slate-900 bg-white focus:outline-none focus:border-cyan-500 leading-relaxed"
              />
            ) : (
              <p className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
                {profile.bio || (isAdmin ? "Platform Super Admin managing rotary ground school syllabus and question banks." : "No pilot biography provided yet.")}
              </p>
            )}
          </div>

          {/* Save Action Bar (Shown when editing) */}
          {isEditing && (
            <div className="pt-4 border-t border-canvas-border flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={handleCancel}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Discard Changes
              </button>
              <button
                type="submit"
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs shadow-glow transition-all"
              >
                <Save className="w-4 h-4" />
                <span>Save Profile Changes</span>
              </button>
            </div>
          )}
        </form>

        {/* Access Pass & Security Status */}
        <div className="pt-6 border-t border-canvas-border space-y-4">
          {isAdmin ? (
            <div className="p-4 rounded-xl bg-indigo-950 text-white border border-indigo-800">
              <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-cyan-400" />
                  <span className="font-bold uppercase tracking-wider text-slate-300">Platform Super Admin Entitlement</span>
                </div>
                <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500 text-indigo-950">
                  SYSTEM ACTIVE
                </span>
              </div>
              <div className="text-sm font-black text-white">
                Rotorcraft Operations Super Admin Authority
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Full authority across Question Bank (CRUD), RAG Vector Store, and Multi-ATO supervision.
              </p>
              <div className="mt-3 pt-3 border-t border-indigo-900 flex items-center gap-2">
                <Link
                  href="/admin/dashboard"
                  className="px-3.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs flex items-center gap-1.5 transition-colors shadow-sm"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Open Super Admin Console</span>
                </Link>
                <Link
                  href="/admin/account"
                  className="px-3.5 py-1.5 rounded-lg bg-indigo-900 hover:bg-indigo-800 border border-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 transition-colors"
                >
                  <Lock className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Admin Credentials & Settings</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              <div className={`p-4 rounded-xl border ${
                profile.status === "REVOKED" || profile.status === "SUSPENDED" 
                  ? "bg-red-500/10 dark:bg-red-950/40 border-red-500/40" 
                  : profile.status === "PAUSED" 
                  ? "bg-amber-500/10 dark:bg-amber-950/40 border-amber-500/40" 
                  : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700"
              }`}>
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
                  <div className="flex items-center gap-2">
                    <Flame className="w-4 h-4 text-cyan-500" />
                    <span>Current Subscription Pass</span>
                  </div>
                  {profile.status === "REVOKED" || profile.status === "SUSPENDED" ? (
                    <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-red-600 text-white">REVOKED</span>
                  ) : profile.status === "PAUSED" ? (
                    <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500 text-white">
                      {daysRemaining <= 0 ? "EXPIRED" : "PAUSED"}
                    </span>
                  ) : isExpiringSoon ? (
                    <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500 text-white animate-pulse">
                      EXPIRING ({daysRemaining}d)
                    </span>
                  ) : (
                    <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-600 text-white">ACTIVE</span>
                  )}
                </div>
                <div className="font-bold text-base text-slate-900 dark:text-white">
                  {profile.active_pass_type?.replace("_", " ") || "SACAA PPL(H) Ground School Pass"}
                </div>
                <div className={`text-[11px] font-mono font-semibold mt-1 ${
                  profile.status === "REVOKED" || profile.status === "SUSPENDED" 
                    ? "text-red-600 dark:text-red-400" 
                    : profile.status === "PAUSED" || isExpiringSoon
                    ? "text-amber-600 dark:text-amber-400" 
                    : "text-emerald-700 dark:text-emerald-400"
                }`}>
                  {profile.status === "REVOKED" || profile.status === "SUSPENDED" 
                    ? "Access revoked by flight administration / ATO" 
                    : profile.status === "PAUSED" 
                    ? (daysRemaining <= 0 ? "Pass expired (0 days remaining) — ATO renewal required" : "Pass frozen - no time lost during pause") 
                    : isExpiringSoon
                    ? `Expiring Soon (${daysRemaining} Days Remaining — Contact your ATO)`
                    : `Active (${daysRemaining} Days Remaining)`}
                </div>

                {/* Pass Actions: Available in all states */}
                {!isExpiringSoon && !isPaused && (
                  <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openContactAtoModal({ mode: "SELF_CHECKOUT" })}
                      className="px-3.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      <span>Extend License</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openContactAtoModal({ mode: "REQUEST" })}
                      className="px-3.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      <span>Contact ATO</span>
                    </button>
                  </div>
                )}

                {/* 10-Day Expiry Warning Box with Direct ATO Contact & Instant Self-Checkout */}
                {isExpiringSoon && (
                  <div className="mt-3 p-3 rounded-xl bg-amber-500/20 dark:bg-amber-950/60 border border-amber-500/50 text-amber-900 dark:text-amber-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 animate-fadeIn">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 animate-pulse" />
                      <div>
                        <p className="font-bold">Pass Expiring in {daysRemaining} {daysRemaining === 1 ? "Day" : "Days"}</p>
                        <p className="text-[10px] text-amber-800 dark:text-amber-300">Contact your ATO for additional days or extend directly with instant activation.</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => openContactAtoModal({ mode: "REQUEST" })}
                        className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] flex items-center justify-center gap-1.5 transition-colors flex-shrink-0 cursor-pointer shadow-xs"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>Contact ATO</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openContactAtoModal({ mode: "SELF_CHECKOUT" })}
                        className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-[11px] flex items-center justify-center gap-1.5 transition-colors flex-shrink-0 cursor-pointer shadow-xs"
                      >
                        <Zap className="w-3.5 h-3.5" />
                        <span>Extend License</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Paused / Expired Box with Direct Actions */}
                {isPaused && (
                  <div className="mt-3 p-3 rounded-xl bg-rose-500/15 dark:bg-rose-950/60 border border-rose-500/40 text-rose-950 dark:text-rose-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 animate-fadeIn">
                    <div className="flex items-center gap-2">
                      <PauseCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                      <div>
                        <p className="font-bold">{daysRemaining <= 0 ? "Pass Expired (0 Days Remaining)" : "Pass On Hold"}</p>
                        <p className="text-[10px] text-rose-800 dark:text-rose-300">Request extension from your flight school or extend your license directly to resume study.</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => openContactAtoModal({ mode: "REQUEST" })}
                        className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] flex items-center justify-center gap-1.5 transition-colors flex-shrink-0 cursor-pointer shadow-xs"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>Contact ATO</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openContactAtoModal({ mode: "SELF_CHECKOUT" })}
                        className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-[11px] flex items-center justify-center gap-1.5 transition-colors flex-shrink-0 cursor-pointer shadow-xs"
                      >
                        <Zap className="w-3.5 h-3.5" />
                        <span>Extend License</span>
                      </button>
                    </div>
                  </div>
                )}

                {profile.statusReason && profile.status !== "ACTIVE" && (
                  <div className="text-[10px] text-slate-600 dark:text-slate-300 mt-2 p-2 rounded bg-white/70 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-700/60 italic">
                    Note: &quot;{profile.statusReason}&quot;
                  </div>
                )}
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                  <Building2 className="w-4 h-4 text-indigo-900" />
                  <span>SACAA Audit Compliance</span>
                </div>
                <div className="font-bold text-base text-slate-900">
                  CAR 61.02 Certified
                </div>
                <div className="text-[11px] font-mono text-emerald-600 font-semibold mt-1">
                  Verified Ground School Records
                </div>
              </div>
            </div>
          )}

          {/* Security & Concurrent Session Notice (PRD 3.3) */}
          <div className="p-4 rounded-xl bg-indigo-50/60 border border-indigo-100 text-xs text-indigo-950 leading-relaxed">
            <p className="font-semibold mb-1 flex items-center gap-2">
              <Lock className="w-4 h-4 text-cyan-600" />
              <span>Single-Student Concurrent Session Protection Active (PRD 3.3)</span>
            </p>
            <p className="text-slate-600">
              In accordance with SACAA ATO audit requirements, each student pass is strictly bound to one active test session. Simultaneous logins from multiple devices are blocked to protect exam integrity.
            </p>
          </div>

          <div className="flex justify-end pt-2">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 font-semibold text-xs border border-red-200 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out of Active Session</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
