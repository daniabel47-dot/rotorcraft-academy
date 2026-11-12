"use client";

import React from "react";
import { StudentSidebar } from "@/components/navigation/StudentSidebar";

export default function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="h-screen w-screen overflow-hidden flex bg-canvas">
      {/* Pinned Left Sidebar with its own internal scroll */}
      <StudentSidebar />

      {/* Main Content Area: Independent Vertical Scroll */}
      <div className="flex-1 flex flex-col min-w-0 h-screen max-h-screen overflow-hidden">
        {/* Pinned Top Utility Header */}
        <header className="flex-shrink-0 h-14 border-b border-canvas-border bg-white/80 backdrop-blur-sm px-6 flex items-center justify-between z-20">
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

        {/* Independent Scrollable Main Viewport */}
        <main className="flex-1 overflow-y-auto min-h-0 p-6 sm:p-8">
          <div className="max-w-7xl w-full mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
