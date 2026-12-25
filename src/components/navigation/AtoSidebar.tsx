"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { SidebarManager } from "@/lib/sidebarManager";
import { UserManager } from "@/lib/userManager";
import { SchoolManager, SCHOOLS_UPDATED_EVENT } from "@/lib/schoolManager";
import { 
  Building2, 
  Users, 
  FileCheck, 
  UserCog,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  LogOut,
  Sparkles,
  Lock,
  BarChart3,
  Crown
} from "lucide-react";

export function AtoSidebar() {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isDesktopViewport, setIsDesktopViewport] = useState(true);
  const [activeAto, setActiveAto] = useState(() => UserManager.getActiveAtoUser());
  const [activeStudentCount, setActiveStudentCount] = useState(0);
  const [pkgCtx, setPkgCtx] = useState(() => UserManager.getPackageContextForUser(UserManager.getActiveAtoUser()));

  useEffect(() => {
    setIsCollapsed(SidebarManager.isCollapsed());
    setIsMobileOpen(SidebarManager.isMobileOpen());

    const mediaQuery = window.matchMedia("(min-width: 768px)");
    const syncViewport = () => {
      const desktop = mediaQuery.matches;
      setIsDesktopViewport(desktop);
      if (desktop && SidebarManager.isMobileOpen()) {
        SidebarManager.setMobileOpen(false);
      }
    };
    syncViewport();

    const syncAtoData = () => {
      const ato = UserManager.getActiveAtoUser();
      setActiveAto(ato);
      setPkgCtx(UserManager.getPackageContextForUser(ato));
      const seatStats = UserManager.getAtoSeatStats(ato);
      setActiveStudentCount(seatStats.studentSeatsUsed);
    };

    syncAtoData();
    SchoolManager.fetchSchoolsFromServer().then(syncAtoData).catch(() => {});

    const handleSidebarToggle = (e: any) => {
      setIsCollapsed(e.detail?.collapsed ?? SidebarManager.isCollapsed());
    };
    const handleMobileToggle = (e: any) => {
      setIsMobileOpen(e.detail?.open ?? SidebarManager.isMobileOpen());
    };

    mediaQuery.addEventListener("change", syncViewport);
    window.addEventListener("orientationchange", syncViewport);
    window.addEventListener("rotorcraft_sidebar_toggled", handleSidebarToggle);
    window.addEventListener("rotorcraft_sidebar_mobile_toggled", handleMobileToggle);
    window.addEventListener("rotorcraft_users_updated", syncAtoData);
    window.addEventListener("rotorcraft_profile_updated", syncAtoData);
    window.addEventListener(SCHOOLS_UPDATED_EVENT, syncAtoData);
    return () => {
      mediaQuery.removeEventListener("change", syncViewport);
      window.removeEventListener("orientationchange", syncViewport);
      window.removeEventListener("rotorcraft_sidebar_toggled", handleSidebarToggle);
      window.removeEventListener("rotorcraft_sidebar_mobile_toggled", handleMobileToggle);
      window.removeEventListener("rotorcraft_users_updated", syncAtoData);
      window.removeEventListener("rotorcraft_profile_updated", syncAtoData);
      window.removeEventListener(SCHOOLS_UPDATED_EVENT, syncAtoData);
    };
  }, []);

  const closeMobile = () => {
    SidebarManager.setMobileOpen(false);
  };

  const toggleCollapse = () => {
    const next = SidebarManager.toggle();
    setIsCollapsed(next);
  };

  const effectiveCollapsed = isCollapsed && isDesktopViewport;

  const isSuperAto = activeAto ? UserManager.isSuperAto(activeAto) : false;
  const hasPro = pkgCtx.entitlements.isProOrHigher;
  const hasEnterprise = pkgCtx.entitlements.isEnterprise;

  const navItems: Array<{
    name: string;
    href: string;
    icon: any;
    badge?: string;
    locked?: boolean;
  }> = [
    { name: "Overview", href: "/ato/dashboard", icon: Building2 },
    { name: "Student Roster", href: "/ato/students", icon: Users, badge: `${activeStudentCount} Active` },
    { name: "SACAA Sign-off Reports", href: "/ato/reports", icon: FileCheck, badge: "PDF" },
    {
      name: "Instructor Analytics",
      href: "/ato/analytics",
      icon: BarChart3,
      badge: "Pro",
      locked: !hasPro,
    },
    {
      name: "Enterprise Suite",
      href: "/ato/enterprise",
      icon: Crown,
      badge: "Enterprise",
      locked: !hasEnterprise,
    },
    { 
      name: isSuperAto ? "Super ATO Settings" : "ATO Account & Profile", 
      href: "/ato/account", 
      icon: UserCog, 
      badge: isSuperAto ? "Super" : undefined 
    },
  ];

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
        className={`fixed inset-y-0 left-0 z-50 md:static md:z-30 h-[100dvh] max-h-[100dvh] bg-indigo-900 text-slate-200 flex flex-col border-r border-indigo-950 select-none overflow-hidden transition-all duration-300 ease-in-out ${
          isMobileOpen ? "translate-x-0 w-64 shadow-2xl" : "-translate-x-full md:translate-x-0"
        } ${
          effectiveCollapsed ? "md:w-20" : "md:w-64"
        }`}
      >
        {/* Brand Header */}
        <div className={`flex-shrink-0 border-b border-indigo-800/60 ${effectiveCollapsed ? "p-3 flex flex-col items-center gap-2" : "p-3.5 sm:p-4 flex items-center justify-between"}`}>
          <Link 
            href="/ato/dashboard" 
            onClick={closeMobile}
            title="Rotorcraft Academy ATO Flight School Portal"
            className="flex items-center gap-3 group"
          >
            <BrandLogo size={effectiveCollapsed ? "sm" : "md"} surface="dark" />
            {!effectiveCollapsed && (
              <div className="overflow-hidden">
                <div className="text-sm font-bold tracking-tight text-white flex items-center gap-1.5 whitespace-nowrap">
                  ROTORCRAFT<span className="text-cyan-400">ATO</span>
                </div>
                <div className="text-[10px] text-cyan-300 font-mono tracking-wider whitespace-nowrap">
                  FLIGHT SCHOOL PORTAL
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
              title={effectiveCollapsed ? "Expand Sidebar" : "Quick Close / Collapse Sidebar"}
              aria-label={effectiveCollapsed ? "Expand Sidebar" : "Quick Close Sidebar"}
              className={`hidden md:flex p-2 rounded-xl text-slate-300 hover:text-cyan-400 hover:bg-indigo-800 transition-all items-center justify-center cursor-pointer ${
                effectiveCollapsed ? "w-10 h-8" : ""
              }`}
            >
              {effectiveCollapsed ? (
                <PanelLeftOpen className="w-5 h-5 text-cyan-400" />
              ) : (
                <PanelLeftClose className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>

      {/* Nav */}
      <nav className={`flex-1 min-h-0 py-3 space-y-1.5 overflow-y-auto overscroll-contain ${effectiveCollapsed ? "px-2" : "px-3"}`}>
        {!effectiveCollapsed && (
          <div className="mb-2.5 px-2.5 py-2 rounded-lg bg-indigo-950/80 text-[11px] text-slate-300 border border-indigo-800/80 font-mono space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span>{activeAto.ato_id ? activeAto.ato_id.replace("_", " ") : "ATO"}</span>
              <span className="text-cyan-400 font-semibold truncate max-w-[130px]" title={activeAto.flightSchool || activeAto.ato_name || "Flight Academy"}>
                {activeAto.ato_name || (activeAto.flightSchool ? activeAto.flightSchool.replace(/\s*\[.*\]$/, "") : "Flight Academy")}
              </span>
            </div>
            <div className="flex items-center justify-between pt-1 border-t border-indigo-900/80 text-[10px]">
              <span className="text-slate-400">Active Plan</span>
              <span className={`font-bold ${hasEnterprise ? "text-amber-300" : hasPro ? "text-cyan-300" : "text-slate-200"}`}>
                {pkgCtx.entitlements.definition.badgeText}
              </span>
            </div>
          </div>
        )}
        {!effectiveCollapsed && (
          <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Cohort Supervision
          </div>
        )}
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;

          if (effectiveCollapsed) {
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={closeMobile}
                title={`${item.name}${item.badge ? ` • ${item.badge}` : ""}${item.locked ? " (Upgrade Required)" : ""}`}
                aria-label={item.name}
                className={`w-11 h-11 mx-auto flex items-center justify-center rounded-xl transition-all relative group cursor-pointer ${
                  isActive
                    ? "bg-cyan-500 text-indigo-950 font-bold shadow-glow scale-105"
                    : "text-slate-300 hover:text-white hover:bg-indigo-800/80 hover:scale-105"
                }`}
              >
                <Icon
                  className={`w-5 h-5 flex-shrink-0 transition-colors ${
                    isActive ? "text-indigo-950" : "text-slate-400 group-hover:text-cyan-400"
                  }`}
                />
                {item.locked ? (
                  <Lock className="w-2.5 h-2.5 absolute top-1.5 right-1.5 text-amber-400" />
                ) : item.badge && !isActive ? (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-cyan-400 ring-1 ring-indigo-900" />
                ) : null}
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
                  : item.locked
                  ? "text-slate-400 hover:bg-indigo-800/60 hover:text-slate-200"
                  : "text-slate-300 hover:bg-indigo-800/80 hover:text-white"
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? "text-indigo-950" : "text-slate-400 group-hover:text-cyan-400"}`} />
                <span className="truncate">{item.name}</span>
              </div>
              {activeAto?.status === "REVOKED" || activeAto?.status === "SUSPENDED" ? (
                <Lock className="w-3.5 h-3.5 text-red-400 flex-shrink-0" />
              ) : item.locked ? (
                <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded font-mono font-semibold bg-indigo-950 text-amber-300 flex-shrink-0">
                  <Lock className="w-2.5 h-2.5" />
                  <span>{item.badge}</span>
                </span>
              ) : item.badge ? (
                <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-semibold flex-shrink-0 ${
                  isActive ? "bg-indigo-950 text-cyan-400" : "bg-indigo-950 text-slate-300"
                }`}>
                  {item.badge}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>

      {/* ATO Account & Profile Footer Section */}
      <div className={`flex-shrink-0 mt-auto border-t border-indigo-800/60 bg-indigo-950/80 ${
        effectiveCollapsed ? "p-2.5 space-y-2 flex flex-col items-center" : "p-3"
      }`}>
        {effectiveCollapsed ? (
          <>
            <Link
              href="/ato/account"
              onClick={closeMobile}
              title={`${activeAto?.name || "ATO Account"} (${isSuperAto ? "Super ATO" : "ATO Manager"}) - Manage Flight School & Roster`}
              aria-label="ATO Account & Profile"
              className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs hover:scale-105 transition-all shadow-xs cursor-pointer ${
                isSuperAto 
                  ? "bg-amber-500/20 text-amber-300 border border-amber-400/50 hover:bg-amber-500/30 ring-1 ring-amber-400/30" 
                  : "bg-indigo-900 hover:bg-indigo-800 text-cyan-300 border border-indigo-700/60"
              }`}
            >
              {activeAto?.avatarInitials || "AT"}
            </Link>
            <Link
              href="/login"
              onClick={closeMobile}
              title="Sign Out / Exit Portal"
              aria-label="Sign Out / Exit Portal"
              className="w-10 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-400 hover:bg-indigo-800/60 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </Link>
          </>
        ) : (
          /* Account & Profile Interactive Card */
          <div className="flex items-center justify-between px-1 text-xs">
            <Link 
              href="/ato/account" 
              onClick={closeMobile}
              className="flex items-center gap-2 hover:opacity-90 transition-opacity truncate flex-1 min-w-0 pr-1 group"
            >
              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0 transition-transform group-hover:scale-105 ${
                isSuperAto 
                  ? "bg-amber-500/25 border border-amber-400 text-amber-300 ring-2 ring-amber-400/20" 
                  : "bg-indigo-800 border border-indigo-700 text-cyan-300"
              }`}>
                {activeAto?.avatarInitials || "AT"}
              </div>
              <div className="truncate min-w-0">
                <div className="font-semibold text-slate-200 text-[11px] truncate flex items-center gap-1">
                  <span>{activeAto?.name || "ATO Flight School"}</span>
                </div>
                <div className="flex items-center gap-1 text-[10px] truncate">
                  {isSuperAto ? (
                    <span className="font-mono font-bold text-amber-400 flex items-center gap-0.5 flex-shrink-0">
                      <Sparkles className="w-2.5 h-2.5" /> Super ATO
                    </span>
                  ) : (
                    <span className="font-mono text-cyan-400 truncate">
                      {activeAto?.companyTitle || "ATO Manager"}
                    </span>
                  )}
                  <span className="text-slate-500 truncate">
                    {isSuperAto && activeAto?.companyTitle ? `• ${activeAto.companyTitle}` : "• Settings"}
                  </span>
                </div>
              </div>
            </Link>
            <Link 
              href="/login" 
              onClick={closeMobile}
              title="Sign Out / Switch Account"
              className="hover:text-red-400 p-1.5 hover:bg-indigo-900 rounded transition-colors text-slate-400 flex-shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}
      </div>
    </aside>
  </>
  );
}
