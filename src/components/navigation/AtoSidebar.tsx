"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "@/components/ThemeToggle";
import { SidebarManager } from "@/lib/sidebarManager";
import { 
  Building2, 
  Users, 
  FileCheck, 
  ArrowLeft,
  PanelLeftClose,
  PanelLeftOpen,
  X
} from "lucide-react";

export function AtoSidebar() {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  useEffect(() => {
    setIsCollapsed(SidebarManager.isCollapsed());
    setIsMobileOpen(SidebarManager.isMobileOpen());

    const handleSidebarToggle = (e: any) => {
      setIsCollapsed(e.detail?.collapsed ?? SidebarManager.isCollapsed());
    };
    const handleMobileToggle = (e: any) => {
      setIsMobileOpen(e.detail?.open ?? SidebarManager.isMobileOpen());
    };

    window.addEventListener("rotorcraft_sidebar_toggled", handleSidebarToggle);
    window.addEventListener("rotorcraft_sidebar_mobile_toggled", handleMobileToggle);
    return () => {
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
    { name: "ATO Overview", href: "/ato/dashboard", icon: Building2 },
    { name: "Student Roster", href: "/ato/students", icon: Users, badge: "4 Active" },
    { name: "SACAA Sign-off Reports", href: "/ato/reports", icon: FileCheck, badge: "PDF" },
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
        className={`fixed inset-y-0 left-0 z-50 md:static md:z-30 h-screen max-h-screen bg-indigo-900 text-slate-200 flex flex-col border-r border-indigo-950 select-none overflow-hidden transition-all duration-300 ease-in-out ${
          isMobileOpen ? "translate-x-0 w-64 shadow-2xl" : "-translate-x-full md:translate-x-0"
        } ${
          isCollapsed ? "md:w-20" : "md:w-64"
        }`}
      >
        {/* Brand Header */}
        <div className={`flex-shrink-0 border-b border-indigo-800/60 ${isCollapsed ? "p-3 flex flex-col items-center gap-2" : "p-4 sm:p-5 flex items-center justify-between"}`}>
          <Link 
            href="/ato/dashboard" 
            onClick={closeMobile}
            title="Rotorcraft Academy ATO Flight School Portal"
            className="flex items-center gap-3 group"
          >
            <div className="h-9 w-9 rounded-lg bg-indigo-800 flex items-center justify-center text-cyan-400 group-hover:scale-105 transition-transform flex-shrink-0">
              <Building2 className="h-5 w-5" />
            </div>
            {!isCollapsed && (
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

      {!isCollapsed && (
        <div className="mx-3 mt-3 px-2.5 py-1.5 rounded-lg bg-indigo-950/80 text-[11px] text-slate-300 border border-indigo-800/80 font-mono flex items-center justify-between">
          <span>ATO 0184</span>
          <span className="text-cyan-400 font-semibold truncate max-w-[120px]">Pretoria Heli</span>
        </div>
      )}

      {/* Nav */}
      <nav className={`flex-1 min-h-0 py-3 space-y-1.5 overflow-y-auto ${isCollapsed ? "px-2" : "px-3"}`}>
        {!isCollapsed && (
          <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Cohort Supervision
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
                title={`${item.name}${item.badge ? ` • ${item.badge}` : ""}`}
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
              <div className="flex items-center gap-2.5">
                <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? "text-indigo-950" : "text-slate-400 group-hover:text-cyan-400"}`} />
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
      <div className={`flex-shrink-0 mt-auto border-t border-indigo-800/60 bg-indigo-950/80 ${
        isCollapsed ? "p-2.5 space-y-2 flex flex-col items-center" : "p-3 space-y-2"
      }`}>
        {isCollapsed ? (
          <>
            <ThemeToggle variant="icon-only" className="mx-auto" />
            <div className="w-8 h-px bg-indigo-800/60 my-1" />
            <Link
              href="/student/dashboard"
              onClick={closeMobile}
              title="Switch to Student View"
              aria-label="Switch to Student View"
              className="w-10 h-10 rounded-xl bg-indigo-900 hover:bg-indigo-800 flex items-center justify-center text-cyan-400 hover:scale-105 transition-all shadow-xs cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
          </>
        ) : (
          <>
            <ThemeToggle className="w-full justify-center bg-indigo-900 border-indigo-700/80 text-cyan-300" />
            <Link
              href="/student/dashboard"
              onClick={closeMobile}
              className="flex items-center justify-center gap-1.5 w-full py-2 rounded-lg bg-indigo-800 hover:bg-indigo-700 text-xs font-medium text-slate-200 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" />
              <span>Switch to Student View</span>
            </Link>
          </>
        )}
      </div>
    </aside>
  </>
  );
}
