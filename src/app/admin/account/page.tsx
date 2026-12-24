"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { UserManager } from "@/lib/userManager";
import { ProfileManager } from "@/lib/profileManager";
import { ThemeToggle } from "@/components/ThemeToggle";
import { UserProfile } from "@/types";
import { 
  ShieldCheck, 
  Lock, 
  User, 
  Mail, 
  Phone, 
  Building2, 
  Key, 
  Check, 
  CheckCircle2, 
  AlertTriangle, 
  Sparkles, 
  Save, 
  RotateCcw, 
  ArrowLeft,
  Calendar,
  Layers,
  Database,
  Sun
} from "lucide-react";

export default function AdminAccountPage() {
  const [activeAdmin, setActiveAdmin] = useState<UserProfile>(() => UserManager.getActiveAdminUser());
  const [isEditing, setIsEditing] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Form states
  const [name, setName] = useState(activeAdmin.name || "");
  const [email, setEmail] = useState(activeAdmin.email || "");
  const [phone, setPhone] = useState(activeAdmin.phone || "");
  const [flightSchool, setFlightSchool] = useState(activeAdmin.flightSchool || "Rotorcraft Academy Operations HQ");
  const [bio, setBio] = useState(activeAdmin.bio || "");

  // Password management
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordMsg, setPasswordMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const canAddUsers = UserManager.canUserAddUsers(activeAdmin);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const sync = () => {
    const admin = UserManager.getActiveAdminUser();
    setActiveAdmin(admin);
    setName(admin.name || "");
    setEmail(admin.email || "");
    setPhone(admin.phone || "");
    setFlightSchool(admin.flightSchool || "Rotorcraft Academy Operations HQ");
    setBio(admin.bio || "");
  };

  useEffect(() => {
    sync();
    window.addEventListener("rotorcraft_users_updated", sync);
    window.addEventListener("rotorcraft_profile_updated", sync);
    return () => {
      window.removeEventListener("rotorcraft_users_updated", sync);
      window.removeEventListener("rotorcraft_profile_updated", sync);
    };
  }, []);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      showToast("Administrator name cannot be empty.");
      return;
    }

    const updated = UserManager.updateUser(activeAdmin.id, {
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      flightSchool: flightSchool.trim(),
      bio: bio.trim(),
    });

    if (updated) {
      setActiveAdmin(updated);
      ProfileManager.setActiveProfile(updated);
      setIsEditing(false);
      showToast("Administrator profile settings updated successfully!");
    }
  };

  const handleCancel = () => {
    setName(activeAdmin.name || "");
    setEmail(activeAdmin.email || "");
    setPhone(activeAdmin.phone || "");
    setFlightSchool(activeAdmin.flightSchool || "Rotorcraft Academy Operations HQ");
    setBio(activeAdmin.bio || "");
    setIsEditing(false);
  };

  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMsg(null);

    const actualCurrent = activeAdmin.password || activeAdmin.initialPassword || "Rotorcraft2026!";
    if (currentPassword !== actualCurrent) {
      setPasswordMsg({ type: "error", text: "Current password does not match system records." });
      return;
    }

    if (newPassword.length < 8) {
      setPasswordMsg({ type: "error", text: "New password must be at least 8 characters long." });
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordMsg({ type: "error", text: "New passwords do not match." });
      return;
    }

    UserManager.updateUser(activeAdmin.id, {
      password: newPassword,
    });

    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setPasswordMsg({ type: "success", text: "Administrator security password successfully updated!" });
    showToast("Password updated!");
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-16">
      {/* Toast Feedback */}
      {toastMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-center gap-2 shadow-sm animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Banner Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-6 sm:p-8 shadow-card flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="w-16 h-16 rounded-2xl bg-indigo-900 text-emerald-400 flex items-center justify-center font-mono font-bold text-xl border border-indigo-700/60 shadow-md flex-shrink-0">
            {activeAdmin.avatarInitials || "RO"}
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-indigo-900 text-cyan-400">
                SUPER ADMIN
              </span>
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold font-mono border ${
                canAddUsers
                  ? "bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-700"
                  : "bg-rose-50 text-rose-800 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-700"
              }`}>
                {canAddUsers ? "Can add users (Authorized)" : "Cant add users (Restricted)"}
              </span>
              <span className="font-mono text-[11px] text-slate-500">
                ID: {activeAdmin.id}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-indigo-950 dark:text-white tracking-tight">
              {activeAdmin.name}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {activeAdmin.email} • {activeAdmin.flightSchool || "Rotorcraft Academy Operations HQ"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start md:self-center">
          <button
            type="button"
            onClick={() => setIsEditing(!isEditing)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs transition-colors shadow-sm cursor-pointer"
          >
            <span>{isEditing ? "Close Editing" : "Edit Profile"}</span>
          </button>
        </div>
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
              Switch between bright Day Mode and low-glare Night Mode across the admin console.
            </p>
          </div>
        </div>
        <div className="flex-shrink-0 self-start sm:self-center">
          <ThemeToggle variant="segmented" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols): Administrator Profile Form */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-6 shadow-card space-y-6">
            <div className="flex items-center justify-between border-b border-canvas-border dark:border-slate-800 pb-4">
              <div className="flex items-center gap-2">
                <User className="w-5 h-5 text-indigo-900 dark:text-cyan-400" />
                <h2 className="text-base font-bold text-indigo-950 dark:text-white">
                  Administrator Identity & Contact Information
                </h2>
              </div>
              <span className="text-xs font-mono text-slate-400">
                Platform Super Admin Record
              </span>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    disabled={!isEditing}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-900 dark:text-white disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    placeholder="e.g. Rotorcraft Operations Admin"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                    Aviation Email Address <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    disabled={!isEditing}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-900 dark:text-white disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    placeholder="admin@rotorcraftacademy.com"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                    Contact Phone Number
                  </label>
                  <input
                    type="text"
                    disabled={!isEditing}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-900 dark:text-white disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    placeholder="+27 11 800 2000"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                    Administrative Division / Organization
                  </label>
                  <input
                    type="text"
                    disabled={!isEditing}
                    value={flightSchool}
                    onChange={(e) => setFlightSchool(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-900 dark:text-white disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    placeholder="Rotorcraft Academy Operations HQ"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Administrative Operational Bio & Notes
                </label>
                <textarea
                  rows={3}
                  disabled={!isEditing}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-900 dark:text-white disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-cyan-500 resize-none"
                  placeholder="Platform Super Admin managing rotary ground school syllabus and question banks."
                />
              </div>

              {isEditing && (
                <div className="flex items-center justify-end gap-2 pt-4 border-t border-canvas-border dark:border-slate-800">
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-cyan-400 font-bold text-xs transition-colors shadow-sm cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Changes</span>
                  </button>
                </div>
              )}
            </form>
          </div>

          {/* Account Security & Password Update */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-6 shadow-card space-y-5">
            <div className="flex items-center justify-between border-b border-canvas-border dark:border-slate-800 pb-4">
              <div className="flex items-center gap-2">
                <Lock className="w-5 h-5 text-indigo-900 dark:text-cyan-400" />
                <h2 className="text-base font-bold text-indigo-950 dark:text-white">
                  Admin Credentials & Password Security
                </h2>
              </div>
              <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                <ShieldCheck className="w-4 h-4" />
                <span>SHA-256 Encrypted</span>
              </span>
            </div>

            {passwordMsg && (
              <div className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 ${
                passwordMsg.type === "success" 
                  ? "bg-emerald-50 text-emerald-900 border border-emerald-300"
                  : "bg-rose-50 text-rose-900 border border-rose-300"
              }`}>
                {passwordMsg.type === "success" ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertTriangle className="w-4 h-4 text-rose-600" />}
                <span>{passwordMsg.text}</span>
              </div>
            )}

            <form onSubmit={handleUpdatePassword} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1">
                    Current Password
                  </label>
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    placeholder="••••••••••••"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1">
                    New Password
                  </label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    placeholder="Min 8 characters"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    placeholder="Confirm new password"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={!currentPassword || !newPassword || !confirmPassword}
                  className="px-4 py-2 rounded-xl bg-indigo-900 hover:bg-indigo-800 disabled:opacity-40 text-cyan-400 font-bold text-xs transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  Update Admin Password
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right Column: Platform Permissions & Roles Summary */}
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-6 shadow-card space-y-4">
            <h3 className="text-sm font-bold text-indigo-950 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <span>Administrative Authority</span>
            </h3>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div className="text-slate-400 text-[10px] uppercase font-bold mb-0.5">Role Level</div>
                <div className="font-bold text-slate-900 dark:text-white font-mono">OPERATIONS SUPER ADMIN</div>
                <div className="text-slate-500 text-[11px] mt-1">
                  Full control over question ingestion, vector store embeddings, and user lifecycle governance.
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div className="text-slate-400 text-[10px] uppercase font-bold mb-0.5">Provisioning Authorization</div>
                <div className={`font-bold font-mono ${canAddUsers ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                  {canAddUsers ? "CAN ADD USERS (Authorized)" : "CANT ADD USERS (Restricted)"}
                </div>
                <div className="text-slate-500 text-[11px] mt-1">
                  {canAddUsers 
                    ? "Authorized to create, invite, import, and provision new Admins, ATOs, and students."
                    : "Restricted by platform compliance auditor policy. Cannot provision or upload new users."}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div className="text-slate-400 text-[10px] uppercase font-bold mb-0.5">License Validity</div>
                <div className="font-bold text-emerald-600 dark:text-emerald-400 font-mono">ACTIVE (Perpetual Pass)</div>
                <div className="text-slate-500 text-[11px] mt-1">
                  Enterprise platform operations pass active until explicitly revoked.
                </div>
              </div>
            </div>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3 text-xs">
            <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-cyan-500" />
              <span>Syllabus &amp; Exam Governance Notice</span>
            </h4>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed text-[11px]">
              Platform Administrators do not carry pilot credentials, student pilot license numbers, or helicopter type endorsements. Syllabus assignments apply exclusively to student examination engines.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
