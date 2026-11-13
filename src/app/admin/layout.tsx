"use client";

import React from "react";
import { AdminSidebar } from "@/components/navigation/AdminSidebar";
import { AdminNotificationBell } from "@/components/navigation/AdminNotificationBell";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="h-screen w-screen overflow-hidden flex bg-canvas">
      {/* Pinned Left Navigation */}
      <AdminSidebar />

      {/* Main Admin Canvas with independent scroll */}
      <div className="flex-1 flex flex-col min-w-0 h-screen max-h-screen overflow-hidden">
        <header className="flex-shrink-0 h-14 border-b border-canvas-border dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm px-6 flex items-center justify-between z-20">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-semibold text-slate-500 dark:text-slate-400">Super Admin Console</span>
            <span className="text-slate-300 dark:text-slate-600">/</span>
            <span className="font-mono text-indigo-900 dark:text-cyan-400 font-bold">Rotorcraft Academy Operations</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-block px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-700 text-[11px] font-bold font-mono">
              System Health: Nominal
            </span>
            <AdminNotificationBell />
          </div>
        </header>

        <main className="flex-1 overflow-y-auto min-h-0 p-6 sm:p-8">
          <div className="max-w-7xl w-full mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
