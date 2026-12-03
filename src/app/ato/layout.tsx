"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { AtoSidebar } from "@/components/navigation/AtoSidebar";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { SidebarManager } from "@/lib/sidebarManager";
import { UserManager } from "@/lib/userManager";
import { SchoolManager, SCHOOLS_UPDATED_EVENT } from "@/lib/schoolManager";
import { ProfileManager } from "@/lib/profileManager";
import { QuestionBankManager } from "@/lib/questionBank";
import { FlaggedQuestionManager } from "@/lib/flaggedQuestions";
import { AdminNotificationManager } from "@/lib/adminNotifications";
import { AdminNotificationBell } from "@/components/navigation/AdminNotificationBell";
import { RevokedAccessLockout } from "@/components/auth/RevokedAccessLockout";
import { SingleDeviceSessionGuard } from "@/components/auth/SingleDeviceSessionGuard";
import { NewUserTour } from "@/components/tour/NewUserTour";
import { AtoFirstLoginAddUsersModal } from "@/components/ato/AtoFirstLoginAddUsersModal";
import { LiveSupportChatWidget } from "@/components/support/LiveSupportChatWidget";
import { MessageNotificationCenter } from "@/components/support/MessageNotificationCenter";
import { Menu, Ban } from "lucide-react";

