"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { UserProfile, UserRole } from "@/types";
import { UserManager } from "@/lib/userManager";
import { ProfileManager } from "@/lib/profileManager";
import { AdminNotificationManager } from "@/lib/adminNotifications";
import { 
  ShieldAlert, 
  Ban, 
  Clock, 
  Send, 
  CheckCircle2, 
  LogOut, 
  Building2, 
  User, 
  Calendar, 
  FileText,
  AlertTriangle,
  Sparkles,
  HelpCircle,
  RefreshCw
} from "lucide-react";

interface RevokedAccessLockoutProps {
  user: UserProfile;
  role?: UserRole;
  customReason?: string;
}

const EXTENSION_OPTIONS = [
  { days: 30, label: "30 Days (1 Month)", sub: "Immediate exam retakes & short study block" },
  { days: 90, label: "90 Days (3 Months)", sub: "Standard quarterly theory extension", recommended: true },
  { days: 180, label: "180 Days (6 Months)", sub: "Full semester ground school syllabus pass" },
  { days: 365, label: "365 Days (12 Months)", sub: "Annual institutional flight training license" },
];

export function RevokedAccessLockout({
  user,
  role = user.role,
  customReason,
}: RevokedAccessLockoutProps) {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<UserProfile>(user);
  const [selectedDays, setSelectedDays] = useState<number>(90);
  const [reason, setReason] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Sync user updates in real-time (e.g. when admin approves extension)
  useEffect(() => {
    const sync = () => {
      const all = UserManager.getAllStoredUsers();
      const match = all.find((u) => u.id === user.id) || ProfileManager.getProfile();
      if (match) {
        setCurrentUser(match);
        // If reinstated to ACTIVE, automatically reload to unlock portal
        if (match.status === "ACTIVE") {
          window.location.reload();
        }
      }
    };

    window.addEventListener("rotorcraft_users_updated", sync);
    window.addEventListener("rotorcraft_profile_updated", sync);
    window.addEventListener("rotorcraft_admin_notifications_updated", sync);
    return () => {
      window.removeEventListener("rotorcraft_users_updated", sync);
      window.removeEventListener("rotorcraft_profile_updated", sync);
      window.removeEventListener("rotorcraft_admin_notifications_updated", sync);
    };
  }, [user.id]);

  const isPending = currentUser.extension_request_status === "PENDING";
  const isRejected = currentUser.extension_request_status === "REJECTED";
  const schoolName = currentUser.flightSchool || currentUser.ato_name || "Pretoria Helicopter Training Academy [ATO 0184]";
  const statusReason = customReason || currentUser.statusReason || "Account credentials have been revoked by platform / flight school administration.";

  const handleSubmitRequest = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const defaultNote = reason.trim() || `${role === "ATO_MANAGER" ? "Flight School ATO" : "Student"} requesting +${selectedDays} days ground school account extension and access reinstatement.`;
      const updated = UserManager.requestAccountExtension(currentUser.id, selectedDays, defaultNote);
      if (updated) {
        setCurrentUser(updated);
      }
      setIsEditing(false);
      setSuccessToast("Extension request successfully dispatched to Rotorcraft Academy Operations Administration.");
      setTimeout(() => setSuccessToast(null), 5000);
    } catch (err) {
      console.error("Failed to submit extension request:", err);
      alert("Failed to submit extension request. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignOut = () => {
    ProfileManager.clearProfile();
    router.replace("/login");
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl border-2 border-red-500/40 dark:border-red-500/30 shadow-2xl overflow-hidden animate-fadeIn">
        
        {/* Top Warning Banner */}
        <div className="bg-gradient-to-r from-red-600 via-rose-600 to-red-700 text-white px-6 py-6 sm:px-8 sm:py-7">
          <div className="flex items-start gap-4">
            <div className="p-3 rounded-2xl bg-white/20 backdrop-blur-xs text-white border border-white/30 flex-shrink-0 shadow-sm">
              <ShieldAlert className="w-8 h-8" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-red-950/40 text-red-100 text-[10px] font-mono font-bold tracking-wider uppercase mb-1.5 border border-white/20">
                <Ban className="w-3 h-3 text-red-200" />
                Access Revoked • Account Locked
              </div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                {role === "ATO_MANAGER" ? "Flight School (ATO) Access Revoked" : "Student Ground School Access Revoked"}
              </h1>
              <p className="text-xs sm:text-sm text-red-100 mt-1 leading-relaxed">
                SACAA CAR Part 61.02 Ground School preparation system access has been suspended.
              </p>
            </div>
          </div>
        </div>

        {/* Feedback Alert Toast */}
        {successToast && (
          <div className="mx-6 sm:mx-8 mt-6 p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs flex items-center gap-3 animate-fadeIn">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
            <span className="font-semibold">{successToast}</span>
          </div>
        )}

        <div className="p-6 sm:p-8 space-y-6">
          
          {/* Identity & Revocation Summary Card */}
          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="font-black text-sm text-slate-900 dark:text-white">{currentUser.name}</span>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-950/80 text-red-800 dark:text-red-300 border border-red-300 dark:border-red-800">
                  {role === "ATO_MANAGER" ? "ATO FLIGHT SCHOOL" : "STUDENT"}
                </span>
              </div>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">{currentUser.email}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-[11px] text-slate-400 uppercase font-mono block">Organization / School</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 mt-0.5">
                  <Building2 className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                  {schoolName}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-slate-400 uppercase font-mono block">
                  {role === "ATO_MANAGER" ? "Accreditation" : "Pilot Credentials"}
                </span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5 block font-mono">
                  {role === "ATO_MANAGER" ? (currentUser.ato_id || "ATO 0184") : (currentUser.splNumber || "SACAA-SPL-PENDING")}
                </span>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
              <span className="text-[11px] text-slate-400 uppercase font-mono block">Revocation Note & Reason</span>
              <p className="text-xs font-medium text-red-700 dark:text-red-400 mt-1 italic bg-red-50/60 dark:bg-red-950/30 p-2.5 rounded-xl border border-red-200 dark:border-red-900/60">
                &quot;{statusReason}&quot;
              </p>
            </div>
          </div>

          {/* System Lockout Notice */}
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-3">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <strong>Complete System Lockout Active:</strong> You cannot access practice examinations, mock test simulations, the RAG Ground Tutor, syllabus performance analytics, or flight school rosters until an administrator reviews and extends your account access.
            </div>
          </div>

          {/* Previous Rejection Alert (If applicable) */}
          {isRejected && !isEditing && (
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 text-xs text-rose-900 dark:text-rose-200 flex items-start justify-between gap-3">
              <div>
                <span className="font-bold block">Previous Extension Request Declined:</span>
                <p className="mt-0.5 italic">{currentUser.extension_rejected_reason || "Admin declined prior extension request."}</p>
                <span className="text-[11px] text-slate-500 mt-1 block">You may submit an updated request below with clarification.</span>
              </div>
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                className="px-3 py-1 rounded-lg bg-rose-600 text-white font-bold text-xs hover:bg-rose-700 cursor-pointer flex-shrink-0"
              >
                Re-apply
              </button>
            </div>
          )}

          {/* Extension Request State */}
          {isPending && !isEditing ? (
            <div className="p-6 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-400 dark:border-amber-600 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
                    <Clock className="w-5 h-5 animate-pulse" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                      Extension Request Pending Review
                    </h3>
                    <span className="text-[11px] font-mono text-amber-700 dark:text-amber-300">
                      Requested: +{currentUser.extension_requested_days || 90} Days • Queued for Admin
                    </span>
                  </div>
                </div>

                <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-amber-200 dark:bg-amber-900 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700">
                  AWAITING APPROVAL
                </span>
              </div>

              {currentUser.extension_requested_reason && (
                <div className="text-xs text-slate-700 dark:text-slate-300 bg-white/80 dark:bg-slate-900/80 p-3 rounded-xl border border-amber-200 dark:border-amber-900/60">
                  <span className="text-[10px] font-mono text-slate-400 uppercase block mb-1">Your Note to Administration:</span>
                  &quot;{currentUser.extension_requested_reason}&quot;
                </div>
              )}

              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Your request has been dispatched to Rotorcraft Academy Operations Administration. Once an administrator approves your extension, your ground school access will be restored immediately without requiring new credentials.
              </p>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="text-xs font-bold text-amber-700 dark:text-amber-400 underline hover:text-amber-800 cursor-pointer"
                >
                  Edit Request Duration or Note
                </button>
                <div className="text-[11px] font-mono text-slate-400">
                  Submitted {currentUser.extension_requested_at ? new Date(currentUser.extension_requested_at).toLocaleDateString("en-ZA") : "Recently"}
                </div>
              </div>
            </div>
          ) : (
            /* Request Extension Form */
            <form onSubmit={handleSubmitRequest} className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                    Request Account Access Extension via Admin
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Submit an official reinstatement request to platform operations administrators.
                  </p>
                </div>
                {isEditing && (
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="text-xs text-slate-400 hover:text-slate-600 font-bold"
                  >
                    Cancel
                  </button>
                )}
              </div>

              {/* Extension Duration Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                  Select Requested Access Extension Period:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {EXTENSION_OPTIONS.map((opt) => {
                    const isSelected = selectedDays === opt.days;
                    return (
                      <button
                        key={opt.days}
                        type="button"
                        onClick={() => setSelectedDays(opt.days)}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          isSelected
                            ? "bg-indigo-900 text-cyan-300 border-indigo-700 ring-2 ring-cyan-400/30 shadow-sm"
                            : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-700 dark:text-slate-300"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs">{opt.label}</span>
                          {opt.recommended && (
                            <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-400 font-bold">
                              RECOMMENDED
                            </span>
                          )}
                        </div>
                        <span className={`text-[11px] block mt-1 ${isSelected ? "text-slate-300" : "text-slate-500 dark:text-slate-400"}`}>
                          {opt.sub}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Justification Textarea */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Reason / Reinstatement Note for Administration:
                </label>
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={3}
                  placeholder={`Provide context for your access extension (e.g., flight school pass renewal finalized, preparing for scheduled SACAA exam sitting, flight hours verified)...`}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-cyan-500 leading-relaxed resize-none"
                />
              </div>

              {/* Submit Action */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-700 hover:from-cyan-500 hover:to-indigo-600 text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Transmitting Request to Admin...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Submit Extension Request (+{selectedDays} Days) to Administrator</span>
                  </>
                )}
              </button>
            </form>
          )}

          {/* Bottom Utility Bar: Sign Out & Support */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-slate-800 text-xs">
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-2 text-slate-500 hover:text-red-600 dark:hover:text-red-400 font-semibold transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out & Return to Login Gateway</span>
            </button>

            <div className="flex items-center gap-1.5 text-slate-400 text-[11px] font-mono">
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Need immediate assistance?</span>
              <a href="mailto:operations@rotorcraftacademy.com" className="text-cyan-600 dark:text-cyan-400 hover:underline">
                operations@rotorcraftacademy.com
              </a>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
