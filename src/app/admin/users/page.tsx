"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { UserManager } from "@/lib/userManager";
import { SchoolManager, SCHOOLS_UPDATED_EVENT } from "@/lib/schoolManager";
import { SupportChatManager } from "@/lib/supportChatManager";
import {
  getDefaultSeatsForSchoolTier,
  getPackageDefinition,
  isSchoolPackageTier,
  resolveUserPackageTier,
} from "@/lib/packageEntitlements";
import { UserProfile, UserAccessStatus, UserRole, SubjectCode, RegisteredSchool, PackageTier, SchoolPackageTier } from "@/types";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { StudentPerformanceDossierModal } from "@/components/dossier/StudentPerformanceDossierModal";
import { PlatformTimeBreakdownModal } from "@/components/analytics/PlatformTimeBreakdownModal";
import { AddUsersPermissionRequestsBanner } from "@/components/ato/AddUsersPermissionRequestsBanner";
import {
  OverviewSectionMeta,
  UserActivitySummary,
  formatRelativeOnlineTime,
} from "@/lib/userActivity";
import { formatStudyDuration } from "@/lib/utils";
import { 
  Users, 
  UserPlus, 
  Search, 
  Filter, 
  ShieldCheck, 
  ShieldAlert, 
  PauseCircle, 
  PlayCircle, 
  Ban, 
  Clock, 
  Building2, 
  Phone, 
  Mail, 
  Edit3, 
  Trash2, 
  Plus, 
  CheckCircle2, 
  AlertTriangle, 
  RotateCcw, 
  ArrowRight,
  Calendar,
  ExternalLink,
  ChevronDown,
  Download,
  Flame,
  Check,
  X,
  Key,
  Sparkles,
  Eye,
  EyeOff,
  BookOpen,
  UploadCloud,
  Copy,
  MessageSquare
} from "lucide-react";

const ATO_OPTIONS = [
  "Henley Air Flight Training",
];

const HELICOPTER_OPTIONS = [
  "Robinson R22 Beta II",
  "Robinson R44 Raven II",
  "Bell 206B JetRanger",
  "Guimbal Cabri G2",
  "Airbus H125 (AS350 B3e)",
  "Schweizer S300C",
];

