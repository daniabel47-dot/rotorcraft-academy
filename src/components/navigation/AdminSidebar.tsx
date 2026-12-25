"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { SidebarManager } from "@/lib/sidebarManager";
import { QuestionBankManager } from "@/lib/questionBank";
import { UserManager } from "@/lib/userManager";
import { SchoolManager, SCHOOLS_UPDATED_EVENT } from "@/lib/schoolManager";
import { FlaggedQuestionManager } from "@/lib/flaggedQuestions";
import { SupportChatManager, SUPPORT_CHAT_CACHE_KEY } from "@/lib/supportChatManager";
import { INITIAL_QUESTIONS } from "@/lib/data/initialQuestions";
import { 
  ShieldCheck, 
  Database, 
  Sparkles, 
  BookMarked, 
  BookOpen,
  Users, 
  Building2,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  LogOut,
  User,
  Headphones,
  Ticket
} from "lucide-react";

export function AdminSidebar() {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isDesktopViewport, setIsDesktopViewport] = useState(true);
  const [booksCount, setBooksCount] = useState(6);
  const [questionsCount, setQuestionsCount] = useState(INITIAL_QUESTIONS.length);
  const [usersCount, setUsersCount] = useState(1);
  const [schoolsCount, setSchoolsCount] = useState(0);
  const [pendingFlagsCount, setPendingFlagsCount] = useState(0);
  const [unreadChatsCount, setUnreadChatsCount] = useState(0);
  const [activeTicketsCount, setActiveTicketsCount] = useState(0);
  const [unreadTicketNotifsCount, setUnreadTicketNotifsCount] = useState(0);
  const [activeAdmin, setActiveAdmin] = useState(() => UserManager.getActiveAdminUser());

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

    const syncKnowledge = () => {
      fetch("/api/knowledge-base")
        .then((r) => r.json())
        .then((d) => {
          if (Array.isArray(d?.textbooks)) setBooksCount(d.textbooks.length);
        })
        .catch(() => {});
    };
    const syncQuestions = () => {
      setQuestionsCount(QuestionBankManager.getAllQuestions({ includeDeactivated: true }).length);
    };
    const syncSchools = () => {
      setSchoolsCount(SchoolManager.getAllSchools().length);
    };
    const syncUsers = () => {
      const current = UserManager.getCurrentUser() || UserManager.getActiveAdminUser();
      const freshAdmin = current?.id ? UserManager.getUserById(current.id) || current : current;
      setActiveAdmin(freshAdmin);
      setUsersCount(UserManager.getAllUsers().length);
      syncSupport();
    };
    const syncFlags = () => {
      setPendingFlagsCount(FlaggedQuestionManager.getPendingFlags().length);
    };
    const syncSupport = () => {
      const current = UserManager.getCurrentUser() || UserManager.getActiveAdminUser();
      const admin = current?.id ? UserManager.getUserById(current.id) || current : current;
      const st = SupportChatManager.getCachedState();
      const canChat = UserManager.canAccessLiveChat(admin);
      const unreadThreads = canChat
        ? st.threads.filter((t) => t.unreadForAdmin).length
        : 0;
      const relevantNotifs = SupportChatManager.getNotificationsForActor(st, admin);
      const unreadChatNotifs = admin?.id
        ? relevantNotifs.filter(
            (n) =>
              !SupportChatManager.isNotificationReadByActor(n, admin) &&
              n.type !== "SYSTEM_ISSUE_CREATED" &&
              n.type !== "SYSTEM_ISSUE_DAILY_REMINDER"
          ).length
        : 0;
      const unreadTicketNotifs = admin?.id
        ? relevantNotifs.filter(
            (n) =>
              !SupportChatManager.isNotificationReadByActor(n, admin) &&
              (n.type === "SYSTEM_ISSUE_CREATED" || n.type === "SYSTEM_ISSUE_DAILY_REMINDER")
          ).length
        : 0;
      const openTickets = st.issues.filter((i) => i.status !== "RESOLVED").length;

      setUnreadChatsCount(canChat ? Math.max(unreadThreads, unreadChatNotifs) : 0);
      setUnreadTicketNotifsCount(unreadTicketNotifs);
      setActiveTicketsCount(openTickets);
    };
    const handleStorage = (e: StorageEvent) => {
      if (!e.key || e.key === SUPPORT_CHAT_CACHE_KEY) {
        syncSupport();
      }
    };
    const handleSidebarToggle = (e: any) => {
      setIsCollapsed(e.detail?.collapsed ?? SidebarManager.isCollapsed());
    };
    const handleMobileToggle = (e: any) => {
      setIsMobileOpen(e.detail?.open ?? SidebarManager.isMobileOpen());
    };

    syncKnowledge();
    QuestionBankManager.fetchQuestionsFromServer().then(syncQuestions);
    SchoolManager.fetchSchoolsFromServer().then(syncSchools);
    SupportChatManager.fetchState().then(syncSupport);
    syncQuestions();
    syncSchools();
    syncUsers();
    syncFlags();
    syncSupport();

    const supportPoll = setInterval(() => {
      SupportChatManager.fetchState().then(syncSupport);
    }, 8000);

    mediaQuery.addEventListener("change", syncViewport);
    window.addEventListener("orientationchange", syncViewport);
    window.addEventListener("rotorcraft_knowledge_updated", syncKnowledge);
    window.addEventListener("rotorcraft_questions_updated", syncQuestions);
    window.addEventListener(SCHOOLS_UPDATED_EVENT, syncSchools);
    window.addEventListener("rotorcraft_users_updated", syncUsers);
    window.addEventListener("rotorcraft_profile_updated", syncUsers);
    window.addEventListener("rotorcraft_flagged_questions_updated", syncFlags);
    window.addEventListener("rotorcraft_support_chat_updated", syncSupport);
    window.addEventListener("storage", handleStorage);
    window.addEventListener("rotorcraft_sidebar_toggled", handleSidebarToggle);
    window.addEventListener("rotorcraft_sidebar_mobile_toggled", handleMobileToggle);
    return () => {
      clearInterval(supportPoll);
      mediaQuery.removeEventListener("change", syncViewport);
      window.removeEventListener("orientationchange", syncViewport);
      window.removeEventListener("rotorcraft_knowledge_updated", syncKnowledge);
      window.removeEventListener("rotorcraft_questions_updated", syncQuestions);
      window.removeEventListener(SCHOOLS_UPDATED_EVENT, syncSchools);
      window.removeEventListener("rotorcraft_users_updated", syncUsers);
      window.removeEventListener("rotorcraft_profile_updated", syncUsers);
      window.removeEventListener("rotorcraft_flagged_questions_updated", syncFlags);
      window.removeEventListener("rotorcraft_support_chat_updated", syncSupport);
      window.removeEventListener("storage", handleStorage);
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

  const effectiveCollapsed = isCollapsed && isDesktopViewport;

  const hasChatAccess = UserManager.canAccessLiveChat(activeAdmin);
  const isDani = SupportChatManager.isDaniAbel(activeAdmin);

  const navItems = [
    { name: "Admin Dashboard", href: "/admin/dashboard", icon: ShieldCheck },
    { name: "Registered Schools", href: "/admin/schools", icon: Building2, badge: `${schoolsCount} ATOs` },
    { name: "User Management", href: "/admin/users", icon: Users, badge: `${usersCount} Users` },
    {
      name: "Live Support Chat",
      href: "/admin/support-chat",
      icon: Headphones,
      badge: !hasChatAccess
        ? "Off"
        : unreadChatsCount > 0
        ? `${unreadChatsCount} New`
        : "Live",
      badgeColor:
        hasChatAccess && unreadChatsCount > 0
          ? "bg-rose-600 text-white font-bold animate-pulse"
          : undefined,
      hasFlag: hasChatAccess && unreadChatsCount > 0,
    },
    {
      name: "Ticket Management",
      href: "/admin/tickets",
      icon: Ticket,
      badge:
        unreadTicketNotifsCount > 0
          ? `${unreadTicketNotifsCount} New`
          : activeTicketsCount > 0
          ? `${activeTicketsCount} Open`
          : "Clear",
      badgeColor:
        unreadTicketNotifsCount > 0
          ? "bg-rose-600 text-white font-bold animate-pulse"
          : activeTicketsCount > 0
          ? "bg-amber-500 text-indigo-950 font-bold"
          : undefined,
      hasFlag: unreadTicketNotifsCount > 0 || (isDani && activeTicketsCount > 0),
    },
    { 
      name: "Question Bank (CRUD)", 
      href: "/admin/questions", 
      icon: Database, 
      badge: pendingFlagsCount > 0 ? `${pendingFlagsCount} Flagged` : `${questionsCount} Qs`,
      badgeColor: pendingFlagsCount > 0 ? "bg-amber-500 text-indigo-950 font-bold" : undefined,
      hasFlag: pendingFlagsCount > 0
    },
    { name: "RAG Question Generator", href: "/admin/questions/generator", icon: Sparkles, badge: "Draft" },
    { name: "RAG Knowledge Store", href: "/admin/knowledge-base", icon: BookMarked, badge: `${booksCount} Books` },
    { name: "Study Overviews", href: "/admin/overviews", icon: BookOpen, badge: "8 Guides" },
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
        className={`fixed inset-y-0 left-0 z-50 md:static md:z-30 h-[100dvh] max-h-[100dvh] bg-indigo-900 text-slate-200 flex flex-col border-r border-indigo-950 select-none overflow-hidden transition-all duration-300 ease-in-out ${
          isMobileOpen ? "translate-x-0 w-64 shadow-2xl" : "-translate-x-full md:translate-x-0"
        } ${
          effectiveCollapsed ? "md:w-20" : "md:w-64"
        }`}
      >
        {/* Brand Header */}
        <div className={`flex-shrink-0 border-b border-indigo-800/60 ${effectiveCollapsed ? "p-3 flex flex-col items-center gap-2" : "p-3.5 sm:p-4 flex items-center justify-between"}`}>
          <Link 
            href="/admin/dashboard" 
            onClick={closeMobile}
            title="Rotorcraft Academy Super Admin Console"
            className="flex items-center gap-3 group"
          >
            <BrandLogo size={effectiveCollapsed ? "sm" : "md"} surface="dark" />
            {!effectiveCollapsed && (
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
              title={effectiveCollapsed ? "Expand Sidebar" : "Collapse Sidebar (Pushable Icons Only)"}
              aria-label={effectiveCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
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

      {/* Navigation - Middle Section */}
      <nav className={`flex-1 min-h-0 py-3 space-y-1.5 overflow-y-auto overscroll-contain ${effectiveCollapsed ? "px-2" : "px-3"}`}>
        {!effectiveCollapsed && (
          <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Platform Operations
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

      {/* Footer User Profile Settings & Sign Out */}
      <div className={`flex-shrink-0 mt-auto border-t border-indigo-800/60 bg-indigo-950/80 ${
        effectiveCollapsed ? "p-2.5 space-y-2 flex flex-col items-center" : "p-3"
      }`}>
        {effectiveCollapsed ? (
          <>
            <Link
              href="/admin/account"
              onClick={closeMobile}
              title={`${activeAdmin.name} • User Profile Settings`}
              aria-label="User Profile Settings"
              className="w-10 h-10 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 flex items-center justify-center font-bold text-xs hover:scale-105 transition-all cursor-pointer"
            >
              {activeAdmin.avatarInitials || "RO"}
            </Link>
            <Link
              href="/login"
              onClick={closeMobile}
              title="Sign Out / Switch Account"
              aria-label="Sign Out / Switch Account"
              className="w-10 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-400 hover:bg-indigo-800/60 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </Link>
          </>
        ) : (
          /* User Profile Settings & Sign Out Row */
          <div className="flex items-center justify-between px-1 text-xs">
            <Link
              href="/admin/account"
              onClick={closeMobile}
              className={`flex items-center gap-2.5 hover:opacity-90 transition-opacity truncate flex-1 min-w-0 pr-1 group ${
                pathname === "/admin/account" ? "text-cyan-300" : "text-slate-300"
              }`}
            >
              <div className="w-8 h-8 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 font-bold text-xs flex items-center justify-center flex-shrink-0 transition-transform group-hover:scale-105">
                {activeAdmin.avatarInitials || "RO"}
              </div>
              <div className="truncate min-w-0">
                <div className="font-semibold text-slate-100 text-[11px] truncate">
                  {activeAdmin.name}
                </div>
                <div className="text-[10px] text-emerald-400 font-mono truncate flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                  <span>User Profile Settings</span>
                </div>
              </div>
            </Link>
            <Link
              href="/login"
              onClick={closeMobile}
              title="Sign Out / Switch Account"
              aria-label="Sign Out / Switch Account"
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
