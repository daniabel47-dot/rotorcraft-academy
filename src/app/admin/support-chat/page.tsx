"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  SupportChatState,
  SupportChatThread,
  SystemIssueCard,
  SystemIssuePriority,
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
  MessageNotificationEngine,
  DeviceNotificationPermission,
  NOTIFICATION_PREFS_UPDATED_EVENT,
} from "@/lib/messageNotificationEngine";
import {
  Headphones,
  MessageSquare,
  Send,
  Bell,
  BellRing,
  BellOff,
  Clock,
  CheckCircle2,
  AlertTriangle,
  UserCheck,
  Search,
  Lock,
  Plus,
  X,
  ShieldAlert,
  AtSign,
  ExternalLink,
  Check,
  RotateCcw,
  Volume2,
  VolumeX,
} from "lucide-react";

function SupportChatConsoleContent() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") === "issues" ? "ISSUES" : "CHATS";
  const initialChatId = searchParams.get("chatId") || "";

  const [activeAdmin, setActiveAdmin] = useState<UserProfile>(() =>
    UserManager.getCurrentUser() || UserManager.getActiveAdminUser()
  );
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [chatEnabledAdmins, setChatEnabledAdmins] = useState<UserProfile[]>([]);
  const [chatState, setChatState] = useState<SupportChatState>(() =>
    SupportChatManager.getCachedState()
  );
  const [hasLoadedFromServer, setHasLoadedFromServer] = useState(false);
  const [activeTab, setActiveTab] = useState<"CHATS" | "ISSUES">(initialTab);
  const [selectedChatId, setSelectedChatId] = useState<string>(initialChatId);
  const [chatFilter, setChatFilter] = useState<"ALL" | "UNREAD" | "PINGED" | "OPEN" | "RESOLVED">("ALL");
  const [issueFilter, setIssueFilter] = useState<"OPEN" | "RESOLVED" | "ALL">("OPEN");
  const [searchQuery, setSearchQuery] = useState("");
  const [replyText, setReplyText] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [devicePermission, setDevicePermission] = useState<DeviceNotificationPermission>("default");

  // Tag / Ping Support Teammate Modal & Inline @-Tag Composer State
  const [isPingModalOpen, setIsPingModalOpen] = useState(false);
  const [pingTargetAdminId, setPingTargetAdminId] = useState("");
  const [pingNote, setPingNote] = useState("");
  const [sendingPing, setSendingPing] = useState(false);
  const [inlineTagTarget, setInlineTagTarget] = useState<UserProfile | null>(null);
  const [showMentionPicker, setShowMentionPicker] = useState(false);
  const [mentionQuery, setMentionQuery] = useState("");

  // Create Issue Card Modal (Strictly for approved chat admins -> assigned ONLY to Dani Abel)
  const [isIssueModalOpen, setIsIssueModalOpen] = useState(false);
  const [issueTitle, setIssueTitle] = useState("");
  const [issueDescription, setIssueDescription] = useState("");
  const [issuePriority, setIssuePriority] = useState<SystemIssuePriority>("HIGH");
  const [issueSubmitterName, setIssueSubmitterName] = useState("");
  const [issueSubmitterEmail, setIssueSubmitterEmail] = useState("");
  const [issueSubmitterId, setIssueSubmitterId] = useState<string | undefined>(undefined);
  const [issueLinkedChatId, setIssueLinkedChatId] = useState<string | undefined>(undefined);
  const [issueError, setIssueError] = useState<string | null>(null);
  const [creatingIssue, setCreatingIssue] = useState(false);

  // Resolve Issue Modal (Dani Abel only)
  const [resolvingIssue, setResolvingIssue] = useState<SystemIssueCard | null>(null);
  const [resolutionNote, setResolutionNote] = useState("");
  const [submittingResolve, setSubmittingResolve] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const replyInputRef = useRef<HTMLInputElement>(null);
  const lastMarkedKeyRef = useRef<string>("");

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4500);
  };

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
    const syncUsers = () => {
      const current = UserManager.getCurrentUser() || UserManager.getActiveAdminUser();
      const freshAdmin = current?.id ? UserManager.getUserById(current.id) || current : current;
      setActiveAdmin(freshAdmin);
      setAllUsers(UserManager.getAllStoredUsers());
      setChatEnabledAdmins(UserManager.getChatEnabledAdmins());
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

  useEffect(() => {
    if (!hasChatAccess) return;
    let mounted = true;

    const refresh = async (force = false) => {
      const next = await SupportChatManager.fetchState({ force });
      if (!mounted) return;
      setChatState(next);
      setHasLoadedFromServer(true);
    };

    refresh(true);
    const timer = setInterval(() => refresh(true), 3500);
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
  }, [hasChatAccess]);

  // Keep query params synchronized if navigated from Notification Bell
  useEffect(() => {
    const qTab = searchParams.get("tab");
    const qChat = searchParams.get("chatId");
    if (qTab === "issues") setActiveTab("ISSUES");
    if (qChat) {
      setActiveTab("CHATS");
      setSelectedChatId(qChat);
    }
  }, [searchParams]);

  // Select first thread automatically if none selected (or if selectedChatId no longer exists after load)
  useEffect(() => {
    if (chatState.threads.length === 0) return;
    const matchExists =
      selectedChatId &&
      chatState.threads.some((t) => t.id === selectedChatId || t.userId === selectedChatId);
    if (!selectedChatId || (hasLoadedFromServer && !matchExists)) {
      setSelectedChatId(chatState.threads[0].id);
    }
  }, [selectedChatId, chatState.threads, hasLoadedFromServer]);

  const selectedThread: SupportChatThread | undefined = chatState.threads.find(
    (t) => t.id === selectedChatId || t.userId === selectedChatId
  );

  // Mark opened by admin when selecting an unread thread (deduplicated to prevent repeated POST storms)
  useEffect(() => {
    if (!hasChatAccess || !selectedThread || !activeAdmin?.id) return;
    const adminEmail = (activeAdmin.email || "").trim().toLowerCase();
    const unreadNotifIds = chatState.notifications
      .filter(
        (n) =>
          n.chatId === selectedThread.id &&
          (n.targetRole === "CHAT_ADMINS" ||
            (n.targetRole === "SPECIFIC_ADMIN" &&
              (n.targetUserId === activeAdmin.id ||
                (adminEmail && n.targetEmail?.toLowerCase() === adminEmail)))) &&
          !n.readByIds.includes(activeAdmin.id)
      )
      .map((n) => n.id);

    if (!selectedThread.unreadForAdmin && unreadNotifIds.length === 0) {
      return;
    }

    const markKey = `${selectedThread.id}|${selectedThread.lastMessageAt}|${unreadNotifIds.join(",")}`;
    if (lastMarkedKeyRef.current === markKey) return;
    lastMarkedKeyRef.current = markKey;

    SupportChatManager.markOpenedByAdmin(
      selectedThread.id,
      activeAdmin.id,
      activeAdmin.email
    ).catch(() => {
      if (lastMarkedKeyRef.current === markKey) {
        lastMarkedKeyRef.current = "";
      }
    });
  }, [
    hasChatAccess,
    selectedThread?.id,
    selectedThread?.unreadForAdmin,
    selectedThread?.lastMessageAt,
    activeAdmin?.id,
    activeAdmin?.email,
    chatState.notifications,
  ]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [selectedThread?.id, selectedThread?.messages.length]);

  useEffect(() => {
    const activeId = hasChatAccess && activeTab === "CHATS" ? selectedThread?.id || null : null;
    MessageNotificationEngine.setActiveChatContext({ activeAdminChatId: activeId });
    return () => {
      MessageNotificationEngine.setActiveChatContext({ activeAdminChatId: null });
    };
  }, [hasChatAccess, activeTab, selectedThread?.id]);

  if (!hasChatAccess) {
    return (
      <div className="max-w-xl mx-auto my-12 p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-card text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
          <Lock className="w-7 h-7" />
        </div>
        <h1 className="text-xl font-black text-indigo-950 dark:text-white">
          Live Support Chat Access Restricted
        </h1>
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          Your administrator account (<strong>{activeAdmin?.email}</strong>) does not currently have{" "}
          <strong>Live Support Chat</strong> access enabled. Ask a Super Admin to enable{" "}
          <strong>Live Chat: ON</strong> for your account in User Management.
        </p>
        <div className="pt-2">
          <Link
            href="/admin/users"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-cyan-400 font-bold text-xs"
          >
            Go to User Management
          </Link>
        </div>
      </div>
    );
  }

  const activeAdminEmailLower = (activeAdmin?.email || "").trim().toLowerCase();
  const otherSupportAdmins = chatEnabledAdmins.filter(
    (a) =>
      a.id !== activeAdmin.id &&
      (a.email || "").trim().toLowerCase() !== activeAdminEmailLower
  );

  const matchingMentionAdmins = otherSupportAdmins.filter((a) => {
    const q = mentionQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      a.name.toLowerCase().includes(q) ||
      (a.email || "").toLowerCase().includes(q)
    );
  });

  const isThreadTaggedToAdmin = (t: SupportChatThread) => {
    if (t.assignedAdminId === activeAdmin.id) return true;
    if (activeAdminEmailLower && t.assignedAdminEmail?.toLowerCase() === activeAdminEmailLower) {
      return true;
    }
    return (t.messages || []).some(
      (m) =>
        m.senderRole === "INTERNAL_PING" &&
        (m.pingTargetAdminId === activeAdmin.id ||
          (activeAdminEmailLower &&
            m.pingTargetAdminEmail?.toLowerCase() === activeAdminEmailLower))
    );
  };

  const filteredThreads = chatState.threads.filter((t) => {
    if (chatFilter === "UNREAD" && !t.unreadForAdmin && t.id !== selectedChatId) return false;
    if (chatFilter === "OPEN" && t.status !== "OPEN") return false;
    if (chatFilter === "RESOLVED" && t.status !== "RESOLVED") return false;
    if (chatFilter === "PINGED" && !isThreadTaggedToAdmin(t)) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        t.userName.toLowerCase().includes(q) ||
        t.userEmail.toLowerCase().includes(q) ||
        t.lastMessagePreview.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredIssues = chatState.issues.filter((iss) => {
    if (issueFilter !== "ALL" && iss.status !== issueFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        iss.id.toLowerCase().includes(q) ||
        iss.title.toLowerCase().includes(q) ||
        iss.description.toLowerCase().includes(q) ||
        iss.submittedByUserName.toLowerCase().includes(q) ||
        iss.submittedByUserEmail.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const unreadChatsCount = chatState.threads.filter((t) => t.unreadForAdmin).length;
  const overdue24hCount = chatState.threads.filter((t) =>
    SupportChatManager.isThreadOverdue24h(t, "ADMIN")
  ).length;
  const openIssuesCount = chatState.issues.filter((i) => i.status === "OPEN").length;

  const handleToggleSound = () => {
    const next = !soundEnabled;
    MessageNotificationEngine.setSoundEnabled(next);
    setSoundEnabled(next);
    if (next) {
      MessageNotificationEngine.playAlertSound("TEST", { force: true });
      showToast("Message alert sound enabled.");
    } else {
      showToast("Message alert sound muted.");
    }
  };

  const handleEnableDeviceAlerts = async () => {
    const perm = await MessageNotificationEngine.requestDevicePermission();
    setDevicePermission(perm);
    if (perm === "granted") {
      MessageNotificationEngine.setSoundEnabled(true);
      setSoundEnabled(true);
      MessageNotificationEngine.triggerTestAlert(activeAdmin);
      showToast("Device pop-up notifications & sound alerts enabled!");
    } else if (perm === "denied") {
      showToast("Browser blocked device notifications. Allow notifications for this site in your browser address bar settings.");
    }
  };

  const handleTestAlert = async () => {
    if (devicePermission === "default") {
      const perm = await MessageNotificationEngine.requestDevicePermission();
      setDevicePermission(perm);
    }
    MessageNotificationEngine.triggerTestAlert(activeAdmin);
  };

  const handleReplyInputChange = (val: string) => {
    setReplyText(val);
    if (inlineTagTarget) {
      setShowMentionPicker(false);
      return;
    }
    // Detect trailing `@query` (at start of input or after whitespace) to offer internal teammate tagging
    const match = /(?:^|\s)@([^\s@]*)$/.exec(val);
    if (match) {
      setMentionQuery(match[1] || "");
      setShowMentionPicker(true);
    } else {
      setShowMentionPicker(false);
      setMentionQuery("");
    }
  };

  const handleSelectMentionAdmin = (teammate: UserProfile) => {
    setInlineTagTarget(teammate);
    setShowMentionPicker(false);
    setMentionQuery("");
    // Strip the trailing `@query` trigger so remaining text becomes the internal handoff note
    setReplyText((prev) => prev.replace(/(?:^|\s)@[^\s@]*$/, "").trim());
    setTimeout(() => replyInputRef.current?.focus(), 0);
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedThread || sendingReply) return;

    // If inline teammate tagging is active, send an internal-only tag (NEVER visible to the user!)
    if (inlineTagTarget) {
      setSendingReply(true);
      try {
        const next = await SupportChatManager.pingAdmin({
          chatId: selectedThread.id,
          fromAdmin: activeAdmin,
          targetAdmin: inlineTagTarget,
          note: replyText.trim(),
        });
        setChatState(next);
        showToast(
          `Tagged @${inlineTagTarget.name} on ${selectedThread.userName}'s chat (internal team only — hidden from user).`
        );
        setReplyText("");
        setInlineTagTarget(null);
        setShowMentionPicker(false);
      } catch (err: any) {
        showToast(err?.message || "Failed to tag Support Teammate.");
      } finally {
        setSendingReply(false);
      }
      return;
    }

    if (!replyText.trim()) return;
    MessageNotificationEngine.unlockAudio();
    if (MessageNotificationEngine.getDevicePermission() === "default") {
      MessageNotificationEngine.requestDevicePermission().catch(() => {});
    }
    setSendingReply(true);
    try {
      const next = await SupportChatManager.sendAdminReply(
        selectedThread.id,
        activeAdmin,
        replyText.trim()
      );
      setChatState(next);
      setReplyText("");
      setShowMentionPicker(false);
    } catch (err: any) {
      showToast(err?.message || "Failed to send reply.");
    } finally {
      setSendingReply(false);
    }
  };

  const selectedThreadOpenIssues = SupportChatManager.getUnresolvedIssuesForThread(
    selectedThread,
    chatState.issues
  );

  const handleToggleChatStatus = async (thread: SupportChatThread) => {
    const nextStatus = thread.status === "OPEN" ? "RESOLVED" : "OPEN";
    if (nextStatus === "RESOLVED") {
      const blockingIssues = SupportChatManager.getUnresolvedIssuesForThread(
        thread,
        chatState.issues
      );
      if (blockingIssues.length > 0) {
        const ids = blockingIssues.map((i) => i.id).join(", ");
        showToast(
          `Cannot mark chat resolved: ${blockingIssues.length} associated issue card${
            blockingIssues.length === 1 ? "" : "s"
          } (${ids}) must be marked resolved by Dani Abel first.`
        );
        return;
      }
    }
    try {
      const next = await SupportChatManager.setChatStatus(thread.id, nextStatus, activeAdmin);
      setChatState(next);
      showToast(`Support chat with ${thread.userName} marked ${nextStatus}.`);
    } catch (err: any) {
      showToast(err?.message || "Failed to update chat status.");
    }
  };

  const handleOpenPingModal = () => {
    UserManager.fetchUsersFromServer().then(() => {
      const refreshed = UserManager.getChatEnabledAdmins().filter(
        (a) =>
          a.id !== activeAdmin.id &&
          (a.email || "").trim().toLowerCase() !== activeAdminEmailLower
      );
      setChatEnabledAdmins(UserManager.getChatEnabledAdmins());
      setPingTargetAdminId((prev) => prev || refreshed[0]?.id || "");
    });
    setPingTargetAdminId(otherSupportAdmins[0]?.id || "");
    setPingNote("");
    setIsPingModalOpen(true);
  };

  const handleSubmitPing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedThread || !pingTargetAdminId || sendingPing) return;
    const targetAdmin = otherSupportAdmins.find((a) => a.id === pingTargetAdminId);
    if (!targetAdmin) return;

    setSendingPing(true);
    try {
      const next = await SupportChatManager.pingAdmin({
        chatId: selectedThread.id,
        fromAdmin: activeAdmin,
        targetAdmin,
        note: pingNote.trim(),
      });
      setChatState(next);
      setIsPingModalOpen(false);
      showToast(
        `Tagged @${targetAdmin.name} on ${selectedThread.userName}'s chat (internal team only — hidden from user).`
      );
    } catch (err: any) {
      showToast(err?.message || "Failed to tag Support Teammate.");
    } finally {
      setSendingPing(false);
    }
  };

  const handleOpenCreateIssue = (fromThread?: SupportChatThread) => {
    setIssueError(null);
    setIssueTitle("");
    setIssueDescription("");
    setIssuePriority("HIGH");
    if (fromThread) {
      setIssueSubmitterId(fromThread.userId);
      setIssueSubmitterName(fromThread.userName);
      setIssueSubmitterEmail(fromThread.userEmail);
      setIssueLinkedChatId(fromThread.id);
    } else {
      setIssueSubmitterId(undefined);
      setIssueSubmitterName("");
      setIssueSubmitterEmail("");
      setIssueLinkedChatId(undefined);
    }
    setIsIssueModalOpen(true);
  };

  const handleSubmitIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    setIssueError(null);

    if (!issueTitle.trim() || !issueDescription.trim()) {
      setIssueError("Mandatory field required: Please describe what the system issue is.");
      return;
    }
    if (!issueSubmitterName.trim() || !issueSubmitterEmail.trim()) {
      setIssueError("Mandatory field required: Please enter who the user is that submitted this issue (name and email).");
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
        chatId: issueLinkedChatId,
      });
      setChatState(res);
      setIsIssueModalOpen(false);
      showToast(
        `Ticket ${res.issue?.id || ""} created for Dani Abel. Both Dani and ${issueSubmitterName.trim()} have been notified immediately.`
      );
    } catch (err: any) {
      setIssueError(err?.message || "Failed to create system issue card.");
    } finally {
      setCreatingIssue(false);
    }
  };

  const handleConfirmResolveIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvingIssue || !isDani || submittingResolve) return;
    setSubmittingResolve(true);
    try {
      const next = await SupportChatManager.resolveSystemIssue({
        issueId: resolvingIssue.id,
        resolver: activeAdmin,
        resolutionNote: resolutionNote.trim(),
      });
      setChatState(next);
      setResolvingIssue(null);
      setResolutionNote("");
      showToast(
        `Ticket ${resolvingIssue.id} marked RESOLVED. Daily reminders stopped and ${resolvingIssue.submittedByUserName} has been notified.`
      );
    } catch (err: any) {
      showToast(err?.message || "Failed to resolve issue.");
    } finally {
      setSubmittingResolve(false);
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

  return (
    <div className="space-y-6 animate-fadeIn pb-10">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-indigo-950 text-white border border-cyan-500/50 px-4 py-3 rounded-xl shadow-2xl text-xs font-semibold flex items-center gap-2.5 animate-fadeIn max-w-md">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Top Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-mono font-bold text-cyan-600 dark:text-cyan-400 uppercase tracking-wider mb-1">
            <Headphones className="w-4 h-4" />
            <span>Customer Support Team Console</span>
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-indigo-950 dark:text-white tracking-tight">
            Live Support Chat &amp; Issue Tickets
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Super Admins with Live Chat turned ON ({chatEnabledAdmins.length} active on Customer Support Team) can chat live with users regarding issues, ping teammates, and create Issue Tickets for Dani Abel.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Device OS Notification Permission Control */}
          {devicePermission !== "unsupported" && (
            <button
              type="button"
              onClick={handleEnableDeviceAlerts}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border font-bold text-xs shadow-xs cursor-pointer transition-colors ${
                devicePermission === "granted"
                  ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100"
                  : devicePermission === "denied"
                  ? "bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-300"
                  : "bg-cyan-500 hover:bg-cyan-400 border-cyan-400 text-indigo-950 font-black"
              }`}
              title={
                devicePermission === "granted"
                  ? "Native OS device pop-up notifications are enabled"
                  : devicePermission === "denied"
                  ? "Blocked in browser settings — allow notifications in your browser site permissions"
                  : "Enable native OS device pop-up notifications with sound"
              }
            >
              {devicePermission === "denied" ? (
                <BellOff className="w-3.5 h-3.5" />
              ) : (
                <BellRing className="w-3.5 h-3.5" />
              )}
              <span>
                {devicePermission === "granted"
                  ? "Device Pop-Ups: ON"
                  : devicePermission === "denied"
                  ? "Pop-Ups Blocked"
                  : "Enable Device Pop-Ups"}
              </span>
            </button>
          )}

          {/* Sound Toggle */}
          <button
            type="button"
            onClick={handleToggleSound}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border font-bold text-xs shadow-xs cursor-pointer transition-colors ${
              soundEnabled
                ? "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50"
                : "bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400"
            }`}
            title={soundEnabled ? "Click to mute notification sound" : "Click to unmute notification sound"}
          >
            {soundEnabled ? (
              <Volume2 className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" />
            )}
            <span>{soundEnabled ? "Sound: ON" : "Sound: Muted"}</span>
          </button>

          {/* Test Alert Button */}
          <button
            type="button"
            onClick={handleTestAlert}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-cyan-300 font-bold text-xs shadow-xs cursor-pointer transition-colors"
            title="Play sound chime and preview the on-screen & device pop-up alert"
          >
            <BellRing className="w-3.5 h-3.5" />
            <span>Test Alert</span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenCreateIssue(selectedThread)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-sm cursor-pointer transition-colors"
          >
            <ShieldAlert className="w-4 h-4" />
            <span>Create Issue Ticket (for Dani Abel)</span>
          </button>
        </div>
      </div>

      {/* Urgent Alerts Strip */}
      {(overdue24hCount > 0 || (isDani && openIssuesCount > 0)) && (
        <div className="grid md:grid-cols-2 gap-3">
          {overdue24hCount > 0 && (
            <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 flex items-center justify-between gap-3 text-xs text-amber-950 dark:text-amber-200">
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-amber-600 flex-shrink-0 animate-pulse" />
                <div>
                  <strong className="block">24-Hour Unopened Chat Reminder</strong>
                  <span>{overdue24hCount} support conversation(s) have waited over 24 hours without being opened.</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("CHATS");
                  setChatFilter("UNREAD");
                }}
                className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-bold text-[11px] cursor-pointer flex-shrink-0"
              >
                View Unread
              </button>
            </div>
          )}

          {isDani && openIssuesCount > 0 && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 flex items-center justify-between gap-3 text-xs text-rose-950 dark:text-rose-200">
              <div className="flex items-center gap-2.5">
                <Bell className="w-4 h-4 text-rose-600 flex-shrink-0 animate-pulse" />
                <div>
                  <strong className="block">Dani Abel Action Required: {openIssuesCount} Open System Issue(s)</strong>
                  <span>Daily reminders remain active until each assigned system issue card is marked resolved.</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("ISSUES")}
                className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold text-[11px] cursor-pointer flex-shrink-0"
              >
                Open Issues
              </button>
            </div>
          )}
        </div>
      )}

      {/* Mode Switcher Tabs + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
          <button
            type="button"
            onClick={() => setActiveTab("CHATS")}
            className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "CHATS"
                ? "bg-indigo-900 text-cyan-300 shadow-xs"
                : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Live Support Inbox</span>
            <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-full bg-cyan-500 text-indigo-950 font-black">
              {unreadChatsCount > 0 ? `${unreadChatsCount} New` : chatState.threads.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("ISSUES")}
            className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "ISSUES"
                ? "bg-indigo-900 text-cyan-300 shadow-xs"
                : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>System Issue Cards (Dani Abel)</span>
            {openIssuesCount > 0 && (
              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-full bg-rose-600 text-white font-black">
                {openIssuesCount} Open
              </span>
            )}
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={activeTab === "CHATS" ? "Search user name, email, message..." : "Search issue ID, description, user..."}
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-cyan-500"
          />
        </div>
      </div>

      {/* TAB 1: SHARED LIVE SUPPORT INBOX */}
      {activeTab === "CHATS" && (
        <div className="grid lg:grid-cols-12 gap-5 min-h-[580px]">
          {/* Left Column: Thread List */}
          <div className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 shadow-card flex flex-col overflow-hidden">
            <div className="p-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap gap-1.5">
              {(["ALL", "UNREAD", "PINGED", "OPEN", "RESOLVED"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setChatFilter(f)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold transition-colors cursor-pointer ${
                    chatFilter === f
                      ? "bg-indigo-900 text-cyan-300"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
                  }`}
                >
                  {f === "PINGED" ? "TAGGED TO ME" : f}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {filteredThreads.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400 space-y-2">
                  <MessageSquare className="w-8 h-8 mx-auto opacity-40" />
                  <p className="font-semibold text-slate-600 dark:text-slate-300">No support chats found</p>
                  <p className="text-[11px]">
                    When any Student or ATO opens the Support Chat button and sends a message, it appears here live for all approved Support Admins.
                  </p>
                </div>
              ) : (
                filteredThreads.map((t) => {
                  const isSelected = t.id === selectedChatId;
                  const overdue = SupportChatManager.isThreadOverdue24h(t, "ADMIN");
                  const lastAdminMsg =
                    t.lastMessageBy === "ADMIN"
                      ? [...(t.messages || [])]
                          .reverse()
                          .find((m) => m.senderRole === "ADMIN" && !m.internalOnly)
                      : undefined;
                  const threadOpenIssues = SupportChatManager.getUnresolvedIssuesForThread(
                    t,
                    chatState.issues
                  );
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setSelectedChatId(t.id);
                        setInlineTagTarget(null);
                        setShowMentionPicker(false);
                      }}
                      className={`w-full text-left p-3.5 transition-colors cursor-pointer space-y-1.5 ${
                        isSelected
                          ? "bg-cyan-50/70 dark:bg-cyan-950/40 border-l-4 border-cyan-500"
                          : "hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          {t.unreadForAdmin && (
                            <span className="w-2 h-2 rounded-full bg-rose-600 flex-shrink-0 animate-pulse" />
                          )}
                          <span className="font-bold text-xs text-slate-900 dark:text-white truncate">
                            {t.userName}
                          </span>
                        </div>
                        <span className="text-[10px] font-mono text-slate-400 flex-shrink-0">
                          {formatDateTime(t.lastMessageAt)}
                        </span>
                      </div>

                      <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                        {t.userEmail} • {t.userRole}
                      </div>

                      <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-1">
                        {t.lastMessageBy === "ADMIN"
                          ? `${lastAdminMsg?.senderName || "Support"}: `
                          : ""}
                        {t.lastMessagePreview}
                      </p>

                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        <span
                          className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${
                            t.status === "RESOLVED"
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : "bg-cyan-100 text-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-300"
                          }`}
                        >
                          {t.status}
                        </span>
                        {t.unreadAdminCount > 0 && (
                          <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-rose-600 text-white">
                            {t.unreadAdminCount} UNREAD
                          </span>
                        )}
                        {threadOpenIssues.length > 0 && (
                          <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-800">
                            {threadOpenIssues.length} OPEN ISSUE{threadOpenIssues.length === 1 ? "" : "S"}
                          </span>
                        )}
                        {overdue && (
                          <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-500 text-indigo-950">
                            24h+ REMINDER
                          </span>
                        )}
                        {t.assignedAdminName && (
                          <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300">
                            Tagged: @{t.assignedAdminName}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Column: Active Conversation */}
          <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 shadow-card flex flex-col overflow-hidden">
            {!selectedThread ? (
              <div className="flex-1 flex flex-col items-center justify-center p-10 text-center text-xs text-slate-400 space-y-2">
                <Headphones className="w-10 h-10 opacity-40" />
                <p className="font-bold text-slate-700 dark:text-slate-200 text-sm">
                  Select a Support Conversation
                </p>
                <p className="max-w-sm">
                  Choose any user thread on the left to respond live, tag another Customer Support Team member (or type @ in the chat box), or log an Issue Ticket for Dani Abel.
                </p>
              </div>
            ) : (
              <>
                {/* Conversation Header */}
                <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-850 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="font-black text-sm text-indigo-950 dark:text-white">
                        {selectedThread.userName}
                      </h2>
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-indigo-900 text-cyan-300 font-bold">
                        {selectedThread.userRole}
                      </span>
                      {selectedThread.assignedAdminName && (
                        <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 font-bold">
                          Tagged: @{selectedThread.assignedAdminName}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                      {selectedThread.userEmail}
                      {selectedThread.flightSchool ? ` • ${selectedThread.flightSchool}` : ""}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleOpenPingModal}
                      title={
                        otherSupportAdmins.length === 0
                          ? "Click to refresh teammates or enable Live Chat for another Super Admin in User Management"
                          : "Tag another Customer Support Team member on this chat (internal team only — hidden from user)"
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-100 hover:bg-purple-200 dark:bg-purple-950/60 dark:hover:bg-purple-900/60 text-purple-900 dark:text-purple-200 border border-purple-300 dark:border-purple-800 font-bold text-xs cursor-pointer transition-colors"
                    >
                      <AtSign className="w-3.5 h-3.5" />
                      <span>Tag Support Teammate</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenCreateIssue(selectedThread)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs cursor-pointer"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" />
                      <span>Create Issue</span>
                    </button>

                    {(() => {
                      const resolveBlocked =
                        selectedThread.status !== "RESOLVED" &&
                        selectedThreadOpenIssues.length > 0;
                      return (
                        <button
                          type="button"
                          onClick={() => handleToggleChatStatus(selectedThread)}
                          disabled={resolveBlocked}
                          title={
                            resolveBlocked
                              ? `Locked: ${selectedThreadOpenIssues.length} associated System Issue Card${
                                  selectedThreadOpenIssues.length === 1 ? "" : "s"
                                } (${selectedThreadOpenIssues
                                  .map((i) => i.id)
                                  .join(", ")}) must be marked resolved by Dani Abel before this chat can be resolved.`
                              : selectedThread.status === "RESOLVED"
                              ? "Reopen this support chat"
                              : "Mark this support chat as resolved"
                          }
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-bold text-xs ${
                            resolveBlocked
                              ? "border-rose-300 dark:border-rose-800 bg-rose-50/80 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 opacity-75 cursor-not-allowed"
                              : selectedThread.status === "RESOLVED"
                              ? "border-cyan-300 bg-cyan-50 text-cyan-800 hover:bg-cyan-100 cursor-pointer"
                              : "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                          }`}
                        >
                          {selectedThread.status === "RESOLVED" ? (
                            <>
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Reopen</span>
                            </>
                          ) : resolveBlocked ? (
                            <>
                              <Lock className="w-3.5 h-3.5" />
                              <span>Resolve Locked ({selectedThreadOpenIssues.length} Open Issue{selectedThreadOpenIssues.length === 1 ? "" : "s"})</span>
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Resolve Chat</span>
                            </>
                          )}
                        </button>
                      );
                    })()}
                  </div>
                </div>

                {/* Blocking Open Issue Cards Notice */}
                {selectedThreadOpenIssues.length > 0 && (
                  <div className="px-4 py-2.5 bg-rose-50 dark:bg-rose-950/40 border-b border-rose-200 dark:border-rose-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-rose-950 dark:text-rose-200">
                    <div className="flex items-start gap-2 min-w-0">
                      <Lock className="w-4 h-4 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
                      <div className="min-w-0 space-y-1">
                        <p className="font-bold leading-snug">
                          Chat cannot be marked resolved until Dani Abel resolves{" "}
                          {selectedThreadOpenIssues.length === 1
                            ? "the associated issue card"
                            : `all ${selectedThreadOpenIssues.length} associated issue cards`}
                          :
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {selectedThreadOpenIssues.map((iss) => (
                            <span
                              key={iss.id}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/80 dark:bg-slate-900/70 border border-rose-300 dark:border-rose-700 text-[10px] font-mono font-bold text-rose-800 dark:text-rose-200"
                            >
                              <span>{iss.id}</span>
                              <span className="font-sans font-semibold truncate max-w-[180px]">
                                • {iss.title}
                              </span>
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (isDani && selectedThreadOpenIssues.length === 1) {
                          setResolutionNote("");
                          setResolvingIssue(selectedThreadOpenIssues[0]);
                        } else {
                          setIssueFilter("OPEN");
                          setActiveTab("ISSUES");
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] cursor-pointer flex-shrink-0 self-start sm:self-center"
                    >
                      {isDani
                        ? selectedThreadOpenIssues.length === 1
                          ? `Resolve ${selectedThreadOpenIssues[0].id}`
                          : `Review & Resolve (${selectedThreadOpenIssues.length})`
                        : `View Open Issue${selectedThreadOpenIssues.length === 1 ? "" : "s"}`}
                    </button>
                  </div>
                )}

                {/* Messages Stream */}
                <div className="flex-1 overflow-y-auto p-5 space-y-3.5 bg-slate-50/40 dark:bg-slate-950/40 max-h-[430px]">
                  {selectedThread.messages.map((msg) => {
                    if (msg.internalOnly || msg.senderRole === "INTERNAL_PING") {
                      return (
                        <div
                          key={msg.id}
                          className="mx-auto max-w-xl p-3 rounded-xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 text-xs text-purple-950 dark:text-purple-200 space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2 text-[10px] font-mono font-bold uppercase text-purple-700 dark:text-purple-300">
                            <span className="flex items-center gap-1">
                              <Lock className="w-3 h-3" />
                              Internal Team Only (Hidden from User)
                            </span>
                            <span>{formatDateTime(msg.createdAt)}</span>
                          </div>
                          <p className="leading-relaxed">
                            <strong>{msg.senderName}</strong>
                            {msg.pingTargetAdminName && (
                              <span className="mx-1.5 inline-flex items-center px-1.5 py-0.5 rounded bg-purple-200/80 dark:bg-purple-900 text-purple-900 dark:text-purple-100 font-mono text-[10px] font-bold">
                                @{msg.pingTargetAdminName}
                              </span>
                            )}
                            <span>: {msg.body}</span>
                          </p>
                        </div>
                      );
                    }

                    const isAdminMsg = msg.senderRole === "ADMIN";
                    const isSelfAdmin =
                      isAdminMsg &&
                      (msg.senderId === activeAdmin.id ||
                        (activeAdminEmailLower &&
                          msg.senderEmail?.toLowerCase() === activeAdminEmailLower));
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isAdminMsg ? "items-end" : "items-start"}`}
                      >
                        <div
                          className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed shadow-xs ${
                            isAdminMsg
                              ? "bg-indigo-900 text-white rounded-br-sm"
                              : "bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-bl-sm"
                          }`}
                        >
                          <div
                            className={`text-[10px] font-bold mb-1 flex items-center gap-1.5 ${
                              isAdminMsg ? "text-cyan-300" : "text-indigo-700 dark:text-cyan-400"
                            }`}
                          >
                            <span>
                              {isAdminMsg
                                ? `${msg.senderName} (${isSelfAdmin ? "You • Support Team" : "Support Team"})`
                                : msg.senderName}
                            </span>
                          </div>
                          <p className="whitespace-pre-wrap break-words">{msg.body}</p>
                        </div>
                        <span className="text-[10px] text-slate-400 mt-1 px-1 font-mono">
                          {isAdminMsg ? "Visible to user as \"Customer Support\" • " : ""}
                          {formatDateTime(msg.createdAt)}
                        </span>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>

                {/* Reply Composer (Supports live user replies AND inline @-tagging of Support Teammates) */}
                <div className="relative border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                  {/* Inline @-Mention Autocomplete Dropdown */}
                  {showMentionPicker && !inlineTagTarget && (
                    <div className="absolute bottom-full left-3.5 right-3.5 mb-1.5 rounded-xl border border-purple-300 dark:border-purple-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden z-20 animate-fadeIn">
                      <div className="px-3 py-1.5 bg-purple-50 dark:bg-purple-950/60 border-b border-purple-200 dark:border-purple-800 flex items-center justify-between text-[10px] font-mono font-bold text-purple-800 dark:text-purple-200 uppercase">
                        <span className="flex items-center gap-1">
                          <AtSign className="w-3 h-3" />
                          Tag Support Teammate (Internal Team Only — Hidden from User)
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowMentionPicker(false)}
                          className="text-purple-600 hover:text-purple-900 dark:text-purple-300 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                      {matchingMentionAdmins.length === 0 ? (
                        <div className="p-3 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2">
                          <span>
                            {otherSupportAdmins.length === 0
                              ? "No other Super Admins have Live Chat turned ON yet."
                              : `No support teammate matching "@${mentionQuery}".`}
                          </span>
                          {otherSupportAdmins.length === 0 && (
                            <Link
                              href="/admin/users"
                              className="text-cyan-600 dark:text-cyan-400 font-bold hover:underline flex-shrink-0"
                            >
                              Enable in User Management →
                            </Link>
                          )}
                        </div>
                      ) : (
                        <div className="max-h-44 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                          {matchingMentionAdmins.map((teammate) => (
                            <button
                              key={teammate.id}
                              type="button"
                              onClick={() => handleSelectMentionAdmin(teammate)}
                              className="w-full px-3 py-2 text-left hover:bg-purple-50 dark:hover:bg-purple-950/40 flex items-center justify-between gap-2 text-xs cursor-pointer transition-colors"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="w-6 h-6 rounded-full bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200 font-bold text-[10px] flex items-center justify-center flex-shrink-0">
                                  {teammate.avatarInitials || teammate.name.slice(0, 2).toUpperCase()}
                                </span>
                                <div className="min-w-0">
                                  <div className="font-bold text-slate-900 dark:text-white truncate">
                                    @{teammate.name}
                                  </div>
                                  <div className="text-[10px] font-mono text-slate-500 truncate">
                                    {teammate.email}
                                  </div>
                                </div>
                              </div>
                              <span className="text-[10px] font-mono font-bold text-purple-700 dark:text-purple-300 flex-shrink-0">
                                Tag Internally
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Active Internal Tag Banner */}
                  {inlineTagTarget && (
                    <div className="px-3.5 py-2 bg-purple-50 dark:bg-purple-950/50 border-b border-purple-200 dark:border-purple-800 flex items-center justify-between gap-2 text-[11px] text-purple-900 dark:text-purple-200">
                      <span className="flex items-center gap-1.5 font-semibold min-w-0 truncate">
                        <Lock className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400 flex-shrink-0" />
                        <span>
                          Tagging <strong>@{inlineTagTarget.name}</strong> (Internal team note — strictly hidden from {selectedThread.userName})
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setInlineTagTarget(null)}
                        className="px-2 py-0.5 rounded-md bg-purple-200/70 dark:bg-purple-900 text-purple-900 dark:text-purple-100 font-bold text-[10px] hover:bg-purple-300 cursor-pointer flex-shrink-0"
                      >
                        Cancel Tag
                      </button>
                    </div>
                  )}

                  <form
                    onSubmit={handleSendReply}
                    className="p-3.5 flex items-center gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (inlineTagTarget) {
                          setInlineTagTarget(null);
                          return;
                        }
                        if (otherSupportAdmins.length === 0) {
                          handleOpenPingModal();
                          return;
                        }
                        setMentionQuery("");
                        setShowMentionPicker((prev) => !prev);
                        replyInputRef.current?.focus();
                      }}
                      title="Tag another Customer Support Team member (internal team only — hidden from user)"
                      className={`p-2.5 rounded-xl border transition-colors cursor-pointer flex-shrink-0 ${
                        inlineTagTarget || showMentionPicker
                          ? "bg-purple-600 border-purple-600 text-white"
                          : "bg-purple-50 dark:bg-purple-950/50 border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300 hover:bg-purple-100"
                      }`}
                    >
                      <AtSign className="w-4 h-4" />
                    </button>
                    <input
                      ref={replyInputRef}
                      type="text"
                      value={replyText}
                      onChange={(e) => handleReplyInputChange(e.target.value)}
                      onKeyDown={(e) => {
                        if (showMentionPicker && e.key === "Escape") {
                          setShowMentionPicker(false);
                        } else if (
                          showMentionPicker &&
                          e.key === "Tab" &&
                          matchingMentionAdmins.length > 0
                        ) {
                          e.preventDefault();
                          handleSelectMentionAdmin(matchingMentionAdmins[0]);
                        }
                      }}
                      placeholder={
                        inlineTagTarget
                          ? `Add optional internal handoff note for @${inlineTagTarget.name} (hidden from user)...`
                          : `Reply to ${selectedThread.userName} (shown as "Customer Support") or type @ to tag a teammate...`
                      }
                      className={`flex-1 px-3.5 py-2.5 rounded-xl border text-xs text-slate-900 dark:text-white focus:outline-none ${
                        inlineTagTarget
                          ? "border-purple-400 dark:border-purple-600 bg-purple-50/40 dark:bg-purple-950/30 focus:border-purple-500"
                          : "border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:border-cyan-500"
                      }`}
                    />
                    <button
                      type="submit"
                      disabled={sendingReply || (!inlineTagTarget && !replyText.trim())}
                      className={`inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl font-black text-xs transition-colors disabled:opacity-40 cursor-pointer flex-shrink-0 ${
                        inlineTagTarget
                          ? "bg-purple-600 hover:bg-purple-700 text-white"
                          : "bg-cyan-500 hover:bg-cyan-400 text-indigo-950"
                      }`}
                    >
                      {inlineTagTarget ? (
                        <>
                          <AtSign className="w-3.5 h-3.5" />
                          <span>Tag Teammate</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" />
                          <span>Send Reply</span>
                        </>
                      )}
                    </button>
                  </form>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: SYSTEM ISSUE CARDS (ASSIGNED EXCLUSIVELY TO DANI ABEL) */}
      {activeTab === "ISSUES" && (
        <div className="space-y-4">
          <div className="bg-indigo-950 text-white rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-rose-300 font-mono text-[11px] font-bold uppercase">
                <ShieldAlert className="w-4 h-4" />
                <span>System Issue Cards • Assigned Exclusively to Dani Abel ({DANI_ABEL_EMAIL})</span>
              </div>
              <p className="text-xs text-slate-300 mt-1">
                {isDani
                  ? "You receive immediate notifications when approved Chat Admins log a system issue and automatic daily reminders every 24h until you mark each card resolved."
                  : "Issue cards created by approved Support Admins are routed directly to Dani Abel with immediate alerts and daily reminders until Dani marks them resolved."}
              </p>
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              {(["OPEN", "RESOLVED", "ALL"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setIssueFilter(f)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-mono font-bold cursor-pointer ${
                    issueFilter === f
                      ? "bg-cyan-500 text-indigo-950"
                      : "bg-indigo-900 text-slate-300 hover:bg-indigo-800"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {filteredIssues.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-12 text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
              <p className="font-bold text-slate-800 dark:text-white text-sm">
                No {issueFilter === "ALL" ? "" : issueFilter.toLowerCase()} system issue cards
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Approved Support Chat Admins can click &ldquo;Create Issue&rdquo; from any live chat or the button above to escalate a system issue directly to Dani Abel.
              </p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {filteredIssues.map((iss) => {
                const isOpen = iss.status === "OPEN";
                return (
                  <div
                    key={iss.id}
                    className={`bg-white dark:bg-slate-900 rounded-2xl border-2 p-5 shadow-card space-y-3.5 ${
                      isOpen
                        ? "border-rose-300 dark:border-rose-800"
                        : "border-emerald-300 dark:border-emerald-800 opacity-90"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-black px-2 py-0.5 rounded bg-indigo-900 text-cyan-300">
                          {iss.id}
                        </span>
                        <span
                          className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded ${
                            iss.priority === "CRITICAL"
                              ? "bg-rose-600 text-white"
                              : iss.priority === "HIGH"
                              ? "bg-amber-500 text-indigo-950"
                              : "bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                          }`}
                        >
                          {iss.priority}
                        </span>
                        <span
                          className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded ${
                            isOpen
                              ? "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                              : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                          }`}
                        >
                          {iss.status}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400">
                        {formatDateTime(iss.createdAt)}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-black text-sm text-indigo-950 dark:text-white">
                        {iss.title}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed whitespace-pre-wrap">
                        {iss.description}
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 text-[11px] space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500 font-semibold">Submitted By User:</span>
                        <span className="font-bold text-slate-900 dark:text-white">
                          {iss.submittedByUserName} ({iss.submittedByUserEmail})
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500 font-semibold">Logged By Support Admin:</span>
                        <span className="font-mono text-slate-700 dark:text-slate-300">
                          {iss.createdByAdminName}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500 font-semibold">Assigned Owner:</span>
                        <span className="font-bold text-cyan-700 dark:text-cyan-400">
                          {iss.assignedToUserName} ({iss.assignedToUserEmail})
                        </span>
                      </div>
                      {isOpen ? (
                        <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200 dark:border-slate-800 text-amber-700 dark:text-amber-400 font-semibold">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            Daily Reminder Active
                          </span>
                          <span className="font-mono">
                            {iss.reminderCount > 0
                              ? `Reminded ${iss.reminderCount}x`
                              : "Immediate alert sent • Next in 24h"}
                          </span>
                        </div>
                      ) : (
                        <div className="pt-1 border-t border-slate-200 dark:border-slate-800 text-emerald-700 dark:text-emerald-400">
                          <strong>Resolved {formatDateTime(iss.resolvedAt)}:</strong>{" "}
                          {iss.resolutionNote || "Marked resolved by Dani Abel."}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      {iss.chatId ? (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedChatId(iss.chatId!);
                            setActiveTab("CHATS");
                          }}
                          className="inline-flex items-center gap-1 text-xs font-bold text-cyan-700 dark:text-cyan-400 hover:underline cursor-pointer"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Open Source Chat</span>
                        </button>
                      ) : (
                        <span />
                      )}

                      {isOpen && isDani && (
                        <button
                          type="button"
                          onClick={() => {
                            setResolvingIssue(iss);
                            setResolutionNote("");
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer shadow-sm"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Mark Resolved</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* MODAL 1: Tag Another Support Teammate */}
      {isPingModalOpen && selectedThread && (
        <ModalPortal isOpen={isPingModalOpen} onClose={() => setIsPingModalOpen(false)} maxWidth="max-w-md">
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <AtSign className="w-5 h-5 text-purple-600" />
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  Tag Support Teammate in Chat
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsPingModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {otherSupportAdmins.length === 0 ? (
              <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
                <p className="leading-relaxed">
                  No other Super Admins currently have <strong>Live Chat: ON</strong>. Turn on Live Chat for another Super Admin in User Management to add them to the Customer Support Team so you can tag them in chats.
                </p>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsPingModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    Close
                  </button>
                  <Link
                    href="/admin/users"
                    onClick={() => setIsPingModalOpen(false)}
                    className="px-4 py-2 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-cyan-300 font-bold"
                  >
                    Open User Management →
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitPing} className="space-y-3.5 text-xs">
                <p className="text-slate-600 dark:text-slate-300">
                  Tag another Customer Support Team member to assist with <strong>{selectedThread.userName}</strong>&apos;s chat. This tag and note are strictly internal-only and never visible to the user.
                </p>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Select Customer Support Teammate *
                  </label>
                  <select
                    required
                    value={pingTargetAdminId}
                    onChange={(e) => setPingTargetAdminId(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
                  >
                    {otherSupportAdmins.map((a) => (
                      <option key={a.id} value={a.id}>
                        @{a.name} ({a.email})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Internal Handoff Note (Optional — Hidden from User)
                  </label>
                  <textarea
                    rows={3}
                    value={pingNote}
                    onChange={(e) => setPingNote(e.target.value)}
                    placeholder="e.g. Please assist this student with their pass expiry or ATO seat allocation..."
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsPingModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={sendingPing || !pingTargetAdminId}
                    className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold cursor-pointer disabled:opacity-50"
                  >
                    {sendingPing ? "Tagging..." : "Tag Support Teammate"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </ModalPortal>
      )}

      {/* MODAL 2: Create System Issue Card (Approved Chat Admins ONLY -> Assigned ONLY to Dani Abel) */}
      {isIssueModalOpen && (
        <ModalPortal isOpen={isIssueModalOpen} onClose={() => setIsIssueModalOpen(false)} maxWidth="max-w-lg">
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-rose-100 dark:bg-rose-950 text-rose-600 flex items-center justify-center">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                    Create System Issue Card
                  </h3>
                  <p className="text-[11px] text-rose-600 dark:text-rose-400 font-semibold">
                    Assigned exclusively to Dani Abel • Immediate alert + Daily reminders until resolved
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsIssueModalOpen(false)}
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

            <form onSubmit={handleSubmitIssue} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  What is the System Issue? (Short Title) <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={issueTitle}
                  onChange={(e) => setIssueTitle(e.target.value)}
                  placeholder="e.g. Timed Mock timer resets on page refresh / Login error on Safari"
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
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
                  placeholder="Describe the exact system problem, affected page/feature, and steps to reproduce..."
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="font-bold text-slate-800 dark:text-slate-200">
                    User Who Submitted This Issue <span className="text-rose-600">*</span>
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
                      className="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] text-slate-700 dark:text-slate-200"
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
                      User Full Name <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={issueSubmitterName}
                      onChange={(e) => setIssueSubmitterName(e.target.value)}
                      placeholder="User's full name"
                      className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      User Email Address <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="email"
                      required
                      value={issueSubmitterEmail}
                      onChange={(e) => setIssueSubmitterEmail(e.target.value)}
                      placeholder="user@domain.com"
                      className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Severity / Priority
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

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsIssueModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingIssue}
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer disabled:opacity-50"
                >
                  {creatingIssue ? "Creating & Notifying Dani..." : "Create Issue Card for Dani Abel"}
                </button>
              </div>
            </form>
          </div>
        </ModalPortal>
      )}

      {/* MODAL 3: Resolve Issue Card (Dani Abel Only) */}
      {resolvingIssue && isDani && (
        <ModalPortal isOpen={!!resolvingIssue} onClose={() => setResolvingIssue(null)} maxWidth="max-w-md">
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                Mark System Issue {resolvingIssue.id} Resolved
              </h3>
              <button
                type="button"
                onClick={() => setResolvingIssue(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleConfirmResolveIssue} className="space-y-3.5 text-xs">
              <p className="text-slate-600 dark:text-slate-300">
                Resolving <strong>{resolvingIssue.title}</strong> (reported by {resolvingIssue.submittedByUserName}) will immediately stop all daily reminders for this issue.
              </p>
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Resolution Note (Optional)
                </label>
                <textarea
                  rows={3}
                  value={resolutionNote}
                  onChange={(e) => setResolutionNote(e.target.value)}
                  placeholder="Describe the fix applied..."
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setResolvingIssue(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingResolve}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer disabled:opacity-50"
                >
                  {submittingResolve ? "Saving..." : "Confirm Issue Resolved"}
                </button>
              </div>
            </form>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}

export default function AdminSupportChatPage() {
  return (
    <Suspense fallback={<div className="p-8 text-xs text-slate-500">Loading Live Support Console...</div>}>
      <SupportChatConsoleContent />
    </Suspense>
  );
}
