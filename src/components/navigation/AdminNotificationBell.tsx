"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FlaggedQuestionManager } from "@/lib/flaggedQuestions";
import { AdminNotificationManager, AdminNotification } from "@/lib/adminNotifications";
import { UserManager } from "@/lib/userManager";
import { SupportChatManager, SUPPORT_CHAT_CACHE_KEY } from "@/lib/supportChatManager";
import {
  MessageNotificationEngine,
  DeviceNotificationPermission,
  NOTIFICATION_PREFS_UPDATED_EVENT,
} from "@/lib/messageNotificationEngine";
import { FlaggedQuestionRecord, SupportNotificationItem } from "@/types";
import { 
  Bell, 
  BellRing,
  BellOff,
  Bookmark, 
  CheckCircle2, 
  ExternalLink, 
  Clock, 
  User, 
  AlertTriangle,
  X,
  Check,
  PauseCircle,
  PlusCircle,
  Calendar,
  ChevronDown,
  Headphones,
  Ticket,
  Volume2,
  VolumeX
} from "lucide-react";

const isTicketNotification = (n: SupportNotificationItem) =>
  n.type === "SYSTEM_ISSUE_CREATED" || n.type === "SYSTEM_ISSUE_DAILY_REMINDER";

export function AdminNotificationBell() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"PASS_ALERTS" | "FLAGGED_QUESTIONS" | "LIVE_CHAT" | "TICKETS">("PASS_ALERTS");
  const [pendingFlags, setPendingFlags] = useState<FlaggedQuestionRecord[]>([]);
  const [resolvedFlags, setResolvedFlags] = useState<FlaggedQuestionRecord[]>([]);
  const [flagView, setFlagView] = useState<"PENDING" | "RESOLVED">("PENDING");
  const [adminNotifs, setAdminNotifs] = useState<AdminNotification[]>([]);
  const [supportNotifs, setSupportNotifs] = useState<SupportNotificationItem[]>([]);
  const [currentActorId, setCurrentActorId] = useState<string>("");
  const [currentActorEmail, setCurrentActorEmail] = useState<string>("");
  const [openExtendMenuId, setOpenExtendMenuId] = useState<string | null>(null);
  const [toastNotification, setToastNotification] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [devicePermission, setDevicePermission] = useState<DeviceNotificationPermission>("default");
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const syncPrefs = () => {
      setSoundEnabled(MessageNotificationEngine.isSoundEnabled());
      setDevicePermission(MessageNotificationEngine.getDevicePermission());
    };
    syncPrefs();
    window.addEventListener(NOTIFICATION_PREFS_UPDATED_EVENT, syncPrefs);
    return () => {
      window.removeEventListener(NOTIFICATION_PREFS_UPDATED_EVENT, syncPrefs);
    };
  }, []);

  useEffect(() => {
    const sync = () => {
      setPendingFlags(FlaggedQuestionManager.getPendingFlags());
      setResolvedFlags(FlaggedQuestionManager.getResolvedFlags());
      setAdminNotifs(AdminNotificationManager.getAll());
      const rawActor = UserManager.getCurrentUser() || UserManager.getActiveAdminUser();
      const actor = rawActor?.id ? UserManager.getUserById(rawActor.id) || rawActor : rawActor;
      setCurrentActorId(actor?.id || "");
      setCurrentActorEmail(actor?.email || "");
      const sState = SupportChatManager.getCachedState();
      setSupportNotifs(SupportChatManager.getNotificationsForActor(sState, actor));
    };

    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key === SUPPORT_CHAT_CACHE_KEY) {
        sync();
      }
    };

    sync();
    FlaggedQuestionManager.fetchFlagsFromServer().then(sync);
    AdminNotificationManager.fetchNotificationsFromServer().then(sync);
    SupportChatManager.fetchState().then(sync);
    const poll = setInterval(() => {
      FlaggedQuestionManager.fetchFlagsFromServer().then(sync);
      AdminNotificationManager.fetchNotificationsFromServer().then(sync);
      SupportChatManager.fetchState().then(sync);
    }, 8000);

    window.addEventListener("rotorcraft_flagged_questions_updated", sync);
    window.addEventListener("rotorcraft_admin_notifications_updated", sync);
    window.addEventListener("rotorcraft_support_chat_updated", sync);
    window.addEventListener("rotorcraft_users_updated", sync);
    window.addEventListener("rotorcraft_profile_updated", sync);
    window.addEventListener("storage", onStorage);
    return () => {
      clearInterval(poll);
      window.removeEventListener("rotorcraft_flagged_questions_updated", sync);
      window.removeEventListener("rotorcraft_admin_notifications_updated", sync);
      window.removeEventListener("rotorcraft_support_chat_updated", sync);
      window.removeEventListener("rotorcraft_users_updated", sync);
      window.removeEventListener("rotorcraft_profile_updated", sync);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  const currentActorRefObj = currentActorId
    ? { id: currentActorId, email: currentActorEmail }
    : null;
  const chatNotifs = supportNotifs.filter((n) => !isTicketNotification(n));
  const ticketNotifs = supportNotifs.filter((n) => isTicketNotification(n));

  const unreadNotifsCount = adminNotifs.filter((n) => !n.read).length;
  const unreadFlagsCount = FlaggedQuestionManager.getUnreadCount();
  const unreadChatCount = currentActorRefObj
    ? chatNotifs.filter((n) => !SupportChatManager.isNotificationReadByActor(n, currentActorRefObj)).length
    : 0;
  const unreadTicketCount = currentActorRefObj
    ? ticketNotifs.filter((n) => !SupportChatManager.isNotificationReadByActor(n, currentActorRefObj)).length
    : 0;
  const unreadSupportCount = unreadChatCount + unreadTicketCount;
  const totalUnread = unreadNotifsCount + unreadFlagsCount + unreadSupportCount;

  const handleToggle = () => {
    const next = !isOpen;
    setIsOpen(next);
    if (next) {
      if (unreadChatCount > 0) {
        setActiveTab("LIVE_CHAT");
      } else if (unreadTicketCount > 0) {
        setActiveTab("TICKETS");
      } else if (unreadFlagsCount > 0) {
        setActiveTab("FLAGGED_QUESTIONS");
      } else if (unreadNotifsCount > 0) {
        setActiveTab("PASS_ALERTS");
      } else if (adminNotifs.length === 0 && pendingFlags.length === 0 && chatNotifs.length > 0) {
        setActiveTab("LIVE_CHAT");
      } else if (adminNotifs.length === 0 && pendingFlags.length === 0 && ticketNotifs.length > 0) {
        setActiveTab("TICKETS");
      }
      if (unreadNotifsCount > 0) {
        AdminNotificationManager.markAllAsRead();
      }
      if (unreadFlagsCount > 0) {
        FlaggedQuestionManager.markAllAsRead();
      }
    }
  };

  const handleResolveFlag = (flagId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    FlaggedQuestionManager.resolveFlag(flagId, "Operations Admin", "Verified and approved by admin");
  };

  const handleApplyExtension = (
    notif: AdminNotification,
    days: number,
    durationLabel: string,
    e: React.MouseEvent
  ) => {
    e.stopPropagation();
    const userIdentifier = notif.userId || notif.userEmail || notif.userName;
    if (!userIdentifier) return;

    // 1. Extend user pass in database / local storage and restore ACTIVE status
    UserManager.extendAccess(userIdentifier, days);

    // 2. Resolve / clear the pass expiration notification from admin panel
    AdminNotificationManager.resolvePassExpiredNotification(userIdentifier);
    AdminNotificationManager.removeNotification(notif.id);

    // 3. Close the dropdown menu
    setOpenExtendMenuId(null);

    // 4. Show success feedback banner
    setToastNotification(`Pass extended by ${durationLabel} (+${days}d) for ${notif.userName || "Student"}. Account status restored to ACTIVE.`);
    setTimeout(() => setToastNotification(null), 4000);
  };

  const formatDateTime = (iso?: string) => {
    if (!iso) return "Recent";
    try {
      const d = new Date(iso);
      return d.toLocaleDateString("en-ZA", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return iso;
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Button */}
      <button
        onClick={handleToggle}
        className={`relative p-2 rounded-xl border transition-all cursor-pointer flex items-center justify-center ${
          unreadSupportCount > 0
            ? "border-rose-400 dark:border-rose-600 bg-rose-50 dark:bg-rose-950/60 text-rose-900 dark:text-rose-200 ring-2 ring-rose-500/35 hover:bg-rose-100"
            : totalUnread > 0
            ? "border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 hover:bg-amber-100"
            : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50"
        }`}
        title={`${totalUnread} New Notifications (Live Messages, Pass Expirations & Question Flags)`}
      >
        {unreadSupportCount > 0 ? (
          <BellRing className="w-4 h-4 text-rose-600 dark:text-rose-400 animate-bellRing" />
        ) : (
          <Bell className="w-4 h-4 text-amber-600 dark:text-amber-400" />
        )}
        {totalUnread > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-rose-600 text-[10px] font-mono font-bold text-white shadow-xs animate-bounce">
            {totalUnread}
          </span>
        )}
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="fixed inset-x-3 top-16 sm:absolute sm:inset-x-auto sm:top-auto sm:right-0 sm:mt-2 w-auto sm:w-96 rounded-2xl border border-canvas-border dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl z-50 overflow-hidden animate-fadeIn">
          {/* Header Tabs */}
          <div className="p-2 border-b border-canvas-border dark:border-slate-800 bg-slate-50/90 dark:bg-slate-850 grid grid-cols-4 gap-1">
            <button
              onClick={() => setActiveTab("PASS_ALERTS")}
              className={`py-1.5 px-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer flex items-center justify-center gap-1 ${
                activeTab === "PASS_ALERTS"
                  ? "bg-indigo-900 text-cyan-300 shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800"
              }`}
            >
              <PauseCircle className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate">Passes</span>
              {adminNotifs.length > 0 && (
                <span className={`text-[9px] font-mono px-1 rounded-full ${
                  activeTab === "PASS_ALERTS" ? "bg-cyan-500 text-indigo-950 font-bold" : "bg-red-500 text-white font-bold"
                }`}>
                  {adminNotifs.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab("FLAGGED_QUESTIONS")}
              className={`py-1.5 px-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer flex items-center justify-center gap-1 ${
                activeTab === "FLAGGED_QUESTIONS"
                  ? "bg-indigo-900 text-cyan-300 shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800"
              }`}
            >
              <Bookmark className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate">Flags</span>
              {pendingFlags.length > 0 && (
                <span className={`text-[9px] font-mono px-1 rounded-full ${
                  activeTab === "FLAGGED_QUESTIONS" ? "bg-cyan-500 text-indigo-950 font-bold" : "bg-amber-500 text-white font-bold"
                }`}>
                  {pendingFlags.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab("LIVE_CHAT")}
              className={`py-1.5 px-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer flex items-center justify-center gap-1 ${
                activeTab === "LIVE_CHAT"
                  ? "bg-indigo-900 text-cyan-300 shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800"
              }`}
            >
              <Headphones className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate">Chat</span>
              {unreadChatCount > 0 && (
                <span className={`text-[9px] font-mono px-1 rounded-full ${
                  activeTab === "LIVE_CHAT" ? "bg-cyan-500 text-indigo-950 font-bold" : "bg-rose-600 text-white font-bold"
                }`}>
                  {unreadChatCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab("TICKETS")}
              className={`py-1.5 px-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer flex items-center justify-center gap-1 ${
                activeTab === "TICKETS"
                  ? "bg-indigo-900 text-cyan-300 shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800"
              }`}
            >
              <Ticket className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate">Tickets</span>
              {unreadTicketCount > 0 && (
                <span className={`text-[9px] font-mono px-1 rounded-full ${
                  activeTab === "TICKETS" ? "bg-cyan-500 text-indigo-950 font-bold" : "bg-amber-500 text-indigo-950 font-bold"
                }`}>
                  {unreadTicketCount}
                </span>
              )}
            </button>
          </div>

          {/* Toast Notification Alert */}
          {toastNotification && (
            <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/80 border-b border-emerald-200 dark:border-emerald-800 text-[11px] text-emerald-900 dark:text-emerald-200 font-semibold flex items-center gap-1.5 animate-fadeIn">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
              <span className="flex-1">{toastNotification}</span>
              <button
                type="button"
                onClick={() => setToastNotification(null)}
                className="text-emerald-700 hover:text-emerald-900 cursor-pointer p-0.5"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}

          {/* TAB 1: PASS ALERTS (Pass Reached 0 Days / Expired) */}
          {activeTab === "PASS_ALERTS" && (
            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {adminNotifs.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                  <p className="font-bold text-slate-700 dark:text-slate-200">All passes valid</p>
                  <p className="text-[11px] mt-0.5">No expired or paused passes requiring admin action.</p>
                </div>
              ) : (
                adminNotifs.map((notif) => (
                  <div
                    key={notif.id}
                    className="p-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors text-xs space-y-2 group"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          notif.type === "ADD_USERS_PERMISSION_REQUEST"
                            ? "bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300 border border-cyan-300 dark:border-cyan-700"
                            : notif.type === "SEAT_REQUEST"
                            ? "bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 border border-purple-300 dark:border-purple-700"
                            : notif.type === "EXTENSION_REQUEST"
                            ? "bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700"
                            : notif.type === "PASS_EXPIRED"
                            ? "bg-red-100 dark:bg-red-950 text-red-800 dark:text-red-300"
                            : "bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300"
                        }`}>
                          {notif.type === "ADD_USERS_PERMISSION_REQUEST"
                            ? "ADD-USERS ACCESS"
                            : notif.type === "SEAT_REQUEST"
                            ? "SEAT REQUEST"
                            : notif.type === "EXTENSION_REQUEST"
                            ? `REQUEST: ${notif.requestedPeriod || "+Days"}`
                            : notif.type === "PASS_EXPIRED"
                            ? "PASS EXPIRED (0d)"
                            : "EXPIRING"}
                        </span>
                        <span className="font-bold text-slate-900 dark:text-white">
                          {notif.userName || notif.title}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {formatDateTime(notif.timestamp)}
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                      {notif.message}
                    </p>

                    {notif.reason && (
                      <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-950 dark:text-amber-200 italic">
                        Student Reason: &ldquo;{notif.reason}&rdquo;
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1 font-mono">
                        <User className="w-3 h-3 text-slate-400" />
                        <span>{notif.userEmail || notif.userId}</span>
                      </span>

                      <div className="flex items-center gap-2">
                        {/* 1-Click Approve / Deny for Add-Users Access Request (Super ATO / Super Admin) */}
                        {notif.type === "ADD_USERS_PERMISSION_REQUEST" && notif.userId && (() => {
                          const currentActor = UserManager.getCurrentUser();
                          const canReview = currentActor && UserManager.isSuperAto(currentActor);
                          if (!canReview) return null;
                          return (
                            <>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  UserManager.approveAddUsersPermission(notif.userId!, currentActor);
                                  setToastNotification(`Approved "Can add users" access for ${notif.userName || "staff member"}.`);
                                  setTimeout(() => setToastNotification(null), 4000);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold transition-all cursor-pointer flex items-center gap-1 shadow-xs"
                              >
                                <Check className="w-3 h-3 stroke-[3]" />
                                <span>Approve</span>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  UserManager.denyAddUsersPermission(notif.userId!, currentActor);
                                  setToastNotification(`Denied "Can add users" access for ${notif.userName || "staff member"}.`);
                                  setTimeout(() => setToastNotification(null), 4000);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold transition-all cursor-pointer flex items-center gap-1 shadow-xs"
                              >
                                <X className="w-3 h-3 stroke-[3]" />
                                <span>Deny</span>
                              </button>
                            </>
                          );
                        })()}

                        {/* Review Seat Request in User Management */}
                        {notif.type === "SEAT_REQUEST" && (
                          <Link
                            href="/admin/users"
                            onClick={() => setIsOpen(false)}
                            className="px-2.5 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-indigo-950 text-[10px] font-black transition-all flex items-center gap-1 shadow-xs cursor-pointer"
                          >
                            <Check className="w-3 h-3 stroke-[3]" />
                            <span>Review &amp; Allocate</span>
                          </Link>
                        )}

                        {/* 1-Click Approve for Requested Period */}
                        {notif.type === "EXTENSION_REQUEST" && notif.requestedDays && (
                          <button
                            type="button"
                            onClick={(e) => handleApplyExtension(notif, notif.requestedDays!, notif.requestedPeriod || `${notif.requestedDays}d`, e)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold transition-all cursor-pointer flex items-center gap-1 shadow-xs"
                            title={`Approve student request for ${notif.requestedPeriod || `+${notif.requestedDays} days`}`}
                          >
                            <Check className="w-3 h-3 stroke-[3]" />
                            <span>Approve (+{notif.requestedDays}d)</span>
                          </button>
                        )}

                        {/* Interactive Extend Pass Dropdown */}
                        <div className="relative">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenExtendMenuId((prev) => (prev === notif.id ? null : notif.id));
                            }}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold transition-all cursor-pointer flex items-center gap-1 shadow-xs"
                            title="Choose pass extension duration to reactivate student access"
                          >
                            <PlusCircle className="w-3 h-3" />
                            <span>Extend</span>
                            <ChevronDown className={`w-3 h-3 transition-transform ${openExtendMenuId === notif.id ? "rotate-180" : ""}`} />
                          </button>

                          {openExtendMenuId === notif.id && (
                            <div 
                              className="absolute right-0 bottom-full mb-1 w-48 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl z-50 py-1 text-[11px] animate-fadeIn"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="px-2.5 py-1 text-[9px] uppercase font-bold text-slate-400 border-b border-slate-100 dark:border-slate-800">
                                Select Extension Period
                              </div>
                              <button
                                type="button"
                                onClick={(e) => handleApplyExtension(notif, 30, "1 Month", e)}
                                className="w-full px-2.5 py-1.5 text-left hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-slate-700 dark:text-slate-200 hover:text-emerald-700 dark:hover:text-emerald-300 flex items-center justify-between cursor-pointer transition-colors"
                              >
                                <span className="font-semibold">1 Month</span>
                                <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">+30 Days</span>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => handleApplyExtension(notif, 90, "3 Months", e)}
                                className="w-full px-2.5 py-1.5 text-left hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-slate-700 dark:text-slate-200 hover:text-emerald-700 dark:hover:text-emerald-300 flex items-center justify-between cursor-pointer transition-colors"
                              >
                                <span className="font-semibold">3 Months</span>
                                <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">+90 Days</span>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => handleApplyExtension(notif, 180, "6 Months", e)}
                                className="w-full px-2.5 py-1.5 text-left hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-slate-700 dark:text-slate-200 hover:text-emerald-700 dark:hover:text-emerald-300 flex items-center justify-between cursor-pointer transition-colors"
                              >
                                <span className="font-semibold">6 Months</span>
                                <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">+180 Days</span>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => handleApplyExtension(notif, 365, "12 Months", e)}
                                className="w-full px-2.5 py-1.5 text-left hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-slate-700 dark:text-slate-200 hover:text-emerald-700 dark:hover:text-emerald-300 flex items-center justify-between cursor-pointer transition-colors border-t border-slate-100 dark:border-slate-800"
                              >
                                <span className="font-semibold">12 Months (1 Year)</span>
                                <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">+365 Days</span>
                              </button>
                            </div>
                          )}
                        </div>

                        <Link
                          href={`/admin/users?manage=${encodeURIComponent(notif.userId || notif.userEmail || notif.userName || "")}&open=profile`}
                          onClick={() => {
                            setIsOpen(false);
                            setOpenExtendMenuId(null);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-indigo-900 hover:bg-indigo-800 text-cyan-400 text-[10px] font-bold transition-colors flex items-center gap-1 cursor-pointer"
                          title={`Manage ${notif.userName || "user"} profile and permissions`}
                        >
                          <span>Manage</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 2: FLAGGED QUESTIONS */}
          {activeTab === "FLAGGED_QUESTIONS" && (
            <div>
              {/* Sub-view toggle */}
              <div className="p-2 border-b border-canvas-border dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850/50 flex items-center justify-between gap-1 text-[11px]">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setFlagView("PENDING")}
                    className={`px-2 py-0.5 rounded font-bold transition-all cursor-pointer ${
                      flagView === "PENDING"
                        ? "bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700"
                        : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                    }`}
                  >
                    Pending ({pendingFlags.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFlagView("RESOLVED")}
                    className={`px-2 py-0.5 rounded font-bold transition-all cursor-pointer ${
                      flagView === "RESOLVED"
                        ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700"
                        : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                    }`}
                  >
                    Past Resolved ({resolvedFlags.length})
                  </button>
                </div>
                <Link
                  href="/admin/questions?status=FLAGGED_ALL"
                  onClick={() => setIsOpen(false)}
                  className="text-[10px] font-bold text-cyan-600 dark:text-cyan-400 hover:underline"
                >
                  View All
                </Link>
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {flagView === "PENDING" ? (
                  pendingFlags.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                      <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                      <p className="font-bold text-slate-700 dark:text-slate-200">All questions verified</p>
                      <p className="text-[11px] mt-0.5">No questions currently awaiting review.</p>
                    </div>
                  ) : (
                    pendingFlags.map((flag) => (
                      <div
                        key={flag.id}
                        className="p-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors text-xs space-y-2 group"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-[10px] font-bold px-1.5 py-0.2 rounded bg-indigo-900 text-cyan-400">
                              {flag.subject_code}
                            </span>
                            <span className="font-mono font-bold text-slate-900 dark:text-white">
                              {flag.question_id}
                            </span>
                            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-bold">
                              {flag.exam_mode}
                            </span>
                          </div>

                          <span className="text-[10px] text-slate-400 font-mono">
                            {formatDateTime(flag.flagged_at)}
                          </span>
                        </div>

                        <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                          {flag.question_text}
                        </p>

                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                            <User className="w-3 h-3 text-slate-400" />
                            <span>{flag.flagged_by_name}</span>
                          </span>

                          <div className="flex items-center gap-2">
                            <button
                              onClick={(e) => handleResolveFlag(flag.id, e)}
                              className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 hover:text-emerald-700 text-[10px] font-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer flex items-center gap-1"
                              title="Mark flag as reviewed & resolved"
                            >
                              <Check className="w-3 h-3 text-emerald-600" />
                              <span>Resolve</span>
                            </button>

                            <Link
                              href={`/admin/questions?search=${flag.question_id}`}
                              onClick={() => setIsOpen(false)}
                              className="px-2.5 py-1 rounded bg-indigo-900 hover:bg-indigo-800 text-cyan-400 text-[10px] font-bold transition-colors flex items-center gap-1"
                            >
                              <span>Review</span>
                              <ExternalLink className="w-3 h-3" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    ))
                  )
                ) : (
                  resolvedFlags.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                      <p className="font-bold text-slate-700 dark:text-slate-200">No past resolved questions</p>
                      <p className="text-[11px] mt-0.5">Historical records of resolved flags will be archived here.</p>
                    </div>
                  ) : (
                    resolvedFlags.map((flag) => (
                      <div
                        key={flag.id}
                        className="p-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors text-xs space-y-2 group"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-[10px] font-bold px-1.5 py-0.2 rounded bg-indigo-900 text-cyan-400">
                              {flag.subject_code}
                            </span>
                            <span className="font-mono font-bold text-slate-900 dark:text-white">
                              {flag.question_id}
                            </span>
                            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-bold flex items-center gap-1">
                              <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />
                              <span>RESOLVED</span>
                            </span>
                          </div>

                          <span className="text-[10px] text-slate-400 font-mono">
                            {formatDateTime(flag.resolved_at)}
                          </span>
                        </div>

                        <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                          {flag.question_text}
                        </p>

                        <div className="pt-1 border-t border-slate-100 dark:border-slate-800 text-[10px] text-slate-500 space-y-1">
                          <div className="flex items-center justify-between">
                            <span>Flagged by: <strong>{flag.flagged_by_name}</strong></span>
                            <span className="font-mono">{formatDateTime(flag.flagged_at)}</span>
                          </div>
                          <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400">
                            <span>Resolved by: <strong>{flag.resolved_by || "Admin"}</strong></span>
                            <span className="font-mono">{formatDateTime(flag.resolved_at)}</span>
                          </div>
                        </div>

                        <div className="pt-1 flex items-center justify-end">
                          <Link
                            href={`/admin/questions?search=${flag.question_id}`}
                            onClick={() => setIsOpen(false)}
                            className="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10px] font-bold transition-colors flex items-center gap-1"
                          >
                            <span>Inspect Question</span>
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        </div>
                      </div>
                    ))
                  )
                )}
              </div>
            </div>
          )}

          {/* TAB 3 & TAB 4: SEPARATE LIVE CHAT & TICKET NOTIFICATIONS */}
          {(activeTab === "LIVE_CHAT" || activeTab === "TICKETS") && (() => {
            const isTicketTab = activeTab === "TICKETS";
            const visibleList = isTicketTab ? ticketNotifs : chatNotifs;
            const visibleUnreadCount = isTicketTab ? unreadTicketCount : unreadChatCount;
            return (
              <div>
                <div className="px-3 py-2 border-b border-canvas-border dark:border-slate-800 bg-slate-50/90 dark:bg-slate-850/90 flex items-center justify-between gap-2 text-[10px]">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        const next = !soundEnabled;
                        MessageNotificationEngine.setSoundEnabled(next);
                        setSoundEnabled(next);
                        if (next) {
                          MessageNotificationEngine.playAlertSound("TEST", { force: true });
                        }
                      }}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border font-bold cursor-pointer transition-colors ${
                        soundEnabled
                          ? "border-cyan-300 dark:border-cyan-700 bg-cyan-50 dark:bg-cyan-950/60 text-cyan-800 dark:text-cyan-300"
                          : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500"
                      }`}
                    >
                      {soundEnabled ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
                      <span>{soundEnabled ? "Sound ON" : "Muted"}</span>
                    </button>

                    {devicePermission !== "unsupported" && (
                      <button
                        type="button"
                        onClick={async (e) => {
                          e.stopPropagation();
                          const perm = await MessageNotificationEngine.requestDevicePermission();
                          setDevicePermission(perm);
                          if (perm === "granted") {
                            MessageNotificationEngine.triggerTestAlert(
                              UserManager.getCurrentUser() || UserManager.getActiveAdminUser()
                            );
                          }
                        }}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border font-bold cursor-pointer transition-colors ${
                          devicePermission === "granted"
                            ? "border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300"
                            : devicePermission === "denied"
                            ? "border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300"
                            : "border-cyan-400 bg-cyan-500 text-indigo-950 font-black"
                        }`}
                      >
                        {devicePermission === "denied" ? (
                          <BellOff className="w-3 h-3" />
                        ) : (
                          <BellRing className="w-3 h-3" />
                        )}
                        <span>
                          {devicePermission === "granted"
                            ? "Pop-Ups ON"
                            : devicePermission === "denied"
                            ? "Blocked"
                            : "Enable Pop-Ups"}
                        </span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      MessageNotificationEngine.triggerTestAlert(
                        UserManager.getCurrentUser() || UserManager.getActiveAdminUser()
                      );
                    }}
                    className="px-2 py-1 rounded-lg bg-indigo-900 hover:bg-indigo-800 text-cyan-300 font-bold cursor-pointer transition-colors"
                  >
                    Test Alert
                  </button>
                </div>

                {visibleUnreadCount > 0 && currentActorId && (
                  <div className="px-3 py-1.5 border-b border-canvas-border dark:border-slate-800 bg-slate-50/60 dark:bg-slate-850/60 flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-rose-600 dark:text-rose-400">
                      {visibleUnreadCount} unread {isTicketTab ? "ticket" : "chat"} alert{visibleUnreadCount === 1 ? "" : "s"}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        const unreadIds = visibleList
                          .filter((n) => !SupportChatManager.isNotificationReadByActor(n, currentActorRefObj))
                          .map((n) => n.id);
                        if (unreadIds.length > 0) {
                          MessageNotificationEngine.markAlertedIds(currentActorId, unreadIds);
                          SupportChatManager.markNotificationsRead(currentActorId, unreadIds, {
                            userEmail: currentActorEmail,
                          }).catch(() => {});
                        }
                      }}
                      className="text-[10px] font-bold text-cyan-600 dark:text-cyan-400 hover:underline cursor-pointer"
                    >
                      Mark all read
                    </button>
                  </div>
                )}

                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                  {visibleList.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                      <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                      <p className="font-bold text-slate-700 dark:text-slate-200">
                        {isTicketTab ? "No ticket alerts" : "No live chat alerts"}
                      </p>
                      <p className="text-[11px] mt-0.5">
                        {isTicketTab
                          ? "New issue tickets assigned to Dani and daily ticket reminders appear here."
                          : "Live chat messages, teammate tags, and 24h unopened chat reminders appear here."}
                      </p>
                    </div>
                  ) : (
                    visibleList.slice(0, 25).map((sn) => {
                      const isIssue = isTicketNotification(sn);
                      const isPing = sn.type === "ADMIN_PING";
                      const isReminder24h = sn.type === "UNOPENED_24H_REMINDER";
                      const isUnread = Boolean(
                        currentActorRefObj && !SupportChatManager.isNotificationReadByActor(sn, currentActorRefObj)
                      );
                      const targetHref = isIssue
                        ? "/admin/tickets"
                        : sn.chatId
                        ? `/admin/support-chat?chatId=${encodeURIComponent(sn.chatId)}`
                        : "/admin/support-chat";
                      return (
                        <div
                          key={sn.id}
                          onClick={() => {
                            if (isUnread && currentActorId) {
                              MessageNotificationEngine.markAlertedIds(currentActorId, [sn.id]);
                              SupportChatManager.markNotificationsRead(currentActorId, [sn.id], {
                                userEmail: currentActorEmail,
                              }).catch(() => {});
                            }
                            setIsOpen(false);
                            router.push(targetHref);
                          }}
                          className={`p-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors text-xs space-y-1.5 cursor-pointer ${
                            isUnread ? "bg-cyan-50/40 dark:bg-cyan-950/20" : ""
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              {isUnread && (
                                <span className="w-2 h-2 rounded-full bg-rose-600 flex-shrink-0 animate-pulse" />
                              )}
                              <span
                                className={`font-mono text-[9px] font-bold px-1.5 py-0.5 rounded uppercase ${
                                  isIssue
                                    ? "bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300"
                                    : isPing
                                    ? "bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300"
                                    : isReminder24h
                                    ? "bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300"
                                    : "bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300"
                                }`}
                              >
                                {sn.type === "SYSTEM_ISSUE_CREATED"
                                  ? "NEW TICKET"
                                  : sn.type === "SYSTEM_ISSUE_DAILY_REMINDER"
                                  ? "TICKET REMINDER"
                                  : sn.type === "ADMIN_PING"
                                  ? "TEAM TAG"
                                  : sn.type === "UNOPENED_24H_REMINDER"
                                  ? "24H UNOPENED"
                                  : "LIVE CHAT"}
                              </span>
                            </div>
                            <span className="text-[10px] font-mono text-slate-400">
                              {formatDateTime(sn.createdAt)}
                            </span>
                          </div>
                          <div className="font-bold text-slate-900 dark:text-white leading-snug">
                            {sn.title}
                          </div>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2">
                            {sn.message}
                          </p>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })()}

          {/* Footer */}
          <div className="p-2.5 bg-slate-50 dark:bg-slate-850 border-t border-canvas-border dark:border-slate-800 text-center">
            {activeTab === "PASS_ALERTS" ? (
              <Link
                href="/admin/users"
                onClick={() => setIsOpen(false)}
                className="text-xs font-bold text-cyan-600 dark:text-cyan-400 hover:underline flex items-center justify-center gap-1"
              >
                <span>Open User Management Console</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            ) : activeTab === "LIVE_CHAT" ? (
              <Link
                href="/admin/support-chat"
                onClick={() => setIsOpen(false)}
                className="text-xs font-bold text-cyan-600 dark:text-cyan-400 hover:underline flex items-center justify-center gap-1"
              >
                <span>Open Live Support Chat</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            ) : activeTab === "TICKETS" ? (
              <Link
                href="/admin/tickets"
                onClick={() => setIsOpen(false)}
                className="text-xs font-bold text-cyan-600 dark:text-cyan-400 hover:underline flex items-center justify-center gap-1"
              >
                <span>Open Ticket Management</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <Link
                href="/admin/questions?status=FLAGGED"
                onClick={() => setIsOpen(false)}
                className="text-xs font-bold text-cyan-600 dark:text-cyan-400 hover:underline flex items-center justify-center gap-1"
              >
                <span>Open Question Bank Review Queue</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