const ALL_PPLH_SUBJECTS: { code: SubjectCode; name: string; shortName: string }[] = [
  { code: "POF_H", name: "Principles of Flight — Helicopter", shortName: "Principles of Flight" },
  { code: "ATG_H", name: "Aircraft Technical & General — Helicopter", shortName: "Aircraft Technical" },
  { code: "FPP_H", name: "Flight Planning & Performance — Helicopter", shortName: "Flight Planning" },
  { code: "ALW_H", name: "Air Law & Operational Procedures", shortName: "Air Law" },
  { code: "MET_H", name: "Meteorology", shortName: "Meteorology" },
  { code: "HP_H", name: "Human Performance & Limitations", shortName: "Human Performance" },
  { code: "NAV_H", name: "Navigation & Flight Planning", shortName: "Navigation" },
  { code: "COM_H", name: "Radiotelephony & Communications (Coming Soon)", shortName: "Radio Comms (Coming Soon)" },
];

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [schoolFilter, setSchoolFilter] = useState<string>("ALL");

  // Status Change Modal State
  const [statusModalUser, setStatusModalUser] = useState<UserProfile | null>(null);
  const [pendingStatus, setPendingStatus] = useState<UserAccessStatus>("PAUSED");
  const [statusReason, setStatusReason] = useState("");

  // Edit / Create User Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<Partial<UserProfile> | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [formEmailError, setFormEmailError] = useState<string | null>(null);
  const [formSubjectError, setFormSubjectError] = useState<string | null>(null);
  const [showModalPassword, setShowModalPassword] = useState(false);
  const [revealedPasswordIds, setRevealedPasswordIds] = useState<Set<string>>(new Set());

  const toggleRevealPassword = (userId: string) => {
    setRevealedPasswordIds((prev) => {
      const next = new Set(prev);
      if (next.has(userId)) {
        next.delete(userId);
      } else {
        next.add(userId);
      }
      return next;
    });
  };

  const handleCopyPassword = (user: UserProfile) => {
    const pwd = user.password || user.initialPassword || "Rotorcraft2026!";
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(pwd).catch(() => {});
    }
    showToast(`Password copied for ${user.name} (${user.email})`);
  };

  const handleToggleLiveChatAccess = (user: UserProfile) => {
    if (!UserManager.canManageLiveChatPermissions(activeAdmin)) {
      alert("Access Denied: Only Super Admin users can manage Customer Support Team Live Chat permissions.");
      return;
    }
    if (user.role !== "ADMIN") return;
    const currentlyEnabled = UserManager.canAccessLiveChat(user);
    const nextValue = !currentlyEnabled;
    UserManager.updateUser(user.id, { canAccessLiveChat: nextValue }, activeAdmin);
    showToast(
      nextValue
        ? `Live Chat turned ON for ${user.name} — added to the Customer Support Team (can chat with users & create issue tickets for Dani).`
        : `Live Chat turned OFF for ${user.name} — removed from the Customer Support Team.`
    );
    loadUsers();
  };

  // Extend Pass Modal State
  const [extendModalUser, setExtendModalUser] = useState<UserProfile | null>(null);

  // Student Performance Dossier Modal State
  const [dossierStudent, setDossierStudent] = useState<UserProfile | null>(null);
  // Platform Time Breakdown Modal State (Click on Total Platform Time)
  const [timeBreakdownUser, setTimeBreakdownUser] = useState<UserProfile | null>(null);

  // Notification Toast State
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isRefreshingDirectory, setIsRefreshingDirectory] = useState(false);

  // Superadmin Activity & Study Overview Completion Tracking
  const [activityByUserId, setActivityByUserId] = useState<Record<string, UserActivitySummary>>({});
  const [sectionsBySubject, setSectionsBySubject] = useState<Record<string, OverviewSectionMeta[]>>({});

  const fetchUserActivity = async () => {
    try {
      const res = await fetch("/api/admin/user-activity", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data?.activityByUserId && typeof data.activityByUserId === "object") {
          setActivityByUserId(data.activityByUserId);
        }
        if (data?.sectionsBySubject && typeof data.sectionsBySubject === "object") {
          setSectionsBySubject(data.sectionsBySubject);
        }
      }
    } catch {
      // non-fatal
    }
  };

  const formatLastOnline = (iso: string | null | undefined, isOnlineNow?: boolean) =>
    formatRelativeOnlineTime(iso, isOnlineNow, "Never");

  // Active Admin Persona & Permission Tracking (STRICT: must be explicitly true)
  const [activeAdmin, setActiveAdmin] = useState<UserProfile>(() => UserManager.getActiveAdminUser());
  const canAdminAdd = UserManager.canUserAddUsers(activeAdmin);
  const isDaniSuperAdmin = SupportChatManager.isDaniAbel(activeAdmin);

  const passTypeToPackageTier = (passType?: string, role?: UserRole): PackageTier => {
    if (role === "ADMIN" || passType === "ADMIN") return "ADMIN";
    const upper = String(passType || "").trim().toUpperCase();
    if (upper === "ATO_ENTERPRISE") return "ATO_ENTERPRISE";
    if (upper === "ATO_PRO") return "ATO_PRO";
    if (upper === "ATO_COHORT" || upper === "ATO_BUNDLE") return "ATO_COHORT";
    if (upper === "12_MONTH" || upper === "PERPETUAL" || upper === "FULL_ACCESS") return "STUDENT_12M";
    return "STUDENT_6M";
  };

  const handleQuickChangeUserPackage = async (user: UserProfile, nextTier: PackageTier) => {
    if (!isDaniSuperAdmin) {
      showToast("Only Super Admin (Dani Abel) can change a user's package level.");
      return;
    }
    const nextPassType =
      nextTier === "STUDENT_6M"
        ? "6_MONTH"
        : nextTier === "STUDENT_12M"
        ? "12_MONTH"
        : nextTier;

    const patch: Partial<UserProfile> = {
      packageTier: nextTier,
      active_pass_type: nextPassType,
    };

    if (user.role === "ATO_MANAGER" && isSchoolPackageTier(nextTier)) {
      const defaults = getDefaultSeatsForSchoolTier(nextTier);
      patch.student_seat_limit = defaults.studentSeatLimit;
      patch.ato_seat_limit = defaults.atoSeatLimit;
    }

    UserManager.updateUser(user.id, patch, activeAdmin);

    // If upgrading an ATO Manager's package, also sync their registered school & school users
    if (user.role === "ATO_MANAGER" && isSchoolPackageTier(nextTier)) {
      const schoolName = (user.flightSchool || user.ato_name || "").trim();
      const matchedSchool = schoolName ? SchoolManager.findSchoolByName(schoolName) : undefined;
      if (matchedSchool) {
        const defaults = getDefaultSeatsForSchoolTier(nextTier);
        await SchoolManager.updateSchool(matchedSchool.id, {
          packageTier: nextTier,
          studentSeatLimit: defaults.studentSeatLimit,
          atoSeatLimit: defaults.atoSeatLimit,
        });
        const allStored = UserManager.getAllStoredUsers();
        const roster = SchoolManager.getUsersForSchool(matchedSchool, allStored).all;
        for (const member of roster) {
          if (member.id === user.id || member.isIndependentStudent) continue;
          const memberPatch: Partial<UserProfile> = {
            packageTier: nextTier,
            active_pass_type: nextTier,
          };
          if (member.role === "ATO_MANAGER") {
            memberPatch.student_seat_limit = defaults.studentSeatLimit;
            memberPatch.ato_seat_limit = defaults.atoSeatLimit;
          }
          UserManager.updateUser(member.id, memberPatch, activeAdmin);
        }
      }
    }

    loadUsers();
    showToast(
      `Updated ${user.name}'s package level to ${getPackageDefinition(nextTier).name}.`
    );
  };

  // Pending Account Extension Requests (Users with revoked/expired access requesting admin extension)
  const [extensionRequests, setExtensionRequests] = useState<UserProfile[]>([]);
  // Pending ATO Seat Increase Requests (Flight schools requesting additional student or ATO seats)
  const [seatIncreaseRequests, setSeatIncreaseRequests] = useState<UserProfile[]>([]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const loadUsers = () => {
    // Super Admins always see EVERY user in the universal directory,
    // including all users added by ATOs and other users with provisioning permission.
    setUsers(UserManager.getAllStoredUsers());
    setExtensionRequests(UserManager.getPendingAccountExtensionRequests(activeAdmin));
    setSeatIncreaseRequests(UserManager.getPendingSeatIncreaseRequests());
  };

  const handleRefreshDirectory = async () => {
    setIsRefreshingDirectory(true);
    try {
      await Promise.all([UserManager.fetchUsersFromServer(), fetchUserActivity()]);
      loadUsers();
      showToast("User directory & activity synced — showing latest Last Online and Study Overview completion.");
    } finally {
      setIsRefreshingDirectory(false);
    }
  };

  const handleApproveExtension = (targetUser: UserProfile, days?: number) => {
    const addDays = days || targetUser.extension_requested_days || 90;
    UserManager.approveAccountExtension(targetUser.id, addDays, activeAdmin);
    showToast(`Access extended by +${addDays} days for ${targetUser.name}! Account reinstated to ACTIVE.`);
    loadUsers();
  };

  const handleDeclineExtension = (targetUser: UserProfile) => {
    const reason = prompt(
      `Enter reason for declining extension request from ${targetUser.name}:`,
      "Administrative compliance review required"
    );
    if (reason === null) return;
    UserManager.rejectAccountExtension(targetUser.id, reason);
    showToast(`Extension request declined for ${targetUser.name}.`);
    loadUsers();
  };

  const [registeredSchools, setRegisteredSchools] = useState<RegisteredSchool[]>([]);

  useEffect(() => {
    loadUsers();
    setRegisteredSchools(SchoolManager.getAllSchools());
    setActiveAdmin(UserManager.getActiveAdminUser());
    UserManager.fetchUsersFromServer().then(() => {
      loadUsers();
      setActiveAdmin(UserManager.getActiveAdminUser());
    });
    fetchUserActivity();
    const activityInterval = setInterval(fetchUserActivity, 45_000);
    SchoolManager.fetchSchoolsFromServer().then((list) => {
      setRegisteredSchools(list);
    });
    const handleUpdate = () => {
      loadUsers();
      setActiveAdmin(UserManager.getActiveAdminUser());
    };
    const handleSchoolsUpdate = () => {
      setRegisteredSchools(SchoolManager.getAllSchools());
    };
    window.addEventListener("rotorcraft_users_updated", handleUpdate);
    window.addEventListener("rotorcraft_profile_updated", handleUpdate);
    window.addEventListener("rotorcraft_admin_notifications_updated", handleUpdate);
    window.addEventListener(SCHOOLS_UPDATED_EVENT, handleSchoolsUpdate);
    return () => {
      clearInterval(activityInterval);
      window.removeEventListener("rotorcraft_users_updated", handleUpdate);
      window.removeEventListener("rotorcraft_profile_updated", handleUpdate);
      window.removeEventListener("rotorcraft_admin_notifications_updated", handleUpdate);
      window.removeEventListener(SCHOOLS_UPDATED_EVENT, handleSchoolsUpdate);
    };
  }, []);

  const normalizeSchool = (s: string) => {
    return (s || "")
      .trim()
      .toLowerCase()
      .replace(/\s*\[ato\s*[\w\d-]+\]/gi, "")
      .replace(/\s+/g, " ")
      .trim();
  };

  const dynamicAtoOptions = React.useMemo(() => {
    const map = new Map<string, string>();
    registeredSchools.forEach((s) => {
      const norm = normalizeSchool(s.displayName);
      if (norm) map.set(norm, s.displayName);
    });
    ATO_OPTIONS.forEach((opt) => {
      const norm = normalizeSchool(opt);
      if (norm && !map.has(norm)) map.set(norm, opt);
    });
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
  }, [registeredSchools]);

  const schoolOptions = React.useMemo(() => {
    const map = new Map<string, { label: string; count: number; norm: string }>();

    registeredSchools.forEach((s) => {
      const norm = normalizeSchool(s.displayName);
      if (norm && !map.has(norm)) {
        map.set(norm, { label: s.displayName, count: 0, norm });
      }
    });

    users.forEach((u) => {
      const raw = (u.flightSchool || u.ato_name || "").trim();
      if (!raw) return;
      const norm = normalizeSchool(raw);
      const existing = map.get(norm);
      if (existing) {
        existing.count += 1;
        if (raw.includes("[") && !existing.label.includes("[")) {
          existing.label = raw;
        }
      } else {
        map.set(norm, { label: raw, count: 1, norm });
      }
    });

    ATO_OPTIONS.forEach((opt) => {
      const norm = normalizeSchool(opt);
      if (!map.has(norm)) {
        map.set(norm, { label: opt, count: 0, norm });
      }
    });

    return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label));
  }, [users, registeredSchools]);

  const userByIdMap = React.useMemo(() => {
    const map = new Map<string, UserProfile>();
    users.forEach((u) => {
      if (u?.id) map.set(u.id, u);
    });
    return map;
  }, [users]);

  const getCreatorLabel = (u: UserProfile): { name: string; roleLabel: string } | null => {
    const creator = u.createdBy ? userByIdMap.get(u.createdBy) : undefined;
    const creatorName = u.createdByName || creator?.name;
    const creatorRole = u.createdByRole || creator?.role;
    if (!creatorName && !u.createdBy) return null;
    const roleLabel =
      creatorRole === "ATO_MANAGER"
        ? "ATO"
        : creatorRole === "ADMIN"
        ? "Admin"
        : creatorRole || "Authorized User";
    return {
      name: creatorName || u.createdBy || "Authorized User",
      roleLabel,
    };
  };

  // Filtered Users
  const filteredUsers = users.filter((u) => {
    const query = searchQuery.toLowerCase();
    const creatorInfo = getCreatorLabel(u);
    const matchesSearch = 
      u.name.toLowerCase().includes(query) ||
      u.email.toLowerCase().includes(query) ||
      (u.splNumber && u.splNumber.toLowerCase().includes(query)) ||
      (u.flightSchool && u.flightSchool.toLowerCase().includes(query)) ||
      (u.ato_name && u.ato_name.toLowerCase().includes(query)) ||
      (creatorInfo && creatorInfo.name.toLowerCase().includes(query));

    const matchesRole = roleFilter === "ALL" || u.role === roleFilter;
    const matchesStatus = statusFilter === "ALL" || (u.status || "ACTIVE") === statusFilter;
    const matchesSchool = 
      schoolFilter === "ALL" || 
      normalizeSchool(u.flightSchool || u.ato_name || "") === schoolFilter;

    return matchesSearch && matchesRole && matchesStatus && matchesSchool;
  });

  // Metrics
  const totalCount = users.length;
  const activeCount = users.filter((u) => (u.status || "ACTIVE") === "ACTIVE").length;
  const pausedCount = users.filter((u) => u.status === "PAUSED").length;
  const suspendedCount = users.filter((u) => u.status === "SUSPENDED").length;

  // Open Status Change Modal
  const openStatusModal = (user: UserProfile, targetStatus: UserAccessStatus) => {
    setStatusModalUser(user);
    setPendingStatus(targetStatus);
    if (targetStatus === "ACTIVE") {
      setStatusReason("");
    } else if (targetStatus === "PAUSED") {
      setStatusReason(user.statusReason || "Student requested temporary study freeze / aeromedical review");
    } else {
      setStatusReason(user.statusReason || "Account subscription past due / pending SACAA flight school audit");
    }
  };

  // Submit Status Change
  const handleConfirmStatusChange = () => {
    if (!statusModalUser) return;
    UserManager.setUserStatus(statusModalUser.id, pendingStatus, statusReason);
    showToast(`Access updated: ${statusModalUser.name} set to ${pendingStatus}`);
    setStatusModalUser(null);
    loadUsers();
  };

  // Delete User
  const handleDeleteUser = (user: UserProfile) => {
    if (confirm(`Are you sure you want to permanently delete user "${user.name}"?`)) {
      UserManager.deleteUser(user.id);
      showToast(`User ${user.name} removed from directory`);
      loadUsers();
    }
  };

  // Extend Access
  const handleExtendPass = (days: number) => {
    if (!extendModalUser) return;
    UserManager.extendAccess(extendModalUser.id, days);
    showToast(`Pass extended by ${days} days for ${extendModalUser.name}`);
    setExtendModalUser(null);
    loadUsers();
  };

  const generateAdminSuggestedPassword = () => {
    const prefixes = ["Rotor", "Heli", "Flight", "Alpha", "Sierra", "Tango", "Zulu"];
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const num = Math.floor(100 + Math.random() * 900);
    const specialChars = ["!", "#", "@", "$", "*"];
    const special = specialChars[Math.floor(Math.random() * specialChars.length)];
    const pass = `${prefix}${special}${num}`;
    setEditingUser((prev) => (prev ? { ...prev, password: pass } : null));
    setShowModalPassword(true);
  };

  // Save Edit / Create User
  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setFormEmailError(null);
    setFormSubjectError(null);

    const cleanName = (editingUser.name || "").trim();
    const cleanEmail = (editingUser.email || "").trim().toLowerCase();
    const cleanPhone = (editingUser.phone || "").trim();
    const cleanSpl = (editingUser.splNumber || "").trim();

    if (!cleanName) return;
    if (!cleanEmail) {
      setFormEmailError("Email address is required.");
      return;
    }
    if (!cleanPhone && editingUser.role !== "ADMIN") {
      alert("Contact Phone is required.");
      return;
    }
    if (!cleanSpl && editingUser.role === "STUDENT") {
      alert("Student Pilot License (SPL) # is required for students.");
      return;
    }

    if (UserManager.isEmailTaken(cleanEmail, editingUser.id)) {
      setFormEmailError("A user with this email address already exists. Emails must be strictly unique.");
      return;
    }

    const assigned = editingUser.assignedSubjects || [];
    if (editingUser.role === "STUDENT" && assigned.length === 0) {
      setFormSubjectError("Please select at least one syllabus subject for this student.");
      return;
    }

    const finalSpl = editingUser.role === "ADMIN" 
      ? "N/A (Staff / Admin)" 
      : (cleanSpl || (editingUser.role === "STUDENT" ? "SACAA-SPL-PENDING" : "N/A (Staff)"));
    const defaultSchool = editingUser.role === "ADMIN" ? "Rotorcraft Academy Operations HQ" : ATO_OPTIONS[0];

    if (isCreatingNew) {
      if (!canAdminAdd) {
        alert("Access Denied: Your administrator account has 'Cant add users' permission and cannot create other admins, students, or ATOs.");
        return;
      }
      const password = (editingUser.password || "").trim();
      if (!password || password.length < 6) {
        alert("User Password is required and must be at least 6 characters.");
        return;
      }

      try {
        UserManager.createUser({
          name: cleanName,
          email: cleanEmail,
          password: password,
          initialPassword: password,
          role: editingUser.role || "STUDENT",
          canAddUsers: editingUser.role === "STUDENT" ? false : (editingUser.canAddUsers !== undefined ? editingUser.canAddUsers : true),
          canAccessLiveChat: editingUser.role === "ADMIN" ? Boolean(editingUser.canAccessLiveChat) : false,
          canUseLiveSupportChat: editingUser.role === "ADMIN" ? false : true,
          isSuperAto: editingUser.role === "ADMIN" ? true : editingUser.isSuperAto,
          status: editingUser.status || "ACTIVE",
          phone: cleanPhone,
          splNumber: finalSpl,
          flightSchool: editingUser.flightSchool || defaultSchool,
          ato_name: editingUser.flightSchool || defaultSchool,
          primaryHelicopter: editingUser.role === "ADMIN" ? undefined : (editingUser.primaryHelicopter || HELICOPTER_OPTIONS[0]),
          targetExamDate: editingUser.targetExamDate || "2027-01-15",
          access_expires_at: "2099-12-31T23:59:59Z",
          access_until_revoked: true,
          active_pass_type: editingUser.role === "ADMIN" ? "ADMIN" : (editingUser.active_pass_type || "FULL_ACCESS"),
          student_flight_hours: editingUser.student_flight_hours || 0,
          readiness_status: "NOT_READY",
          bio: editingUser.bio || "",
          student_seat_limit: editingUser.role === "ATO_MANAGER" ? (editingUser.student_seat_limit || 10) : undefined,
          ato_seat_limit: editingUser.role === "ATO_MANAGER" ? (editingUser.ato_seat_limit || 20) : undefined,
          assignedSubjects: editingUser.role === "ADMIN" ? undefined : (assigned.length > 0 ? assigned : ALL_PPLH_SUBJECTS.map((s) => s.code)),
        }, activeAdmin);
        showToast(`User ${cleanName} provisioned successfully with role ${editingUser.role}`);
      } catch (err: any) {
        setFormEmailError(err.message || "Failed to create user.");
        return;
      }
    } else if (editingUser.id) {
      const updatedPassword = (editingUser.password || "").trim();
      if (updatedPassword && updatedPassword.length < 6) {
        alert("User Password must be at least 6 characters.");
        return;
      }
      try {
        const resolvedAdminLiveChat =
          editingUser.role === "ADMIN"
            ? editingUser.canAccessLiveChat !== undefined
              ? Boolean(editingUser.canAccessLiveChat)
              : UserManager.canAccessLiveChat(editingUser as UserProfile)
            : false;
        const resolvedPackageTier = passTypeToPackageTier(editingUser.active_pass_type, editingUser.role);
        UserManager.updateUser(editingUser.id, {
          ...editingUser,
          name: cleanName,
          email: cleanEmail,
          packageTier: resolvedPackageTier,
          ...(updatedPassword ? { password: updatedPassword, initialPassword: updatedPassword } : {}),
          canAddUsers: editingUser.role === "STUDENT" ? false : editingUser.canAddUsers,
          canAccessLiveChat: resolvedAdminLiveChat,
          canUseLiveSupportChat: editingUser.role === "ADMIN" ? false : true,
          phone: cleanPhone,
          splNumber: finalSpl,
          primaryHelicopter: editingUser.role === "ADMIN" ? undefined : editingUser.primaryHelicopter,
          student_seat_limit: editingUser.role === "ATO_MANAGER" ? (editingUser.student_seat_limit || 10) : undefined,
          ato_seat_limit: editingUser.role === "ATO_MANAGER" ? (editingUser.ato_seat_limit || 20) : undefined,
          assignedSubjects: editingUser.role === "ADMIN" ? undefined : (assigned.length > 0 ? assigned : ALL_PPLH_SUBJECTS.map((s) => s.code)),
        }, activeAdmin);
        showToast(`User ${cleanName} profile updated`);
      } catch (err: any) {
        setFormEmailError(err.message || "Failed to update user.");
        return;
      }
    }

    setIsEditModalOpen(false);
    setEditingUser(null);
    loadUsers();
  };

  // Export CSV (Filtered Users only)
  const handleExportCSV = () => {
    const headers = ["ID", "Name", "Email", "Role", "Can Add Users", "Status", "Flight School", "SPL Number", "Pass Type", "Expires At"];
    const rows = filteredUsers.map((u) => [
      u.id,
      `"${u.name}"`,
      u.email,
      u.role,
      u.canAddUsers !== false ? "YES" : "NO",
      u.status || "ACTIVE",
      `"${u.flightSchool || u.ato_name || ""}"`,
      u.splNumber || "",
      u.active_pass_type,
      u.access_expires_at,
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `rotorcraft_users_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!canAdminAdd) {
      alert("Access Denied: Your administrator account has 'Cant add users' permission and cannot upload or create users.");
      e.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        if (!text) return;

        const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 0);
        if (lines.length <= 1) {
          alert("CSV is empty or only contains headers.");
          return;
        }

        const headerIndex = lines[0].toLowerCase().includes("email") ? 1 : 0;
        let createdCount = 0;
        let errorCount = 0;

        for (let i = headerIndex; i < lines.length; i++) {
          const row = lines[i].split(",").map((item) => item.replace(/^["']|["']$/g, "").trim());
          if (row.length < 2) continue;

          // Expected: Name, Email, Role, Password, FlightSchool, Phone, SPL
          const userName = row[0];
          const userEmail = row[1];
          const rawRole = (row[2] || "STUDENT").toUpperCase();
          const userRole: UserRole = (rawRole === "ADMIN" || rawRole === "ATO_MANAGER" || rawRole === "STUDENT") ? rawRole : "STUDENT";
          const userPassword = row[3] || "Rotorcraft2026!";
          const userSchool = row[4] || ATO_OPTIONS[0];
          const userPhone = row[5] || "+27 82 000 0000";
          const userSpl = row[6] || "SACAA-SPL-PENDING";

          if (!userEmail || !userName || !userEmail.includes("@")) {
            errorCount++;
            continue;
          }

          if (UserManager.isEmailTaken(userEmail)) {
            errorCount++;
            continue;
          }

          UserManager.createUser({
            name: userName,
            email: userEmail,
            role: userRole,
            canAddUsers: userRole === "STUDENT" ? false : true,
            status: "ACTIVE",
            password: userPassword,
            initialPassword: userPassword,
            flightSchool: userSchool,
            ato_name: userSchool,
            phone: userPhone,
            splNumber: userSpl,
            primaryHelicopter: HELICOPTER_OPTIONS[0],
            access_expires_at: "2099-12-31T23:59:59Z",
            access_until_revoked: true,
            active_pass_type: userRole === "ADMIN" ? "ADMIN" : userRole === "ATO_MANAGER" ? "ATO_BUNDLE" : "FULL_ACCESS",
            student_flight_hours: 0,
            readiness_status: "NOT_READY",
            assignedSubjects: ALL_PPLH_SUBJECTS.map((s) => s.code),
          }, activeAdmin);

          createdCount++;
        }

        loadUsers();
        showToast(`CSV Upload Processed: ${createdCount} users provisioned (all stats set to 0, access to all subjects granted).`);
      } catch (err: any) {
        alert("Failed to process CSV file: " + (err.message || "Unknown error"));
      } finally {
        e.target.value = "";
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-8 animate-fadeIn pb-12">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 p-4 rounded-xl bg-indigo-950 text-cyan-400 border border-cyan-500 shadow-glow flex items-center gap-3 animate-fadeIn">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
          <span className="text-xs font-bold font-mono">{toastMessage}</span>
        </div>
      )}

      {/* Top Banner */}
      <div className="bg-canvas-pure dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-6 sm:p-8 shadow-card flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-300">
              OPERATIONS ACCESS CONTROL
            </span>
            <span className="text-xs text-slate-500 font-semibold">•</span>
            <span className="text-xs text-slate-500 font-semibold">User Lifecycle & License Entitlements</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            User Directory & Access Governance
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleRefreshDirectory}
            disabled={isRefreshingDirectory}
            title="Sync universal directory to pull all users added by ATOs and authorized staff"
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-cyan-400 text-slate-700 dark:text-slate-200 font-bold text-xs transition-all cursor-pointer disabled:opacity-60"
          >
            <RotateCcw className={`w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 ${isRefreshingDirectory ? "animate-spin" : ""}`} />
            <span>{isRefreshingDirectory ? "Syncing..." : "Sync Directory"}</span>
          </button>

          {canAdminAdd && (
            <>
              <button
                onClick={() => {
                  setIsCreatingNew(true);
                  setEditingUser({
                    name: "",
                    email: "",
                    password: "",
                    phone: "",
                    splNumber: "N/A (Staff / Admin)",
                    role: "ADMIN",
                    status: "ACTIVE",
                    active_pass_type: "ADMIN",
                    flightSchool: "Rotorcraft Academy Operations HQ",
                    ato_name: "Rotorcraft Academy Operations HQ",
                    canAddUsers: true,
                    isSuperAto: true,
                    access_until_revoked: true,
                  });
                  setFormEmailError(null);
                  setFormSubjectError(null);
                  setShowModalPassword(false);
                  setIsEditModalOpen(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs transition-all shadow-sm cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 text-emerald-100" />
                <span>Add Super Admin</span>
              </button>

              <button
                onClick={() => {
                  setIsCreatingNew(true);
                  setEditingUser({
                    name: "",
                    email: "",
                    password: "",
                    phone: "",
                    splNumber: "",
                    role: "STUDENT",
                    status: "ACTIVE",
                    active_pass_type: "6_MONTH",
                    flightSchool: ATO_OPTIONS[0],
                    primaryHelicopter: HELICOPTER_OPTIONS[0],
                    canAddUsers: false,
                    assignedSubjects: ALL_PPLH_SUBJECTS.map((s) => s.code),
                  });
                  setFormEmailError(null);
                  setFormSubjectError(null);
                  setShowModalPassword(false);
                  setIsEditModalOpen(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-black text-xs transition-all shadow-glow cursor-pointer"
              >
                <UserPlus className="w-4 h-4 text-indigo-950" />
                <span>Create New User</span>
              </button>
            </>
          )}

          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-bold text-xs transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>

          {canAdminAdd && (
            <label className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-bold text-xs transition-colors cursor-pointer">
              <UploadCloud className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
              <span>Upload CSV</span>
              <input
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={handleCsvUpload}
              />
            </label>
          )}
        </div>
      </div>

      {/* Pending Add-Users Access Requests from ATO / Staff */}
      <AddUsersPermissionRequestsBanner actor={activeAdmin} onResolved={loadUsers} />

      {/* Active Admin Persona & Access Level Indicator */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-canvas-border dark:border-slate-800 shadow-sm">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm ${
            canAdminAdd
              ? "bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800"
              : "bg-red-100 dark:bg-red-950/80 text-red-800 dark:text-red-300 border border-red-300 dark:border-red-800"
          }`}>
            {activeAdmin.avatarInitials || "AD"}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-sm text-slate-900 dark:text-white">{activeAdmin.name}</span>
              <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                canAdminAdd
                  ? "bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800"
                  : "bg-rose-100 dark:bg-rose-950/80 text-rose-800 dark:text-rose-300 border-rose-300 dark:border-rose-800"
              }`}>
                {canAdminAdd ? "Can add users (Authorized)" : "Cant add users (Restricted)"}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
              {canAdminAdd 
                ? "Authorized: Can provision and invite any users (Admins, ATOs, and Students)" 
                : "Restricted: Cannot add users (cannot create other admins, students, or ATOs)"}
            </p>
          </div>
        </div>

      </div>

      {/* Warning banner when admin has Cant add users */}
      {!canAdminAdd && (
        <div className="p-4 rounded-xl bg-red-500/10 dark:bg-red-950/40 border border-red-500/40 flex items-center justify-between gap-3 text-xs text-red-900 dark:text-red-200 animate-fadeIn">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0" />
            <div>
              <span className="font-bold">Admin Provisioning Restricted: </span>
              <span>Your administrator account ({activeAdmin.name}) has the <strong>&quot;Cant add users&quot;</strong> permission level. You cannot create or provision other admins, students, or ATOs.</span>
            </div>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-300 font-bold flex-shrink-0">
            PROVISIONING LOCKED
          </span>
        </div>
      )}

      {/* Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-canvas-pure dark:bg-slate-900 p-5 rounded-xl border border-canvas-border dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs mb-2">
            <span>Total Registered Users</span>
            <Users className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
          </div>
          <div className="font-mono text-3xl font-black text-slate-900 dark:text-white">{totalCount}</div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">Students, ATOS & Admins</div>
        </div>

        <div className="bg-canvas-pure dark:bg-slate-900 p-5 rounded-xl border border-canvas-border dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs mb-2">
            <span>Active Licenses</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="font-mono text-3xl font-black text-emerald-600 dark:text-emerald-400">{activeCount}</div>
          <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold mt-1">Full exam & tutor access</div>
        </div>

        <div className="bg-canvas-pure dark:bg-slate-900 p-5 rounded-xl border border-canvas-border dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs mb-2">
            <span>Paused Accounts</span>
            <PauseCircle className="w-4 h-4 text-amber-500 dark:text-amber-400" />
          </div>
          <div className="font-mono text-3xl font-black text-amber-600 dark:text-amber-400">{pausedCount}</div>
          <div className="text-[11px] text-amber-700 dark:text-amber-400 font-semibold mt-1">Study validity temporarily frozen</div>
        </div>

        <div className="bg-canvas-pure dark:bg-slate-900 p-5 rounded-xl border border-canvas-border dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs mb-2">
            <span>Suspended Credentials</span>
            <Ban className="w-4 h-4 text-red-600 dark:text-red-400" />
          </div>
          <div className="font-mono text-3xl font-black text-red-600 dark:text-red-400">{suspendedCount}</div>
          <div className="text-[11px] text-red-700 dark:text-red-400 font-semibold mt-1">Access revoked / compliance hold</div>
        </div>
      </div>

      {/* Account Extension & Reinstatement Requests (Pending Admin Approval) */}
      {extensionRequests.length > 0 && (
        <div className="bg-canvas-pure dark:bg-slate-900 rounded-2xl border-2 border-amber-400 dark:border-amber-600 p-5 sm:p-6 shadow-sm space-y-4 animate-fadeIn">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
                <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">
                    Account Extension &amp; Reinstatement Requests ({extensionRequests.length})
                  </h3>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
                    AWAITING ADMIN APPROVAL
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  The following students or flight schools have revoked or expired access and submitted an administrator account extension request.
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-3">
            {extensionRequests.map((req) => (
              <div
                key={req.id}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-amber-50/30 dark:bg-slate-950/60 flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-900 text-amber-300 font-bold text-xs flex items-center justify-center border border-indigo-700 flex-shrink-0">
                    {req.avatarInitials || (req.role === "ATO_MANAGER" ? "AT" : "ST")}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-xs text-slate-900 dark:text-white">{req.name}</span>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                        {req.role === "ATO_MANAGER" ? "ATO FLIGHT SCHOOL" : "STUDENT"}
                      </span>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-red-100 dark:bg-red-950 text-red-800 dark:text-red-300 border border-red-300 dark:border-red-700">
                        {req.status === "REVOKED" ? "ACCESS REVOKED" : req.status === "SUSPENDED" ? "SUSPENDED" : "PASS EXPIRED"}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                      {req.email} • {req.flightSchool || req.ato_name || "Independent"} • Requested: <strong>+{req.extension_requested_days || 90} Days</strong>
                    </div>
                    {req.extension_requested_reason && (
                      <div className="text-[11px] text-slate-700 dark:text-slate-300 italic mt-1 bg-white/70 dark:bg-slate-900/70 px-2 py-1 rounded border border-slate-200 dark:border-slate-800">
                        &quot;{req.extension_requested_reason}&quot;
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => handleDeclineExtension(req)}
                    className="px-3 py-1.5 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                    title="Decline extension request"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Decline</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleApproveExtension(req, req.extension_requested_days || 90)}
                    className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                    title="Approve extension and restore full ACTIVE access"
                  >
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                    <span>Approve &amp; Extend (+{req.extension_requested_days || 90}d)</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ATO Flight School Seat Increase Requests (Pending Superadmin Approval) */}
      {seatIncreaseRequests.length > 0 && (
        <div className="bg-canvas-pure dark:bg-slate-900 rounded-2xl border-2 border-cyan-400 dark:border-cyan-600 p-5 sm:p-6 shadow-sm space-y-4 animate-fadeIn">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-cyan-100 dark:bg-cyan-950/80 text-cyan-800 dark:text-cyan-300 border border-cyan-300 dark:border-cyan-700">
                <Users className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">
                    ATO Flight School Seat Increase Requests ({seatIncreaseRequests.length})
                  </h3>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-cyan-100 dark:bg-cyan-900/60 text-cyan-800 dark:text-cyan-300 border border-cyan-300 dark:border-cyan-700">
                    SUPERADMIN GOVERNANCE
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  The following flight schools have submitted requests to increase their dedicated student seats or ATO staff quotas.
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-3">
            {seatIncreaseRequests.map((req) => (
              <div
                key={req.id}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-cyan-50/20 dark:bg-slate-950/60 flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-900 text-cyan-300 font-bold text-xs flex items-center justify-center border border-indigo-700 flex-shrink-0">
                    {req.avatarInitials || "AT"}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-xs text-slate-900 dark:text-white">{req.flightSchool || req.ato_name || req.name}</span>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                        {req.ato_id || "ATO"}
                      </span>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300 border border-cyan-300 dark:border-cyan-700">
                        Requested: +{req.seat_increase_student_seats || 0} Student Seats • +{req.seat_increase_ato_seats || 0} ATO Staff Seats
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                      CFI / Manager: <strong>{req.name}</strong> ({req.email}) • Current Allocation:{" "}
                      <span className="font-mono font-bold text-cyan-600">{req.student_seat_limit || 10} Students / {req.ato_seat_limit || 20} ATOs</span>
                    </div>
                    {req.seat_increase_reason && (
                      <div className="text-[11px] text-slate-700 dark:text-slate-300 italic mt-1 bg-white/70 dark:bg-slate-900/70 px-2 py-1 rounded border border-slate-200 dark:border-slate-800">
                        &quot;{req.seat_increase_reason}&quot;
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const reason = prompt("Enter reason for declining seat increase:", "Seat increase deferred pending annual flight school contract renewal.");
                      if (reason !== null) {
                        UserManager.rejectSeatIncrease(req.id, reason);
                        loadUsers();
                      }
                    }}
                    className="px-3 py-1.5 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                    title="Decline seat increase request"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Decline</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      UserManager.approveSeatIncrease(req.id, req.seat_increase_student_seats, req.seat_increase_ato_seats, activeAdmin);
                      loadUsers();
                      showToast(`Seat quota increase approved for ${req.flightSchool || req.name} (+${req.seat_increase_student_seats || 0} Student, +${req.seat_increase_ato_seats || 0} ATO Seats)!`);
                    }}
                    className="px-4 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-black text-xs flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                    title="Approve seat quota increase and allocate seats to flight school"
                  >
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                    <span>Approve &amp; Allocate Seats</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="bg-canvas-pure dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-4 shadow-card space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search candidate name, email, SPL license, or ATO flight school..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 text-xs focus:outline-none focus:ring-2 focus:ring-cyan-500 transition-all"
            />
          </div>

          {/* Filter Dropdowns */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Role Filter */}
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              aria-label="Filter by User Role"
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500 cursor-pointer"
            >
              <option value="ALL">All Roles ({totalCount})</option>
              <option value="STUDENT">Students</option>
              <option value="ATO_MANAGER">ATO Managers</option>
              <option value="ADMIN">Admins</option>
            </select>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by Access Status"
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500 cursor-pointer"
            >
              <option value="ALL">All Statuses ({totalCount})</option>
              <option value="ACTIVE">Active ({activeCount})</option>
              <option value="PAUSED">Paused ({pausedCount})</option>
              <option value="SUSPENDED">Suspended ({suspendedCount})</option>
            </select>

            {/* Flight School / ATO Filter */}
            <select
              value={schoolFilter}
              onChange={(e) => setSchoolFilter(e.target.value)}
              aria-label="Filter by Flight School"
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500 cursor-pointer max-w-[260px] truncate"
            >
              <option value="ALL">All Flight Schools ({totalCount})</option>
              {schoolOptions.map((opt) => (
                <option key={opt.norm} value={opt.norm}>
                  {opt.label} ({opt.count})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Active Filters Pill Bar (if any filter is active) */}
        {(schoolFilter !== "ALL" || roleFilter !== "ALL" || statusFilter !== "ALL" || searchQuery) && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Active Filters:
            </span>
            {schoolFilter !== "ALL" && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-200 dark:border-cyan-800 text-cyan-800 dark:text-cyan-300 font-medium text-[11px]">
                <Building2 className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />
                <span>School: {schoolOptions.find((s) => s.norm === schoolFilter)?.label || schoolFilter}</span>
                <button
                  type="button"
                  onClick={() => setSchoolFilter("ALL")}
                  className="hover:text-cyan-950 dark:hover:text-white cursor-pointer ml-0.5"
                  title="Remove flight school filter"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {roleFilter !== "ALL" && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-800 dark:text-indigo-300 font-medium text-[11px]">
                <span>Role: {roleFilter}</span>
                <button
                  type="button"
                  onClick={() => setRoleFilter("ALL")}
                  className="hover:text-indigo-950 dark:hover:text-white cursor-pointer ml-0.5"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {statusFilter !== "ALL" && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium text-[11px]">
                <span>Status: {statusFilter}</span>
                <button
                  type="button"
                  onClick={() => setStatusFilter("ALL")}
                  className="hover:text-slate-950 dark:hover:text-white cursor-pointer ml-0.5"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {searchQuery && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium text-[11px]">
                <span>Search: &quot;{searchQuery}&quot;</span>
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="hover:text-slate-950 dark:hover:text-white cursor-pointer ml-0.5"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                setSchoolFilter("ALL");
                setRoleFilter("ALL");
                setStatusFilter("ALL");
                setSearchQuery("");
              }}
              className="text-[11px] font-bold text-cyan-600 dark:text-cyan-400 hover:underline cursor-pointer ml-1"
            >
              Reset All
            </button>
            <span className="text-[11px] text-slate-400 ml-auto font-mono">
              Showing {filteredUsers.length} of {totalCount} users
            </span>
          </div>
        )}
      </div>

      {/* Users Table */}
      <div className="bg-canvas-pure dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-canvas-border bg-slate-50/60 dark:bg-slate-850 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-3.5 px-5">User & Credentials</th>
                <th className="py-3.5 px-4">Flight School / ATO</th>
                <th className="py-3.5 px-4">Pass & Expiry</th>
                <th className="py-3.5 px-4">Activity &amp; Overviews</th>
                <th className="py-3.5 px-4">Access Status</th>
                <th className="py-3.5 px-5 text-right">Access Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-canvas-border text-xs">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-14 text-center text-slate-400 text-xs">
                    <Users className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                    <p className="font-semibold text-slate-700 dark:text-slate-300 text-sm">
                      {roleFilter === "STUDENT"
                        ? "No students enrolled yet."
                        : roleFilter === "ATO_MANAGER"
                        ? "No ATO flight schools registered yet."
                        : roleFilter === "ADMIN"
                        ? "No administrators found matching criteria."
                        : "No users found matching current filters."}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1 max-w-sm mx-auto">
                      {roleFilter === "STUDENT"
                        ? "Click '+ Add New User' or 'Batch Ingest Students' above to enroll flight school candidates."
                        : roleFilter === "ATO_MANAGER"
                        ? "Click '+ Add New User' above to provision an ATO flight academy manager."
                        : "Use the action buttons above to provision users into the system directory."}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => {
                  const status = user.status || "ACTIVE";
                  const isSuspended = status === "SUSPENDED" || status === "REVOKED";
                  const isPaused = status === "PAUSED";
                  const isActive = status === "ACTIVE";

                  // Days remaining
                  const daysRemaining = Math.max(0, Math.ceil((new Date(user.access_expires_at).getTime() - Date.now()) / 86400000));

                  return (
                    <tr
                      key={user.id}
                      className={`hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors ${
                        isSuspended ? "bg-red-500/5 dark:bg-red-950/20" : isPaused ? "bg-amber-500/5 dark:bg-amber-950/20" : ""
                      }`}
                    >
                      {/* User & Credentials */}
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-mono font-bold text-xs border shadow-inner flex-shrink-0 ${
                            isSuspended
                              ? "bg-red-100 dark:bg-red-950/60 border-red-300 text-red-700"
                              : isPaused
                              ? "bg-amber-100 dark:bg-amber-950/60 border-amber-300 text-amber-700"
                              : "bg-indigo-900 border-indigo-950 text-cyan-400"
                          }`}>
                            {user.avatarInitials || "XX"}
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setDossierStudent(user)}
                                className="font-bold text-slate-900 dark:text-white hover:text-cyan-600 dark:hover:text-cyan-400 flex items-center gap-1.5 cursor-pointer text-left group"
                                title="Click to view full 8-subject readiness & test attempt records"
                              >
                                <span className="group-hover:underline">{user.name}</span>
                                <ExternalLink className="w-3 h-3 text-slate-400 group-hover:text-cyan-500 opacity-60" />
                              </button>
                              {user.role === "ADMIN" && (
                                <span className="font-mono text-[9px] font-bold px-1.5 py-0.2 rounded bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                                  ADMIN
                                </span>
                              )}
                              {user.role === "ATO_MANAGER" && (
                                <span className="font-mono text-[9px] font-bold px-1.5 py-0.2 rounded bg-cyan-100 dark:bg-cyan-950/60 text-cyan-800 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800">
                                  CFI / ATO
                                </span>
                              )}
                              {user.role === "STUDENT" && (
                                <span className="font-mono text-[9px] font-bold px-1.5 py-0.2 rounded bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                                  PPL(H) STUDENT
                                </span>
                              )}
                              {user.role !== "STUDENT" && (
                                <span className={`font-mono text-[9px] font-bold px-1.5 py-0.2 rounded border ${
                                  user.canAddUsers !== false
                                    ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800"
                                    : "bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border-rose-300 dark:border-rose-800"
                                }`}>
                                  {user.canAddUsers !== false ? "Can add users" : "Cant add users"}
                                </span>
                              )}
                              {user.role === "ADMIN" && (
                                <button
                                  type="button"
                                  onClick={() => handleToggleLiveChatAccess(user)}
                                  title="Super Admin only: when ON, this Super Admin is part of the Customer Support Team who can chat with users regarding issues and create issue tickets for Dani"
                                  className={`inline-flex items-center gap-1 font-mono text-[9px] font-bold px-1.5 py-0.2 rounded border transition-colors cursor-pointer ${
                                    UserManager.canAccessLiveChat(user)
                                      ? "bg-cyan-100 dark:bg-cyan-950/70 text-cyan-800 dark:text-cyan-300 border-cyan-300 dark:border-cyan-700 hover:bg-cyan-200"
                                      : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-300 dark:border-slate-700 hover:bg-slate-200"
                                  }`}
                                >
                                  <MessageSquare className="w-2.5 h-2.5" />
                                  <span>{UserManager.canAccessLiveChat(user) ? "Live Chat: ON" : "Live Chat: OFF"}</span>
                                </button>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5 flex flex-wrap items-center gap-2">
                              <span>{user.email}</span>
                              {user.splNumber && (
                                <>
                                  <span>•</span>
                                  <span className="text-cyan-700 dark:text-cyan-400 font-semibold">{user.splNumber}</span>
                                </>
                              )}
                              {(() => {
                                const creatorInfo = getCreatorLabel(user);
                                if (!creatorInfo) return null;
                                return (
                                  <>
                                    <span>•</span>
                                    <span
                                      className="font-sans text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                                      title={`Provisioned by ${creatorInfo.name} (${creatorInfo.roleLabel})`}
                                    >
                                      Added by {creatorInfo.name} ({creatorInfo.roleLabel})
                                    </span>
                                  </>
                                );
                              })()}
                            </div>
                            {activeAdmin?.role === "ADMIN" && (
                              <div className="mt-1.5 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-[11px] font-mono text-slate-700 dark:text-slate-300">
                                <Key className="w-3 h-3 text-cyan-600 dark:text-cyan-400 flex-shrink-0" />
                                <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-sans font-semibold">
                                  Pass:
                                </span>
                                <span className="font-bold select-all">
                                  {revealedPasswordIds.has(user.id)
                                    ? user.password || user.initialPassword || "Rotorcraft2026!"
                                    : "••••••••"}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => toggleRevealPassword(user.id)}
                                  className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                                  title={revealedPasswordIds.has(user.id) ? "Hide password" : "Reveal password"}
                                >
                                  {revealedPasswordIds.has(user.id) ? (
                                    <EyeOff className="w-3 h-3" />
                                  ) : (
                                    <Eye className="w-3 h-3" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleCopyPassword(user)}
                                  className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 hover:text-cyan-600 dark:hover:text-cyan-400 cursor-pointer"
                                  title="Copy user password to assist login"
                                >
                                  <Copy className="w-3 h-3" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Flight School / ATO */}
                      <td className="py-4 px-4">
                        <div className="font-medium text-slate-800 dark:text-slate-200 truncate max-w-[200px]" title={user.flightSchool || user.ato_name}>
                          {user.flightSchool || user.ato_name || "Unassigned"}
                        </div>
                        {user.primaryHelicopter && (
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                            🚁 {user.primaryHelicopter}
                          </div>
                        )}
                        {user.role === "ATO_MANAGER" && (
                          <div className="text-[10px] text-cyan-700 dark:text-cyan-400 font-mono font-bold mt-1">
                            Seats: {user.student_seat_limit || 10} Students • {user.ato_seat_limit || 20} ATOs
                          </div>
                        )}
                        {user.seat_increase_status === "PENDING" && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 text-[9px] font-bold mt-1">
                            Seat Increase Requested (+{user.seat_increase_student_seats || 0} Stu / +{user.seat_increase_ato_seats || 0} ATO)
                          </span>
                        )}
                      </td>

                      {/* Pass & Validity */}
                      <td className="py-4 px-4 font-mono">
                        {(() => {
                          const matchedSchool =
                            user.flightSchool || user.ato_name
                              ? SchoolManager.findSchoolByName(user.flightSchool || user.ato_name || "")
                              : undefined;
                          const resolvedTier = resolveUserPackageTier(user, matchedSchool);
                          const def = getPackageDefinition(resolvedTier);

                          if (isDaniSuperAdmin && user.role !== "ADMIN") {
                            return (
                              <div className="space-y-1">
                                <select
                                  aria-label={`Change package level for ${user.name}`}
                                  title="Super Admin (Dani Abel): Upgrade or change this user's package level"
                                  value={resolvedTier}
                                  onChange={(e) =>
                                    handleQuickChangeUserPackage(user, e.target.value as PackageTier)
                                  }
                                  className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-[11px] font-bold cursor-pointer focus:outline-none focus:ring-2 focus:ring-cyan-500 max-w-[175px]"
                                >
                                  {user.role === "STUDENT" ? (
                                    <>
                                      <option value="STUDENT_6M">6-Month Student Pass</option>
                                      <option value="STUDENT_12M">12-Month Extended Pass</option>
                                      <option value="ATO_COHORT">School: Cohort Pass</option>
                                      <option value="ATO_PRO">School: Flight School Pro</option>
                                      <option value="ATO_ENTERPRISE">School: Enterprise</option>
                                    </>
                                  ) : (
                                    <>
                                      <option value="ATO_COHORT">Cohort Pass (10 Seats)</option>
                                      <option value="ATO_PRO">Flight School Pro (25 Seats)</option>
                                      <option value="ATO_ENTERPRISE">Academy Enterprise (50+)</option>
                                    </>
                                  )}
                                </select>
                                <div className="text-[10px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-bold">
                                  <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                                  <span>Active Until Revoked</span>
                                </div>
                              </div>
                            );
                          }

                          return (
                            <>
                              <div className="font-bold text-slate-800 dark:text-slate-200 text-xs">
                                {def.shortLabel}
                              </div>
                              <div className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-0.5 flex items-center gap-1 font-bold">
                                <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                                <span>Active Until Revoked</span>
                              </div>
                            </>
                          );
                        })()}
                      </td>

                      {/* Activity (Last Online) & Study Overviews Completion */}
                      <td className="py-4 px-4">
                        {(() => {
                          const act = activityByUserId[user.id];
                          const lastOnlineLabel = formatLastOnline(act?.lastOnlineAt, act?.isOnlineNow);
                          const ov = act?.overviewProgress;
                          return (
                            <div className="space-y-1.5 min-w-[155px]">
                              <div
                                className="flex items-center gap-1.5 text-[11px]"
                                title={
                                  act?.lastOnlineAt
                                    ? `Last online: ${new Date(act.lastOnlineAt).toLocaleString()}${act.lastDeviceLabel ? ` • ${act.lastDeviceLabel}` : ""}`
                                    : "No recorded sign-in yet"
                                }
                              >
                                <span
                                  className={`w-2 h-2 rounded-full flex-shrink-0 ${
                                    act?.isOnlineNow
                                      ? "bg-emerald-500 animate-pulse"
                                      : act?.lastOnlineAt
                                      ? "bg-cyan-500/70"
                                      : "bg-slate-300 dark:bg-slate-600"
                                  }`}
                                />
                                <span
                                  className={`font-mono font-bold ${
                                    act?.isOnlineNow
                                      ? "text-emerald-600 dark:text-emerald-400"
                                      : act?.lastOnlineAt
                                      ? "text-slate-700 dark:text-slate-200"
                                      : "text-slate-400 dark:text-slate-500"
                                  }`}
                                >
                                  {lastOnlineLabel}
                                </span>
                              </div>

                              <button
                                type="button"
                                onClick={() => setTimeBreakdownUser(user)}
                                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-100 hover:bg-cyan-50 dark:bg-slate-800/80 dark:hover:bg-cyan-950/60 border border-slate-200 hover:border-cyan-300 dark:border-slate-700 dark:hover:border-cyan-700 text-[10px] font-mono font-bold text-slate-700 hover:text-cyan-700 dark:text-slate-200 dark:hover:text-cyan-300 transition-colors cursor-pointer"
                                title="Click to inspect detailed platform time breakdown (Overview, Practice, Mock, RAG)"
                              >
                                <Clock className="w-3 h-3 text-cyan-600 dark:text-cyan-400 flex-shrink-0" />
                                <span>{formatStudyDuration(act?.timeBreakdown?.totalSeconds || 0)}</span>
                              </button>

                              {user.role === "STUDENT" && ov ? (
                                <button
                                  type="button"
                                  onClick={() => setDossierStudent(user)}
                                  className="w-full text-left group cursor-pointer"
                                  title="Click to inspect per-subject Study Overview completion in Student Dossier"
                                >
                                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                                    <span className="flex items-center gap-1 font-bold text-slate-600 dark:text-slate-300 group-hover:text-cyan-600 dark:group-hover:text-cyan-400">
                                      <BookOpen className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />
                                      <span>
                                        {ov.isComplete
                                          ? "Overviews Done"
                                          : `Overviews ${ov.completedSubjects}/${ov.totalSubjects}`}
                                      </span>
                                    </span>
                                    <span
                                      className={`font-bold ${
                                        ov.isComplete
                                          ? "text-emerald-600 dark:text-emerald-400"
                                          : ov.percentage > 0
                                          ? "text-cyan-600 dark:text-cyan-400"
                                          : "text-slate-400"
                                      }`}
                                    >
                                      {ov.percentage}%
                                    </span>
                                  </div>
                                  <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden mt-1">
                                    <div
                                      className={`h-full rounded-full transition-all ${
                                        ov.isComplete
                                          ? "bg-emerald-500"
                                          : ov.percentage > 0
                                          ? "bg-cyan-500"
                                          : "bg-slate-300 dark:bg-slate-700"
                                      }`}
                                      style={{ width: `${ov.percentage}%` }}
                                    />
                                  </div>
                                </button>
                              ) : user.role !== "STUDENT" ? (
                                <div className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">
                                  Staff account
                                </div>
                              ) : (
                                <div className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">
                                  Loading overviews...
                                </div>
                              )}
                            </div>
                          );
                        })()}
                      </td>

                      {/* Access Status Badge */}
                      <td className="py-4 px-4">
                        {isActive && (
                          <div>
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800 font-bold text-[11px]">
                              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                              Active Pass
                            </span>
                          </div>
                        )}

                        {isPaused && (
                          <div>
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-300 dark:border-amber-700 font-bold text-[11px]">
                              <PauseCircle className="w-3.5 h-3.5 text-amber-500" />
                              Access Paused
                            </span>
                            {user.statusReason && (
                              <div className="text-[10px] text-amber-700 dark:text-amber-300 mt-1 max-w-[220px] line-clamp-1 italic" title={user.statusReason}>
                                &quot;{user.statusReason}&quot;
                              </div>
                            )}
                          </div>
                        )}

                        {isSuspended && (
                          <div>
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-400 border border-red-300 dark:border-red-800 font-bold text-[11px]">
                              <Ban className="w-3.5 h-3.5 text-red-600" />
                              Access Revoked
                            </span>
                            {user.statusReason && (
                              <div className="text-[10px] text-red-700 dark:text-red-300 mt-1 max-w-[220px] line-clamp-1 italic" title={user.statusReason}>
                                &quot;{user.statusReason}&quot;
                              </div>
                            )}
                          </div>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {/* Status Management Buttons */}
                          {isActive && (
                            <>
                              <button
                                onClick={() => openStatusModal(user, "PAUSED")}
                                title="Pause user ground school access (freezes pass)"
                                className="px-2.5 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 text-amber-800 dark:text-amber-300 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1"
                              >
                                <PauseCircle className="w-3.5 h-3.5 text-amber-600" />
                                <span className="hidden sm:inline">Pause</span>
                              </button>

                              <button
                                onClick={() => openStatusModal(user, "REVOKED")}
                                title="Revoke user access credentials"
                                className="px-2.5 py-1.5 rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 text-red-700 dark:text-red-300 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1"
                              >
                                <Ban className="w-3.5 h-3.5 text-red-600" />
                                <span className="hidden sm:inline">Revoke</span>
                              </button>
                            </>
                          )}

                          {isPaused && (
                            <>
                              <button
                                onClick={() => openStatusModal(user, "ACTIVE")}
                                title="Reactivate user access immediately"
                                className="px-2.5 py-1.5 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 text-emerald-800 dark:text-emerald-300 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1"
                              >
                                <PlayCircle className="w-3.5 h-3.5 text-emerald-600" />
                                <span>Resume</span>
                              </button>

                              <button
                                onClick={() => openStatusModal(user, "REVOKED")}
                                title="Revoke access"
                                className="px-2 py-1.5 rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 text-red-700 text-xs font-bold transition-colors cursor-pointer"
                              >
                                <Ban className="w-3.5 h-3.5 text-red-600" />
                              </button>
                            </>
                          )}

                          {isSuspended && (
                            <>
                              <button
                                onClick={() => openStatusModal(user, "ACTIVE")}
                                title="Reinstate active license access"
                                className="px-2.5 py-1.5 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 text-emerald-800 dark:text-emerald-300 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1"
                              >
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                <span>Reinstate</span>
                              </button>

                              <button
                                onClick={() => openStatusModal(user, "PAUSED")}
                                title="Change to paused state"
                                className="px-2 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 text-amber-800 text-xs font-bold transition-colors cursor-pointer"
                              >
                                <PauseCircle className="w-3.5 h-3.5 text-amber-600" />
                              </button>
                            </>
                          )}

                          {/* View Student Subject Performance & Test Records Button */}
                          {user.role === "STUDENT" && (
                            <button
                              onClick={() => setDossierStudent(user)}
                              title="View student subject performance & test records"
                              className="p-1.5 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-950 dark:text-cyan-300 transition-colors cursor-pointer"
                            >
                              <BookOpen className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                            </button>
                          )}

                          {/* Quick Extend Pass Button */}
                          <button
                            onClick={() => setExtendModalUser(user)}
                            title="Extend pass duration (+30, +90, +180 days)"
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                          >
                            <Calendar className="w-3.5 h-3.5 text-cyan-600" />
                          </button>

                          {/* Edit User Button */}
                          <button
                            onClick={() => {
                              setIsCreatingNew(false);
                              setEditingUser({
                                ...user,
                                assignedSubjects: user.role === "ADMIN"
                                  ? undefined
                                  : user.assignedSubjects && user.assignedSubjects.length > 0
                                  ? user.assignedSubjects
                                  : ALL_PPLH_SUBJECTS.map((s) => s.code),
                              });
                              setFormEmailError(null);
                              setFormSubjectError(null);
                              setShowModalPassword(false);
                              setIsEditModalOpen(true);
                            }}
                            title="Edit user details"
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          {/* Delete User Button */}
                          <button
                            onClick={() => handleDeleteUser(user)}
                            title="Delete user"
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-red-50 dark:hover:bg-red-950/40 text-slate-400 hover:text-red-600 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL 1: Status Change Modal (Pause / Suspend / Reactivate with Reason) */}
      {statusModalUser && (
        <ModalPortal
          isOpen={!!statusModalUser}
          onClose={() => setStatusModalUser(null)}
          maxWidth="max-w-lg"
        >
          <div className="relative p-6 sm:p-7">
            {/* Top-Right Dismiss Button */}
            <button
              type="button"
              onClick={() => setStatusModalUser(null)}
              className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors z-20 cursor-pointer"
              title="Close modal (Esc)"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4 pb-4 border-b border-canvas-border pr-8">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                pendingStatus === "REVOKED" || pendingStatus === "SUSPENDED" 
                  ? "bg-red-100 dark:bg-red-950/60 text-red-600"
                  : pendingStatus === "PAUSED"
                  ? "bg-amber-100 dark:bg-amber-950/60 text-amber-600"
                  : "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600"
              }`}>
                {pendingStatus === "REVOKED" || pendingStatus === "SUSPENDED" ? (
                  <Ban className="w-6 h-6" />
                ) : pendingStatus === "PAUSED" ? (
                  <PauseCircle className="w-6 h-6" />
                ) : (
                  <CheckCircle2 className="w-6 h-6" />
                )}
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {pendingStatus === "ACTIVE" 
                    ? "Reinstate Account Access" 
                    : pendingStatus === "PAUSED" 
                    ? "Pause Account Access" 
                    : "Revoke User Access"}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Target candidate: <strong>{statusModalUser.name}</strong> ({statusModalUser.email})
                </p>
              </div>
            </div>

            <div className="space-y-4 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 leading-relaxed">
                {pendingStatus === "ACTIVE" && (
                  <p>
                    Reinstating will restore full theoretical exam simulation, RAG Ground Tutor assistance, and weakness tracking. Access is continuous until revoked.
                  </p>
                )}
                {pendingStatus === "PAUSED" && (
                  <p>
                    Pausing temporarily freezes the candidate&apos;s ground school pass. They will see an informational pause notice and will not be able to start new tests until resumed by administration.
                  </p>
                )}
                {(pendingStatus === "REVOKED" || pendingStatus === "SUSPENDED") && (
                  <p>
                    Revoking access terminates all ground school simulation, mock tests, and RAG Ground Tutor assistance immediately. The candidate record is preserved and can be reinstated at any time.
                  </p>
                )}
              </div>

              {pendingStatus !== "ACTIVE" && (
                <div>
                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-2">
                    Select Regulatory / Administrative Reason:
                  </label>
                  <div className="grid grid-cols-1 gap-1.5 mb-3">
                    {pendingStatus === "PAUSED" ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setStatusReason("Student requested temporary study freeze during flight training block")}
                          className="text-left p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] text-slate-700 dark:text-slate-300 transition-colors"
                        >
                          • Student requested temporary study freeze during flight training block
                        </button>
                        <button
                          type="button"
                          onClick={() => setStatusReason("Student taking temporary medical leave during SPL renewal")}
                          className="text-left p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] text-slate-700 dark:text-slate-300 transition-colors"
                        >
                          • Student taking temporary medical leave during SPL renewal
                        </button>
                        <button
                          type="button"
                          onClick={() => setStatusReason("ATO facility Part 141 license renewal pending with SACAA")}
                          className="text-left p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] text-slate-700 dark:text-slate-300 transition-colors"
                        >
                          • ATO facility Part 141 license renewal pending with SACAA
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => setStatusReason("Account subscription / seat allocation tuition overdue")}
                          className="text-left p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] text-slate-700 dark:text-slate-300 transition-colors"
                        >
                          • Account subscription / seat allocation tuition overdue
                        </button>
                        <button
                          type="button"
                          onClick={() => setStatusReason("SACAA compliance audit failure / accreditation hold")}
                          className="text-left p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] text-slate-700 dark:text-slate-300 transition-colors"
                        >
                          • SACAA compliance audit failure / accreditation hold
                        </button>
                        <button
                          type="button"
                          onClick={() => setStatusReason("Credential sharing or terms of service violation")}
                          className="text-left p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] text-slate-700 dark:text-slate-300 transition-colors"
                        >
                          • Credential sharing or terms of service violation
                        </button>
                      </>
                    )}
                  </div>

                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-1">
                    Or Enter Custom Reason:
                  </label>
                  <textarea
                    rows={2}
                    value={statusReason}
                    onChange={(e) => setStatusReason(e.target.value)}
                    placeholder="Enter explicit reason displayed to student & logged in audit history..."
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-canvas-border flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setStatusModalUser(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmStatusChange}
                className={`px-5 py-2 rounded-xl text-white font-bold text-xs shadow-sm cursor-pointer transition-colors ${
                  pendingStatus === "REVOKED" || pendingStatus === "SUSPENDED"
                    ? "bg-red-600 hover:bg-red-700"
                    : pendingStatus === "PAUSED"
                    ? "bg-amber-600 hover:bg-amber-700"
                    : "bg-emerald-600 hover:bg-emerald-700"
                }`}
              >
                Confirm {pendingStatus === "REVOKED" ? "Revocation" : pendingStatus} Status
              </button>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* MODAL 2: Extend Pass Duration Modal */}
      {extendModalUser && (
        <ModalPortal
          isOpen={!!extendModalUser}
          onClose={() => setExtendModalUser(null)}
          maxWidth="max-w-md"
        >
          <div className="relative p-6">
            {/* Top-Right Dismiss Button */}
            <button
              type="button"
              onClick={() => setExtendModalUser(null)}
              className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors z-20 cursor-pointer"
              title="Close modal (Esc)"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1 pr-8">
              Extend Ground School License
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Add study validity days for <strong>{extendModalUser.name}</strong>. Current expiry:{" "}
              <span className="font-mono font-bold text-cyan-600">{extendModalUser.access_expires_at.split("T")[0]}</span>
            </p>

            <div className="grid grid-cols-2 gap-2.5 mb-6">
              <button
                type="button"
                onClick={() => handleExtendPass(30)}
                className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-cyan-500 hover:bg-cyan-50 dark:hover:bg-cyan-950/40 text-left transition-all cursor-pointer"
              >
                <div className="font-bold text-slate-900 dark:text-white text-xs">+30 Days</div>
                <div className="text-[10px] text-slate-500">1 Month Extension</div>
              </button>
              <button
                type="button"
                onClick={() => handleExtendPass(60)}
                className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-cyan-500 hover:bg-cyan-50 dark:hover:bg-cyan-950/40 text-left transition-all cursor-pointer"
              >
                <div className="font-bold text-slate-900 dark:text-white text-xs">+60 Days</div>
                <div className="text-[10px] text-slate-500">2 Months Extension</div>
              </button>
              <button
                type="button"
                onClick={() => handleExtendPass(90)}
                className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-cyan-500 hover:bg-cyan-50 dark:hover:bg-cyan-950/40 text-left transition-all cursor-pointer"
              >
                <div className="font-bold text-slate-900 dark:text-white text-xs">+90 Days</div>
                <div className="text-[10px] text-slate-500">3 Months Extension</div>
              </button>
              <button
                type="button"
                onClick={() => handleExtendPass(180)}
                className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-cyan-500 hover:bg-cyan-50 dark:hover:bg-cyan-950/40 text-left transition-all cursor-pointer"
              >
                <div className="font-bold text-slate-900 dark:text-white text-xs">+180 Days</div>
                <div className="text-[10px] text-slate-500">Full 6-Month Pass</div>
              </button>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setExtendModalUser(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* MODAL 3: Create / Edit User Modal */}
      {isEditModalOpen && editingUser && (
        <ModalPortal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} maxWidth="max-w-2xl">
          <div className="relative p-6 sm:p-7">
            {/* Top-Right Dismiss Button */}
            <button
              type="button"
              onClick={() => setIsEditModalOpen(false)}
              className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors z-20 cursor-pointer"
              title="Close modal (Esc)"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
              {isCreatingNew ? "Enroll & Provision New User" : `Edit User: ${editingUser.name}`}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
              Configure profile attributes, flight school seat affiliation, syllabus subjects, and access permissions.
            </p>

            {formEmailError && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 text-xs flex items-center gap-2 animate-fadeIn">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>{formEmailError}</span>
              </div>
            )}

            <form onSubmit={handleSaveUser} className="space-y-4 text-xs">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editingUser.name || ""}
                    onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs focus:ring-2 focus:ring-cyan-500"
                    placeholder="e.g., Full Legal Name"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Email Address <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={editingUser.email || ""}
                    onChange={(e) => {
                      setFormEmailError(null);
                      setEditingUser({ ...editingUser, email: e.target.value });
                    }}
                    className={`w-full p-2.5 rounded-xl border ${
                      formEmailError
                        ? "border-red-500 ring-1 ring-red-500 bg-red-50/20"
                        : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    } text-slate-900 dark:text-slate-100 text-xs focus:ring-2 focus:ring-cyan-500`}
                    placeholder="student@rotorcraft.co.za"
                  />
                </div>
              </div>

              {/* Password (Create or View/Reset Existing User) */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <Key className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                    <span>
                      {isCreatingNew ? (
                        <>User Password <span className="text-rose-500">*</span></>
                      ) : (
                        "Account Password (View / Reset)"
                      )}
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={generateAdminSuggestedPassword}
                    className="text-[11px] font-bold text-cyan-600 dark:text-cyan-400 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Auto-Generate</span>
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showModalPassword ? "text" : "password"}
                    required={isCreatingNew}
                    value={editingUser.password || editingUser.initialPassword || ""}
                    onChange={(e) => setEditingUser({ ...editingUser, password: e.target.value })}
                    className="w-full p-2.5 pr-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono text-xs focus:ring-2 focus:ring-cyan-500"
                    placeholder="Enter minimum 6-character password..."
                  />
                  <button
                    type="button"
                    onClick={() => setShowModalPassword(!showModalPassword)}
                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    title={showModalPassword ? "Hide password" : "Reveal password"}
                  >
                    {showModalPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1.5">
                  {isCreatingNew
                    ? "Credentials will be assigned to this user profile for authentication across student, ATO, or admin portals."
                    : "Click the eye icon to reveal this user's current password, or type a new one and save to reset it."}
                </p>
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Platform Role <span className="text-rose-500">*</span>
                  </label>
                  <select
                    required
                    value={editingUser.role || "STUDENT"}
                    onChange={(e) => {
                      const newRole = e.target.value as UserRole;
                      setEditingUser({
                        ...editingUser,
                        role: newRole,
                        canAddUsers: newRole === "ADMIN" ? true : newRole === "STUDENT" ? false : (editingUser.canAddUsers ?? true),
                        isSuperAto: newRole === "ADMIN" ? true : editingUser.isSuperAto,
                        access_until_revoked: editingUser.access_until_revoked ?? true,
                        assignedSubjects: newRole === "ADMIN" ? undefined : (editingUser.assignedSubjects && editingUser.assignedSubjects.length > 0 ? editingUser.assignedSubjects : ALL_PPLH_SUBJECTS.map((s) => s.code)),
                        active_pass_type: newRole === "ADMIN" ? "ADMIN" : newRole === "ATO_MANAGER" ? "ATO_BUNDLE" : (editingUser.active_pass_type === "ADMIN" || editingUser.active_pass_type === "ATO_BUNDLE" ? "6_MONTH" : (editingUser.active_pass_type || "6_MONTH")),
                        flightSchool: newRole === "ADMIN" ? "Rotorcraft Academy Operations HQ" : (editingUser.flightSchool === "Rotorcraft Academy Operations HQ" ? ATO_OPTIONS[0] : (editingUser.flightSchool || ATO_OPTIONS[0])),
                        ato_name: newRole === "ADMIN" ? "Rotorcraft Academy Operations HQ" : (editingUser.flightSchool === "Rotorcraft Academy Operations HQ" ? ATO_OPTIONS[0] : (editingUser.flightSchool || ATO_OPTIONS[0])),
                        splNumber: newRole === "ADMIN" ? "N/A (Staff / Admin)" : (editingUser.splNumber === "N/A (Staff / Admin)" ? "" : editingUser.splNumber),
                        primaryHelicopter: newRole === "ADMIN" ? undefined : (editingUser.primaryHelicopter || HELICOPTER_OPTIONS[0]),
                        student_seat_limit: newRole === "ATO_MANAGER" ? (editingUser.student_seat_limit || 10) : undefined,
                        ato_seat_limit: newRole === "ATO_MANAGER" ? (editingUser.ato_seat_limit || 20) : undefined,
                      });
                    }}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs font-semibold cursor-pointer"
                  >
                    <option value="STUDENT">PPL(H) Student</option>
                    <option value="ATO_MANAGER">ATO Manager / CFI</option>
                    <option value="ADMIN">Operations Super Admin</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Access Status <span className="text-rose-500">*</span>
                  </label>
                  <select
                    required
                    value={editingUser.status || "ACTIVE"}
                    onChange={(e) => setEditingUser({ ...editingUser, status: e.target.value as UserAccessStatus })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs font-semibold cursor-pointer"
                  >
                    <option value="ACTIVE">ACTIVE (Full Access)</option>
                    <option value="PAUSED">PAUSED (Study Frozen)</option>
                    <option value="SUSPENDED">SUSPENDED (Revoked)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Package / Pass Level <span className="text-rose-500">*</span>
                  </label>
                  <select
                    required
                    disabled={!isDaniSuperAdmin}
                    value={editingUser.active_pass_type || "6_MONTH"}
                    onChange={(e) => {
                      const nextPass = e.target.value;
                      const nextTier = passTypeToPackageTier(nextPass, editingUser.role);
                      const seatPatch =
                        editingUser.role === "ATO_MANAGER" && isSchoolPackageTier(nextTier)
                          ? {
                              student_seat_limit: getDefaultSeatsForSchoolTier(nextTier).studentSeatLimit,
                              ato_seat_limit: getDefaultSeatsForSchoolTier(nextTier).atoSeatLimit,
                            }
                          : {};
                      setEditingUser({
                        ...editingUser,
                        active_pass_type: nextPass as any,
                        packageTier: nextTier,
                        ...seatPatch,
                      });
                    }}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs font-semibold cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    <option value="6_MONTH">6-Month Student Pass</option>
                    <option value="12_MONTH">12-Month Extended Student Pass</option>
                    <option value="ATO_COHORT">Student Cohort Pass (10 Seats)</option>
                    <option value="ATO_PRO">Flight School Pro (25 Seats)</option>
                    <option value="ATO_ENTERPRISE">Academy Enterprise (50+ Seats)</option>
                    <option value="ATO_BUNDLE">ATO Flight School Bundle (Legacy)</option>
                    <option value="ADMIN">Administrative Pass</option>
                  </select>
                </div>
              </div>

              {/* Live Chat — Customer Support Team Permission (Super Admin Only) */}
              {editingUser.role === "ADMIN" && (
                <div className="p-3.5 rounded-xl bg-cyan-50/60 dark:bg-cyan-950/30 border border-cyan-200 dark:border-cyan-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                      <span>Live Chat (Customer Support Team)</span>
                    </label>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300">
                      SUPER ADMIN ONLY
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    When turned ON, this Super Admin is part of the Customer Support Team who can chat live with users regarding issues and create issue tickets for Dani Abel.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingUser({ ...editingUser, canAccessLiveChat: true })}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        (editingUser.canAccessLiveChat ??
                          (editingUser.email?.toLowerCase() === "daniabel47@gmail.com")) === true
                          ? "bg-cyan-100/80 dark:bg-cyan-950/70 border-cyan-500 text-cyan-950 dark:text-cyan-200 ring-1 ring-cyan-500/40"
                          : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400"
                      }`}
                    >
                      <div className="font-bold text-xs">Live Chat: ON (Support Team)</div>
                      <div className="text-[10px] opacity-80 mt-0.5">
                        Part of Customer Support Team: can chat with users regarding issues, ping teammates, and create issue tickets for Dani.
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingUser({ ...editingUser, canAccessLiveChat: false })}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        (editingUser.canAccessLiveChat ??
                          (editingUser.email?.toLowerCase() === "daniabel47@gmail.com")) === false
                          ? "bg-rose-50 dark:bg-rose-950/50 border-rose-400 text-rose-900 dark:text-rose-200 ring-1 ring-rose-400/40"
                          : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400"
                      }`}
                    >
                      <div className="font-bold text-xs">Live Chat: OFF</div>
                      <div className="text-[10px] opacity-80 mt-0.5">
                        Not on the Customer Support Team. Cannot reply in the Live Support inbox or create issue tickets for Dani.
                      </div>
                    </button>
                  </div>
                </div>
              )}

              {/* User Provisioning Permission (Can add users vs Cant add users) */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                    User Provisioning Permission <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-cyan-400">
                    {editingUser.role === "ADMIN" ? "ADMIN PERMISSION" : editingUser.role === "ATO_MANAGER" ? "ATO PERMISSION" : "STUDENT PERMISSION"}
                  </span>
                </div>

                {editingUser.role === "STUDENT" ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium py-1">
                    Not applicable for Students (Students cannot add users).
                  </p>
                ) : (
                  <>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
                      <label className={`p-2.5 rounded-xl border text-xs flex items-center gap-2 cursor-pointer flex-1 transition-all ${
                        editingUser.canAddUsers !== false
                          ? "border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-200 font-bold shadow-xs"
                          : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400"
                      }`}>
                        <input
                          type="radio"
                          name="canAddUsers"
                          checked={editingUser.canAddUsers !== false}
                          onChange={() => setEditingUser({ ...editingUser, canAddUsers: true })}
                          className="text-emerald-600 focus:ring-emerald-500"
                        />
                        <span>Can add users</span>
                      </label>
                      <label className={`p-2.5 rounded-xl border text-xs flex items-center gap-2 cursor-pointer flex-1 transition-all ${
                        editingUser.canAddUsers === false
                          ? "border-rose-500 bg-rose-50/60 dark:bg-rose-950/40 text-rose-950 dark:text-rose-200 font-bold shadow-xs"
                          : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400"
                      }`}>
                        <input
                          type="radio"
                          name="canAddUsers"
                          checked={editingUser.canAddUsers === false}
                          onChange={() => setEditingUser({ ...editingUser, canAddUsers: false })}
                          className="text-rose-600 focus:ring-rose-500"
                        />
                        <span className="text-rose-600 dark:text-rose-400 font-bold">Cant add users</span>
                      </label>
                    </div>

                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                      {editingUser.role === "ATO_MANAGER" ? (
                        editingUser.canAddUsers !== false
                          ? "Authorized: This ATO instructor can enroll and provision new PPL(H) students."
                          : "Restricted: This ATO cannot add students. The student enrollment form will be completely inaccessible."
                      ) : editingUser.role === "ADMIN" ? (
                        editingUser.canAddUsers !== false
                          ? "Authorized: This Admin can create and provision any platform role (other Admins, ATOs, and Students)."
                          : "Restricted: This Admin cannot add users (cannot create other Admins, Students, or ATOs)."
                      ) : null}
                    </p>
                  </>
                )}
              </div>

              {editingUser.role === "ADMIN" ? (
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Administrative Division / Headquarters <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={editingUser.flightSchool || "Rotorcraft Academy Operations HQ"}
                      onChange={(e) => setEditingUser({ ...editingUser, flightSchool: e.target.value, ato_name: e.target.value })}
                      className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs font-medium"
                      placeholder="Rotorcraft Academy Operations HQ"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Contact Phone <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      value={editingUser.phone || ""}
                      onChange={(e) => setEditingUser({ ...editingUser, phone: e.target.value })}
                      className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs"
                      placeholder="+27 82 555 9182"
                    />
                  </div>
                </div>
              ) : (
                <>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                          Flight School (ATO) <span className="text-rose-500">*</span>
                        </label>
                        <Link
                          href="/admin/schools"
                          className="text-[11px] font-bold text-cyan-600 dark:text-cyan-400 hover:underline flex items-center gap-1"
                        >
                          <Building2 className="w-3 h-3" />
                          <span>Manage Schools</span>
                        </Link>
                      </div>
                      <select
                        required
                        value={editingUser.flightSchool || dynamicAtoOptions[0] || ATO_OPTIONS[0]}
                        onChange={(e) => setEditingUser({ ...editingUser, flightSchool: e.target.value, ato_name: e.target.value })}
                        className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs font-medium cursor-pointer"
                      >
                        {dynamicAtoOptions.map((ato) => (
                          <option key={ato} value={ato}>{ato}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Helicopter Endorsement <span className="text-rose-500">*</span>
                      </label>
                      <select
                        required
                        value={editingUser.primaryHelicopter || HELICOPTER_OPTIONS[0]}
                        onChange={(e) => setEditingUser({ ...editingUser, primaryHelicopter: e.target.value })}
                        className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs font-medium cursor-pointer"
                      >
                        {HELICOPTER_OPTIONS.map((heli) => (
                          <option key={heli} value={heli}>{heli}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Student Pilot License (SPL) # <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={editingUser.splNumber || ""}
                        onChange={(e) => setEditingUser({ ...editingUser, splNumber: e.target.value })}
                        className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs"
                        placeholder="SACAA-SPL-084920"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Contact Phone <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={editingUser.phone || ""}
                        onChange={(e) => setEditingUser({ ...editingUser, phone: e.target.value })}
                        className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs"
                        placeholder="+27 82 555 9182"
                      />
                    </div>
                  </div>
                </>
              )}

              {/* ATO SEAT QUOTA ALLOCATION (Rotorcraft Superadmin Governance) */}
              {editingUser.role === "ATO_MANAGER" && (
                <div className="p-4 rounded-xl bg-cyan-50/50 dark:bg-cyan-950/20 border border-cyan-200 dark:border-cyan-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                      <span>ATO Seat Quota Allocation (Superadmin Governance)</span>
                    </label>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-100 dark:bg-cyan-900 text-cyan-800 dark:text-cyan-300 font-bold">
                      SUPERADMIN ONLY
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    ATOs can by default add up to 20 other ATO instructor/staff profiles and their dedicated student seats. Seat quota increases must be handled by Rotorcraft Superadmin.
                  </p>
                  <div className="grid sm:grid-cols-2 gap-4 pt-1">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Dedicated Student Seats Limit <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="500"
                        required
                        value={editingUser.student_seat_limit !== undefined ? editingUser.student_seat_limit : 10}
                        onChange={(e) => setEditingUser({ ...editingUser, student_seat_limit: parseInt(e.target.value) || 10 })}
                        className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs font-mono font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Other ATO Staff / Instructor Limit <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="200"
                        required
                        value={editingUser.ato_seat_limit !== undefined ? editingUser.ato_seat_limit : 20}
                        onChange={(e) => setEditingUser({ ...editingUser, ato_seat_limit: parseInt(e.target.value) || 20 })}
                        className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs font-mono font-bold"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* SUBJECT ASSIGNMENT CHECKBOX GRID (Admin / ATO can remove/assign subjects) - ONLY FOR NON-ADMINS */}
              {editingUser.role !== "ADMIN" && (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                        <BookOpen className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                        <span>Assigned PPL(H) Syllabus Subjects <span className="text-rose-500">*</span></span>
                      </label>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Select which ground school subjects apply to this student portal (Admin & ATO subject governance).
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingUser({
                          ...editingUser,
                          assignedSubjects: ALL_PPLH_SUBJECTS.map((s) => s.code),
                        })}
                        className="px-2 py-1 rounded-md bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 text-slate-700 dark:text-slate-200 text-[10px] font-bold cursor-pointer transition-colors"
                      >
                        Select All (8)
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingUser({
                          ...editingUser,
                          assignedSubjects: [],
                        })}
                        className="px-2 py-1 rounded-md bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 text-slate-700 dark:text-slate-200 text-[10px] font-bold cursor-pointer transition-colors"
                      >
                        Clear All
                      </button>
                    </div>
                  </div>

                  {formSubjectError && (
                    <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 text-[11px] font-semibold flex items-center gap-1.5 animate-fadeIn">
                      <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                      <span>{formSubjectError}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    {ALL_PPLH_SUBJECTS.map((sub) => {
                      const isChecked = (editingUser.assignedSubjects || []).includes(sub.code);
                      return (
                        <label
                          key={sub.code}
                          className={`p-2.5 rounded-xl border text-xs flex items-center gap-2.5 transition-all cursor-pointer ${
                            isChecked
                              ? "border-cyan-500/60 bg-cyan-50/50 dark:bg-cyan-950/30 text-slate-900 dark:text-slate-100 font-semibold"
                              : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-500 opacity-60"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              setFormSubjectError(null);
                              const current = editingUser.assignedSubjects || [];
                              const updated = e.target.checked
                                ? [...current, sub.code]
                                : current.filter((c) => c !== sub.code);
                              setEditingUser({ ...editingUser, assignedSubjects: updated });
                            }}
                            className="w-4 h-4 rounded text-cyan-600 focus:ring-cyan-500 border-slate-300"
                          />
                          <div className="flex-1 min-w-0">
                            <span className="font-mono text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 mr-1.5">
                              {sub.code}
                            </span>
                            <span className="text-xs truncate">{sub.shortName}</span>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              {editingUser.status && editingUser.status !== "ACTIVE" && (
                <div>
                  <label className="block text-xs font-bold text-amber-700 dark:text-amber-400 mb-1">
                    {editingUser.status} Reason Note
                  </label>
                  <input
                    type="text"
                    value={editingUser.statusReason || ""}
                    onChange={(e) => setEditingUser({ ...editingUser, statusReason: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50/50 dark:bg-amber-950/30 text-slate-900 dark:text-slate-100 text-xs"
                    placeholder="Enter reason for pause or suspension..."
                  />
                </div>
              )}

              <div className="pt-4 border-t border-canvas-border flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-black text-xs transition-all shadow-glow cursor-pointer"
                >
                  {isCreatingNew ? "Create & Provision User" : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </ModalPortal>
      )}

      {/* STUDENT PERFORMANCE DOSSIER MODAL (Click on Student Name) */}
      <StudentPerformanceDossierModal
        student={dossierStudent}
        isOpen={!!dossierStudent}
        onClose={() => setDossierStudent(null)}
        activityInfo={dossierStudent ? activityByUserId[dossierStudent.id] || null : null}
        sectionsBySubject={sectionsBySubject}
      />

      {/* PLATFORM TIME BREAKDOWN MODAL (Click on Total Platform Time) */}
      <PlatformTimeBreakdownModal
        isOpen={!!timeBreakdownUser}
        onClose={() => setTimeBreakdownUser(null)}
        userName={timeBreakdownUser?.name || "User"}
        userEmail={timeBreakdownUser?.email}
        userRole={timeBreakdownUser?.role}
        activityInfo={timeBreakdownUser ? activityByUserId[timeBreakdownUser.id] || null : null}
      />
    </div>
  );
}
