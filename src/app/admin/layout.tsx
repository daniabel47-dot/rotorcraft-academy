"use client";

import React, { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AdminSidebar } from "@/components/navigation/AdminSidebar";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { AdminNotificationBell } from "@/components/navigation/AdminNotificationBell";
import { SidebarManager } from "@/lib/sidebarManager";
import { UserManager } from "@/lib/userManager";
import { SchoolManager } from "@/lib/schoolManager";
import { ProfileManager } from "@/lib/profileManager";
import { QuestionBankManager } from "@/lib/questionBank";
import { FlaggedQuestionManager } from "@/lib/flaggedQuestions";
import { AdminNotificationManager } from "@/lib/adminNotifications";
import { SupportChatManager } from "@/lib/supportChatManager";
import { NewUserTour } from "@/components/tour/NewUserTour";
import { LiveSupportChatWidget } from "@/components/support/LiveSupportChatWidget";
import { MessageNotificationCenter } from "@/components/support/MessageNotificationCenter";
import { SingleDeviceSessionGuard } from "@/components/auth/SingleDeviceSessionGuard";
import { Menu, AlertTriangle, Database } from "lucide-react";

interface StorageHealthStatus {
  mode: "POSTGRES" | "REDIS_CLOUD" | "UPSTASH_REDIS" | "LOCAL_DISK" | "EPHEMERAL_TMP";
  durabilityLevel?: "ACID_DATABASE" | "PERSISTENT_KEY_VALUE" | "LOCAL_DISK" | "EPHEMERAL";
  persistentAcrossDevices: boolean;
  providerLabel: string;
  connected?: boolean;
  redisEvictionPolicy?: string | null;
  storedUsersCount?: number;
  recommendation?: string;
  warning?: string;
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const isFullBleedChat = pathname === "/admin/support-chat";
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [storageHealth, setStorageHealth] = useState<StorageHealthStatus | null>(null);

  useEffect(() => {
    const checkAuth = () => {
      UserManager.purgeLegacyDemoStorage();
      const current = UserManager.getCurrentUser() || ProfileManager.getProfile();
      if (!current || !current.id || !current.email) {
        router.replace("/login");
        return;
      }
      const isAdmin = current.role === "ADMIN";

      // Non-admins must NEVER access admin portal! Access strictly restricted to Admin profiles via /login.
      if (!isAdmin) {
        if (current.role === "ATO_MANAGER") {
          router.replace("/ato/dashboard");
        } else {
          router.replace("/student/dashboard");
        }
        return;
      }

      setIsAuthorized(true);
    };

    checkAuth();

    // Universal server hydration across all devices
    const refreshFromServer = () => {
      UserManager.fetchUsersFromServer();
      SchoolManager.fetchSchoolsFromServer();
      QuestionBankManager.fetchQuestionsFromServer({ force: true });
      FlaggedQuestionManager.fetchFlagsFromServer();
      AdminNotificationManager.fetchNotificationsFromServer();
      SupportChatManager.fetchState();
    };
    refreshFromServer();

    fetch("/api/storage-health", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d && d.mode) setStorageHealth(d);
      })
      .catch(() => {});

    const syncInterval = setInterval(refreshFromServer, 30000);
    const onFocus = () => refreshFromServer();
    const onVisibility = () => {
      if (document.visibilityState === "visible") refreshFromServer();
    };

    window.addEventListener("rotorcraft_users_updated", checkAuth);
    window.addEventListener("rotorcraft_profile_updated", checkAuth);
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearInterval(syncInterval);
      window.removeEventListener("rotorcraft_users_updated", checkAuth);
      window.removeEventListener("rotorcraft_profile_updated", checkAuth);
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
      <AdminSidebar />

      {/* Main Admin Canvas with independent scroll */}
      <div className="flex-1 flex flex-col min-w-0 h-[100dvh] max-h-[100dvh] overflow-hidden">
        <header className="flex-shrink-0 h-14 border-b border-canvas-border dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm px-4 sm:px-6 flex items-center justify-between gap-2 z-20">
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
            <BrandLogo size="xs" surface="light" className="md:hidden" />
            <span className="font-semibold text-slate-500 dark:text-slate-400 hidden sm:inline">Super Admin Console</span>
            <span className="text-slate-300 dark:text-slate-600 hidden sm:inline">/</span>
            <span className="font-mono text-indigo-900 dark:text-cyan-400 font-bold truncate">Rotorcraft Academy Operations</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
            <span
              title={storageHealth?.recommendation || storageHealth?.providerLabel || "Universal Server Persistence"}
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-bold font-mono ${
                storageHealth?.mode === "EPHEMERAL_TMP" || storageHealth?.warning
                  ? "bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700"
                  : "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-700"
              }`}
            >
              <Database className="w-3 h-3" />
              {storageHealth?.mode === "POSTGRES"
                ? "PostgreSQL: Permanent"
                : storageHealth?.mode === "REDIS_CLOUD" || storageHealth?.mode === "UPSTASH_REDIS"
                ? "Cloud Sync: Active"
                : storageHealth?.mode === "EPHEMERAL_TMP"
                ? "Cloud DB Not Connected"
                : "Server Sync: Active"}
            </span>
            <AdminNotificationBell />
          </div>
        </header>

        {storageHealth?.warning && !isFullBleedChat && (
          <div className="flex-shrink-0 bg-amber-500/15 dark:bg-amber-950/60 border-b border-amber-400/50 px-4 sm:px-6 py-2.5 flex items-center gap-2.5 text-xs text-amber-950 dark:text-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0" />
            <span>
              <strong>
                {storageHealth.mode === "EPHEMERAL_TMP"
                  ? "Permanent Cloud Database Setup Needed:"
                  : "Storage Durability Advisory:"}
              </strong>{" "}
              {storageHealth.warning}
            </span>
          </div>
        )}

        <main
          className={
            isFullBleedChat
              ? "flex-1 min-h-0 overflow-hidden p-0 md:p-4"
              : "flex-1 overflow-y-auto min-h-0 p-4 pb-20 sm:p-6 lg:p-8"
          }
        >
          <div className={isFullBleedChat ? "h-full w-full max-w-7xl mx-auto" : "max-w-7xl w-full mx-auto"}>
            {children}
          </div>
        </main>
      </div>

      {/* First-Login Interactive New-User Tour */}
      <NewUserTour portalRole="ADMIN" />

      {/* Live Customer Support Chat (auto-hidden for chat-enabled support admins) */}
      <LiveSupportChatWidget />

      {/* Global Device Notification, Audible Chime & High-Visibility Message Pop-Up Center */}
      <MessageNotificationCenter />

      {/* Single-Device Sign-In Enforcement */}
      <SingleDeviceSessionGuard />
    </div>
  );
}
