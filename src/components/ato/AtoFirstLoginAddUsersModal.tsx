"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { UserManager } from "@/lib/userManager";
import { ProfileManager } from "@/lib/profileManager";
import { NewUserTourManager } from "@/lib/newUserTour";
import { SubjectCode, UserProfile } from "@/types";
import {
  UserPlus,
  Users,
  GraduationCap,
  Building2,
  X,
  RefreshCw,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  ArrowRight,
  FileSpreadsheet,
  Sparkles,
  ShieldCheck,
} from "lucide-react";

const DEFAULT_STUDENT_SUBJECTS: SubjectCode[] = [
  "POF_H",
  "ALW_H",
  "COM_H",
  "ATG_H",
  "HP_H",
  "MET_H",
  "FPP_H",
  "NAV_H",
];

interface AddedUserRecord {
  id: string;
  name: string;
  email: string;
  password: string;
  role: "STUDENT" | "ATO_MANAGER";
}

interface AtoFirstLoginAddUsersModalProps {
  user?: UserProfile | null;
}

function generateStrongPassword(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*";
  let out = "";
  for (let i = 0; i < 12; i++) {
    out += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return out;
}

export function AtoFirstLoginAddUsersModal({ user: propUser }: AtoFirstLoginAddUsersModalProps) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [activeAto, setActiveAto] = useState<UserProfile | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  // Quick-add form state
  const [role, setRole] = useState<"STUDENT" | "ATO_MANAGER">("STUDENT");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [grantCanAddUsers, setGrantCanAddUsers] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [addedUsers, setAddedUsers] = useState<AddedUserRecord[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);

  const resolveActiveAto = useCallback((): UserProfile | null => {
    const loggedIn = UserManager.getCurrentUser() || ProfileManager.getProfile();
    if (!loggedIn || loggedIn.role !== "ATO_MANAGER") {
      return null;
    }
    if (propUser && propUser.role === "ATO_MANAGER") {
      return UserManager.getUserById(propUser.id) || propUser;
    }
    return UserManager.getActiveAtoUser();
  }, [propUser]);

  const syncPromptState = useCallback(() => {
    const resolved = resolveActiveAto();
    setActiveAto(resolved);
    if (!resolved) {
      setIsOpen(false);
      return;
    }
    setIsOpen(NewUserTourManager.isAtoAddUsersPromptActive(resolved, "ATO_MANAGER"));
  }, [resolveActiveAto]);

  useEffect(() => {
    setMounted(true);
    syncPromptState();

    window.addEventListener("rotorcraft_tour_state_changed", syncPromptState);
    window.addEventListener("rotorcraft_users_updated", syncPromptState);
    window.addEventListener("rotorcraft_profile_updated", syncPromptState);
    return () => {
      window.removeEventListener("rotorcraft_tour_state_changed", syncPromptState);
      window.removeEventListener("rotorcraft_users_updated", syncPromptState);
      window.removeEventListener("rotorcraft_profile_updated", syncPromptState);
    };
  }, [syncPromptState]);

  if (!mounted || !isOpen || !activeAto) {
    return null;
  }

  const seatStats = UserManager.getAtoSeatStats(activeAto);
  const isSuperAto = UserManager.isSuperAto(activeAto);
  const schoolName = activeAto.flightSchool || activeAto.ato_name || "Your Flight School";
  const isSelectedRoleAtLimit =
    role === "STUDENT" ? seatStats.isStudentSeatLimitReached : seatStats.isAtoSeatLimitReached;

  const handleClose = () => {
    NewUserTourManager.dismissAtoAddUsersPrompt(activeAto);
    setIsOpen(false);
  };

  const handleGoToFullRoster = () => {
    NewUserTourManager.dismissTour(activeAto);
    setIsOpen(false);
    router.push("/ato/students");
  };

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!UserManager.canUserAddUsers(activeAto)) {
      setErrorMessage("Your account does not have permission to add users.");
      return;
    }

    const freshStats = UserManager.getAtoSeatStats(activeAto);
    if (role === "STUDENT" && freshStats.isStudentSeatLimitReached) {
      setErrorMessage(
        `All ${freshStats.studentSeatsTotal} student seats are currently allocated. You can request additional seats from ATO Account & Profile.`
      );
      return;
    }
    if (role === "ATO_MANAGER" && freshStats.isAtoSeatLimitReached) {
      setErrorMessage(
        `All ${freshStats.atoSeatsTotal} ATO staff seats are currently allocated. You can request additional seats from ATO Account & Profile.`
      );
      return;
    }

    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();

    if (!cleanName) {
      setErrorMessage("Please enter the user's full name.");
      return;
    }
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setErrorMessage("Please enter a valid aviation email address.");
      return;
    }
    if (UserManager.isEmailTaken(cleanEmail)) {
      setErrorMessage("A user with this email address already exists. Emails must be unique.");
      return;
    }
    if (cleanPassword.length < 6) {
      setErrorMessage("Password must be at least 6 characters long.");
      return;
    }

    const resolvedSchool = (activeAto.flightSchool || activeAto.ato_name || "").trim();

    try {
      let created: UserProfile;
      if (role === "ATO_MANAGER") {
        created = UserManager.createUser(
          {
            name: cleanName,
            email: cleanEmail,
            password: cleanPassword,
            initialPassword: cleanPassword,
            role: "ATO_MANAGER",
            status: "ACTIVE",
            phone: "+27 82 000 0000",
            flightSchool: resolvedSchool,
            ato_id: activeAto.ato_id,
            ato_name: resolvedSchool,
            operatingAirfield: activeAto.operatingAirfield,
            primaryHelicopter: "Robinson R44 Raven II",
            access_expires_at: new Date(Date.now() + 365 * 86400000).toISOString(),
            access_until_revoked: true,
            active_pass_type: "ATO_BUNDLE",
            canAddUsers: isSuperAto ? grantCanAddUsers : false,
            canAccessLiveChat: false,
            canUseLiveSupportChat: true,
          },
          activeAto
        );
      } else {
        created = UserManager.createUser(
          {
            name: cleanName,
            email: cleanEmail,
            password: cleanPassword,
            initialPassword: cleanPassword,
            role: "STUDENT",
            status: "ACTIVE",
            phone: "+27 82 000 0000",
            splNumber: "SACAA-SPL-PENDING",
            flightSchool: resolvedSchool,
            ato_id: activeAto.ato_id,
            ato_name: resolvedSchool,
            primaryHelicopter: "Robinson R44 Raven II",
            access_expires_at: "2099-12-31T23:59:59Z",
            access_until_revoked: true,
            active_pass_type: "ATO_BUNDLE",
            isIndependentStudent: false,
            ato_access_status: "APPROVED",
            student_flight_hours: 0,
            readiness_status: "NOT_STARTED",
            assignedSubjects: DEFAULT_STUDENT_SUBJECTS,
            canAccessLiveChat: false,
            canUseLiveSupportChat: true,
          },
          activeAto
        );
      }

      setAddedUsers((prev) => [
        {
          id: created.id,
          name: cleanName,
          email: cleanEmail,
          password: cleanPassword,
          role,
        },
        ...prev,
      ]);
      setFullName("");
      setEmail("");
      setPassword("");
      setGrantCanAddUsers(false);
    } catch (err: any) {
      setErrorMessage(err?.message || "Could not create user. Please check your available seats.");
    }
  };

  const handleCopyCredentials = (item: AddedUserRecord) => {
    const roleLabel = item.role === "ATO_MANAGER" ? "ATO Instructor / Staff" : "Student Pilot (PPL-H)";
    const text =
      `ROTORCRAFT ACADEMY — LOGIN CREDENTIALS\n` +
      `Flight School: ${schoolName}\n` +
      `Role: ${roleLabel}\n` +
      `Name: ${item.name}\n` +
      `Email: ${item.email}\n` +
      `Password: ${item.password}\n` +
      `Sign In: ${typeof window !== "undefined" ? `${window.location.origin}/login` : "https://rotorcraftacademy.co.za/login"}`;
    navigator.clipboard.writeText(text);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId((curr) => (curr === item.id ? null : curr)), 2500);
  };

  const handleCopyAll = () => {
    const origin =
      typeof window !== "undefined" ? `${window.location.origin}/login` : "https://rotorcraftacademy.co.za/login";
    const lines = addedUsers.map(
      (u, idx) =>
        `${idx + 1}. ${u.name} (${u.role === "ATO_MANAGER" ? "ATO Staff" : "Student"})\n` +
        `   Email: ${u.email}\n` +
        `   Password: ${u.password}`
    );
    const text =
      `ROTORCRAFT ACADEMY — NEW USER CREDENTIALS (${schoolName})\n` +
      `Sign In URL: ${origin}\n` +
      `====================================================\n` +
      lines.join("\n\n");
    navigator.clipboard.writeText(text);
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2500);
  };

  return (
    <ModalPortal
      isOpen={true}
      onClose={handleClose}
      maxWidth="max-w-2xl"
      overlayClassName="!bg-slate-950/75"
    >
      <div className="bg-white dark:bg-slate-900 rounded-2xl overflow-hidden flex flex-col">
        {/* Top Accent Bar */}
        <div className="h-1.5 w-full bg-gradient-to-r from-indigo-600 via-cyan-400 to-emerald-400" />

        {/* Header */}
        <div className="px-6 pt-5 pb-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="h-11 w-11 rounded-xl bg-indigo-900 text-cyan-400 flex items-center justify-center flex-shrink-0 shadow-sm">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800">
                  <Sparkles className="w-3 h-3" />
                  Welcome to {schoolName}
                </span>
              </div>
              <h2 className="text-lg font-black text-indigo-950 dark:text-white tracking-tight mt-1">
                Ready to Add Your Students &amp; Instructors?
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                Your ATO portal is live. Add student pilots or additional ATO staff now so they can start studying immediately — or skip and add them anytime from Student Roster.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close Add Users dialog"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer flex-shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {/* Live Seat Availability Bar */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-cyan-50/70 dark:bg-cyan-950/30 border border-cyan-200 dark:border-cyan-800/80 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-cyan-600 dark:text-cyan-400 flex-shrink-0" />
                <div>
                  <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-800 dark:text-cyan-300">
                    Student Seats
                  </div>
                  <div className="text-xs font-extrabold text-indigo-950 dark:text-white">
                    {seatStats.studentSeatsAvailable} available{" "}
                    <span className="font-normal text-slate-500 dark:text-slate-400">
                      ({seatStats.studentSeatsUsed}/{seatStats.studentSeatsTotal})
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/80 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 flex-shrink-0" />
                <div>
                  <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-indigo-800 dark:text-indigo-300">
                    ATO Staff Seats
                  </div>
                  <div className="text-xs font-extrabold text-indigo-950 dark:text-white">
                    {seatStats.atoSeatsAvailable} available{" "}
                    <span className="font-normal text-slate-500 dark:text-slate-400">
                      ({seatStats.atoSeatsUsed}/{seatStats.atoSeatsTotal})
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Role Toggle */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => {
                setRole("STUDENT");
                setErrorMessage(null);
              }}
              className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                role === "STUDENT"
                  ? "bg-white dark:bg-indigo-900 text-indigo-950 dark:text-cyan-300 shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <GraduationCap className="w-4 h-4 text-cyan-500" />
              <span>Add Student Pilot</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setRole("ATO_MANAGER");
                setErrorMessage(null);
              }}
              className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                role === "ATO_MANAGER"
                  ? "bg-white dark:bg-indigo-900 text-indigo-950 dark:text-cyan-300 shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Building2 className="w-4 h-4 text-indigo-500 dark:text-cyan-400" />
              <span>Add ATO Instructor / Staff</span>
            </button>
          </div>

          {/* Error Notice */}
          {errorMessage && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Quick-Add User Form */}
          <form onSubmit={handleAddUser} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {role === "ATO_MANAGER" ? "Instructor / Staff Full Name *" : "Student Full Name *"}
                </label>
                <input
                  type="text"
                  required
                  disabled={isSelectedRoleAtLimit}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={role === "ATO_MANAGER" ? "e.g. Capt. Liam Botha" : "e.g. Sarah Jenkins"}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500 disabled:opacity-50"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {role === "ATO_MANAGER" ? "Instructor Email Address *" : "Student Email Address *"}
                </label>
                <input
                  type="email"
                  required
                  disabled={isSelectedRoleAtLimit}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder={role === "ATO_MANAGER" ? "instructor@flightschool.co.za" : "student@aviation.co.za"}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500 disabled:opacity-50"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Account Password *
                </label>
                <button
                  type="button"
                  disabled={isSelectedRoleAtLimit}
                  onClick={() => {
                    setPassword(generateStrongPassword());
                    setShowPassword(true);
                  }}
                  className="text-[11px] font-semibold text-cyan-600 dark:text-cyan-400 hover:underline inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Generate Strong</span>
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  disabled={isSelectedRoleAtLimit}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full pl-3 pr-9 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500 disabled:opacity-50"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {role === "ATO_MANAGER" && isSuperAto && (
              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={grantCanAddUsers}
                  onChange={(e) => setGrantCanAddUsers(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-cyan-600 focus:ring-cyan-500"
                />
                <div className="text-xs">
                  <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Allow this ATO staff member to add users</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Grants &ldquo;Can add users&rdquo; permission so they can enroll students and staff under {schoolName}.
                  </p>
                </div>
              </label>
            )}

            <button
              type="submit"
              disabled={isSelectedRoleAtLimit}
              className="w-full py-2.5 px-4 rounded-xl bg-indigo-900 hover:bg-indigo-800 disabled:opacity-50 text-cyan-400 font-bold text-xs shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>
                {isSelectedRoleAtLimit
                  ? `${role === "ATO_MANAGER" ? "ATO Staff" : "Student"} Seat Limit Reached`
                  : role === "ATO_MANAGER"
                  ? "Add ATO Instructor / Staff"
                  : "Add Student Pilot (All 8 PPL-H Subjects)"}
              </span>
            </button>
          </form>

          {/* Session Added Users List */}
          {addedUsers.length > 0 && (
            <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/60 dark:bg-emerald-950/25 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-900 dark:text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>
                    {addedUsers.length} {addedUsers.length === 1 ? "User" : "Users"} Added — Ready to Sign In
                  </span>
                </div>
                {addedUsers.length > 1 && (
                  <button
                    type="button"
                    onClick={handleCopyAll}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 text-[11px] font-bold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100/60 transition-colors cursor-pointer"
                  >
                    {copiedAll ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedAll ? "Copied All!" : "Copy All Credentials"}</span>
                  </button>
                )}
              </div>

              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                {addedUsers.map((item) => (
                  <div
                    key={item.id}
                    className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-emerald-200/80 dark:border-slate-800 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-slate-900 dark:text-white truncate">{item.name}</span>
                        <span
                          className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                            item.role === "ATO_MANAGER"
                              ? "bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300"
                              : "bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300"
                          }`}
                        >
                          {item.role === "ATO_MANAGER" ? "ATO STAFF" : "STUDENT"}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                        {item.email} • Pass: <span className="text-slate-700 dark:text-slate-200 font-semibold">{item.password}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCopyCredentials(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-300 flex-shrink-0 cursor-pointer"
                    >
                      {copiedId === item.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleGoToFullRoster}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <span>Open Full Roster &amp; Bulk CSV Import</span>
          </button>

          <button
            type="button"
            onClick={handleClose}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-black text-xs shadow-sm transition-all cursor-pointer"
          >
            <span>{addedUsers.length > 0 ? "Done — Continue to Portal" : "Skip for Now"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </ModalPortal>
  );
}
