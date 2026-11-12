"use client";

import React from "react";
import { StudentSidebar } from "@/components/navigation/StudentSidebar";

export default function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex bg-canvas">
      {/* Deep Indigo Left Navigation */}
      <StudentSidebar />

      {/* Main Student Canvas */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {/* Subtle Top Utility Header */}
        <header className="h-14 border-b border-canvas-border bg-white/80 backdrop-blur-sm px-6 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-semibold text-slate-500">Student Portal</span>
            <span className="text-slate-300">/</span>
            <span className="font-mono text-indigo-900 font-bold">SACAA PPL(H) Ground School</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              Pass Active (154 Days Remaining)
            </span>
          </div>
        </header>

        <main className="flex-1 p-6 sm:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