export default function AtoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [activeAto, setActiveAto] = React.useState(() => UserManager.getActiveAtoUser());
  const [isAuthorized, setIsAuthorized] = React.useState(false);
  const [seatStats, setSeatStats] = React.useState(() => UserManager.getAtoSeatStats());

  React.useEffect(() => {
    const checkAuthAndSync = () => {
      UserManager.purgeLegacyDemoStorage();
      const current = UserManager.getCurrentUser() || ProfileManager.getProfile();
      if (!current || !current.id || !current.email) {
        router.replace("/login");
        return;
      }
      const isAtoOrAdmin = current.role === "ATO_MANAGER" || current.role === "ADMIN";

      if (!isAtoOrAdmin) {
        router.replace("/student/dashboard");
        return;
      }

      setIsAuthorized(true);
      const ato = UserManager.getActiveAtoUser();
      setActiveAto(ato);
      setSeatStats(UserManager.getAtoSeatStats(ato));
    };

    checkAuthAndSync();

    // Universal server hydration across devices for ATO session
    const refreshFromServer = () => {
      UserManager.fetchUsersFromServer().then(checkAuthAndSync);
      SchoolManager.fetchSchoolsFromServer().then(checkAuthAndSync);
      QuestionBankManager.fetchQuestionsFromServer({ force: true });
      FlaggedQuestionManager.fetchFlagsFromServer();
      AdminNotificationManager.fetchNotificationsFromServer();
    };
    refreshFromServer();

    const syncInterval = setInterval(refreshFromServer, 30000);
    const onFocus = () => refreshFromServer();
    const onVisibility = () => {
      if (document.visibilityState === "visible") refreshFromServer();
    };

    window.addEventListener("rotorcraft_users_updated", checkAuthAndSync);
    window.addEventListener("rotorcraft_profile_updated", checkAuthAndSync);
    window.addEventListener(SCHOOLS_UPDATED_EVENT, checkAuthAndSync);
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearInterval(syncInterval);
      window.removeEventListener("rotorcraft_users_updated", checkAuthAndSync);
      window.removeEventListener("rotorcraft_profile_updated", checkAuthAndSync);
      window.removeEventListener(SCHOOLS_UPDATED_EVENT, checkAuthAndSync);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [router]);

  if (!isAuthorized) {
    return null;
  }

  return (
    <div className="h-[100dvh] w-screen overflow-hidden flex bg-canvas">
      {/* Pinned Left Navigation */}
      <AtoSidebar />

      {/* Main ATO Canvas with independent scroll */}
      <div className="flex-1 flex flex-col min-w-0 h-[100dvh] max-h-[100dvh] overflow-hidden">
        <header className="flex-shrink-0 h-14 border-b border-canvas-border dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm px-3 sm:px-6 flex items-center justify-between gap-2 z-20">
          <div className="flex items-center gap-2 text-xs min-w-0">
            {/* Mobile Hamburger Menu Toggle Button */}
            <button
              type="button"
              onClick={() => SidebarManager.toggleMobile()}
              className="md:hidden p-1.5 -ml-1 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer flex-shrink-0"
              aria-label="Toggle Navigation Drawer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <BrandLogo size="xs" surface="light" className="md:hidden" />
            <span className="font-semibold text-slate-500 dark:text-slate-400 hidden sm:inline">ATO Supervision Portal</span>
            <span className="text-slate-300 dark:text-slate-600 hidden sm:inline">/</span>
            <span className="font-mono text-indigo-900 dark:text-cyan-400 font-bold truncate">{activeAto.flightSchool || activeAto.ato_name || "Flight School Portal"}</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
            {activeAto.status === "REVOKED" || activeAto.status === "SUSPENDED" ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-100 dark:bg-red-950/80 text-red-800 dark:text-red-300 border border-red-300 dark:border-red-800 text-[11px] font-bold font-mono whitespace-nowrap">
                <Ban className="w-3.5 h-3.5 text-red-600 flex-shrink-0" />
                <span className="hidden sm:inline">Access Revoked</span>
                <span className="sm:hidden">Revoked</span>
              </span>
            ) : (
              <span className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold font-mono border whitespace-nowrap ${
                UserManager.canUserAddUsers(activeAto)
                  ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800"
                  : "bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border-rose-300 dark:border-rose-800"
              }`}>
                {UserManager.canUserAddUsers(activeAto) ? "Can add users" : "Cant add users"}
              </span>
            )}
            <div className="flex items-center gap-1.5">
              <span 
                title={`Dedicated Student Seats: ${seatStats.studentSeatsUsed} used of ${seatStats.studentSeatsTotal} allocated`}
                className="px-2 sm:px-2.5 py-1 rounded-full bg-cyan-50 dark:bg-cyan-950/60 text-cyan-800 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-700 text-[11px] font-bold font-mono whitespace-nowrap"
              >
                <span className="hidden sm:inline">{seatStats.studentSeatsUsed} of {seatStats.studentSeatsTotal} Students</span>
                <span className="sm:hidden">{seatStats.studentSeatsUsed}/{seatStats.studentSeatsTotal}</span>
              </span>
              <span 
                title={`ATO Instructor & Staff Seats: ${seatStats.atoSeatsUsed} other ATOs of ${seatStats.atoSeatsTotal} limit`}
                className="hidden md:inline-flex px-2 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-800 dark:text-cyan-300 border border-indigo-200 dark:border-indigo-800 text-[11px] font-bold font-mono whitespace-nowrap"
              >
                {seatStats.atoSeatsUsed} of {seatStats.atoSeatsTotal} ATOs
              </span>
            </div>
            <AdminNotificationBell />
          </div>
        </header>

        <main className="flex-1 overflow-y-auto min-h-0 p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8 lg:pb-12">
          <div className="max-w-7xl w-full mx-auto">
            {activeAto.status === "REVOKED" || activeAto.status === "SUSPENDED" ? (
              <RevokedAccessLockout user={activeAto} role="ATO_MANAGER" />
            ) : (
              children
            )}
          </div>
        </main>
      </div>

      {/* Immediate Add-Users Offer for First-Time / Newly Created ATO Accounts */}
      <AtoFirstLoginAddUsersModal user={activeAto} />

      {/* First-Login Interactive New-User Tour */}
      <NewUserTour portalRole="ATO_MANAGER" user={activeAto} />

      {/* Live Customer Support Chat Floating Button */}
      <LiveSupportChatWidget user={activeAto} />

      {/* Global Device Notification, Audible Chime & High-Visibility Message Pop-Up Center */}
      <MessageNotificationCenter />

      {/* Single-Device Sign-In Enforcement */}
      <SingleDeviceSessionGuard />
    </div>
  );
}
