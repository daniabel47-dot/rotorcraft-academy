"use client";

import React from "react";
import { AtoSidebar } from "@/components/navigation/AtoSidebar";
import { SidebarManager } from "@/lib/sidebarManager";
import { UserManager } from "@/lib/userManager";
import { Menu } from "lucide-react";

export default function AtoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [activeAto, setActiveAto] = React.useState(() => UserManager.getActiveAtoUser());

  React.useEffect(() => {
    const handleSync = () => setActiveAto(UserManager.getActiveAtoUser());
    window.addEventListener("rotorcraft_users_updated", handleSync);
    window.addEventListener("rotorcraft_profile_updated", handleSync);
    return () => {
      window.removeEventListener("rotorcraft_users_updated", handleSync);
      window.removeEventListener("rotorcraft_profile_updated", handleSync);
    };
  }, []);

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-canvas">
      {/* Pinned Left Navigation */}
      <AtoSidebar />

      {/* Main ATO Canvas with independent scroll */}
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
            <span className="font-semibold text-slate-500 dark:text-slate-400 hidden sm:inline">ATO Supervision Portal</span>
            <span className="text-slate-300 dark:text-slate-600 hidden sm:inline">/</span>
            <span className="font-mono text-indigo-900 dark:text-cyan-400 font-bold truncate">{activeAto.flightSchool || activeAto.ato_name || "Pretoria Helicopter Training Academy (ATO 0184)"}</span>
          </div>
          <div className="flex items-center gap-3">
            <span className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold font-mono border ${
              activeAto.canAddUsers !== false
                ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800"
                : "bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border-rose-300 dark:border-rose-800"
            }`}>
              {activeAto.canAddUsers !== false ? "Can add users" : "Cant add users"}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-cyan-50 dark:bg-cyan-950/60 text-cyan-800 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-700 text-[11px] font-bold font-mono">
              6 of 10 Seats Active
            </span>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto min-h-0 p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl w-full mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
