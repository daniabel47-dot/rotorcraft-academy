"use client";

import React, { useState, useEffect } from "react";
import { StudentSidebar } from "@/components/navigation/StudentSidebar";
import { ProfileManager } from "@/lib/profileManager";
import { SidebarManager } from "@/lib/sidebarManager";
import { UserProfile } from "@/types";
import { PauseCircle, Ban, AlertTriangle, ShieldAlert, Menu } from "lucide-react";

export default function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [profile, setProfile] = useState<UserProfile>(ProfileManager.getProfile());

  useEffect(() => {
    const sync = () => setProfile(ProfileManager.getProfile());
    sync();
    window.addEventListener("rotorcraft_profile_updated", sync);
    window.addEventListener("rotorcraft_users_updated", sync);
    return () => {
      window.removeEventListener("rotorcraft_profile_updated", sync);
      window.removeEventListener("rotorcraft_users_updated", sync);
    };
  }, []);

  const status = profile.status || "ACTIVE";
  const isPaused = status === "PAUSED";
  const isRevoked = status === "REVOKED" || status === "SUSPENDED";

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
                Pass Paused (On Hold)
              </span>
            ) : (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 text-[11px] font-bold">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                Pass Active (Access Until Revoked)
              </span>
            )}
          </div>
        </header>

        {/* Global Access Notification Banners (When account is paused or revoked by administrator) */}
        {isPaused && (
          <div className="flex-shrink-0 bg-amber-500/15 dark:bg-amber-950/50 border-b border-amber-500/30 px-6 py-2.5 flex items-center gap-3 text-xs text-amber-900 dark:text-amber-200 animate-fadeIn">
            <PauseCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0" />
            <div className="flex-1">
              <span className="font-bold">Account Access Paused: </span>
              <span>Your ground school exam and tutoring access is temporarily on hold. </span>
              {profile.statusReason && (
                <span className="italic font-medium">Reason: &quot;{profile.statusReason}&quot;</span>
              )}
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-200 dark:bg-amber-900 text-amber-800 dark:text-amber-300 font-bold">
              PAUSED BY ADMIN
            </span>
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
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
