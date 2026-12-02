"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { StudentSidebar } from "@/components/navigation/StudentSidebar";
import { ProfileManager } from "@/lib/profileManager";
import { UserManager } from "@/lib/userManager";
import { QuestionBankManager } from "@/lib/questionBank";
import { FlaggedQuestionManager } from "@/lib/flaggedQuestions";
import { TelemetryManager } from "@/lib/telemetry";
import { SidebarManager } from "@/lib/sidebarManager";
import { ContactAtoModal } from "@/components/student/ContactAtoModal";
import { UserProfile } from "@/types";
import { RevokedAccessLockout } from "@/components/auth/RevokedAccessLockout";
import { SingleDeviceSessionGuard } from "@/components/auth/SingleDeviceSessionGuard";
import { NewUserTour } from "@/components/tour/NewUserTour";
import { LiveSupportChatWidget } from "@/components/support/LiveSupportChatWidget";
import { MessageNotificationCenter } from "@/components/support/MessageNotificationCenter";
import { PauseCircle, Ban, AlertTriangle, ShieldAlert, Menu, Clock } from "lucide-react";

export default function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile>(ProfileManager.getProfile());
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isContactAtoOpen, setIsContactAtoOpen] = useState(false);
  const [contactAtoMode, setContactAtoMode] = useState<"REQUEST" | "SELF_CHECKOUT">("REQUEST");

  useEffect(() => {
    const sync = () => {
      UserManager.purgeLegacyDemoStorage();
      const checked = ProfileManager.checkAndEnforcePassExpiry();
      if (!checked || !checked.id || !checked.email) {
        router.replace("/login");
        return;
      }
      setProfile(checked);
      setIsAuthorized(true);
    };
    sync();

    // Universal server hydration across devices for student session
    const refreshFromServer = () => {
      UserManager.fetchUsersFromServer();
      QuestionBankManager.fetchQuestionsFromServer({ force: true });
      FlaggedQuestionManager.fetchFlagsFromServer();
    };
    const active = ProfileManager.getProfile();
    refreshFromServer();
    if (active?.id) {
      TelemetryManager.syncWithServer(active.id);
    }

    const syncInterval = setInterval(refreshFromServer, 30000);
    const onFocus = () => refreshFromServer();
    const onVisibility = () => {
      if (document.visibilityState === "visible") refreshFromServer();
    };

    window.addEventListener("rotorcraft_profile_updated", sync);
    window.addEventListener("rotorcraft_users_updated", sync);
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearInterval(syncInterval);
      window.removeEventListener("rotorcraft_profile_updated", sync);
      window.removeEventListener("rotorcraft_users_updated", sync);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [router]);

  const pathname = usePathname();
  if (!isAuthorized) {
    return null;
  }
  const status = profile.status || "ACTIVE";
  const isPaused = status === "PAUSED";
  const isRevoked = status === "REVOKED" || status === "SUSPENDED";
  const hasUnlimitedAccess = ProfileManager.isAccessUntilRevoked(profile);
  const daysRemaining = ProfileManager.getDaysRemaining(profile);
  const isExpiringSoon = !hasUnlimitedAccess && daysRemaining <= 10 && daysRemaining > 0 && !isPaused && !isRevoked;
  const isExamFeature = ["/student/practice", "/student/mock-exam", "/student/weak-area-drill", "/student/ai-tutor"].some(
    (p) => pathname.startsWith(p)
  );

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-canvas">
      {/* Pinned Left Sidebar with its own internal scroll */}
      <StudentSidebar />

      {/* Main Content Area: Independent Vertical Scroll */}
      <div className="flex-1 flex flex-col min-w-0 h-screen max-h-screen overflow-hidden">
        {/* Pinned Top Utility Header */}
        <header className="flex-shrink-0 h-14 border-b border-canvas-border bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm px-4 sm:px-6 flex items-center justify-between z-20">
          <div className="flex items-center gap-2.5 text-xs min-w-0">
            {/* Mobile Hamburger Menu Toggle Button */}
            <button
              type="button"
              onClick={() => SidebarManager.toggleMobile()}
              className="md:hidden p-1.5 -ml-1 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer flex-shrink-0"
              aria-label="Toggle Navigation Drawer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-semibold text-slate-500 hidden sm:inline">Student Portal</span>
            <span className="text-slate-300 hidden sm:inline">/</span>
            <span className="font-mono text-indigo-900 dark:text-cyan-400 font-bold truncate">SACAA PPL(H) Ground School</span>
          </div>
          <div className="flex items-center gap-3">
            {isRevoked ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-400 border border-red-300 dark:border-red-800 text-[11px] font-bold">
                <Ban className="w-3.5 h-3.5 text-red-600" />
                Access Revoked
              </span>
            ) : isPaused ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-300 dark:border-amber-700 text-[11px] font-bold">
                <PauseCircle className="w-3.5 h-3.5 text-amber-600" />
                {daysRemaining <= 0 ? "Pass Expired (0 Days Remaining)" : "Pass Paused (On Hold)"}
              </span>
            ) : isExpiringSoon ? (
              <button
                type="button"
                onClick={() => {
                  setContactAtoMode("REQUEST");
                  setIsContactAtoOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700 text-[11px] font-bold animate-pulse hover:bg-amber-100 transition-colors cursor-pointer"
              >
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                <span>Pass Expiring: {daysRemaining} {daysRemaining === 1 ? "Day" : "Days"} Left • Contact your ATO for additional days</span>
              </button>
            ) : (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 text-[11px] font-bold">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                Pass Active ({daysRemaining} Days Remaining)
              </span>
            )}
          </div>
        </header>

        {/* 10-Days to Expiry Alert Banner: Prompts Cadet to Contact ATO */}
        {isExpiringSoon && (
          <div className="flex-shrink-0 bg-amber-500/15 dark:bg-amber-950/50 border-b border-amber-500/30 px-6 py-2.5 flex items-center justify-between gap-3 text-xs text-amber-900 dark:text-amber-200 animate-fadeIn">
            <div className="flex items-center gap-3 min-w-0">
              <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 animate-pulse" />
              <div className="truncate">
                <span className="font-bold">Pass Expiring Soon: </span>
                <span>You have {daysRemaining} {daysRemaining === 1 ? "day" : "days"} remaining on your ground school pass. </span>
                <button
                  type="button"
                  onClick={() => {
                    setContactAtoMode("REQUEST");
                    setIsContactAtoOpen(true);
                  }}
                  className="font-semibold underline hover:text-amber-700 cursor-pointer"
                >
                  Contact your ATO for additional days
                </button>{" "}
                before expiry to ensure uninterrupted access.
              </div>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                type="button"
                onClick={() => {
                  setContactAtoMode("REQUEST");
                  setIsContactAtoOpen(true);
                }}
                className="px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] transition-colors cursor-pointer shadow-xs"
              >
                Contact ATO
              </button>
              <button
                type="button"
                onClick={() => {
                  setContactAtoMode("SELF_CHECKOUT");
                  setIsContactAtoOpen(true);
                }}
                className="px-3 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-[11px] transition-colors cursor-pointer shadow-xs"
              >
                Extend License
              </button>
            </div>
          </div>
        )}

        {/* Global Access Notification Banners (When account is paused or revoked by administrator) */}
        {isPaused && (
          <div className="flex-shrink-0 bg-amber-500/15 dark:bg-amber-950/50 border-b border-amber-500/30 px-6 py-2.5 flex items-center justify-between gap-3 text-xs text-amber-900 dark:text-amber-200 animate-fadeIn">
            <div className="flex items-center gap-3 min-w-0">
              <PauseCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0" />
              <div className="truncate">
                <span className="font-bold">Account Access Paused: </span>
                {daysRemaining <= 0 ? (
                  <span>Your pass has expired (0 days remaining). Automatically paused. Contact your ATO for additional days to restore access.</span>
                ) : (
                  <span>
                    Your ground school exam and tutoring access is temporarily on hold.{" "}
                    {profile.statusReason && <span className="italic font-medium">Reason: &quot;{profile.statusReason}&quot;</span>}
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                type="button"
                onClick={() => {
                  setContactAtoMode("REQUEST");
                  setIsContactAtoOpen(true);
                }}
                className="px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] transition-colors cursor-pointer shadow-xs"
              >
                Contact ATO
              </button>
              <button
                type="button"
                onClick={() => {
                  setContactAtoMode("SELF_CHECKOUT");
                  setIsContactAtoOpen(true);
                }}
                className="px-3 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-[11px] transition-colors cursor-pointer shadow-xs"
              >
                Extend License
              </button>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-200 dark:bg-amber-900 text-amber-800 dark:text-amber-300 font-bold">
                {daysRemaining <= 0 ? "EXPIRED (0 DAYS)" : "PAUSED"}
              </span>
            </div>
          </div>
        )}

        {isRevoked && (
          <div className="flex-shrink-0 bg-red-500/15 dark:bg-red-950/50 border-b border-red-500/30 px-6 py-2.5 flex items-center gap-3 text-xs text-red-900 dark:text-red-200 animate-fadeIn">
            <ShieldAlert className="w-4 h-4 text-red-600 dark:text-red-400 flex-shrink-0" />
            <div className="flex-1">
              <span className="font-bold">Access Revoked: </span>
              <span>Your candidate ground school credentials have been revoked by flight administration / ATO. </span>
              {profile.statusReason && (
                <span className="italic font-medium">Reason: &quot;{profile.statusReason}&quot;</span>
              )}
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-red-600 text-white font-bold">
              ACCESS REVOKED
            </span>
          </div>
        )}

        {/* Independent Scrollable Main Viewport */}
        <main className="flex-1 overflow-y-auto min-h-0 p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl w-full mx-auto">
            {isRevoked ? (
              <RevokedAccessLockout user={profile} role="STUDENT" />
            ) : isPaused && isExamFeature ? (
              <div className="p-8 sm:p-12 text-center bg-white dark:bg-slate-900 rounded-3xl border border-amber-300 dark:border-amber-700 shadow-xl max-w-xl mx-auto my-12 animate-fadeIn space-y-5">
                <div className="w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-950/80 text-amber-600 dark:text-amber-400 mx-auto flex items-center justify-center">
                  <PauseCircle className="w-9 h-9" />
                </div>
                <div>
                  <h2 className="text-xl font-black text-slate-900 dark:text-white">
                    {daysRemaining <= 0 ? "Ground School Pass Expired" : "Study Access Paused"}
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                    {daysRemaining <= 0
                      ? "Your pass countdown has reached 0 days. In accordance with flight academy governance, your examination engine and RAG Ground Tutor access has been automatically paused."
                      : (profile.statusReason || "Your study access is temporarily on hold.")}
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 font-semibold">
                  Contact your ATO for additional days to reactivate your ground school access.
                </div>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                  <a
                    href={`mailto:cfi@pretoriahelicopters.co.za?subject=${encodeURIComponent("Request for Ground School Pass Extension - " + profile.name)}`}
                    className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-sm transition-colors cursor-pointer"
                  >
                    Contact ATO for Additional Days
                  </a>
                  <Link
                    href="/student/account"
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs transition-colors"
                  >
                    View Account & Status
                  </Link>
                </div>
              </div>
            ) : (
              children
            )}
          </div>
        </main>
      </div>

      {/* Global Student Contact ATO & License Extension Modal */}
      <ContactAtoModal 
        isOpen={isContactAtoOpen} 
        onClose={() => setIsContactAtoOpen(false)} 
        initialMode={contactAtoMode} 
      />

      {/* First-Login Interactive New-User Tour */}
      <NewUserTour portalRole="STUDENT" user={profile} />

      {/* Live Customer Support Chat Floating Button */}
      <LiveSupportChatWidget user={profile} />

      {/* Global Device Notification, Audible Chime & High-Visibility Message Pop-Up Center */}
      <MessageNotificationCenter />

      {/* Single-Device Sign-In Enforcement */}
      <SingleDeviceSessionGuard />
    </div>
  );
}
