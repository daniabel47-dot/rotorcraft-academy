"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ProfileManager } from "@/lib/profileManager";
import { UserProfile } from "@/types";
import { 
  User, 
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
  RotateCcw
} from "lucide-react";

const ATO_OPTIONS = [
  "Pretoria Helicopter Training Academy [ATO 0184]",
  "Cape Town Helicopters Flight Academy [ATO 0192]",
  "Hover Dynamics Flight Training [ATO 0140]",
  "Starlite Aviation Academy [ATO 0014]",
  "Durban Helicopter Flight School [ATO 0210]",
  "Base 4 Aviation Academy [ATO 0098]",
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
  const [profile, setProfile] = useState<UserProfile>(ProfileManager.getProfile());
  const [isEditing, setIsEditing] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const daysRemaining = ProfileManager.getDaysRemaining(profile);
  const isExpiringSoon = daysRemaining <= 10 && daysRemaining > 0 && profile.status === "ACTIVE";

  // Form states
  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);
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
      setName(p.name);
      setEmail(p.email);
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

    const updated = ProfileManager.saveProfile({
      name,
      email,
      phone,
      splNumber,
      flightSchool,
      ato_name: flightSchool.replace(/\s*\[.*\]$/, ""),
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
    setName(profile.name);
    setEmail(profile.email);
    setPhone(profile.phone || "");
    setSplNumber(profile.splNumber || "");
    setFlightSchool(profile.flightSchool || ATO_OPTIONS[0]);
    setPrimaryHelicopter(profile.primaryHelicopter || HELICOPTER_TYPES[1]);
    setTargetExamDate(profile.targetExamDate || "2026-12-15");
    setTargetPassMark(profile.targetPassMark || 85);
    setStudentFlightHours(profile.student_flight_hours || 24.5);
    setBio(profile.bio || "");
    setIsEditing(false);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fadeIn pb-12">
      {/* Top Banner with Edit & Theme Toggles */}
      <div className="bg-white rounded-2xl border border-canvas-border p-6 sm:p-8 shadow-card flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-cyan-100 text-cyan-900 uppercase">
              Pilot Credentials
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs font-semibold text-emerald-700">Verified SACAA PPL(H) Candidate</span>
          </div>
          <h1 className="text-2xl font-black text-indigo-950 tracking-tight">
            Cadet Profile & Operations Settings
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage your personal pilot credentials, training helicopter type endorsement, and flight deck visual theme.
          </p>
        </div>

        {!isEditing && (
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              onClick={() => setIsEditing(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs shadow-glow transition-all"
            >
              <Edit3 className="w-4 h-4" />
              <span>Edit Profile</span>
            </button>
          </div>
        )}
      </div>

      {/* Save Success Alert */}
      {saveSuccess && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-semibold flex items-center justify-between gap-3 animate-fadeIn">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
            <span>Profile successfully updated! Your details and credentials are synchronized across all training portals.</span>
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
                {profile.avatarInitials || "CM"}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl sm:text-2xl font-black text-indigo-950 tracking-tight">
                    {profile.name}
                  </h2>
                  <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                    SPL ACTIVE
                  </span>
                </div>
                <div className="text-xs text-slate-500 font-mono mt-0.5 flex flex-wrap items-center gap-2">
                  <span>{profile.email}</span>
                  <span>•</span>
                  <span className="text-cyan-700 font-semibold">{profile.splNumber}</span>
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
                    {profile.splNumber || "SACAA-SPL-084920"}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Section 2: Aviation Academy & Flight Endorsement */}
          <div className="space-y-4 pt-4 border-t border-canvas-border">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
              <Compass className="w-4 h-4 text-cyan-600" />
              <span>Aviation Academy & Training Helicopter Endorsement</span>
            </h3>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                  Enrolled Flight School (ATO)
                </label>
                {isEditing ? (
                  <select
                    value={flightSchool}
                    onChange={(e) => setFlightSchool(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900 bg-white focus:outline-none focus:border-cyan-500"
                  >
                    {ATO_OPTIONS.map((ato) => (
                      <option key={ato} value={ato}>
                        {ato}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-indigo-900" />
                    <span>{profile.flightSchool || ATO_OPTIONS[0]}</span>
                  </div>
                )}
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

              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                  Target SACAA Theory Exam Date
                </label>
                {isEditing ? (
                  <input
                    type="date"
                    value={targetExamDate}
                    onChange={(e) => setTargetExamDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900 bg-white focus:outline-none focus:border-cyan-500"
                  />
                ) : (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-cyan-600" />
                    <span>{profile.targetExamDate || "Not scheduled yet"}</span>
                  </div>
                )}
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

          {/* Section 3: Pilot Biography / Training Objectives */}
          <div className="space-y-2 pt-4 border-t border-canvas-border">
            <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider">
              Pilot Biography & Theoretical Focus Areas
            </label>
            {isEditing ? (
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Share your rotorcraft flight training goals, logged hours, or specific ground school objectives..."
                className="w-full p-3 rounded-xl border border-slate-300 text-xs font-medium text-slate-900 bg-white focus:outline-none focus:border-cyan-500 leading-relaxed"
              />
            ) : (
              <p className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
                {profile.bio || "No pilot biography provided yet. Click 'Edit Pilot Profile' to personalize your training goals."}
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

              {/* 10-Day Expiry Warning Box with Direct ATO Contact */}
              {isExpiringSoon && (
                <div className="mt-3 p-3 rounded-xl bg-amber-500/20 dark:bg-amber-950/60 border border-amber-500/50 text-amber-900 dark:text-amber-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 animate-fadeIn">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 animate-pulse" />
                    <div>
                      <p className="font-bold">Pass Expiring in {daysRemaining} {daysRemaining === 1 ? "Day" : "Days"}</p>
                      <p className="text-[10px] text-amber-800 dark:text-amber-300">Contact your ATO for additional days to prevent auto-pause at 0 days.</p>
                    </div>
                  </div>
                  <a
                    href={`mailto:cfi@pretoriahelicopters.co.za?subject=${encodeURIComponent("Request for Pass Extension - " + profile.name)}`}
                    className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] flex items-center justify-center gap-1 transition-colors flex-shrink-0 cursor-pointer"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Contact ATO</span>
                  </a>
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

          {/* Security & Concurrent Session Notice (PRD 3.3) */}
          <div className="p-4 rounded-xl bg-indigo-50/60 border border-indigo-100 text-xs text-indigo-950 leading-relaxed">
            <p className="font-semibold mb-1 flex items-center gap-2">
              <Lock className="w-4 h-4 text-cyan-600" />
              <span>Single-Cadet Concurrent Session Protection Active (PRD 3.3)</span>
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
