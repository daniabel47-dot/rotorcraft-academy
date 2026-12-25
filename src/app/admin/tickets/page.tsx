"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import {
  SupportChatState,
  SystemIssueCard,
  SystemIssuePriority,
  SystemIssueStatus,
  UserProfile,
} from "@/types";
import {
  SupportChatManager,
  DANI_ABEL_EMAIL,
  SUPPORT_CHAT_CACHE_KEY,
} from "@/lib/supportChatManager";
import { UserManager } from "@/lib/userManager";
import { ModalPortal } from "@/components/ui/ModalPortal";
import {
  Ticket,
  ShieldAlert,
  Search,
  Lock,
  Plus,
  X,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ExternalLink,
  Check,
  Loader2,
  Ban,
  Hourglass,
  CircleDot,
  MessageSquare,
  StickyNote,
} from "lucide-react";

const STATUS_CONFIG: Record<
  SystemIssueStatus,
  {
    label: string;
    shortLabel: string;
    badgeClass: string;
    borderClass: string;
    activeButtonClass: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  OPEN: {
    label: "Open",
    shortLabel: "Open",
    badgeClass:
      "bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300 border border-rose-300 dark:border-rose-800",
    borderClass: "border-rose-300 dark:border-rose-800/80",
    activeButtonClass: "bg-rose-600 text-white border-rose-600",
    icon: CircleDot,
  },
  IN_PROGRESS: {
    label: "In Progress",
    shortLabel: "In Progress",
    badgeClass:
      "bg-cyan-100 text-cyan-900 dark:bg-cyan-950/70 dark:text-cyan-300 border border-cyan-300 dark:border-cyan-700",
    borderClass: "border-cyan-400 dark:border-cyan-700/80",
    activeButtonClass: "bg-cyan-600 text-white border-cyan-600",
    icon: Loader2,
  },
  BLOCKED: {
    label: "Blocked",
    shortLabel: "Blocked",
    badgeClass:
      "bg-amber-100 text-amber-950 dark:bg-amber-950/70 dark:text-amber-300 border border-amber-400 dark:border-amber-700",
    borderClass: "border-amber-400 dark:border-amber-700/80",
    activeButtonClass: "bg-amber-600 text-white border-amber-600",
    icon: Ban,
  },
  WAITING_ON_USER: {
    label: "Waiting on User",
    shortLabel: "Waiting",
    badgeClass:
      "bg-indigo-100 text-indigo-900 dark:bg-indigo-950/70 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-700",
    borderClass: "border-indigo-300 dark:border-indigo-700/80",
    activeButtonClass: "bg-indigo-600 text-white border-indigo-600",
    icon: Hourglass,
  },
  RESOLVED: {
    label: "Resolved",
    shortLabel: "Resolved",
    badgeClass:
      "bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700",
    borderClass: "border-emerald-300 dark:border-emerald-800/70 opacity-90",
    activeButtonClass: "bg-emerald-600 text-white border-emerald-600",
    icon: CheckCircle2,
  },
};

const ALL_STATUSES: SystemIssueStatus[] = [
  "OPEN",
  "IN_PROGRESS",
  "BLOCKED",
  "WAITING_ON_USER",
  "RESOLVED",
];

type TicketFilterKey = "ACTIVE" | "ALL" | SystemIssueStatus;

