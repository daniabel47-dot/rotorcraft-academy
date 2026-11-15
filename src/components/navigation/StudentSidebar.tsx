"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ProfileManager } from "@/lib/profileManager";
import { SidebarManager } from "@/lib/sidebarManager";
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
  Flame,
  PanelLeftClose,
  PanelLeftOpen,
  X
} from "lucide-react";

export function StudentSidebar() {
  const pathname = usePathname();
  const [profile, setProfile] = useState(ProfileManager.getProfile());
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  useEffect(() => {
    setIsCollapsed(SidebarManager.isCollapsed());
    setIsMobileOpen(SidebarManager.isMobileOpen());

    const sync = () => setProfile(ProfileManager.getProfile());
    const handleSidebarToggle = (e: any) => {
      setIsCollapsed(e.detail?.collapsed ?? SidebarManager.isCollapsed());
    };
    const handleMobileToggle = (e: any) => {
      setIsMobileOpen(e.detail?.open ?? SidebarManager.isMobileOpen());
    };

    sync();
    window.addEventListener("rotorcraft_profile_updated", sync);
    window.addEventListener("rotorcraft_users_updated", sync);
    window.addEventListener("rotorcraft_sidebar_toggled", handleSidebarToggle);
    window.addEventListener("rotorcraft_sidebar_mobile_toggled", handleMobileToggle);
    return () => {
      window.removeEventListener("rotorcraft_profile_updated", sync);
      window.removeEventListener("rotorcraft_users_updated", sync);
      window.removeEventListener("rotorcraft_sidebar_toggled", handleSidebarToggle);
      window.removeEventListener("rotorcraft_sidebar_mobile_toggled", handleMobileToggle);
    };
  }, []);

  const closeMobile = () => {
    SidebarManager.setMobileOpen(false);
  };

  const toggleCollapse = () => {
    const next = SidebarManager.toggle();
    setIsCollapsed(next);
  };

  const navItems = [
    { name: "Master Dashboard", href: "/student/dashboard", icon: LayoutDashboard },
    { name: "Practice Mode", href: "/student/practice", icon: BookOpenCheck, badge: "Instant" },
    { name: "SACAA Timed Mock", href: "/student/mock-exam", icon: Clock, badge: "75% Pass" },
    { name: "Weak Area Drill", href: "/student/weak-area-drill", icon: Target, badge: "Auto" },
    { name: "AI Ground Tutor", href: "/student/ai-tutor", icon: Bot, isAi: true },
    { name: "Readiness Analytics", href: "/student/analytics", icon: BarChart3 },
    { name: "Access & Account", href: "/student/account", icon: User },
  ];

  const daysRemaining = ProfileManager.getDaysRemaining(profile);
  const isExpiringSoon = daysRemaining <= 10 && daysRemaining > 0 && profile.status === "ACTIVE";

  return (
    <>
      {/* Mobile Drawer Backdrop */}
      {isMobileOpen && (
        <div
          onClick={closeMobile}
          className="fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-xs md:hidden"
        />
      )}

      <aside 
        className={`fixed inset-y-0 left-0 z-50 md:static md:z-30 h-screen max-h-screen bg-indigo-900 text-slate-200 flex flex-col border-r border-indigo-950 select-none overflow-hidden transition-all duration-300 ease-in-out ${
          isMobileOpen ? "translate-x-0 w-64 shadow-2xl" : "-translate-x-full md:translate-x-0"
        } ${
          isCollapsed ? "md:w-20" : "md:w-64"
        }`}
      >
        {/* Brand Header */}
        <div className={`flex-shrink-0 border-b border-indigo-800/60 ${isCollapsed ? "p-3 flex flex-col items-center gap-2" : "p-4 sm:p-5 flex items-center justify-between"}`}>
          <Link 
            href="/student/dashboard" 
            onClick={closeMobile}
            title="Rotorcraft Academy PPL(H) Portal"
            className="flex items-center gap-3 group"
          >
            <div className="h-9 w-9 rounded-lg bg-indigo-800 flex items-center justify-center text-cyan-400 group-hover:scale-105 transition-transform shadow-inner flex-shrink-0">
              <RotateCw className="h-5 w-5 animate-[spin_8s_linear_infinite]" />
            </div>
            {!isCollapsed && (
              <div className="overflow-hidden">
                <div className="text-sm font-bold tracking-tight text-white flex items-center gap-1.5 whitespace-nowrap">
                  ROTORCRAFT<span className="text-cyan-400">ACADEMY</span>
                </div>
                <div className="text-[10px] text-cyan-300 font-mono tracking-wider whitespace-nowrap">
                  PPL(H) PORTAL
                </div>
              </div>
            )}
          </Link>

          <div className="flex items-center gap-1">
            {/* Mobile Close Button */}
            <button
              type="button"
              onClick={closeMobile}
              className="md:hidden p-2 rounded-xl text-slate-300 hover:text-white hover:bg-indigo-800 transition-colors cursor-pointer"
              aria-label="Close Navigation Menu"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Desktop Pushable Collapse / Expand Button */}
            <button
              type="button"
              onClick={toggleCollapse}
              title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar (Pushable Icons Only)"}
              aria-label={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
              className={`hidden md:flex p-2 rounded-xl text-slate-300 hover:text-cyan-400 hover:bg-indigo-800 transition-all items-center justify-center cursor-pointer ${
                isCollapsed ? "w-10 h-8" : ""
              }`}
            >
              {isCollapsed ? (
                <PanelLeftOpen className="w-5 h-5 text-cyan-400" />
              ) : (
                <PanelLeftClose className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>

      {/* Active Pass Countdown Banner / Pushable Icon */}
      {isCollapsed ? (
        <div className="flex-shrink-0 py-2.5 flex justify-center">
          <Link
            href="/student/account"
            title={`Active Pass: ${daysRemaining} Days Remaining (SACAA PPL(H) Ground - ${
              profile.status === "SUSPENDED" ? "Suspended" : profile.status === "PAUSED" ? "Paused" : "Active"
            })`}
            className="w-11 h-11 rounded-xl flex items-center justify-center bg-indigo-950/80 border border-cyan-500/30 hover:border-cyan-400 hover:bg-indigo-950 text-cyan-400 hover:scale-105 transition-all relative group cursor-pointer shadow-inner"
          >
            <Flame className={`w-5 h-5 animate-pulse ${
              profile.status === "SUSPENDED" ? "text-red-400" : profile.status === "PAUSED" ? "text-amber-400" : isExpiringSoon ? "text-amber-400" : "text-cyan-400"
            }`} />
            <span className={`absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full ring-2 ring-indigo-900 ${
              profile.status === "SUSPENDED" ? "bg-red-500" : profile.status === "PAUSED" ? "bg-amber-500" : isExpiringSoon ? "bg-amber-400" : "bg-emerald-400"
            }`} />
          </Link>
        </div>
      ) : (
        <div className={`flex-shrink-0 mx-3 mt-3 mb-2 p-2.5 rounded-lg border transition-all ${
          profile.status === "SUSPENDED"
            ? "bg-red-950/40 border-red-500/40"
            : profile.status === "PAUSED"
            ? "bg-amber-950/40 border-amber-500/40"
            : isExpiringSoon
            ? "bg-amber-950/40 border-amber-500/50"
            : "bg-indigo-950/60 border-cyan-500/30"
        }`}>
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400 font-medium">
              {profile.status === "REVOKED" || profile.status === "SUSPENDED" ? "Account Status" : profile.status === "PAUSED" ? "License Status" : "Active Pass"}
            </span>
            <span className={`flex items-center gap-1 font-mono text-[11px] font-bold ${
              profile.status === "REVOKED" || profile.status === "SUSPENDED" ? "text-red-400" : profile.status === "PAUSED" ? "text-amber-400" : isExpiringSoon ? "text-amber-400" : "text-cyan-400"
            }`}>
              <Flame className="w-3 h-3 animate-pulse" />
              {profile.status === "REVOKED" || profile.status === "SUSPENDED" ? "Revoked" : profile.status === "PAUSED" ? (daysRemaining <= 0 ? "Expired" : "Paused") : `${daysRemaining} Days`}
            </span>
          </div>
          <div className="mt-2 w-full bg-indigo-900 rounded-full h-1.5 overflow-hidden">
            <div 
              className={`h-1.5 rounded-full ${
                profile.status === "REVOKED" || profile.status === "SUSPENDED" ? "bg-red-500" : profile.status === "PAUSED" ? "bg-amber-500" : isExpiringSoon ? "bg-amber-400" : "bg-cyan-400"
              }`} 
              style={{ width: `${Math.min(100, Math.max(5, (daysRemaining / 180) * 100))}%` }}
            ></div>
          </div>
          <div className="mt-1.5 text-[10px] text-slate-400 flex justify-between">
            <span>SACAA PPL(H) Ground</span>
            {profile.status === "REVOKED" || profile.status === "SUSPENDED" ? (
              <span className="text-red-400 font-bold">Revoked</span>
            ) : profile.status === "PAUSED" ? (
              <span className="text-amber-400 font-bold">{daysRemaining <= 0 ? "Expired (0d)" : "Paused"}</span>
            ) : isExpiringSoon ? (
              <span className="text-amber-400 font-bold">{daysRemaining}d Left</span>
            ) : (
              <span className="text-emerald-400 font-semibold">{daysRemaining}d Left</span>
            )}
          </div>
          {isExpiringSoon && (
            <div className="mt-2 pt-2 border-t border-indigo-800/60 text-[10px] text-amber-300 font-medium leading-tight">
              ⚠️ Contact your ATO for additional days
            </div>
          )}
        </div>
      )}

      {/* Navigation - Dedicated Scrollable Middle Section */}
      <nav className={`flex-1 min-h-0 py-2 space-y-1.5 overflow-y-auto ${isCollapsed ? "px-2" : "px-3"}`}>
        {!isCollapsed && (
          <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Flight Exam Engine
          </div>
        )}
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;
          
          if (isCollapsed) {
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={closeMobile}
                title={`${item.name}${item.badge ? ` • ${item.badge}` : item.isAi ? " • AI RAG Tutor" : ""}`}
                aria-label={item.name}
                className={`w-11 h-11 mx-auto flex items-center justify-center rounded-xl transition-all relative group cursor-pointer ${
                  isActive
                    ? "bg-cyan-500 text-indigo-950 font-bold shadow-glow scale-105"
                    : "text-slate-300 hover:text-white hover:bg-indigo-800/80 hover:scale-105"
                }`}
              >
                <Icon
                  className={`w-5 h-5 flex-shrink-0 transition-colors ${
                    isActive
                      ? "text-indigo-950"
                      : item.isAi
                      ? "text-cyan-400 group-hover:text-cyan-300"
                      : "text-slate-400 group-hover:text-cyan-400"
                  }`}
                />
                {item.isAi && !isActive && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-cyan-400 shadow-sm" />
                )}
                {item.badge && !isActive && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-cyan-400 ring-1 ring-indigo-900" />
                )}
              </Link>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={closeMobile}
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

      {/* Role Switcher & User Profile */}
      <div className={`flex-shrink-0 mt-auto border-t border-indigo-800/60 bg-indigo-950/80 ${
        isCollapsed ? "p-2.5 space-y-2 flex flex-col items-center" : "p-3 space-y-2.5"
      }`}>
        {/* Cockpit Theme Mode Switcher */}
        {isCollapsed ? (
          <ThemeToggle variant="icon-only" className="mx-auto" />
        ) : (
          <ThemeToggle className="w-full justify-center bg-indigo-900 border-indigo-700/80 text-cyan-300 hover:bg-indigo-850" />
        )}

        {isCollapsed ? (
          <>
            <div className="w-8 h-px bg-indigo-800/60 my-1" />
            <Link
              href="/ato/dashboard"
              title="Switch to ATO Flight School Portal"
              aria-label="Switch to ATO Flight School Portal"
              className="w-10 h-10 rounded-xl bg-indigo-900 hover:bg-indigo-800 flex items-center justify-center text-cyan-400 hover:scale-105 transition-all shadow-xs cursor-pointer"
            >
              <Building2 className="w-4 h-4" />
            </Link>
            <Link
              href="/admin/dashboard"
              title="Switch to Super Admin Console"
              aria-label="Switch to Super Admin Console"
              className="w-10 h-10 rounded-xl bg-indigo-900 hover:bg-indigo-800 flex items-center justify-center text-emerald-400 hover:scale-105 transition-all shadow-xs cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
            </Link>
            <div className="w-8 h-px bg-indigo-800/60 my-1" />
            <Link 
              href="/student/account" 
              title={`${profile.name} (PPL-H Candidate) - Access & Account`}
              aria-label="Access & Account Profile"
              className="w-10 h-10 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 flex items-center justify-center font-bold text-xs hover:scale-105 transition-all cursor-pointer"
            >
              {profile.avatarInitials || "CM"}
            </Link>
            <Link 
              href="/login" 
              title="Exit / Switch User"
              aria-label="Exit / Switch User"
              className="w-10 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-400 hover:bg-indigo-800/60 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </Link>
          </>
        ) : (
          <>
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
          </>
        )}
      </div>
    </aside>
  </>
  );
}
