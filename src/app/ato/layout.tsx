"use client";

import React from "react";
import { AtoSidebar } from "@/components/navigation/AtoSidebar";

export default function AtoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex bg-canvas">
      {/* Deep Indigo Left Navigation */}
      <AtoSidebar />

      {/* Main ATO Canvas */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <header className="h-14 border-b border-canvas-border bg-white/80 backdrop-blur-sm px-6 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-semibold text-slate-500">ATO Supervision Portal</span>
            <span className="text-slate-300">/</span>
            <span className="font-mono text-indigo-900 font-bold">Pretoria Helicopter Training Academy (ATO 0184)</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 rounded-full bg-cyan-50 text-cyan-800 border border-cyan-200 text-[11px] font-bold font-mono">
              6 of 10 Seats Active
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
