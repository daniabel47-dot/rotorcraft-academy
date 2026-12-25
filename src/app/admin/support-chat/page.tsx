"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  SupportChatState,
  SupportChatThread,
  SystemIssuePriority,
  UserProfile,
} from "@/types";
import {
  SupportChatManager,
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
  BellRing,
  BellOff,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Search,
  Lock,
  X,
  ShieldAlert,
  AtSign,
  RotateCcw,
  Volume2,
  VolumeX,
  ArrowLeft,
  MoreVertical,
  CheckCheck,
  Ticket,
} from "lucide-react";

function getInitials(name?: string): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatDayLabel(iso: string): string {
  try {
    const d = new Date(iso);
    const now = new Date();
    const todayStr = now.toDateString();
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    if (d.toDateString() === todayStr) return "Today";
    if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
    return d.toLocaleDateString("en-ZA", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
  } catch {
    return "";
  }
}

function formatTimeOnly(iso?: string): string {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleTimeString("en-ZA", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

function formatListTime(iso?: string): string {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    const now = new Date();
    if (d.toDateString() === now.toDateString()) {
      return d.toLocaleTimeString("en-ZA", { hour: "2-digit", minute: "2-digit" });
    }
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
    return d.toLocaleDateString("en-ZA", { day: "numeric", month: "short" });
  } catch {
    return "";
  }
}

function SupportChatConsoleContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialChatId = searchParams.get("chatId") || "";

  const [activeAdmin, setActiveAdmin] = useState<UserProfile>(
    () => UserManager.getCurrentUser() || UserManager.getActiveAdminUser()
  );
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [chatEnabledAdmins, setChatEnabledAdmins] = useState<UserProfile[]>([]);
  const [chatState, setChatState] = useState<SupportChatState>(() =>
    SupportChatManager.getCachedState()
  );
  const [hasLoadedFromServer, setHasLoadedFromServer] = useState(false);
  const [selectedChatId, setSelectedChatId] = useState<string>(initialChatId);
  // Mobile WhatsApp/Instagram master-detail state: show list until a chat is tapped (or deep-linked via ?chatId=)
  const [mobileShowChat, setMobileShowChat] = useState<boolean>(Boolean(initialChatId));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [chatFilter, setChatFilter] = useState<
    "ALL" | "UNREAD" | "PINGED" | "OPEN" | "RESOLVED"
  >("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [replyText, setReplyText] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [devicePermission, setDevicePermission] =
    useState<DeviceNotificationPermission>("default");

  // Tag / Ping Support Teammate Modal & Inline @-Tag Composer State
  const [isPingModalOpen, setIsPingModalOpen] = useState(false);
  const [pingTargetAdminId, setPingTargetAdminId] = useState("");
  const [pingNote, setPingNote] = useState("");
  const [sendingPing, setSendingPing] = useState(false);
  const [inlineTagTarget, setInlineTagTarget] = useState<UserProfile | null>(null);
  const [showMentionPicker, setShowMentionPicker] = useState(false);
  const [mentionQuery, setMentionQuery] = useState("");

  // Create Issue Ticket Modal (assigned to Dani Abel)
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

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const replyInputRef = useRef<HTMLInputElement>(null);
  const lastMarkedKeyRef = useRef<string>("");
  const mobileMenuRef = useRef<HTMLDivElement>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  // Redirect legacy ?tab=issues links cleanly to dedicated /admin/tickets page
  useEffect(() => {
    if (searchParams.get("tab") === "issues") {
      router.replace("/admin/tickets");
    }
  }, [searchParams, router]);

  // Close mobile action menu when clicking outside
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(e.target as Node)) {
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [mobileMenuOpen]);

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

  // Keep query param ?chatId synchronized
  useEffect(() => {
    const qChat = searchParams.get("chatId");
    if (qChat) {
      setSelectedChatId(qChat);
      setMobileShowChat(true);
    }
  }, [searchParams]);

  // Auto-select first thread on desktop when none selected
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

  // Mark opened by admin when viewing an unread thread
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
  }, [selectedThread?.id, selectedThread?.messages.length, mobileShowChat]);

  useEffect(() => {
    const activeId = hasChatAccess ? selectedThread?.id || null : null;
    MessageNotificationEngine.setActiveChatContext({ activeAdminChatId: activeId });
    return () => {
      MessageNotificationEngine.setActiveChatContext({ activeAdminChatId: null });
    };
  }, [hasChatAccess, selectedThread?.id]);

  if (!hasChatAccess) {
    return (
      <div className="max-w-xl mx-auto my-12 p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-card text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
          <Lock className="w-7 h-7" />
        </div>
        <h1 className="text-xl font-black text-indigo-950 dark:text-white">
          Live Support Chat Access Restricted
        </h1>
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          Your administrator account (<strong>{activeAdmin?.email}</strong>) does not currently have{" "}
          <strong>Live Support Chat</strong> access enabled. Ask a Super Admin to enable{" "}
          <strong>Live Chat: ON</strong> in User Management.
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

  const priorityWeight = (p?: string) => (p === "DEDICATED" ? 2 : p === "PRIORITY" ? 1 : 0);

  const filteredThreads = chatState.threads
    .filter((t) => {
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
    })
    .sort((a, b) => {
      // Unread/open high-priority threads always float to top
      const aPri = a.status === "OPEN" ? priorityWeight(a.supportPriority) : 0;
      const bPri = b.status === "OPEN" ? priorityWeight(b.supportPriority) : 0;
      if (aPri !== bPri) return bPri - aPri;
      return Date.parse(b.lastMessageAt || "") - Date.parse(a.lastMessageAt || "");
    });

  const unreadChatsCount = chatState.threads.filter((t) => t.unreadForAdmin).length;
  const selectedThreadOpenIssues = SupportChatManager.getUnresolvedIssuesForThread(
    selectedThread,
    chatState.issues
  );

  const handleToggleSound = () => {
    const next = !soundEnabled;
    MessageNotificationEngine.setSoundEnabled(next);
    setSoundEnabled(next);
    if (next) {
      MessageNotificationEngine.playAlertSound("TEST", { force: true });
      showToast("Notification sound enabled.");
    } else {
      showToast("Notification sound muted.");
    }
  };

  const handleEnableDeviceAlerts = async () => {
    if (devicePermission === "granted") {
      MessageNotificationEngine.triggerTestAlert(activeAdmin);
      return;
    }
    const perm = await MessageNotificationEngine.requestDevicePermission();
    setDevicePermission(perm);
    if (perm === "granted") {
      MessageNotificationEngine.setSoundEnabled(true);
      setSoundEnabled(true);
      MessageNotificationEngine.triggerTestAlert(activeAdmin);
      showToast("Device pop-up notifications & sound enabled!");
    } else if (perm === "denied") {
      showToast("Notifications are blocked in your browser site settings.");
    }
  };

  const handleReplyInputChange = (val: string) => {
    setReplyText(val);
    if (inlineTagTarget) {
      setShowMentionPicker(false);
      return;
    }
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
    setReplyText((prev) => prev.replace(/(?:^|\s)@[^\s@]*$/, "").trim());
    setTimeout(() => replyInputRef.current?.focus(), 0);
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedThread || sendingReply) return;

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
        showToast(`Tagged @${inlineTagTarget.name} (internal team only).`);
        setReplyText("");
        setInlineTagTarget(null);
        setShowMentionPicker(false);
      } catch (err: any) {
        showToast(err?.message || "Failed to tag teammate.");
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
          `Cannot resolve chat: ${blockingIssues.length} open ticket${
            blockingIssues.length === 1 ? "" : "s"
          } (${ids}) must be resolved by Dani first.`
        );
        return;
      }
    }
    try {
      const next = await SupportChatManager.setChatStatus(thread.id, nextStatus, activeAdmin);
      setChatState(next);
      showToast(`Chat with ${thread.userName} marked ${nextStatus}.`);
    } catch (err: any) {
      showToast(err?.message || "Failed to update chat status.");
    }
  };

  const handleOpenPingModal = () => {
    setMobileMenuOpen(false);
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
      showToast(`Tagged @${targetAdmin.name} internally.`);
    } catch (err: any) {
      showToast(err?.message || "Failed to tag teammate.");
    } finally {
      setSendingPing(false);
    }
  };

  const handleOpenCreateIssue = (fromThread?: SupportChatThread) => {
    setMobileMenuOpen(false);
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
      setIssueError("Please describe what the system issue is.");
      return;
    }
    if (!issueSubmitterName.trim() || !issueSubmitterEmail.trim()) {
      setIssueError("Please enter the user's name and email.");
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
      showToast(`Ticket ${res.issue?.id || ""} created for Dani Abel.`);
    } catch (err: any) {
      setIssueError(err?.message || "Failed to create ticket.");
    } finally {
      setCreatingIssue(false);
    }
  };

  const resolveBlocked = Boolean(
    selectedThread &&
      selectedThread.status !== "RESOLVED" &&
      selectedThreadOpenIssues.length > 0
  );

  return (
    <div className="h-[calc(100dvh-3.5rem)] w-full flex overflow-hidden bg-white dark:bg-slate-950 md:rounded-2xl md:border md:border-canvas-border md:dark:border-slate-800 md:shadow-card md:h-[calc(100dvh-5.5rem)]">
      {/* Toast */}
      {toastMsg && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 z-50 bg-indigo-950 text-white border border-cyan-500/50 px-4 py-3 rounded-xl shadow-2xl text-xs font-semibold flex items-center gap-2.5 animate-fadeIn sm:max-w-md">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
          <span className="flex-1">{toastMsg}</span>
        </div>
      )}

      {/* LEFT PANE: WHATSAPP / INSTAGRAM CHAT LIST */}
      <aside
        className={`${
          mobileShowChat ? "hidden md:flex" : "flex"
        } w-full md:w-80 lg:w-96 flex-shrink-0 flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 min-h-0`}
      >
        {/* List Header */}
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 flex-shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <h1 className="text-base font-black text-indigo-950 dark:text-white truncate">
              Chats
            </h1>
            {unreadChatsCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-mono font-black">
                {unreadChatsCount}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 flex-shrink-0">
            <button
              type="button"
              onClick={handleToggleSound}
              title={soundEnabled ? "Mute alert sound" : "Unmute alert sound"}
              className="p-2 rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400" />
              )}
            </button>
            {devicePermission !== "unsupported" && (
              <button
                type="button"
                onClick={handleEnableDeviceAlerts}
                title={
                  devicePermission === "granted"
                    ? "Device alerts ON (click to test)"
                    : "Enable device pop-up alerts"
                }
                className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {devicePermission === "denied" ? (
                  <BellOff className="w-4 h-4 text-rose-500" />
                ) : (
                  <BellRing
                    className={`w-4 h-4 ${
                      devicePermission === "granted"
                        ? "text-emerald-500"
                        : "text-amber-500"
                    }`}
                  />
                )}
              </button>
            )}
            <Link
              href="/admin/tickets"
              title="Open Ticket Management"
              className="p-2 rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Ticket className="w-4 h-4 text-rose-500" />
            </Link>
          </div>
        </div>

        {/* Search Input */}
        <div className="px-3 py-2.5 flex-shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search chats..."
              className="w-full pl-9 pr-3 py-2 rounded-full bg-slate-100 dark:bg-slate-800 border border-transparent focus:border-cyan-500 focus:bg-white dark:focus:bg-slate-900 text-base sm:text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none transition-colors"
            />
          </div>
        </div>

        {/* Horizontal Filter Pills */}
        <div className="px-3 pb-2.5 flex items-center gap-1.5 overflow-x-auto flex-shrink-0 border-b border-slate-100 dark:border-slate-800">
          {(
            [
              { key: "ALL", label: "All" },
              { key: "UNREAD", label: "Unread" },
              { key: "PINGED", label: "Tagged" },
              { key: "OPEN", label: "Open" },
              { key: "RESOLVED", label: "Resolved" },
            ] as const
          ).map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setChatFilter(f.key)}
              className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer flex-shrink-0 ${
                chatFilter === f.key
                  ? "bg-indigo-900 text-cyan-300"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Conversations Scroll List */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70">
          {filteredThreads.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400 space-y-2">
              <MessageSquare className="w-8 h-8 mx-auto opacity-40" />
              <p className="font-semibold text-slate-600 dark:text-slate-300">
                No conversations found
              </p>
              <p className="text-[11px]">
                Student &amp; ATO support messages appear here live.
              </p>
            </div>
          ) : (
            filteredThreads.map((t) => {
              const isSelected = t.id === selectedChatId;
              const overdue = SupportChatManager.isThreadOverdue24h(t, "ADMIN");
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
                    setMobileShowChat(true);
                    setInlineTagTarget(null);
                    setShowMentionPicker(false);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full text-left px-3.5 py-3 flex items-center gap-3 transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-cyan-50/80 dark:bg-slate-800/90"
                      : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  }`}
                >
                  {/* Avatar */}
                  <div className="relative flex-shrink-0">
                    <div
                      className={`w-11 h-11 rounded-full flex items-center justify-center font-bold text-xs ${
                        t.unreadForAdmin
                          ? "bg-indigo-900 text-cyan-300 ring-2 ring-emerald-500"
                          : "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200"
                      }`}
                    >
                      {getInitials(t.userName)}
                    </div>
                    {t.status === "OPEN" && (
                      <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
                    )}
                  </div>

                  {/* Name, preview, badges */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className={`text-sm truncate ${
                            t.unreadForAdmin
                              ? "font-black text-slate-900 dark:text-white"
                              : "font-semibold text-slate-800 dark:text-slate-100"
                          }`}
                        >
                          {t.userName}
                        </span>
                        {t.supportPriority === "DEDICATED" && (
                          <span className="text-[9px] font-mono font-black uppercase px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 flex-shrink-0">
                            Enterprise
                          </span>
                        )}
                        {t.supportPriority === "PRIORITY" && (
                          <span className="text-[9px] font-mono font-black uppercase px-1.5 py-0.5 rounded bg-cyan-100 text-cyan-900 border border-cyan-300 flex-shrink-0">
                            Priority
                          </span>
                        )}
                      </div>
                      <span
                        className={`text-[10px] font-mono flex-shrink-0 ${
                          t.unreadForAdmin
                            ? "text-emerald-600 dark:text-emerald-400 font-bold"
                            : "text-slate-400"
                        }`}
                      >
                        {formatListTime(t.lastMessageAt)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <p
                        className={`text-xs truncate ${
                          t.unreadForAdmin
                            ? "font-semibold text-slate-800 dark:text-slate-200"
                            : "text-slate-500 dark:text-slate-400"
                        }`}
                      >
                        {t.lastMessageBy === "ADMIN" ? "You: " : ""}
                        {t.lastMessagePreview}
                      </p>

                      {t.unreadAdminCount > 0 && (
                        <span className="flex-shrink-0 min-w-[20px] h-5 px-1.5 rounded-full bg-emerald-500 text-white text-[10px] font-mono font-black flex items-center justify-center">
                          {t.unreadAdminCount}
                        </span>
                      )}
                    </div>

                    {(threadOpenIssues.length > 0 || overdue || t.assignedAdminName || t.status === "RESOLVED") && (
                      <div className="flex flex-wrap items-center gap-1 mt-1">
                        {threadOpenIssues.length > 0 && (
                          <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300">
                            {threadOpenIssues.length} Ticket{threadOpenIssues.length === 1 ? "" : "s"}
                          </span>
                        )}
                        {overdue && (
                          <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-500 text-indigo-950">
                            24h+
                          </span>
                        )}
                        {t.assignedAdminName && (
                          <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300">
                            @{t.assignedAdminName}
                          </span>
                        )}
                        {t.status === "RESOLVED" && (
                          <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                            Resolved
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* RIGHT PANE: ACTIVE CONVERSATION (WHATSAPP / INSTAGRAM STYLE) */}
      <section
        className={`${
          mobileShowChat ? "flex" : "hidden md:flex"
        } flex-1 flex-col min-w-0 min-h-0 bg-slate-100/80 dark:bg-slate-950`}
      >
        {!selectedThread ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-xs text-slate-400 space-y-3">
            <div className="w-16 h-16 rounded-full bg-indigo-900/10 dark:bg-cyan-500/10 flex items-center justify-center text-indigo-900 dark:text-cyan-400">
              <Headphones className="w-8 h-8" />
            </div>
            <p className="font-bold text-slate-700 dark:text-slate-200 text-sm">
              Select a conversation
            </p>
            <p className="max-w-xs text-slate-500">
              Choose a chat from the list to reply live, tag a teammate with @, or log a ticket for Dani Abel.
            </p>
          </div>
        ) : (
          <>
            {/* Conversation Top Bar */}
            <div className="px-3 sm:px-4 py-2.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 flex-shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                {/* Mobile Back Button */}
                <button
                  type="button"
                  onClick={() => setMobileShowChat(false)}
                  className="md:hidden p-1.5 -ml-1 rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer flex-shrink-0"
                  aria-label="Back to chat list"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>

                <div className="w-9 h-9 rounded-full bg-indigo-900 text-cyan-300 font-bold text-xs flex items-center justify-center flex-shrink-0">
                  {getInitials(selectedThread.userName)}
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h2 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                      {selectedThread.userName}
                    </h2>
                    <span className="hidden sm:inline-block font-mono text-[9px] px-1.5 py-0.5 rounded bg-indigo-900/10 dark:bg-indigo-900 text-indigo-900 dark:text-cyan-300 font-bold flex-shrink-0">
                      {selectedThread.userRole}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {selectedThread.userEmail}
                    {selectedThread.flightSchool ? ` • ${selectedThread.flightSchool}` : ""}
                  </p>
                </div>
              </div>

              {/* Desktop Action Buttons */}
              <div className="hidden lg:flex items-center gap-1.5 flex-shrink-0">
                <button
                  type="button"
                  onClick={handleOpenPingModal}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-200 border border-purple-200 dark:border-purple-800 font-bold text-xs cursor-pointer transition-colors"
                >
                  <AtSign className="w-3.5 h-3.5" />
                  <span>Tag</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenCreateIssue(selectedThread)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs cursor-pointer transition-colors"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Log Ticket</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleToggleChatStatus(selectedThread)}
                  disabled={resolveBlocked}
                  title={
                    resolveBlocked
                      ? `Locked until Dani resolves ${selectedThreadOpenIssues.length} open ticket(s)`
                      : selectedThread.status === "RESOLVED"
                      ? "Reopen chat"
                      : "Resolve chat"
                  }
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border font-bold text-xs transition-colors ${
                    resolveBlocked
                      ? "border-rose-300 bg-rose-50 text-rose-700 opacity-70 cursor-not-allowed"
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
                      <span>Locked</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Resolve</span>
                    </>
                  )}
                </button>
              </div>

              {/* Mobile / Tablet Compact Action Overflow Menu (Zero Button Overlap) */}
              <div className="relative lg:hidden flex-shrink-0" ref={mobileMenuRef}>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen((v) => !v)}
                  className="p-2 rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  aria-label="Conversation actions"
                >
                  <MoreVertical className="w-5 h-5" />
                </button>

                {mobileMenuOpen && (
                  <div className="absolute right-0 mt-1.5 w-52 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl py-1.5 z-40 text-xs">
                    <button
                      type="button"
                      onClick={handleOpenPingModal}
                      className="w-full px-3.5 py-2.5 text-left flex items-center gap-2.5 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold cursor-pointer"
                    >
                      <AtSign className="w-4 h-4 text-purple-600" />
                      <span>Tag Support Teammate</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenCreateIssue(selectedThread)}
                      className="w-full px-3.5 py-2.5 text-left flex items-center gap-2.5 text-rose-700 dark:text-rose-400 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold cursor-pointer"
                    >
                      <ShieldAlert className="w-4 h-4 text-rose-600" />
                      <span>Log Ticket for Dani</span>
                    </button>
                    <button
                      type="button"
                      disabled={resolveBlocked}
                      onClick={() => {
                        setMobileMenuOpen(false);
                        handleToggleChatStatus(selectedThread);
                      }}
                      className="w-full px-3.5 py-2.5 text-left flex items-center gap-2.5 text-emerald-700 dark:text-emerald-400 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold cursor-pointer disabled:opacity-50"
                    >
                      {selectedThread.status === "RESOLVED" ? (
                        <>
                          <RotateCcw className="w-4 h-4 text-cyan-600" />
                          <span>Reopen Chat</span>
                        </>
                      ) : resolveBlocked ? (
                        <>
                          <Lock className="w-4 h-4 text-rose-500" />
                          <span>Resolve Locked ({selectedThreadOpenIssues.length})</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          <span>Mark Chat Resolved</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Compact Blocking Tickets Strip */}
            {selectedThreadOpenIssues.length > 0 && (
              <div className="px-3.5 py-2 bg-rose-50 dark:bg-rose-950/50 border-b border-rose-200 dark:border-rose-800 flex items-center justify-between gap-2 text-[11px] text-rose-950 dark:text-rose-200 flex-shrink-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Lock className="w-3.5 h-3.5 text-rose-600 flex-shrink-0" />
                  <span className="truncate font-semibold">
                    {selectedThreadOpenIssues.length} active ticket
                    {selectedThreadOpenIssues.length === 1 ? "" : "s"} (
                    {selectedThreadOpenIssues.map((i) => i.id).join(", ")})
                  </span>
                </div>
                <Link
                  href="/admin/tickets"
                  className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-[10px] flex-shrink-0"
                >
                  Manage Tickets
                </Link>
              </div>
            )}

            {/* Scrollable Messages Feed (WhatsApp / Instagram Bubbles) */}
            <div className="flex-1 overflow-y-auto px-3 sm:px-5 py-4 space-y-2.5 min-h-0">
              {selectedThread.messages.map((msg, idx) => {
                const prevMsg = idx > 0 ? selectedThread.messages[idx - 1] : null;
                const currentDay = formatDayLabel(msg.createdAt);
                const prevDay = prevMsg ? formatDayLabel(prevMsg.createdAt) : "";
                const showDayDivider = currentDay && currentDay !== prevDay;

                const isInternal = Boolean(msg.internalOnly || msg.senderRole === "INTERNAL_PING");
                const isAdminMsg = msg.senderRole === "ADMIN";
                const isSelfAdmin =
                  isAdminMsg &&
                  (msg.senderId === activeAdmin.id ||
                    (activeAdminEmailLower &&
                      msg.senderEmail?.toLowerCase() === activeAdminEmailLower));

                return (
                  <React.Fragment key={msg.id}>
                    {showDayDivider && (
                      <div className="flex justify-center my-2">
                        <span className="px-3 py-1 rounded-full bg-white/90 dark:bg-slate-800/90 text-[10px] font-semibold text-slate-500 dark:text-slate-400 shadow-2xs border border-slate-200/70 dark:border-slate-700">
                          {currentDay}
                        </span>
                      </div>
                    )}

                    {isInternal ? (
                      <div className="flex justify-center my-1.5">
                        <div className="max-w-md w-full px-3.5 py-2 rounded-2xl bg-purple-100/80 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800 text-[11px] text-purple-950 dark:text-purple-200 space-y-0.5">
                          <div className="flex items-center justify-between gap-2 text-[9px] font-mono font-bold uppercase text-purple-700 dark:text-purple-300">
                            <span className="inline-flex items-center gap-1">
                              <Lock className="w-3 h-3" />
                              Internal Note (Hidden from User)
                            </span>
                            <span>{formatTimeOnly(msg.createdAt)}</span>
                          </div>
                          <p className="leading-snug">
                            <strong>{msg.senderName}</strong>
                            {msg.pingTargetAdminName && (
                              <span className="mx-1 px-1.5 py-0.5 rounded bg-purple-200 dark:bg-purple-900 font-mono text-[10px] font-bold">
                                @{msg.pingTargetAdminName}
                              </span>
                            )}
                            <span>: {msg.body}</span>
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div
                        className={`flex flex-col ${isAdminMsg ? "items-end" : "items-start"}`}
                      >
                        <div
                          className={`max-w-[85%] sm:max-w-[72%] px-3.5 py-2 shadow-xs ${
                            isAdminMsg
                              ? "bg-indigo-900 text-white rounded-2xl rounded-br-sm"
                              : "bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-2xl rounded-bl-sm border border-slate-200/80 dark:border-slate-700"
                          }`}
                        >
                          {!isSelfAdmin && (
                            <div
                              className={`text-[10px] font-bold mb-0.5 ${
                                isAdminMsg
                                  ? "text-cyan-300"
                                  : "text-cyan-700 dark:text-cyan-400"
                              }`}
                            >
                              {isAdminMsg ? `${msg.senderName} • Support` : msg.senderName}
                            </div>
                          )}
                          <p className="text-[13px] leading-relaxed whitespace-pre-wrap break-words">
                            {msg.body}
                          </p>
                          <div
                            className={`flex items-center justify-end gap-1 mt-1 text-[10px] font-mono ${
                              isAdminMsg ? "text-cyan-200/80" : "text-slate-400"
                            }`}
                          >
                            <span>{formatTimeOnly(msg.createdAt)}</span>
                            {isAdminMsg && <CheckCheck className="w-3.5 h-3.5 text-cyan-300" />}
                          </div>
                        </div>
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Pinned Bottom Composer (WhatsApp / Instagram Pill Style) */}
            <div className="relative bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex-shrink-0 pb-[env(safe-area-inset-bottom)]">
              {/* Inline @-Mention Autocomplete */}
              {showMentionPicker && !inlineTagTarget && (
                <div className="absolute bottom-full left-3 right-3 mb-2 rounded-2xl border border-purple-300 dark:border-purple-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden z-30">
                  <div className="px-3 py-1.5 bg-purple-50 dark:bg-purple-950/60 border-b border-purple-200 dark:border-purple-800 flex items-center justify-between text-[10px] font-mono font-bold text-purple-800 dark:text-purple-200 uppercase">
                    <span className="flex items-center gap-1 truncate">
                      <AtSign className="w-3 h-3 flex-shrink-0" />
                      Tag Teammate (Internal Only)
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowMentionPicker(false)}
                      className="text-purple-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {matchingMentionAdmins.length === 0 ? (
                    <div className="p-3 text-xs text-slate-500">
                      {otherSupportAdmins.length === 0
                        ? "No other Super Admins have Live Chat ON yet."
                        : `No teammate matching "@${mentionQuery}".`}
                    </div>
                  ) : (
                    <div className="max-h-44 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                      {matchingMentionAdmins.map((teammate) => (
                        <button
                          key={teammate.id}
                          type="button"
                          onClick={() => handleSelectMentionAdmin(teammate)}
                          className="w-full px-3 py-2 text-left hover:bg-purple-50 dark:hover:bg-purple-950/40 flex items-center gap-2.5 text-xs cursor-pointer"
                        >
                          <span className="w-7 h-7 rounded-full bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200 font-bold text-[10px] flex items-center justify-center flex-shrink-0">
                            {getInitials(teammate.name)}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="font-bold text-slate-900 dark:text-white truncate">
                              @{teammate.name}
                            </div>
                            <div className="text-[10px] font-mono text-slate-500 truncate">
                              {teammate.email}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Active Internal Tag Banner */}
              {inlineTagTarget && (
                <div className="px-3.5 py-2 bg-purple-50 dark:bg-purple-950/50 border-b border-purple-200 dark:border-purple-800 flex items-center justify-between gap-2 text-[11px] text-purple-900 dark:text-purple-200">
                  <span className="flex items-center gap-1.5 font-semibold truncate">
                    <Lock className="w-3.5 h-3.5 text-purple-600 flex-shrink-0" />
                    <span className="truncate">
                      Internal note for <strong>@{inlineTagTarget.name}</strong>
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setInlineTagTarget(null)}
                    className="px-2 py-0.5 rounded-md bg-purple-200/80 dark:bg-purple-900 text-purple-900 dark:text-purple-100 font-bold text-[10px] cursor-pointer flex-shrink-0"
                  >
                    Cancel
                  </button>
                </div>
              )}

              <form onSubmit={handleSendReply} className="px-2.5 sm:px-3.5 py-2.5 flex items-center gap-2">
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
                  title="Tag teammate internally"
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer flex-shrink-0 ${
                    inlineTagTarget || showMentionPicker
                      ? "bg-purple-600 text-white"
                      : "bg-slate-100 dark:bg-slate-800 text-purple-700 dark:text-purple-300 hover:bg-purple-100"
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
                      ? `Internal note for @${inlineTagTarget.name}...`
                      : "Message..."
                  }
                  className={`flex-1 min-w-0 px-4 py-2.5 rounded-full border text-base sm:text-sm text-slate-900 dark:text-white focus:outline-none ${
                    inlineTagTarget
                      ? "border-purple-400 bg-purple-50/50 dark:bg-purple-950/30"
                      : "border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-900 focus:border-cyan-500"
                  }`}
                />

                <button
                  type="submit"
                  disabled={sendingReply || (!inlineTagTarget && !replyText.trim())}
                  aria-label="Send message"
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-all disabled:opacity-40 cursor-pointer flex-shrink-0 shadow-sm ${
                    inlineTagTarget
                      ? "bg-purple-600 hover:bg-purple-700 text-white"
                      : "bg-cyan-500 hover:bg-cyan-400 text-indigo-950"
                  }`}
                >
                  {inlineTagTarget ? (
                    <AtSign className="w-4 h-4" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </button>
              </form>
            </div>
          </>
        )}
      </section>

      {/* MODAL 1: Tag Another Support Teammate */}
      {isPingModalOpen && selectedThread && (
        <ModalPortal
          isOpen={isPingModalOpen}
          onClose={() => setIsPingModalOpen(false)}
          maxWidth="max-w-md"
        >
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <AtSign className="w-5 h-5 text-purple-600" />
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  Tag Support Teammate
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
                  No other Super Admins currently have <strong>Live Chat: ON</strong>. Enable Live Chat for another Super Admin in User Management to tag them.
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
                    User Management →
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitPing} className="space-y-3.5 text-xs">
                <p className="text-slate-600 dark:text-slate-300">
                  Tag a teammate to assist with <strong>{selectedThread.userName}</strong>&apos;s chat (strictly hidden from user).
                </p>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Select Teammate *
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
                    Internal Handoff Note (Optional)
                  </label>
                  <textarea
                    rows={3}
                    value={pingNote}
                    onChange={(e) => setPingNote(e.target.value)}
                    placeholder="Add context for your teammate..."
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-base sm:text-xs text-slate-900 dark:text-white"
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
                    {sendingPing ? "Tagging..." : "Tag Teammate"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </ModalPortal>
      )}

      {/* MODAL 2: Log Ticket for Dani Abel */}
      {isIssueModalOpen && (
        <ModalPortal
          isOpen={isIssueModalOpen}
          onClose={() => setIsIssueModalOpen(false)}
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
                    Log System Issue Ticket
                  </h3>
                  <p className="text-[11px] text-rose-600 dark:text-rose-400 font-semibold">
                    Assigned to Dani Abel • Tracked in Ticket Management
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
                  Ticket Title <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={issueTitle}
                  onChange={(e) => setIssueTitle(e.target.value)}
                  placeholder="Short summary of the issue..."
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-base sm:text-xs text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Details <span className="text-rose-600">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={issueDescription}
                  onChange={(e) => setIssueDescription(e.target.value)}
                  placeholder="Describe affected page, steps to reproduce, and impact..."
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-base sm:text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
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
                      className="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] max-w-full"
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
                <div className="grid sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    value={issueSubmitterName}
                    onChange={(e) => setIssueSubmitterName(e.target.value)}
                    placeholder="User full name"
                    className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-base sm:text-xs text-slate-900 dark:text-white"
                  />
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

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Priority
                </label>
                <select
                  value={issuePriority}
                  onChange={(e) => setIssuePriority(e.target.value as SystemIssuePriority)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
                >
                  <option value="LOW">LOW</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="HIGH">HIGH</option>
                  <option value="CRITICAL">CRITICAL</option>
                </select>
              </div>

              <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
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

export default function AdminSupportChatPage() {
  return (
    <Suspense
      fallback={<div className="p-8 text-xs text-slate-500">Loading Live Support Chat...</div>}
    >
      <SupportChatConsoleContent />
    </Suspense>
  );
}
