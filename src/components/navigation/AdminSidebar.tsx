"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "@/components/ThemeToggle";
import { SidebarManager } from "@/lib/sidebarManager";
import { KnowledgeBaseManager } from "@/lib/ragKnowledgeStore";
import { QuestionBankManager } from "@/lib/questionBank";
import { UserManager, INITIAL_SYSTEM_USERS } from "@/lib/userManager";
import { ProfileManager } from "@/lib/profileManager";
import { FlaggedQuestionManager } from "@/lib/flaggedQuestions";
import { RAG_KNOWLEDGE_BASE } from "@/lib/data/ragKnowledgeBase";
import { INITIAL_QUESTIONS } from "@/lib/data/initialQuestions";
import { 
  ShieldCheck, 
  Database, 
  Sparkles, 
  BookMarked, 
  Users, 
  Layers, 
  ArrowLeft,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  LogOut,
  User
} from "lucide-react";

export function AdminSidebar() {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [chunksCount, setChunksCount] = useState(RAG_KNOWLEDGE_BASE.length);
  const [questionsCount, setQuestionsCount] = useState(INITIAL_QUESTIONS.length);
  const [usersCount, setUsersCount] = useState(12);
  const [pendingFlagsCount, setPendingFlagsCount] = useState(0);
  const [activeAdmin, setActiveAdmin] = useState(() => UserManager.getActiveAdminUser());

  useEffect(() => {
    setIsCollapsed(SidebarManager.isCollapsed());
    setIsMobileOpen(SidebarManager.isMobileOpen());

    const syncKnowledge = () => {
      setChunksCount(KnowledgeBaseManager.getAllChunks().length);
    };
    const syncQuestions = () => {
      setQuestionsCount(QuestionBankManager.getAllQuestions({ includeDeactivated: true }).length);
    };
    const syncUsers = () => {
      setActiveAdmin(UserManager.getActiveAdminUser());
      setUsersCount(UserManager.getAllUsers().length);
    };
    const syncFlags = () => {
      setPendingFlagsCount(FlaggedQuestionManager.getPendingFlags().length);
    };
    const handleSidebarToggle = (e: any) => {
      setIsCollapsed(e.detail?.collapsed ?? SidebarManager.isCollapsed());
    };
    const handleMobileToggle = (e: any) => {
      setIsMobileOpen(e.detail?.open ?? SidebarManager.isMobileOpen());
    };

    syncKnowledge();
    syncQuestions();
    syncUsers();
    syncFlags();

    window.addEventListener("rotorcraft_knowledge_updated", syncKnowledge);
    window.addEventListener("rotorcraft_questions_updated", syncQuestions);
    window.addEventListener("rotorcraft_users_updated", syncUsers);
    window.addEventListener("rotorcraft_profile_updated", syncUsers);
    window.addEventListener("rotorcraft_flagged_questions_updated", syncFlags);
    window.addEventListener("rotorcraft_sidebar_toggled", handleSidebarToggle);
    window.addEventListener("rotorcraft_sidebar_mobile_toggled", handleMobileToggle);
    return () => {
      window.removeEventListener("rotorcraft_knowledge_updated", syncKnowledge);
      window.removeEventListener("rotorcraft_questions_updated", syncQuestions);
      window.removeEventListener("rotorcraft_users_updated", syncUsers);
      window.removeEventListener("rotorcraft_profile_updated", syncUsers);
      window.removeEventListener("rotorcraft_flagged_questions_updated", syncFlags);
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

  const handleReturnToStudent = () => {
    const cadet = INITIAL_SYSTEM_USERS.find((u) => u.role === "STUDENT") || INITIAL_SYSTEM_USERS[0];
    ProfileManager.setActiveProfile(cadet);
    closeMobile();
  };

  const navItems = [
    { name: "Admin Dashboard", href: "/admin/dashboard", icon: ShieldCheck },
    { name: "User Management", href: "/admin/users", icon: Users, badge: `${usersCount} Users` },
    { 
      name: "Question Bank (CRUD)", 
      href: "/admin/questions", 
      icon: Database, 
      badge: pendingFlagsCount > 0 ? `${pendingFlagsCount} Flagged` : `${questionsCount} Qs`,
      badgeColor: pendingFlagsCount > 0 ? "bg-amber-500 text-indigo-950 font-bold" : undefined,
      hasFlag: pendingFlagsCount > 0
    },
    { name: "AI Question Generator", href: "/admin/questions/generator", icon: Sparkles, badge: "Draft" },
    { name: "RAG Knowledge Store", href: "/admin/knowledge-base", icon: BookMarked, badge: `${chunksCount} Chunks` },
    { name: "Admin Settings", href: "/admin/account", icon: User },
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
            href="/admin/dashboard" 
            onClick={closeMobile}
            title="Rotorcraft Academy Super Admin Console"
            className="flex items-center gap-3 group"
          >
            <div className="h-9 w-9 rounded-lg bg-indigo-800 flex items-center justify-center text-emerald-400 group-hover:scale-105 transition-transform flex-shrink-0">
              <ShieldCheck className="h-5 w-5" />
            </div>
            {!isCollapsed && (
              <div className="overflow-hidden">
                <div className="text-sm font-bold tracking-tight text-white flex items-center gap-1.5 whitespace-nowrap">
                  ROTORCRAFT<span className="text-cyan-400">ADMIN</span>
                </div>
                <div className="text-[10px] text-emerald-400 font-mono tracking-wider whitespace-nowrap">
                  SUPER ADMIN CONSOLE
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

      {/* Navigation - Middle Section */}
      <nav className={`flex-1 min-h-0 py-3 space-y-1.5 overflow-y-auto ${isCollapsed ? "px-2" : "px-3"}`}>
        {!isCollapsed && (
          <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Platform Operations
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
                {item.hasFlag && (
                  <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-amber-400 ring-2 ring-indigo-900 animate-pulse" />
                )}
                {item.badge && !item.hasFlag && !isActive && (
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
                <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? "text-indigo-950" : "text-slate-400 group-hover:text-cyan-400"}`} />
                <span className="truncate">{item.name}</span>
              </div>
              {item.badge && (
                <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-semibold flex-shrink-0 ${
                  (item as any).badgeColor
                    ? (item as any).badgeColor
                    : isActive 
                    ? "bg-indigo-950 text-cyan-400" 
                    : "bg-indigo-950 text-slate-300"
                }`}>
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer Switcher & Profile Card */}
      <div className={`flex-shrink-0 mt-auto border-t border-indigo-800/60 bg-indigo-950/80 ${
        isCollapsed ? "p-2.5 space-y-2 flex flex-col items-center" : "p-3 space-y-2.5"
      }`}>
        {isCollapsed ? (
          <>
            <ThemeToggle variant="icon-only" className="mx-auto" />
            <div className="w-8 h-px bg-indigo-800/60 my-1" />
            <Link
              href="/admin/account"
              onClick={closeMobile}
              title={`Admin Settings: ${activeAdmin.name}`}
              aria-label="Admin Settings"
              className="w-10 h-10 rounded-xl bg-indigo-900 hover:bg-indigo-800 flex items-center justify-center text-cyan-400 hover:scale-105 transition-all shadow-xs cursor-pointer border border-cyan-400/30"
            >
              <User className="w-4 h-4" />
            </Link>
            {UserManager.isDemoUser(activeAdmin) ? (
              <Link
                href="/student/dashboard"
                onClick={handleReturnToStudent}
                title="Return to Student App (Switches to Demo Cadet)"
                aria-label="Return to Student App"
                className="w-10 h-10 rounded-xl bg-indigo-900 hover:bg-indigo-800 flex items-center justify-center text-cyan-400 hover:scale-105 transition-all shadow-xs cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </Link>
            ) : (
              <Link
                href="/login"
                onClick={closeMobile}
                title="Sign Out / Exit Portal"
                aria-label="Sign Out / Exit Portal"
                className="w-10 h-10 rounded-xl bg-indigo-900 hover:bg-indigo-800 flex items-center justify-center text-red-400 hover:scale-105 transition-all shadow-xs cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </Link>
            )}
          </>
        ) : (
          <>
            <ThemeToggle className="w-full justify-center bg-indigo-900 border-indigo-700/80 text-cyan-300" />
            
            {/* Dedicated Admin Profile Card */}
            <Link
              href="/admin/account"
              onClick={closeMobile}
              className={`flex items-center gap-2.5 p-2 rounded-xl border transition-all ${
                pathname === "/admin/account"
                  ? "bg-cyan-500/10 border-cyan-500/50 text-cyan-300 shadow-sm"
                  : "bg-indigo-900/60 border-indigo-800/80 hover:bg-indigo-800 text-slate-300 hover:text-white"
              }`}
            >
              <div className="w-8 h-8 rounded-lg bg-indigo-800 border border-cyan-400/30 text-cyan-400 font-bold text-xs flex items-center justify-center flex-shrink-0">
                {activeAdmin.avatarInitials || "RO"}
              </div>
              <div className="truncate flex-1 min-w-0">
                <div className="text-xs font-bold text-slate-100 truncate">
                  {activeAdmin.name}
                </div>
                <div className="text-[10px] text-emerald-400 font-mono truncate flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                  <span>Super Admin Settings</span>
                </div>
              </div>
            </Link>

            {UserManager.isDemoUser(activeAdmin) ? (
              <Link
                href="/student/dashboard"
                onClick={handleReturnToStudent}
                className="flex items-center justify-center gap-1.5 w-full py-2 rounded-lg bg-indigo-800 hover:bg-indigo-700 text-xs font-medium text-slate-200 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" />
                <span>Return to Student App</span>
              </Link>
            ) : (
              <Link
                href="/login"
                onClick={closeMobile}
                className="flex items-center justify-center gap-1.5 w-full py-2 rounded-lg bg-indigo-900/80 hover:bg-indigo-800 text-xs font-medium text-red-300 hover:text-white transition-colors border border-indigo-700/40"
              >
                <LogOut className="w-3.5 h-3.5 text-red-400" />
                <span>Sign Out of Console</span>
              </Link>
            )}
          </>
        )}
      </div>
    </aside>
  </>
  );
}
