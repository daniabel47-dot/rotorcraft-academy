"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { AdminSidebar } from "@/components/navigation/AdminSidebar";
import { AdminNotificationBell } from "@/components/navigation/AdminNotificationBell";
import { SidebarManager } from "@/lib/sidebarManager";
import { UserManager } from "@/lib/userManager";
import { ProfileManager } from "@/lib/profileManager";
import { NewUserTour } from "@/components/tour/NewUserTour";
import { Menu } from "lucide-react";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [isAuthorized, setIsAuthorized] = useState(false);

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

    window.addEventListener("rotorcraft_users_updated", checkAuth);
    window.addEventListener("rotorcraft_profile_updated", checkAuth);
    return () => {
      window.removeEventListener("rotorcraft_users_updated", checkAuth);
      window.removeEventListener("rotorcraft_profile_updated", checkAuth);
    };
  }, [router]);

  if (!isAuthorized) {
    return null;
  }

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-canvas">
      {/* Pinned Left Navigation */}
      <AdminSidebar />

      {/* Main Admin Canvas with independent scroll */}
      <div className="flex-1 flex flex-col min-w-0 h-screen max-h-screen overflow-hidden">
        <header className="flex-shrink-0 h-14 border-b border-canvas-border dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm px-4 sm:px-6 flex items-center justify-between z-20">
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
            <span className="font-semibold text-slate-500 dark:text-slate-400 hidden sm:inline">Super Admin Console</span>
            <span className="text-slate-300 dark:text-slate-600 hidden sm:inline">/</span>
            <span className="font-mono text-indigo-900 dark:text-cyan-400 font-bold truncate">Rotorcraft Academy Operations</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-block px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-700 text-[11px] font-bold font-mono">
              System Health: Nominal
            </span>
            <AdminNotificationBell />
          </div>
        </header>

        <main className="flex-1 overflow-y-auto min-h-0 p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl w-full mx-auto">
            {children}
          </div>
        </main>
      </div>

      {/* First-Login Interactive New-User Tour */}
      <NewUserTour portalRole="ADMIN" />
    </div>
  );
}