function TicketManagementContent() {
  const [activeAdmin, setActiveAdmin] = useState<UserProfile>(
    () => UserManager.getCurrentUser() || UserManager.getActiveAdminUser()
  );
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [chatState, setChatState] = useState<SupportChatState>(() =>
    SupportChatManager.getCachedState()
  );

  const [statusFilter, setStatusFilter] = useState<TicketFilterKey>("ACTIVE");
  const [priorityFilter, setPriorityFilter] = useState<"ALL" | SystemIssuePriority>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [updatingIssueId, setUpdatingIssueId] = useState<string | null>(null);

  // Create Ticket Modal
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [issueTitle, setIssueTitle] = useState("");
  const [issueDescription, setIssueDescription] = useState("");
  const [issuePriority, setIssuePriority] = useState<SystemIssuePriority>("HIGH");
  const [issueSubmitterName, setIssueSubmitterName] = useState("");
  const [issueSubmitterEmail, setIssueSubmitterEmail] = useState("");
  const [issueSubmitterId, setIssueSubmitterId] = useState<string | undefined>(undefined);
  const [issueError, setIssueError] = useState<string | null>(null);
  const [creatingIssue, setCreatingIssue] = useState(false);

  // Status Change / Note Modal (Dani Abel)
  const [statusModalIssue, setStatusModalIssue] = useState<SystemIssueCard | null>(null);
  const [statusModalTarget, setStatusModalTarget] = useState<SystemIssueStatus>("IN_PROGRESS");
  const [statusModalNote, setStatusModalNote] = useState("");
  const [submittingStatusModal, setSubmittingStatusModal] = useState(false);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4500);
  };

  useEffect(() => {
    const syncUsers = () => {
      const current = UserManager.getCurrentUser() || UserManager.getActiveAdminUser();
      const freshAdmin = current?.id ? UserManager.getUserById(current.id) || current : current;
      setActiveAdmin(freshAdmin);
      setAllUsers(UserManager.getAllStoredUsers());
    };
    UserManager.fetchUsersFromServer().then(syncUsers);
    syncUsers();
    window.addEventListener("rotorcraft_users_updated", syncUsers);
    window.addEventListener("rotorcraft_profile_updated", syncUsers);
    return () => {
      window.removeEventListener("rotorcraft_users_updated", syncUsers);
      window.removeEventListener("rotorcraft_profile_updated", syncUsers);
    };
  }, []);

  const hasChatAccess = UserManager.canAccessLiveChat(activeAdmin);
  const isDani = SupportChatManager.isDaniAbel(activeAdmin);
  const canViewTickets = isDani || hasChatAccess;

  useEffect(() => {
    if (!canViewTickets) return;
    let mounted = true;
    const refresh = async (force = false) => {
      const next = await SupportChatManager.fetchState({ force });
      if (!mounted) return;
      setChatState(next);
    };
    refresh(true);
    const timer = setInterval(() => refresh(true), 5000);
    const onUpdate = () => setChatState(SupportChatManager.getCachedState());
    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key === SUPPORT_CHAT_CACHE_KEY) {
        setChatState(SupportChatManager.getCachedState());
      }
    };
    window.addEventListener("rotorcraft_support_chat_updated", onUpdate);
    window.addEventListener("storage", onStorage);
    return () => {
      mounted = false;
      clearInterval(timer);
      window.removeEventListener("rotorcraft_support_chat_updated", onUpdate);
      window.removeEventListener("storage", onStorage);
    };
  }, [canViewTickets]);

  // Automatically mark unviewed tickets as viewed and unread ticket notifications as read
  // once the Super Admin opens /admin/tickets
  useEffect(() => {
    if (!canViewTickets || !activeAdmin?.id) return;
    const unviewedIssueIds = (chatState.issues || [])
      .filter(
        (iss) =>
          iss.status !== "RESOLVED" &&
          !SupportChatManager.isIssueViewedByActor(iss, activeAdmin)
      )
      .map((iss) => iss.id);
    if (unviewedIssueIds.length > 0) {
      SupportChatManager.markIssuesViewed(activeAdmin.id, unviewedIssueIds, {
        userEmail: activeAdmin.email,
      }).catch(() => {});
    }

    const relevant = SupportChatManager.getNotificationsForActor(chatState, activeAdmin);
    const unreadTicketIds = relevant
      .filter(
        (n) =>
          (n.type === "SYSTEM_ISSUE_CREATED" || n.type === "SYSTEM_ISSUE_DAILY_REMINDER") &&
          !SupportChatManager.isNotificationReadByActor(n, activeAdmin) &&
          !(n.issueId && unviewedIssueIds.includes(n.issueId))
      )
      .map((n) => n.id);
    if (unreadTicketIds.length > 0) {
      SupportChatManager.markNotificationsRead(activeAdmin.id, unreadTicketIds, {
        userEmail: activeAdmin.email,
      }).catch(() => {});
    }
  }, [canViewTickets, activeAdmin, chatState]);

  if (!canViewTickets) {
    return (
      <div className="max-w-xl mx-auto my-12 p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-card text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
          <Lock className="w-7 h-7" />
        </div>
        <h1 className="text-xl font-black text-indigo-950 dark:text-white">
          Ticket Management Access Restricted
        </h1>
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          Your administrator account (<strong>{activeAdmin?.email}</strong>) requires{" "}
          <strong>Live Support Chat</strong> access to view and log support tickets.
        </p>
        <Link
          href="/admin/users"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-cyan-400 font-bold text-xs"
        >
          Go to User Management
        </Link>
      </div>
    );
  }

  const issues = chatState.issues || [];
  const counts = {
    ACTIVE: issues.filter((i) => i.status !== "RESOLVED").length,
    OPEN: issues.filter((i) => i.status === "OPEN").length,
    IN_PROGRESS: issues.filter((i) => i.status === "IN_PROGRESS").length,
    BLOCKED: issues.filter((i) => i.status === "BLOCKED").length,
    WAITING_ON_USER: issues.filter((i) => i.status === "WAITING_ON_USER").length,
    RESOLVED: issues.filter((i) => i.status === "RESOLVED").length,
    ALL: issues.length,
  };

  const filteredIssues = issues.filter((iss) => {
    if (statusFilter === "ACTIVE" && iss.status === "RESOLVED") return false;
    if (statusFilter !== "ACTIVE" && statusFilter !== "ALL" && iss.status !== statusFilter) {
      return false;
    }
    if (priorityFilter !== "ALL" && iss.priority !== priorityFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        iss.id.toLowerCase().includes(q) ||
        iss.title.toLowerCase().includes(q) ||
        iss.description.toLowerCase().includes(q) ||
        iss.submittedByUserName.toLowerCase().includes(q) ||
        iss.submittedByUserEmail.toLowerCase().includes(q) ||
        (iss.statusNote || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleQuickStatusChange = async (issue: SystemIssueCard, nextStatus: SystemIssueStatus) => {
    if (!isDani || updatingIssueId === issue.id) return;
    if (nextStatus === "RESOLVED" || nextStatus === "BLOCKED") {
      // Open note modal for Blocked (reason) or Resolved (fix note) so Dani can optionally add context
      setStatusModalIssue(issue);
      setStatusModalTarget(nextStatus);
      setStatusModalNote(nextStatus === "RESOLVED" ? issue.resolutionNote || "" : issue.statusNote || "");
      return;
    }
    if (issue.status === nextStatus) return;

    setUpdatingIssueId(issue.id);
    try {
      const next = await SupportChatManager.updateSystemIssueStatus({
        issueId: issue.id,
        status: nextStatus,
        actor: activeAdmin,
        statusNote: issue.statusNote || "",
      });
      setChatState(next);
      showToast(`Ticket ${issue.id} marked as ${STATUS_CONFIG[nextStatus].label}.`);
    } catch (err: any) {
      showToast(err?.message || "Failed to update ticket status.");
    } finally {
      setUpdatingIssueId(null);
    }
  };

  const handleOpenStatusModal = (issue: SystemIssueCard, targetStatus?: SystemIssueStatus) => {
    if (!isDani) return;
    setStatusModalIssue(issue);
    setStatusModalTarget(targetStatus || issue.status);
    setStatusModalNote(
      (targetStatus || issue.status) === "RESOLVED"
        ? issue.resolutionNote || ""
        : issue.statusNote || ""
    );
  };

  const handleConfirmStatusModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!statusModalIssue || !isDani || submittingStatusModal) return;
    setSubmittingStatusModal(true);
    try {
      const next =
        statusModalTarget === "RESOLVED"
          ? await SupportChatManager.resolveSystemIssue({
              issueId: statusModalIssue.id,
              resolver: activeAdmin,
              resolutionNote: statusModalNote.trim(),
            })
          : await SupportChatManager.updateSystemIssueStatus({
              issueId: statusModalIssue.id,
              status: statusModalTarget,
              actor: activeAdmin,
              statusNote: statusModalNote.trim(),
            });
      setChatState(next);
      showToast(
        statusModalTarget === "RESOLVED"
          ? `Ticket ${statusModalIssue.id} marked RESOLVED. ${statusModalIssue.submittedByUserName} has been notified.`
          : `Ticket ${statusModalIssue.id} updated to ${STATUS_CONFIG[statusModalTarget].label}.`
      );
      setStatusModalIssue(null);
      setStatusModalNote("");
    } catch (err: any) {
      showToast(err?.message || "Failed to update ticket.");
    } finally {
      setSubmittingStatusModal(false);
    }
  };

  const handleSubmitCreateIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    setIssueError(null);
    if (!issueTitle.trim() || !issueDescription.trim()) {
      setIssueError("Please provide a ticket title and full details.");
      return;
    }
    if (!issueSubmitterName.trim() || !issueSubmitterEmail.trim()) {
      setIssueError("Please specify the user's name and email address.");
      return;
    }
    setCreatingIssue(true);
    try {
      const res = await SupportChatManager.createSystemIssue({
        title: issueTitle.trim(),
        description: issueDescription.trim(),
        priority: issuePriority,
        submittedByUserId: issueSubmitterId,
        submittedByUserName: issueSubmitterName.trim(),
        submittedByUserEmail: issueSubmitterEmail.trim().toLowerCase(),
        createdByAdmin: activeAdmin,
      });
      setChatState(res);
      setIsCreateModalOpen(false);
      setIssueTitle("");
      setIssueDescription("");
      setIssueSubmitterId(undefined);
      setIssueSubmitterName("");
      setIssueSubmitterEmail("");
      showToast(`Ticket ${res.issue?.id || ""} created and assigned to Dani Abel.`);
    } catch (err: any) {
      setIssueError(err?.message || "Failed to create ticket.");
    } finally {
      setCreatingIssue(false);
    }
  };

  const formatDateTime = (iso?: string) => {
    if (!iso) return "";
    try {
      return new Date(iso).toLocaleString("en-ZA", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return iso;
    }
  };

  const filterChips: Array<{ key: TicketFilterKey; label: string; count: number }> = [
    { key: "ACTIVE", label: "Active", count: counts.ACTIVE },
    { key: "OPEN", label: "Open", count: counts.OPEN },
    { key: "IN_PROGRESS", label: "In Progress", count: counts.IN_PROGRESS },
    { key: "BLOCKED", label: "Blocked", count: counts.BLOCKED },
    { key: "WAITING_ON_USER", label: "Waiting", count: counts.WAITING_ON_USER },
    { key: "RESOLVED", label: "Resolved", count: counts.RESOLVED },
    { key: "ALL", label: "All", count: counts.ALL },
  ];

  return (
    <div className="space-y-5 animate-fadeIn pb-10">
      {/* Toast */}
      {toastMsg && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 z-50 bg-indigo-950 text-white border border-cyan-500/50 px-4 py-3 rounded-xl shadow-2xl text-xs font-semibold flex items-center gap-2.5 animate-fadeIn sm:max-w-md">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
          <span className="flex-1">{toastMsg}</span>
        </div>
      )}

      {/* Header */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-4 sm:p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-2 text-[11px] font-mono font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider mb-1">
            <Ticket className="w-4 h-4 flex-shrink-0" />
            <span>Ticket Management • Owner: Dani Abel</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-indigo-950 dark:text-white tracking-tight">
            System Issue Tickets
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Track, prioritize, and update ticket workflow statuses (Open, In Progress, Blocked, Waiting on User, Resolved).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
          <Link
            href="/admin/support-chat"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs transition-colors"
          >
            <MessageSquare className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
            <span>Live Support Chat</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              setIssueError(null);
              setIsCreateModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-sm cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>New Ticket</span>
          </button>
        </div>
      </div>

      {/* Status Filter Strip + Search & Priority */}
      <div className="space-y-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
          {filterChips.map((chip) => {
            const active = statusFilter === chip.key;
            return (
              <button
                key={chip.key}
                type="button"
                onClick={() => setStatusFilter(chip.key)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer flex-shrink-0 border ${
                  active
                    ? "bg-indigo-900 text-cyan-300 border-indigo-900 shadow-xs"
                    : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
                }`}
              >
                <span>{chip.label}</span>
                <span
                  className={`font-mono text-[10px] px-1.5 py-0.5 rounded-full font-black ${
                    active
                      ? "bg-cyan-500 text-indigo-950"
                      : chip.key === "BLOCKED" && chip.count > 0
                      ? "bg-amber-500 text-indigo-950"
                      : chip.key === "OPEN" && chip.count > 0
                      ? "bg-rose-600 text-white"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  {chip.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ticket ID, title, user name, email, or status note..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-base sm:text-xs text-slate-800 dark:text-white focus:outline-none focus:border-cyan-500"
            />
          </div>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as any)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-700 dark:text-slate-200 sm:w-44"
          >
            <option value="ALL">All Priorities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
        </div>
      </div>

      {/* Ticket List */}
      {filteredIssues.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-10 text-center space-y-2">
          <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
          <p className="font-bold text-slate-800 dark:text-white text-sm">
            No matching tickets
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Tickets logged from Live Support Chat or created here will appear in this queue assigned to Dani Abel ({DANI_ABEL_EMAIL}).
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredIssues.map((iss) => {
            const cfg = STATUS_CONFIG[iss.status] || STATUS_CONFIG.OPEN;
            const StatusIcon = cfg.icon;
            const isResolved = iss.status === "RESOLVED";
            const isBusy = updatingIssueId === iss.id;

            return (
              <div
                key={iss.id}
                className={`bg-white dark:bg-slate-900 rounded-2xl border-2 p-4 sm:p-5 shadow-card flex flex-col justify-between gap-4 ${cfg.borderClass}`}
              >
                <div className="space-y-3">
                  {/* Top Badges Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-xs font-black px-2 py-0.5 rounded bg-indigo-900 text-cyan-300">
                        {iss.id}
                      </span>
                      <span
                        className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded ${
                          iss.priority === "CRITICAL"
                            ? "bg-rose-600 text-white"
                            : iss.priority === "HIGH"
                            ? "bg-amber-500 text-indigo-950"
                            : iss.priority === "MEDIUM"
                            ? "bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-300"
                            : "bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                        }`}
                      >
                        {iss.priority}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-mono text-[10px] font-bold px-2 py-0.5 rounded ${cfg.badgeClass}`}
                      >
                        <StatusIcon className="w-3 h-3" />
                        <span>{cfg.label.toUpperCase()}</span>
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400">
                      {formatDateTime(iss.createdAt)}
                    </span>
                  </div>

                  {/* Title & Description */}
                  <div>
                    <h2 className="font-black text-sm sm:text-base text-indigo-950 dark:text-white leading-snug">
                      {iss.title}
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed whitespace-pre-wrap">
                      {iss.description}
                    </p>
                  </div>

                  {/* Status Note Callout (e.g. Blocked reason / In Progress update) */}
                  {iss.statusNote && !isResolved && (
                    <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-2">
                      <StickyNote className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <span className="font-bold">Status Note: </span>
                        <span className="break-words">{iss.statusNote}</span>
                        {iss.statusUpdatedAt && (
                          <span className="block text-[10px] font-mono opacity-75 mt-0.5">
                            Updated {formatDateTime(iss.statusUpdatedAt)}
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Metadata Box */}
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-[11px] space-y-1.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-0.5">
                      <span className="text-slate-500 font-semibold">Reported By:</span>
                      <span className="font-bold text-slate-900 dark:text-white break-all">
                        {iss.submittedByUserName} ({iss.submittedByUserEmail})
                      </span>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-0.5">
                      <span className="text-slate-500 font-semibold">Logged By:</span>
                      <span className="font-mono text-slate-700 dark:text-slate-300">
                        {iss.createdByAdminName}
                      </span>
                    </div>
                    {!isResolved ? (
                      <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1.5 border-t border-slate-200 dark:border-slate-700 text-amber-700 dark:text-amber-400 font-semibold">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          Daily Reminder Active
                        </span>
                        <span className="font-mono text-[10px]">
                          {iss.reminderCount > 0
                            ? `Reminded ${iss.reminderCount}x`
                            : "Next in 24h"}
                        </span>
                      </div>
                    ) : (
                      <div className="pt-1.5 border-t border-slate-200 dark:border-slate-700 text-emerald-700 dark:text-emerald-400">
                        <strong>Resolved {formatDateTime(iss.resolvedAt)}:</strong>{" "}
                        {iss.resolutionNote || "Marked resolved by Dani Abel."}
                      </div>
                    )}
                  </div>
                </div>

                {/* Dani's Status Workflow Controls + Source Chat Link */}
                <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  {isDani && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Set Status
                        </span>
                        <button
                          type="button"
                          onClick={() => handleOpenStatusModal(iss)}
                          className="text-[11px] font-bold text-cyan-700 dark:text-cyan-400 hover:underline cursor-pointer"
                        >
                          Add / Edit Note
                        </button>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                        {ALL_STATUSES.map((st) => {
                          const stCfg = STATUS_CONFIG[st];
                          const isCurrent = iss.status === st;
                          return (
                            <button
                              key={st}
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleQuickStatusChange(iss, st)}
                              className={`px-2 py-1.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer disabled:opacity-50 text-center truncate ${
                                isCurrent
                                  ? stCfg.activeButtonClass
                                  : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-cyan-400"
                              }`}
                            >
                              {stCfg.shortLabel}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {iss.chatId ? (
                      <Link
                        href={`/admin/support-chat?chatId=${encodeURIComponent(iss.chatId)}`}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-700 dark:text-cyan-400 hover:underline"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Open Source Chat</span>
                      </Link>
                    ) : (
                      <span className="text-[11px] text-slate-400 font-mono">No linked chat</span>
                    )}

                    {!isResolved && isDani && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleOpenStatusModal(iss, "RESOLVED")}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer shadow-sm"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Mark Resolved</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL: Update Status & Note (Dani Abel Only) */}
      {statusModalIssue && isDani && (
        <ModalPortal
          isOpen={!!statusModalIssue}
          onClose={() => setStatusModalIssue(null)}
          maxWidth="max-w-md"
        >
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                Update Ticket {statusModalIssue.id}
              </h3>
              <button
                type="button"
                onClick={() => setStatusModalIssue(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleConfirmStatusModal} className="space-y-3.5 text-xs">
              <div>
                <p className="font-bold text-slate-900 dark:text-white">
                  {statusModalIssue.title}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Reported by {statusModalIssue.submittedByUserName}
                </p>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Ticket Status
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {ALL_STATUSES.map((st) => {
                    const stCfg = STATUS_CONFIG[st];
                    const selected = statusModalTarget === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatusModalTarget(st)}
                        className={`px-2.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          selected
                            ? stCfg.activeButtonClass
                            : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700"
                        }`}
                      >
                        {stCfg.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {statusModalTarget === "RESOLVED"
                    ? "Resolution Note (Sent to user)"
                    : statusModalTarget === "BLOCKED"
                    ? "Blocker Reason (Internal team note)"
                    : "Status Note (Optional — Internal team note)"}
                </label>
                <textarea
                  rows={3}
                  value={statusModalNote}
                  onChange={(e) => setStatusModalNote(e.target.value)}
                  placeholder={
                    statusModalTarget === "RESOLVED"
                      ? "Describe the fix applied..."
                      : statusModalTarget === "BLOCKED"
                      ? "What is blocking this ticket? (e.g. awaiting third-party API / user screenshot)"
                      : "Add progress update for the support team..."
                  }
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-base sm:text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStatusModalIssue(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingStatusModal}
                  className={`px-5 py-2 rounded-xl font-bold text-white cursor-pointer disabled:opacity-50 ${
                    statusModalTarget === "RESOLVED"
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : statusModalTarget === "BLOCKED"
                      ? "bg-amber-600 hover:bg-amber-700"
                      : "bg-indigo-900 hover:bg-indigo-800"
                  }`}
                >
                  {submittingStatusModal
                    ? "Saving..."
                    : `Save as ${STATUS_CONFIG[statusModalTarget].label}`}
                </button>
              </div>
            </form>
          </div>
        </ModalPortal>
      )}

      {/* MODAL: Create New Ticket */}
      {isCreateModalOpen && (
        <ModalPortal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          maxWidth="max-w-lg"
        >
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-rose-100 dark:bg-rose-950 text-rose-600 flex items-center justify-center flex-shrink-0">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                    Create System Issue Ticket
                  </h3>
                  <p className="text-[11px] text-rose-600 dark:text-rose-400 font-semibold">
                    Assigned to Dani Abel • Immediate alert + Daily reminders
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {issueError && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-800 dark:text-red-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>{issueError}</span>
              </div>
            )}

            <form onSubmit={handleSubmitCreateIssue} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Ticket Title <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={issueTitle}
                  onChange={(e) => setIssueTitle(e.target.value)}
                  placeholder="e.g. Timed Mock timer resets on page refresh"
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-base sm:text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Full Issue Details <span className="text-rose-600">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={issueDescription}
                  onChange={(e) => setIssueDescription(e.target.value)}
                  placeholder="Describe the exact problem, affected page, and reproduction steps..."
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-base sm:text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="font-bold text-slate-800 dark:text-slate-200">
                    Reported By User <span className="text-rose-600">*</span>
                  </label>
                  {allUsers.length > 0 && (
                    <select
                      value=""
                      onChange={(e) => {
                        const found = allUsers.find((u) => u.id === e.target.value);
                        if (found) {
                          setIssueSubmitterId(found.id);
                          setIssueSubmitterName(found.name);
                          setIssueSubmitterEmail(found.email);
                        }
                      }}
                      className="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] text-slate-700 dark:text-slate-200 max-w-full"
                    >
                      <option value="">Quick-fill from directory...</option>
                      {allUsers.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name} ({u.email})
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="grid sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      Full Name <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={issueSubmitterName}
                      onChange={(e) => setIssueSubmitterName(e.target.value)}
                      placeholder="User's full name"
                      className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-base sm:text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      Email Address <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="email"
                      required
                      value={issueSubmitterEmail}
                      onChange={(e) => setIssueSubmitterEmail(e.target.value)}
                      placeholder="user@domain.com"
                      className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-base sm:text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Priority
                </label>
                <select
                  value={issuePriority}
                  onChange={(e) => setIssuePriority(e.target.value as SystemIssuePriority)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
                >
                  <option value="LOW">LOW — Minor UI / cosmetic issue</option>
                  <option value="MEDIUM">MEDIUM — Non-blocking feature issue</option>
                  <option value="HIGH">HIGH — Impacts study/exam workflow</option>
                  <option value="CRITICAL">CRITICAL — Login / data / outage blocker</option>
                </select>
              </div>

              <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingIssue}
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer disabled:opacity-50"
                >
                  {creatingIssue ? "Creating..." : "Create Ticket"}
                </button>
              </div>
            </form>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}

export default function AdminTicketsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-xs text-slate-500">Loading Ticket Management...</div>}>
      <TicketManagementContent />
    </Suspense>
  );
}
