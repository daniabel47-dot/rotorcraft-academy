"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "@/components/ThemeToggle";
import { 
  Building2, 
  Users, 
  FileCheck, 
  Settings, 
  RotateCw, 
  GraduationCap, 
  ShieldCheck, 
  LogOut,
  ArrowLeft
} from "lucide-react";

export function AtoSidebar() {
  const pathname = usePathname();

  const navItems = [
    { name: "ATO Overview", href: "/ato/dashboard", icon: Building2 },
    { name: "Student Roster", href: "/ato/students", icon: Users, badge: "4 Active" },
    { name: "SACAA Sign-off Reports", href: "/ato/reports", icon: FileCheck, badge: "PDF" },
  ];

  return (
    <aside className="w-64 flex-shrink-0 h-screen max-h-screen bg-indigo-900 text-slate-200 flex flex-col border-r border-indigo-950 select-none overflow-hidden">
      {/* Brand Header */}
      <div className="flex-shrink-0 p-5 border-b border-indigo-800/60">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-indigo-800 flex items-center justify-center text-cyan-400">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-tight text-white flex items-center gap-1.5">
              ROTORCRAFT<span className="text-cyan-400">ATO</span>
            </div>
            <div className="text-[10px] text-cyan-300 font-mono tracking-wider">
              FLIGHT SCHOOL PORTAL
            </div>
          </div>
        </div>
        <div className="mt-3 px-2 py-1 rounded bg-indigo-950 text-[10px] text-slate-300 border border-indigo-800">
          ATO 0184 • Pretoria Heli Academy
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 min-h-0 px-3 py-4 space-y-1 overflow-y-auto">
        <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Cohort Supervision
        </div>
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium transition-all group ${
                isActive
                  ? "bg-cyan-500 text-indigo-950 font-bold shadow-sm"
                  : "text-slate-300 hover:bg-indigo-800/80 hover:text-white"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Icon className={`w-4 h-4 ${isActive ? "text-indigo-950" : "text-slate-400 group-hover:text-cyan-400"}`} />
                <span>{item.name}</span>
              </div>
              {item.badge && (
                <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-semibold ${
                  isActive ? "bg-indigo-950 text-cyan-400" : "bg-indigo-950 text-slate-300"
                }`}>
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer Switcher */}
      <div className="flex-shrink-0 mt-auto p-3 border-t border-indigo-800/60 bg-indigo-950/80 space-y-2">
        <ThemeToggle className="w-full justify-center bg-indigo-900 border-indigo-700/80 text-cyan-300" />
        <Link
          href="/student/dashboard"
          className="flex items-center justify-center gap-1.5 w-full py-2 rounded-lg bg-indigo-800 hover:bg-indigo-700 text-xs font-medium text-slate-200 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" />
          <span>Switch to Student View</span>
        </Link>
      </div>
    </aside>
  );
}
