"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ProfileManager } from "@/lib/profileManager";
import { ThemeToggle } from "@/components/ThemeToggle";
import { 
  RotateCw, 
  LayoutDashboard, 
  BookOpenCheck, 
  Clock, 
  Target, 
  Bot, 
  BarChart3, 
  User, 
  LogOut,
  Building2,
  ShieldCheck,
  ChevronRight,
  Flame
} from "lucide-react";

export function StudentSidebar() {
  const pathname = usePathname();
  const [profile, setProfile] = useState(ProfileManager.getProfile());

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

  const navItems = [
    { name: "Master Dashboard", href: "/student/dashboard", icon: LayoutDashboard },
    { name: "Practice Mode", href: "/student/practice", icon: BookOpenCheck, badge: "Instant" },
    { name: "SACAA Timed Mock", href: "/student/mock-exam", icon: Clock, badge: "75% Pass" },
    { name: "Weak Area Drill", href: "/student/weak-area-drill", icon: Target, badge: "Auto" },
    { name: "AI Ground Tutor", href: "/student/ai-tutor", icon: Bot, isAi: true },
    { name: "Readiness Analytics", href: "/student/analytics", icon: BarChart3 },
    { name: "Access & Account", href: "/student/account", icon: User },
  ];

  return (
    <aside className="w-64 flex-shrink-0 h-screen max-h-screen bg-indigo-900 text-slate-200 flex flex-col border-r border-indigo-950 select-none overflow-hidden">
      {/* Brand Header - Pinned at Top */}
      <div className="flex-shrink-0 p-5 border-b border-indigo-800/60">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="h-9 w-9 rounded-lg bg-indigo-800 flex items-center justify-center text-cyan-400 group-hover:scale-105 transition-transform shadow-inner">
            <RotateCw className="h-5 w-5 animate-[spin_8s_linear_infinite]" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-tight text-white flex items-center gap-1.5">
              ROTORCRAFT<span className="text-cyan-400">ACADEMY</span>
            </div>
            <div className="text-[10px] text-cyan-300 font-mono tracking-wider">
              PPL(H) PORTAL
            </div>
          </div>
        </Link>
      </div>

      {/* Active Pass Countdown Banner - Fixed Top */}
      <div className={`flex-shrink-0 mx-3 mt-3 mb-2 p-2.5 rounded-lg border ${
        profile.status === "SUSPENDED"
          ? "bg-red-950/40 border-red-500/40"
          : profile.status === "PAUSED"
          ? "bg-amber-950/40 border-amber-500/40"
          : "bg-indigo-950/60 border-cyan-500/30"
      }`}>
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-400 font-medium">
            {profile.status === "SUSPENDED" ? "Account Status" : profile.status === "PAUSED" ? "License Status" : "Active Pass"}
          </span>
          <span className={`flex items-center gap-1 font-mono text-[11px] font-bold ${
            profile.status === "SUSPENDED" ? "text-red-400" : profile.status === "PAUSED" ? "text-amber-400" : "text-cyan-400"
          }`}>
            <Flame className="w-3 h-3 animate-pulse" />
            154 Days
          </span>
        </div>
        <div className="mt-2 w-full bg-indigo-900 rounded-full h-1.5 overflow-hidden">
          <div 
            className={`h-1.5 rounded-full ${
              profile.status === "SUSPENDED" ? "bg-red-500" : profile.status === "PAUSED" ? "bg-amber-500" : "bg-cyan-400"
            }`} 
            style={{ width: "85%" }}
          ></div>
        </div>
        <div className="mt-1.5 text-[10px] text-slate-400 flex justify-between">
          <span>SACAA PPL(H) Ground</span>
          {profile.status === "SUSPENDED" ? (
            <span className="text-red-400 font-bold">Suspended</span>
          ) : profile.status === "PAUSED" ? (
            <span className="text-amber-400 font-bold">Paused</span>
          ) : (
            <span className="text-emerald-400 font-semibold">Active</span>
          )}
        </div>
      </div>

      {/* Navigation - Dedicated Scrollable Middle Section */}
      <nav className="flex-1 min-h-0 px-3 py-2 space-y-1 overflow-y-auto">
        <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Flight Exam Engine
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
              <div className="flex items-center gap-2.5 truncate">
                <Icon
                  className={`w-4 h-4 flex-shrink-0 transition-colors ${
                    isActive
                      ? "text-indigo-950"
                      : item.isAi
                      ? "text-cyan-400 group-hover:text-cyan-300"
                      : "text-slate-400 group-hover:text-cyan-400"
                  }`}
                />
                <span className="truncate">{item.name}</span>
              </div>
              {item.badge && (
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-semibold flex-shrink-0 ${
                    isActive
                      ? "bg-indigo-950 text-cyan-400"
                      : "bg-indigo-950 text-slate-300"
                  }`}
                >
                  {item.badge}
                </span>
              )}
              {item.isAi && !isActive && (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-950 border border-cyan-500/40 text-cyan-300 font-mono flex-shrink-0">
                  RAG
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Role Switcher & User Profile - Pinned at Absolute Bottom of User Screen */}
      <div className="flex-shrink-0 mt-auto p-3 border-t border-indigo-800/60 bg-indigo-950/80 space-y-2.5">
        {/* Cockpit Theme Mode Switcher */}
        <ThemeToggle className="w-full justify-center bg-indigo-900 border-indigo-700/80 text-cyan-300 hover:bg-indigo-850" />

        <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider px-1 pt-1">
          Switch Demo Persona
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <Link
            href="/ato/dashboard"
            className="flex items-center justify-center gap-1 px-2 py-1.5 rounded bg-indigo-900 hover:bg-indigo-800 text-[11px] font-medium text-slate-300 hover:text-white transition-colors"
          >
            <Building2 className="w-3 h-3 text-cyan-400" />
            ATO Portal
          </Link>
          <Link
            href="/admin/dashboard"
            className="flex items-center justify-center gap-1 px-2 py-1.5 rounded bg-indigo-900 hover:bg-indigo-800 text-[11px] font-medium text-slate-300 hover:text-white transition-colors"
          >
            <ShieldCheck className="w-3 h-3 text-emerald-400" />
            Admin
          </Link>
        </div>

        <div className="pt-1.5 flex items-center justify-between px-1 text-xs text-slate-400 border-t border-indigo-900/60">
          <Link href="/student/account" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
            <div className="w-7 h-7 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 flex items-center justify-center font-bold text-xs flex-shrink-0">
              {profile.avatarInitials || "CM"}
            </div>
            <div className="truncate w-32">
              <div className="font-semibold text-slate-200 text-[11px] truncate">{profile.name}</div>
              <div className="text-[10px] text-slate-400 truncate">PPL(H) Candidate</div>
            </div>
          </Link>
          <Link href="/login" title="Exit / Switch User">
            <LogOut className="w-4 h-4 text-slate-400 hover:text-red-400 transition-colors" />
          </Link>
        </div>
      </div>
    </aside>
  );
}
