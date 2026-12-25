"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { UserManager } from "@/lib/userManager";
import {
  SchoolManager,
  SCHOOLS_UPDATED_EVENT,
  formatSchoolDisplayName,
} from "@/lib/schoolManager";
import {
  RegisteredSchool,
  SchoolPackageTier,
  SchoolStatus,
  UserProfile,
  UserAccessStatus,
  SubjectCode,
} from "@/types";
import {
  getDefaultSeatsForSchoolTier,
  getPackageDefinition,
  normalizeSchoolPackageTier,
} from "@/lib/packageEntitlements";
import { SupportChatManager } from "@/lib/supportChatManager";
import { ModalPortal } from "@/components/ui/ModalPortal";
import {
  Building2,
  Plus,
  Search,
  Users,
  UserPlus,
  Edit3,
  Trash2,
  CheckCircle2,
  PauseCircle,
  Ban,
  PlayCircle,
  ShieldCheck,
  MapPin,
  Mail,
  Phone,
  RotateCcw,
  X,
  AlertTriangle,
  ArrowRightLeft,
  Eye,
  EyeOff,
  Copy,
  UserMinus,
  Sparkles,
  ExternalLink,
  Plane,
  GraduationCap,
} from "lucide-react";

const HELICOPTER_OPTIONS = [
  "Robinson R22 Beta II",
  "Robinson R44 Raven II",
  "Bell 206B JetRanger",
  "Guimbal Cabri G2",
  "Airbus H125 (AS350 B3e)",
  "Schweizer S300C",
];

const ALL_PPLH_SUBJECT_CODES: SubjectCode[] = [
  "POF_H",
  "ATG_H",
  "FPP_H",
  "ALW_H",
  "MET_H",
  "HP_H",
  "NAV_H",
  "COM_H",
];

interface SchoolFormState {
  id?: string;
  name: string;
  atoNumber: string;
  operatingAirfield: string;
  location: string;
  contactEmail: string;
  contactPhone: string;
  status: SchoolStatus;
  packageTier: SchoolPackageTier;
  studentSeatLimit: number;
  atoSeatLimit: number;
  notes: string;
  // Optional initial ATO manager provisioning when creating a brand-new school
  createInitialAto: boolean;
  initialAtoName: string;
  initialAtoEmail: string;
  initialAtoPassword: string;
  initialAtoPhone: string;
}

const EMPTY_SCHOOL_FORM: SchoolFormState = {
  name: "",
  atoNumber: "",
  operatingAirfield: "",
  location: "",
  contactEmail: "",
  contactPhone: "",
  status: "ACTIVE",
  packageTier: "ATO_COHORT",
  studentSeatLimit: 10,
  atoSeatLimit: 5,
  notes: "",
  createInitialAto: false,
  initialAtoName: "",
  initialAtoEmail: "",
  initialAtoPassword: "",
  initialAtoPhone: "",
};

interface NewSchoolUserForm {
  role: "STUDENT" | "ATO_MANAGER";
  name: string;
  email: string;
  password: string;
  phone: string;
  splNumber: string;
  primaryHelicopter: string;
  passType: "6_MONTH" | "12_MONTH" | "ATO_BUNDLE" | "PERPETUAL";
  isSuperAto: boolean;
  canAddUsers: boolean;
}

const EMPTY_NEW_USER_FORM: NewSchoolUserForm = {
  role: "STUDENT",
  name: "",
  email: "",
  password: "",
  phone: "",
  splNumber: "",
  primaryHelicopter: HELICOPTER_OPTIONS[0],
  passType: "ATO_BUNDLE",
  isSuperAto: false,
  canAddUsers: true,
};

export default function AdminSchoolsPage() {
  const [schools, setSchools] = useState<RegisteredSchool[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [activeAdmin, setActiveAdmin] = useState<UserProfile>(() =>
    UserManager.getActiveAdminUser()
  );

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | SchoolStatus>("ALL");

  // Sync & Toast
  const [isSyncing, setIsSyncing] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Create / Edit School Modal
  const [isSchoolModalOpen, setIsSchoolModalOpen] = useState(false);
  const [isEditingSchool, setIsEditingSchool] = useState(false);
  const [schoolForm, setSchoolForm] = useState<SchoolFormState>(EMPTY_SCHOOL_FORM);
  const [schoolFormError, setSchoolFormError] = useState<string | null>(null);
  const [isSavingSchool, setIsSavingSchool] = useState(false);
  const [showInitialAtoPassword, setShowInitialAtoPassword] = useState(false);

  // Delete School Modal
  const [deleteModalSchool, setDeleteModalSchool] = useState<RegisteredSchool | null>(null);
  const [unlinkUsersOnDelete, setUnlinkUsersOnDelete] = useState(true);
  const [isDeletingSchool, setIsDeletingSchool] = useState(false);

  // Manage Associated Users Modal
  const [managingSchoolId, setManagingSchoolId] = useState<string | null>(null);
  const [rosterTab, setRosterTab] = useState<"ALL" | "ATO_MANAGER" | "STUDENT">("ALL");
  const [rosterSearch, setRosterSearch] = useState("");
  const [revealedPasswordIds, setRevealedPasswordIds] = useState<Set<string>>(new Set());

  // Sub-panels inside Manage Users Modal
  const [showAddNewUserForm, setShowAddNewUserForm] = useState(false);
  const [newUserForm, setNewUserForm] = useState<NewSchoolUserForm>(EMPTY_NEW_USER_FORM);
  const [newUserError, setNewUserError] = useState<string | null>(null);
  const [showNewUserPassword, setShowNewUserPassword] = useState(false);

  const [showAssignExistingPanel, setShowAssignExistingPanel] = useState(false);
  const [assignSearch, setAssignSearch] = useState("");

  const isDaniSuperAdmin = SupportChatManager.isDaniAbel(activeAdmin);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4500);
  };

  const handleQuickChangeSchoolPackage = async (
    school: RegisteredSchool,
    nextTier: SchoolPackageTier
  ) => {
    if (!isDaniSuperAdmin) {
      showToast("Only Super Admin (Dani Abel) can change a flight school's package tier.");
      return;
    }
    const defaults = getDefaultSeatsForSchoolTier(nextTier);
    const res = await SchoolManager.updateSchool(school.id, {
      packageTier: nextTier,
      studentSeatLimit: defaults.studentSeatLimit,
      atoSeatLimit: defaults.atoSeatLimit,
    });
    if (res.error || !res.school) {
      showToast(res.error || "Failed to update school package tier.");
      return;
    }

    // Sync upgraded/changed package tier and seat limits across all school users
    const schoolUsers = SchoolManager.getUsersForSchool(school, users).all;
    for (const u of schoolUsers) {
      const userPatch: Partial<UserProfile> = {
        ...(!u.isIndependentStudent
          ? {
              packageTier: nextTier,
              active_pass_type: nextTier,
            }
          : {}),
      };
      if (u.role === "ATO_MANAGER") {
        userPatch.student_seat_limit = res.school.studentSeatLimit;
        userPatch.ato_seat_limit = res.school.atoSeatLimit;
      }
      if (Object.keys(userPatch).length > 0) {
        UserManager.updateUser(u.id, userPatch, activeAdmin);
      }
    }

    loadLocal();
    showToast(
      `Updated "${res.school.displayName}" to ${getPackageDefinition(nextTier).name} (${res.school.studentSeatLimit} student seats) and synced ${schoolUsers.length} user${schoolUsers.length === 1 ? "" : "s"}.`
    );
  };

  const loadLocal = () => {
    setSchools(SchoolManager.getAllSchools());
    setUsers(UserManager.getAllStoredUsers());
    setActiveAdmin(UserManager.getActiveAdminUser());
  };

  const handleSyncAll = async () => {
    setIsSyncing(true);
    try {
      await Promise.all([
        SchoolManager.fetchSchoolsFromServer(),
        UserManager.fetchUsersFromServer(),
      ]);
      loadLocal();
      showToast("Registered schools and user directory synced with server.");
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    loadLocal();
    Promise.all([
      SchoolManager.fetchSchoolsFromServer(),
      UserManager.fetchUsersFromServer(),
    ]).then(() => {
      loadLocal();
    });

    window.addEventListener(SCHOOLS_UPDATED_EVENT, loadLocal);
    window.addEventListener("rotorcraft_users_updated", loadLocal);
    window.addEventListener("rotorcraft_profile_updated", loadLocal);
    return () => {
      window.removeEventListener(SCHOOLS_UPDATED_EVENT, loadLocal);
      window.removeEventListener("rotorcraft_users_updated", loadLocal);
      window.removeEventListener("rotorcraft_profile_updated", loadLocal);
    };
  }, []);

  const managingSchool = useMemo(
    () => (managingSchoolId ? schools.find((s) => s.id === managingSchoolId) || null : null),
    [managingSchoolId, schools]
  );

  // Detect any legacy/unregistered schools currently referenced by users
  const unregisteredLegacySchools = useMemo(
    () => SchoolManager.getUnregisteredSchoolsFromUsers(users, schools),
    [users, schools]
  );

  // Precompute school rosters & metrics
  const schoolStatsMap = useMemo(() => {
    const map = new Map<
      string,
      {
        atoManagers: UserProfile[];
        students: UserProfile[];
        all: UserProfile[];
        activeStudents: number;
        activeAtos: number;
      }
    >();
    for (const s of schools) {
      const roster = SchoolManager.getUsersForSchool(s, users);
      map.set(s.id, {
        ...roster,
        activeStudents: roster.students.filter((u) => (u.status || "ACTIVE") === "ACTIVE").length,
        activeAtos: roster.atoManagers.filter((u) => (u.status || "ACTIVE") === "ACTIVE").length,
      });
    }
    return map;
  }, [schools, users]);

  // Automatically pull through newer seat allowance updates made on an ATO Manager's profile in User Management
  useEffect(() => {
    if (schools.length === 0 || users.length === 0) return;
    for (const s of schools) {
      const roster = SchoolManager.getUsersForSchool(s, users);
      if (roster.atoManagers.length === 0) continue;
      const schoolTs = s.updatedAt ? Date.parse(s.updatedAt) || 0 : 0;
      const freshestAto = [...roster.atoManagers].sort((a, b) => {
        const tsA = a.updatedAt ? Date.parse(a.updatedAt) || 0 : 0;
        const tsB = b.updatedAt ? Date.parse(b.updatedAt) || 0 : 0;
        return tsB - tsA;
      })[0];
      const atoTs = freshestAto?.updatedAt ? Date.parse(freshestAto.updatedAt) || 0 : 0;
      if (
        freshestAto &&
        atoTs > schoolTs &&
        ((freshestAto.student_seat_limit &&
          freshestAto.student_seat_limit !== s.studentSeatLimit) ||
          (freshestAto.ato_seat_limit &&
            freshestAto.ato_seat_limit !== s.atoSeatLimit))
      ) {
        SchoolManager.updateSchool(s.id, {
          studentSeatLimit: freshestAto.student_seat_limit || s.studentSeatLimit,
          atoSeatLimit: freshestAto.ato_seat_limit || s.atoSeatLimit,
        }).catch(() => {});
      }
    }
  }, [schools, users]);

  const filteredSchools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return schools.filter((s) => {
      if (statusFilter !== "ALL" && s.status !== statusFilter) return false;
      if (!q) return true;
      const roster = schoolStatsMap.get(s.id);
      const matchesMeta =
        s.name.toLowerCase().includes(q) ||
        s.displayName.toLowerCase().includes(q) ||
        (s.atoNumber && s.atoNumber.toLowerCase().includes(q)) ||
        (s.operatingAirfield && s.operatingAirfield.toLowerCase().includes(q)) ||
        (s.location && s.location.toLowerCase().includes(q)) ||
        (s.contactEmail && s.contactEmail.toLowerCase().includes(q));
      const matchesUser = roster?.all.some(
        (u) =>
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q)
      );
      return matchesMeta || Boolean(matchesUser);
    });
  }, [schools, searchQuery, statusFilter, schoolStatsMap]);

  // Global KPI metrics
  const totalSchools = schools.length;
  const activeSchoolsCount = schools.filter((s) => s.status === "ACTIVE").length;
  const totalAtosAcrossSchools = useMemo(() => {
    let count = 0;
    schoolStatsMap.forEach((v) => {
      count += v.atoManagers.length;
    });
    return count;
  }, [schoolStatsMap]);
  const totalStudentsAcrossSchools = useMemo(() => {
    let count = 0;
    schoolStatsMap.forEach((v) => {
      count += v.students.length;
    });
    return count;
  }, [schoolStatsMap]);
  const totalAllocatedStudentSeats = useMemo(
    () => schools.reduce((acc, s) => acc + (s.studentSeatLimit || 0), 0),
    [schools]
  );

  // Open Create School Modal
  const openCreateSchoolModal = (prefill?: Partial<SchoolFormState>) => {
    setIsEditingSchool(false);
    setSchoolForm({ ...EMPTY_SCHOOL_FORM, ...prefill });
    setSchoolFormError(null);
    setShowInitialAtoPassword(false);
    setIsSchoolModalOpen(true);
  };

  // Open Edit School Modal
  const openEditSchoolModal = (school: RegisteredSchool) => {
    const resolvedTier = normalizeSchoolPackageTier(school.packageTier, school.studentSeatLimit);
    setIsEditingSchool(true);
    setSchoolForm({
      id: school.id,
      name: school.name,
      atoNumber: school.atoNumber || "",
      operatingAirfield: school.operatingAirfield || "",
      location: school.location || "",
      contactEmail: school.contactEmail || "",
      contactPhone: school.contactPhone || "",
      status: school.status,
      packageTier: resolvedTier,
      studentSeatLimit: school.studentSeatLimit || 10,
      atoSeatLimit: school.atoSeatLimit || 5,
      notes: school.notes || "",
      createInitialAto: false,
      initialAtoName: "",
      initialAtoEmail: "",
      initialAtoPassword: "",
      initialAtoPhone: "",
    });
    setSchoolFormError(null);
    setIsSchoolModalOpen(true);
  };

  // Quick-register a legacy/unregistered school found on existing users
  const handleQuickRegisterLegacy = async (legacy: {
    displayName: string;
    name: string;
    atoNumber?: string;
    users: UserProfile[];
  }) => {
    const firstAto = legacy.users.find((u) => u.role === "ATO_MANAGER");
    const result = await SchoolManager.createSchool(
      {
        name: legacy.name,
        atoNumber: legacy.atoNumber || firstAto?.ato_id,
        operatingAirfield: firstAto?.operatingAirfield,
        contactEmail: firstAto?.email,
        contactPhone: firstAto?.phone,
        status: "ACTIVE",
        studentSeatLimit: firstAto?.student_seat_limit || 10,
        atoSeatLimit: firstAto?.ato_seat_limit || 20,
      },
      activeAdmin
    );
    if (result.error) {
      showToast(`Could not register school: ${result.error}`);
      return;
    }
    loadLocal();
    showToast(`Registered "${result.school?.displayName || legacy.displayName}" into the official school registry.`);
  };

  // Save School (Create or Update)
  const handleSaveSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    setSchoolFormError(null);

    const cleanName = schoolForm.name.trim();
    if (cleanName.length < 2) {
      setSchoolFormError("Please enter a flight school name (at least 2 characters).");
      return;
    }

    if (!isEditingSchool && schoolForm.createInitialAto) {
      if (!schoolForm.initialAtoName.trim() || !schoolForm.initialAtoEmail.trim()) {
        setSchoolFormError("Please enter both Name and Email for the initial ATO Manager.");
        return;
      }
      if (UserManager.isEmailTaken(schoolForm.initialAtoEmail.trim())) {
        setSchoolFormError(
          `The email "${schoolForm.initialAtoEmail.trim()}" is already in use by another account.`
        );
        return;
      }
    }

    setIsSavingSchool(true);
    try {
      if (isEditingSchool && schoolForm.id) {
        const previousSchool = schools.find((s) => s.id === schoolForm.id);
        const res = await SchoolManager.updateSchool(schoolForm.id, {
          name: cleanName,
          atoNumber: schoolForm.atoNumber.trim() || undefined,
          operatingAirfield: schoolForm.operatingAirfield.trim() || undefined,
          location: schoolForm.location.trim() || undefined,
          contactEmail: schoolForm.contactEmail.trim() || undefined,
          contactPhone: schoolForm.contactPhone.trim() || undefined,
          status: schoolForm.status,
          packageTier: schoolForm.packageTier,
          studentSeatLimit: Number(schoolForm.studentSeatLimit) || 10,
          atoSeatLimit: schoolForm.packageTier === "ATO_ENTERPRISE" ? 9999 : Number(schoolForm.atoSeatLimit) || 5,
          notes: schoolForm.notes.trim() || undefined,
        });

        if (res.error || !res.school) {
          setSchoolFormError(res.error || "Failed to update school.");
          return;
        }

        // Propagate renamed displayName / atoNumber / seat limits / packageTier to associated users
        if (previousSchool) {
          const prevUsers = SchoolManager.getUsersForSchool(previousSchool, users).all;
          const nameChanged = previousSchool.displayName !== res.school.displayName;
          const atoChanged = (previousSchool.atoNumber || "") !== (res.school.atoNumber || "");
          const seatsChanged =
            previousSchool.studentSeatLimit !== res.school.studentSeatLimit ||
            previousSchool.atoSeatLimit !== res.school.atoSeatLimit;
          const tierChanged = previousSchool.packageTier !== res.school.packageTier;

          if (nameChanged || atoChanged || seatsChanged || tierChanged) {
            for (const u of prevUsers) {
              const userPatch: Partial<UserProfile> = {
                flightSchool: res.school.displayName,
                ato_name: res.school.displayName,
                ...(res.school.atoNumber ? { ato_id: res.school.atoNumber } : {}),
                ...(res.school.packageTier && !u.isIndependentStudent
                  ? {
                      packageTier: res.school.packageTier,
                      active_pass_type: res.school.packageTier,
                    }
                  : {}),
              };
              if (u.role === "ATO_MANAGER") {
                userPatch.student_seat_limit = res.school.studentSeatLimit;
                userPatch.ato_seat_limit = res.school.atoSeatLimit;
                if (res.school.operatingAirfield) {
                  userPatch.operatingAirfield = res.school.operatingAirfield;
                }
              }
              UserManager.updateUser(u.id, userPatch, activeAdmin);
            }
          }
        }

        loadLocal();
        setIsSchoolModalOpen(false);
        showToast(`Updated "${res.school.displayName}" (${getPackageDefinition(schoolForm.packageTier).name}) and synced associated users.`);
      } else {
        const res = await SchoolManager.createSchool(
          {
            name: cleanName,
            atoNumber: schoolForm.atoNumber.trim() || undefined,
            operatingAirfield: schoolForm.operatingAirfield.trim() || undefined,
            location: schoolForm.location.trim() || undefined,
            contactEmail: schoolForm.contactEmail.trim() || undefined,
            contactPhone: schoolForm.contactPhone.trim() || undefined,
            status: schoolForm.status,
            packageTier: schoolForm.packageTier,
            studentSeatLimit: Number(schoolForm.studentSeatLimit) || 10,
            atoSeatLimit: schoolForm.packageTier === "ATO_ENTERPRISE" ? 9999 : Number(schoolForm.atoSeatLimit) || 5,
            notes: schoolForm.notes.trim() || undefined,
          },
          activeAdmin
        );

        if (res.error || !res.school) {
          setSchoolFormError(res.error || "Failed to register flight school.");
          return;
        }

        let extraMsg = "";
        if (schoolForm.createInitialAto && schoolForm.initialAtoEmail.trim()) {
          const pwd = schoolForm.initialAtoPassword.trim() || "Rotorcraft2026!";
          try {
            UserManager.createUser(
              {
                name: schoolForm.initialAtoName.trim(),
                email: schoolForm.initialAtoEmail.trim().toLowerCase(),
                password: pwd,
                initialPassword: pwd,
                phone: schoolForm.initialAtoPhone.trim() || schoolForm.contactPhone.trim() || undefined,
                role: "ATO_MANAGER",
                status: "ACTIVE",
                flightSchool: res.school.displayName,
                ato_name: res.school.displayName,
                ato_id: res.school.atoNumber,
                operatingAirfield: res.school.operatingAirfield,
                isSuperAto: true,
                canAddUsers: true,
                student_seat_limit: res.school.studentSeatLimit,
                ato_seat_limit: res.school.atoSeatLimit,
                access_expires_at: "2099-12-31T23:59:59Z",
                access_until_revoked: true,
                active_pass_type: "ATO_BUNDLE",
              },
              activeAdmin
            );
            extraMsg = ` and provisioned Super ATO Manager (${schoolForm.initialAtoEmail.trim()})`;
          } catch (err: any) {
            extraMsg = ` (School saved, but ATO creation failed: ${err?.message || "error"})`;
          }
        }

        loadLocal();
        setIsSchoolModalOpen(false);
        showToast(`Registered "${res.school.displayName}"${extraMsg}.`);
      }
    } finally {
      setIsSavingSchool(false);
    }
  };

  // Toggle School Status (ACTIVE <-> PAUSED)
  const handleToggleSchoolStatus = async (school: RegisteredSchool, nextStatus: SchoolStatus) => {
    const res = await SchoolManager.updateSchool(school.id, { status: nextStatus });
    if (res.error) {
      showToast(`Failed to update status: ${res.error}`);
      return;
    }
    loadLocal();
    showToast(`Set "${school.displayName}" status to ${nextStatus}.`);
  };

  // Confirm Delete School
  const handleConfirmDeleteSchool = async () => {
    if (!deleteModalSchool) return;
    setIsDeletingSchool(true);
    try {
      const target = deleteModalSchool;
      if (unlinkUsersOnDelete) {
        const roster = SchoolManager.getUsersForSchool(target, users).all;
        for (const u of roster) {
          UserManager.updateUser(
            u.id,
            {
              flightSchool: u.role === "STUDENT" ? "Independent / Self-Study" : "",
              ato_name: u.role === "STUDENT" ? "Independent / Self-Study" : "",
              ato_id: undefined,
            },
            activeAdmin
          );
        }
      }

      const res = await SchoolManager.deleteSchool(target.id);
      if (!res.success) {
        showToast(`Failed to delete school: ${res.error || "Unknown error"}`);
        return;
      }

      if (managingSchoolId === target.id) {
        setManagingSchoolId(null);
      }
      setDeleteModalSchool(null);
      loadLocal();
      showToast(
        unlinkUsersOnDelete
          ? `Removed "${target.displayName}" and unlinked associated users.`
          : `Removed "${target.displayName}" from the school registry.`
      );
    } finally {
      setIsDeletingSchool(false);
    }
  };

  // === Associated User Management Handlers ===
  const openManageUsersModal = (school: RegisteredSchool) => {
    setManagingSchoolId(school.id);
    setRosterTab("ALL");
    setRosterSearch("");
    setShowAddNewUserForm(false);
    setShowAssignExistingPanel(false);
    setNewUserForm(EMPTY_NEW_USER_FORM);
    setNewUserError(null);
    setAssignSearch("");
    loadLocal();
    UserManager.fetchUsersFromServer().then(loadLocal);
  };

  const handleCreateUserInSchool = (e: React.FormEvent) => {
    e.preventDefault();
    if (!managingSchool) return;
    setNewUserError(null);

    const cleanName = newUserForm.name.trim();
    const cleanEmail = newUserForm.email.trim().toLowerCase();
    if (!cleanName || !cleanEmail) {
      setNewUserError("Name and Email are required.");
      return;
    }
    if (UserManager.isEmailTaken(cleanEmail)) {
      setNewUserError("A user with this email address already exists.");
      return;
    }

    const pwd = newUserForm.password.trim() || "Rotorcraft2026!";
    const now = Date.now();
    const isPerpetual =
      newUserForm.role === "ATO_MANAGER" || newUserForm.passType === "PERPETUAL";
    const expiresAt = isPerpetual
      ? "2099-12-31T23:59:59Z"
      : newUserForm.passType === "12_MONTH"
      ? new Date(now + 365 * 86400000).toISOString()
      : new Date(now + 180 * 86400000).toISOString();

    try {
      UserManager.createUser(
        {
          name: cleanName,
          email: cleanEmail,
          password: pwd,
          initialPassword: pwd,
          phone: newUserForm.phone.trim() || undefined,
          role: newUserForm.role,
          status: "ACTIVE",
          flightSchool: managingSchool.displayName,
          ato_name: managingSchool.displayName,
          ato_id: managingSchool.atoNumber,
          operatingAirfield:
            newUserForm.role === "ATO_MANAGER" ? managingSchool.operatingAirfield : undefined,
          primaryHelicopter:
            newUserForm.role === "STUDENT" ? newUserForm.primaryHelicopter : undefined,
          splNumber:
            newUserForm.role === "STUDENT"
              ? newUserForm.splNumber.trim() || undefined
              : undefined,
          assignedSubjects:
            newUserForm.role === "STUDENT" ? ALL_PPLH_SUBJECT_CODES : undefined,
          isSuperAto: newUserForm.role === "ATO_MANAGER" ? newUserForm.isSuperAto : false,
          canAddUsers: newUserForm.role === "ATO_MANAGER" ? newUserForm.canAddUsers : false,
          student_seat_limit:
            newUserForm.role === "ATO_MANAGER" ? managingSchool.studentSeatLimit : undefined,
          ato_seat_limit:
            newUserForm.role === "ATO_MANAGER" ? managingSchool.atoSeatLimit : undefined,
          access_expires_at: expiresAt,
          access_until_revoked: isPerpetual,
          active_pass_type:
            newUserForm.role === "ATO_MANAGER" ? "ATO_BUNDLE" : newUserForm.passType,
          isIndependentStudent: false,
          ato_access_status: newUserForm.role === "STUDENT" ? "APPROVED" : undefined,
        },
        activeAdmin
      );

      setNewUserForm(EMPTY_NEW_USER_FORM);
      setShowAddNewUserForm(false);
      loadLocal();
      showToast(`Added ${cleanName} (${newUserForm.role === "ATO_MANAGER" ? "ATO Manager" : "Student"}) to ${managingSchool.name}.`);
    } catch (err: any) {
      setNewUserError(err?.message || "Failed to create user.");
    }
  };

  const handleAssignUserToSchool = (user: UserProfile, targetSchool: RegisteredSchool) => {
    const patch: Partial<UserProfile> = {
      flightSchool: targetSchool.displayName,
      ato_name: targetSchool.displayName,
      ato_id: targetSchool.atoNumber,
    };
    if (user.role === "ATO_MANAGER") {
      patch.student_seat_limit = targetSchool.studentSeatLimit;
      patch.ato_seat_limit = targetSchool.atoSeatLimit;
      if (targetSchool.operatingAirfield) {
        patch.operatingAirfield = targetSchool.operatingAirfield;
      }
    } else if (user.role === "STUDENT") {
      patch.isIndependentStudent = false;
      patch.ato_access_status = "APPROVED";
    }
    UserManager.updateUser(user.id, patch, activeAdmin);
    loadLocal();
    showToast(`Assigned ${user.name} to ${targetSchool.displayName}.`);
  };

  const handleUnlinkUserFromSchool = (user: UserProfile) => {
    UserManager.updateUser(
      user.id,
      {
        flightSchool: user.role === "STUDENT" ? "Independent / Self-Study" : "",
        ato_name: user.role === "STUDENT" ? "Independent / Self-Study" : "",
        ato_id: undefined,
        ...(user.role === "STUDENT" ? { isIndependentStudent: true, ato_access_status: "NONE" } : {}),
      },
      activeAdmin
    );
    loadLocal();
    showToast(`Unlinked ${user.name} from ${managingSchool?.name || "school"}.`);
  };

  const handleChangeUserStatus = (user: UserProfile, status: UserAccessStatus) => {
    UserManager.updateUser(
      user.id,
      {
        status,
        statusUpdatedAt: new Date().toISOString(),
        statusReason:
          status === "ACTIVE"
            ? undefined
            : `Updated to ${status} by Admin via School Management`,
      },
      activeAdmin
    );
    loadLocal();
    showToast(`${user.name} status updated to ${status}.`);
  };

  const handleToggleUserSuperAto = (user: UserProfile) => {
    if (user.role !== "ATO_MANAGER") return;
    const next = !user.isSuperAto;
    UserManager.updateUser(
      user.id,
      { isSuperAto: next, ...(next ? { canAddUsers: true } : {}) },
      activeAdmin
    );
    loadLocal();
    showToast(`${user.name} Super ATO privilege ${next ? "enabled" : "disabled"}.`);
  };

  const handleToggleUserCanAdd = (user: UserProfile) => {
    if (user.role !== "ATO_MANAGER") return;
    const next = !user.canAddUsers;
    UserManager.updateUser(user.id, { canAddUsers: next }, activeAdmin);
    loadLocal();
    showToast(`${user.name} "Can Add Users" permission ${next ? "enabled" : "disabled"}.`);
  };

  const handleDeleteUserFromSchool = (user: UserProfile) => {
    if (
      !window.confirm(
        `Permanently delete user "${user.name}" (${user.email})? This cannot be undone.`
      )
    ) {
      return;
    }
    UserManager.deleteUser(user.id);
    loadLocal();
    showToast(`Deleted user ${user.name}.`);
  };

  const toggleRevealPassword = (userId: string) => {
    setRevealedPasswordIds((prev) => {
      const next = new Set(prev);
      if (next.has(userId)) next.delete(userId);
      else next.add(userId);
      return next;
    });
  };

  const handleCopyPassword = (user: UserProfile) => {
    const pwd = user.password || user.initialPassword || "Rotorcraft2026!";
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(pwd).catch(() => {});
    }
    showToast(`Copied password for ${user.name}.`);
  };

  // Current managing school's roster & assignable users
  const managingRoster = useMemo(() => {
    if (!managingSchool) return { atoManagers: [], students: [], all: [] };
    return SchoolManager.getUsersForSchool(managingSchool, users);
  }, [managingSchool, users]);

  const filteredRoster = useMemo(() => {
    const base =
      rosterTab === "ATO_MANAGER"
        ? managingRoster.atoManagers
        : rosterTab === "STUDENT"
        ? managingRoster.students
        : managingRoster.all;
    const q = rosterSearch.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.splNumber && u.splNumber.toLowerCase().includes(q))
    );
  }, [managingRoster, rosterTab, rosterSearch]);

  const assignableUsers = useMemo(() => {
    if (!managingSchool) return [];
    const currentIds = new Set(managingRoster.all.map((u) => u.id));
    const q = assignSearch.trim().toLowerCase();
    return users
      .filter((u) => u.role !== "ADMIN" && !currentIds.has(u.id))
      .filter((u) => {
        if (!q) return true;
        return (
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          (u.flightSchool && u.flightSchool.toLowerCase().includes(q))
        );
      })
      .slice(0, 100);
  }, [managingSchool, managingRoster.all, users, assignSearch]);

  const previewDisplayName = formatSchoolDisplayName(
    schoolForm.name,
    schoolForm.atoNumber
  );

  return (
    <div className="space-y-6 animate-fadeIn pb-14">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-[100] max-w-md bg-indigo-950 text-white px-4 py-3 rounded-xl shadow-2xl border border-cyan-500/40 flex items-center gap-2.5 text-xs font-semibold animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-6 sm:p-7 shadow-card flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-cyan-100 dark:bg-cyan-950 text-cyan-900 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800">
              ATO REGISTRY
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold">
              Institutional Partner & Seat Pool Control
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-indigo-950 dark:text-white tracking-tight flex items-center gap-2.5">
            <Building2 className="w-7 h-7 text-cyan-500 flex-shrink-0" />
            <span>Registered Flight Schools</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
            Add new SACAA-accredited flight schools, configure seat pools, and manage every school&apos;s associated ATO managers and student cadets from one place.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleSyncAll}
            disabled={isSyncing}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-bold text-xs transition-colors cursor-pointer disabled:opacity-60"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin" : ""}`} />
            <span>{isSyncing ? "Syncing..." : "Sync"}</span>
          </button>

          <Link
            href="/admin/users"
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 text-indigo-900 dark:text-cyan-300 border border-indigo-200 dark:border-indigo-800 font-bold text-xs transition-colors"
          >
            <Users className="w-3.5 h-3.5" />
            <span>All Users Directory</span>
          </Link>

          <button
            type="button"
            onClick={() => openCreateSchoolModal()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-black text-xs transition-all shadow-glow cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add New School</span>
          </button>
        </div>
      </div>

      {/* KPI Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-canvas-border dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs mb-1.5">
            <span>Registered Schools</span>
            <Building2 className="w-4 h-4 text-cyan-500" />
          </div>
          <div className="font-mono text-3xl font-black text-indigo-950 dark:text-white">
            {totalSchools}
          </div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold mt-1">
            {activeSchoolsCount} active partner{activeSchoolsCount === 1 ? "" : "s"}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-canvas-border dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs mb-1.5">
            <span>School ATO Managers</span>
            <ShieldCheck className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="font-mono text-3xl font-black text-indigo-950 dark:text-white">
            {totalAtosAcrossSchools}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold mt-1">
            Chief Instructors & Staff
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-canvas-border dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs mb-1.5">
            <span>Enrolled Students</span>
            <GraduationCap className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="font-mono text-3xl font-black text-indigo-950 dark:text-white">
            {totalStudentsAcrossSchools}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold mt-1">
            Across registered schools
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-canvas-border dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs mb-1.5">
            <span>Student Seat Capacity</span>
            <Users className="w-4 h-4 text-amber-500" />
          </div>
          <div className="font-mono text-3xl font-black text-indigo-950 dark:text-white">
            {totalStudentsAcrossSchools} / {totalAllocatedStudentSeats}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold mt-1">
            Total allocated student seats
          </div>
        </div>
      </div>

      {/* Unregistered Legacy Schools Detected Banner */}
      {unregisteredLegacySchools.length > 0 && (
        <div className="bg-amber-50/90 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800/70 rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-700 dark:text-amber-300 flex-shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-sm font-black text-amber-950 dark:text-amber-200">
                {unregisteredLegacySchools.length} Existing School{unregisteredLegacySchools.length === 1 ? "" : "s"} Found on User Profiles
              </h2>
              <p className="text-xs text-amber-900/80 dark:text-amber-300/80 mt-0.5">
                These flight schools are already referenced by existing users, but haven&apos;t been added to the formal Registered Schools directory yet. Click &quot;Register School&quot; to bring them under central management.
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {unregisteredLegacySchools.map((legacy) => (
              <div
                key={legacy.displayName}
                className="flex items-center justify-between gap-3 bg-white dark:bg-slate-900/90 border border-amber-200 dark:border-amber-800/60 rounded-xl px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-indigo-950 dark:text-white truncate">
                    {legacy.displayName}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {legacy.atoCount} ATO{legacy.atoCount === 1 ? "" : "s"} • {legacy.studentCount} Student{legacy.studentCount === 1 ? "" : "s"}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleQuickRegisterLegacy(legacy)}
                  className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-indigo-950 font-black text-[11px] flex-shrink-0 transition-colors cursor-pointer"
                >
                  Register
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search & Status Filter Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search schools by name, ATO number, airfield, location, or associated user..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
          />
        </div>

        <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
          {(["ALL", "ACTIVE", "PAUSED", "SUSPENDED"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                statusFilter === st
                  ? "bg-white dark:bg-slate-900 text-indigo-950 dark:text-cyan-400 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-indigo-950 dark:hover:text-white"
              }`}
            >
              {st === "ALL" ? "All" : st.charAt(0) + st.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Schools Directory Grid */}
      {filteredSchools.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-12 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center mx-auto">
            <Building2 className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-base font-black text-indigo-950 dark:text-white">
              {schools.length === 0
                ? "No Flight Schools Registered Yet"
                : "No Schools Match Your Filter"}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
              {schools.length === 0
                ? "Register your first flight school (ATO) to configure seat allocations, associate ATO managers, and enroll students."
                : "Try adjusting your search query or status filter."}
            </p>
          </div>
          {schools.length === 0 && (
            <button
              type="button"
              onClick={() => openCreateSchoolModal()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-black text-xs transition-all shadow-glow cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add First Flight School</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filteredSchools.map((school) => {
            const stats = schoolStatsMap.get(school.id) || {
              atoManagers: [],
              students: [],
              all: [],
              activeStudents: 0,
              activeAtos: 0,
            };
            const studentPct = Math.min(
              100,
              Math.round((stats.students.length / Math.max(1, school.studentSeatLimit)) * 100)
            );
            const atoPct = Math.min(
              100,
              Math.round((stats.atoManagers.length / Math.max(1, school.atoSeatLimit)) * 100)
            );

            return (
              <div
                key={school.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-5 sm:p-6 shadow-card hover:border-cyan-400/70 dark:hover:border-cyan-600/70 transition-all flex flex-col justify-between gap-4"
              >
                {/* Top Card Header */}
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => openManageUsersModal(school)}
                      className="flex items-start gap-3 min-w-0 text-left group cursor-pointer"
                    >
                      <div className="w-11 h-11 rounded-xl bg-indigo-950 dark:bg-indigo-900 text-cyan-400 flex items-center justify-center flex-shrink-0 font-black text-sm group-hover:scale-105 transition-transform">
                        <Building2 className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-black text-indigo-950 dark:text-white group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors truncate">
                            {school.name}
                          </h3>
                          {school.atoNumber && (
                            <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-800 dark:text-cyan-300 border border-indigo-200 dark:border-indigo-800">
                              {school.atoNumber}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                          {school.operatingAirfield && (
                            <span className="inline-flex items-center gap-1">
                              <Plane className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />
                              {school.operatingAirfield}
                            </span>
                          )}
                          {school.location && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-slate-400" />
                              {school.location}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>

                    {/* Status Pill */}
                    <span
                      className={`text-[10px] font-mono font-black px-2.5 py-1 rounded-full border flex-shrink-0 ${
                        school.status === "ACTIVE"
                          ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
                          : school.status === "PAUSED"
                          ? "bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800"
                          : "bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800"
                      }`}
                    >
                      {school.status}
                    </span>
                    {(() => {
                      const tier = normalizeSchoolPackageTier(school.packageTier, school.studentSeatLimit);
                      const def = getPackageDefinition(tier);
                      const cls =
                        tier === "ATO_ENTERPRISE"
                          ? "bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800"
                          : tier === "ATO_PRO"
                          ? "bg-cyan-100 dark:bg-cyan-950/60 text-cyan-800 dark:text-cyan-300 border-cyan-300 dark:border-cyan-800"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700";
                      if (isDaniSuperAdmin) {
                        return (
                          <select
                            aria-label={`Change package tier for ${school.name}`}
                            title="Super Admin (Dani Abel): Change or upgrade this flight school's active package"
                            value={tier}
                            onChange={(e) =>
                              handleQuickChangeSchoolPackage(school, e.target.value as SchoolPackageTier)
                            }
                            className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border uppercase cursor-pointer focus:outline-none focus:ring-2 focus:ring-cyan-500 ${cls}`}
                          >
                            <option value="ATO_COHORT">Cohort Pass (10 Seats)</option>
                            <option value="ATO_PRO">Flight School Pro (25 Seats)</option>
                            <option value="ATO_ENTERPRISE">Academy Enterprise (50+ / Unlim. ATO)</option>
                          </select>
                        );
                      }
                      return (
                        <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border uppercase ${cls}`}>
                          {def.badgeText}
                        </span>
                      );
                    })()}
                  </div>

                  {/* Contact Info Row */}
                  {(school.contactEmail || school.contactPhone) && (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/60 rounded-xl px-3 py-2">
                      {school.contactEmail && (
                        <span className="inline-flex items-center gap-1.5">
                          <Mail className="w-3 h-3 text-slate-400" />
                          {school.contactEmail}
                        </span>
                      )}
                      {school.contactPhone && (
                        <span className="inline-flex items-center gap-1.5">
                          <Phone className="w-3 h-3 text-slate-400" />
                          {school.contactPhone}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Seat Pool Progress Bars */}
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-3 border border-slate-100 dark:border-slate-800">
                      <div className="flex items-center justify-between text-[11px] mb-1.5">
                        <span className="font-semibold text-slate-600 dark:text-slate-400">
                          Student Seats
                        </span>
                        <span className="font-mono font-bold text-indigo-950 dark:text-white">
                          {stats.students.filter((u) => !u.isGraduated).length} / {school.studentSeatLimit}
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            studentPct >= 90 ? "bg-rose-500" : "bg-cyan-500"
                          }`}
                          style={{ width: `${studentPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-3 border border-slate-100 dark:border-slate-800">
                      <div className="flex items-center justify-between text-[11px] mb-1.5">
                        <span className="font-semibold text-slate-600 dark:text-slate-400">
                          ATO / Staff Seats
                        </span>
                        <span className="font-mono font-bold text-indigo-950 dark:text-white">
                          {stats.atoManagers.length} / {normalizeSchoolPackageTier(school.packageTier, school.studentSeatLimit) === "ATO_ENTERPRISE" ? "Unlimited" : school.atoSeatLimit}
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            atoPct >= 90 ? "bg-amber-500" : "bg-indigo-500"
                          }`}
                          style={{ width: `${atoPct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Associated Users Preview Chips */}
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="font-semibold">
                        Associated Users ({stats.all.length})
                      </span>
                      <span>
                        {stats.atoManagers.length} ATO • {stats.students.length} Student
                      </span>
                    </div>
                    {stats.all.length === 0 ? (
                      <p className="text-[11px] italic text-slate-400 dark:text-slate-500">
                        No users assigned to this school yet. Click &quot;Manage Users&quot; to add or assign accounts.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {stats.atoManagers.slice(0, 3).map((ato) => (
                          <span
                            key={ato.id}
                            className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/70 text-indigo-800 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-800"
                          >
                            <ShieldCheck className="w-3 h-3 text-indigo-500" />
                            {ato.name}
                          </span>
                        ))}
                        {stats.students.slice(0, 3).map((st) => (
                          <span
                            key={st.id}
                            className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                          >
                            {st.name}
                          </span>
                        ))}
                        {stats.all.length > 6 && (
                          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-lg bg-cyan-50 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300">
                            +{stats.all.length - 6} more
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => openManageUsersModal(school)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-950 hover:bg-indigo-900 dark:bg-cyan-500 dark:hover:bg-cyan-400 text-cyan-400 dark:text-indigo-950 font-black text-xs transition-colors cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>Manage Users ({stats.all.length})</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditSchoolModal(school)}
                      title="Edit School Details"
                      className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>

                    {school.status === "ACTIVE" ? (
                      <button
                        type="button"
                        onClick={() => handleToggleSchoolStatus(school, "PAUSED")}
                        title="Pause School"
                        className="p-2 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/50 dark:hover:bg-amber-900/50 text-amber-700 dark:text-amber-300 transition-colors cursor-pointer"
                      >
                        <PauseCircle className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleToggleSchoolStatus(school, "ACTIVE")}
                        title="Activate School"
                        className="p-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 transition-colors cursor-pointer"
                      >
                        <PlayCircle className="w-4 h-4" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setDeleteModalSchool(school);
                        setUnlinkUsersOnDelete(true);
                      }}
                      title="Delete School"
                      className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 dark:hover:bg-rose-900/50 text-rose-600 dark:text-rose-400 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 1: ADD / EDIT REGISTERED SCHOOL                                 */}
      {/* ===================================================================== */}
      {isSchoolModalOpen && (
        <ModalPortal
          isOpen={isSchoolModalOpen}
          onClose={() => setIsSchoolModalOpen(false)}
          maxWidth="max-w-2xl"
          className="overflow-hidden flex flex-col"
        >
              {/* Modal Header */}
              <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-indigo-950 text-white">
                <div className="flex items-center gap-2.5">
                  <Building2 className="w-5 h-5 text-cyan-400" />
                  <div>
                    <h2 className="text-base font-black">
                      {isEditingSchool ? "Edit Registered Flight School" : "Add New Flight School"}
                    </h2>
                    <p className="text-[11px] text-slate-300">
                      {isEditingSchool
                        ? "Changes to school name, ATO number, or seat limits sync automatically to associated users."
                        : "Register a new ATO partner and optionally provision its primary Super ATO Manager."}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsSchoolModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-indigo-900 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Form */}
              <form onSubmit={handleSaveSchool} className="p-6 overflow-y-auto space-y-4">
                {schoolFormError && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                    <span>{schoolFormError}</span>
                  </div>
                )}

                <div className="grid sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Flight School Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={schoolForm.name}
                      onChange={(e) =>
                        setSchoolForm({ ...schoolForm, name: e.target.value })
                      }
                      placeholder="e.g. Pretoria Helicopter Training Academy"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      SACAA ATO Number
                    </label>
                    <input
                      type="text"
                      value={schoolForm.atoNumber}
                      onChange={(e) =>
                        setSchoolForm({ ...schoolForm, atoNumber: e.target.value })
                      }
                      placeholder="e.g. ATO 0184"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                </div>

                {previewDisplayName && (
                  <div className="text-[11px] bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-600 dark:text-slate-300">
                    Platform Display Label:{" "}
                    <span className="font-bold text-indigo-950 dark:text-cyan-300">
                      {previewDisplayName}
                    </span>
                  </div>
                )}

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Operating Airfield
                    </label>
                    <input
                      type="text"
                      value={schoolForm.operatingAirfield}
                      onChange={(e) =>
                        setSchoolForm({
                          ...schoolForm,
                          operatingAirfield: e.target.value,
                        })
                      }
                      placeholder="e.g. Wonderboom Airport (FAWB)"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      City / Location
                    </label>
                    <input
                      type="text"
                      value={schoolForm.location}
                      onChange={(e) =>
                        setSchoolForm({ ...schoolForm, location: e.target.value })
                      }
                      placeholder="e.g. Pretoria, Gauteng"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      School Contact Email
                    </label>
                    <input
                      type="email"
                      value={schoolForm.contactEmail}
                      onChange={(e) =>
                        setSchoolForm({ ...schoolForm, contactEmail: e.target.value })
                      }
                      placeholder="ops@flightschool.co.za"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      School Contact Phone
                    </label>
                    <input
                      type="text"
                      value={schoolForm.contactPhone}
                      onChange={(e) =>
                        setSchoolForm({ ...schoolForm, contactPhone: e.target.value })
                      }
                      placeholder="+27 12 555 0190"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Active Flight School Package Tier{" "}
                    <span className="text-[10px] font-mono text-cyan-600 dark:text-cyan-400">
                      (Super Admin: Dani Abel)
                    </span>
                  </label>
                  <select
                    disabled={!isDaniSuperAdmin}
                    value={schoolForm.packageTier}
                    onChange={(e) => {
                      const nextTier = e.target.value as SchoolPackageTier;
                      const defaults = getDefaultSeatsForSchoolTier(nextTier);
                      setSchoolForm({
                        ...schoolForm,
                        packageTier: nextTier,
                        studentSeatLimit: defaults.studentSeatLimit,
                        atoSeatLimit: defaults.atoSeatLimit,
                      });
                    }}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    <option value="ATO_COHORT">Student Cohort Pass — 10 Student Seats (R 14,500)</option>
                    <option value="ATO_PRO">Flight School Pro — 25 Student Seats, Branding, Analytics, Priority Support, Seat Reallocation (R 32,500)</option>
                    <option value="ATO_ENTERPRISE">Academy Enterprise — 50+ Student Seats, Unlimited Instructors, Question Bank Ingestion, FMS API, Briefings</option>
                  </select>
                </div>

                <div className="grid sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Student Seat Limit
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={5000}
                      value={schoolForm.studentSeatLimit}
                      onChange={(e) =>
                        setSchoolForm({
                          ...schoolForm,
                          studentSeatLimit: Math.max(1, parseInt(e.target.value || "1", 10)),
                        })
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      ATO / Staff Seat Limit {schoolForm.packageTier === "ATO_ENTERPRISE" ? "(Unlimited)" : ""}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={9999}
                      disabled={schoolForm.packageTier === "ATO_ENTERPRISE"}
                      value={schoolForm.atoSeatLimit}
                      onChange={(e) =>
                        setSchoolForm({
                          ...schoolForm,
                          atoSeatLimit: Math.max(1, parseInt(e.target.value || "1", 10)),
                        })
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500 disabled:opacity-60"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      School Status
                    </label>
                    <select
                      value={schoolForm.status}
                      onChange={(e) =>
                        setSchoolForm({
                          ...schoolForm,
                          status: e.target.value as SchoolStatus,
                        })
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500 cursor-pointer"
                    >
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="PAUSED">PAUSED</option>
                      <option value="SUSPENDED">SUSPENDED</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Internal Admin Notes
                  </label>
                  <textarea
                    rows={2}
                    value={schoolForm.notes}
                    onChange={(e) =>
                      setSchoolForm({ ...schoolForm, notes: e.target.value })
                    }
                    placeholder="Optional notes on contract terms, billing contact, or accreditation renewal..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>

                {/* Optional Initial Super ATO Provisioning (only when creating a new school) */}
                {!isEditingSchool && (
                  <div className="p-4 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/70 space-y-3">
                    <label className="flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={schoolForm.createInitialAto}
                        onChange={(e) =>
                          setSchoolForm({
                            ...schoolForm,
                            createInitialAto: e.target.checked,
                          })
                        }
                        className="w-4 h-4 rounded accent-cyan-500"
                      />
                      <span className="text-xs font-bold text-indigo-950 dark:text-cyan-200">
                        Also create an initial Super ATO Manager account for this school
                      </span>
                    </label>

                    {schoolForm.createInitialAto && (
                      <div className="grid sm:grid-cols-2 gap-3 pt-1">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                            ATO Manager Full Name *
                          </label>
                          <input
                            type="text"
                            required={schoolForm.createInitialAto}
                            value={schoolForm.initialAtoName}
                            onChange={(e) =>
                              setSchoolForm({
                                ...schoolForm,
                                initialAtoName: e.target.value,
                              })
                            }
                            placeholder="Capt. Johan van der Merwe"
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                            ATO Manager Email *
                          </label>
                          <input
                            type="email"
                            required={schoolForm.createInitialAto}
                            value={schoolForm.initialAtoEmail}
                            onChange={(e) =>
                              setSchoolForm({
                                ...schoolForm,
                                initialAtoEmail: e.target.value,
                              })
                            }
                            placeholder="cfi@flightschool.co.za"
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                            Initial Password (default: Rotorcraft2026!)
                          </label>
                          <div className="relative">
                            <input
                              type={showInitialAtoPassword ? "text" : "password"}
                              value={schoolForm.initialAtoPassword}
                              onChange={(e) =>
                                setSchoolForm({
                                  ...schoolForm,
                                  initialAtoPassword: e.target.value,
                                })
                              }
                              placeholder="Rotorcraft2026!"
                              className="w-full px-3 py-2 pr-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                            />
                            <button
                              type="button"
                              onClick={() => setShowInitialAtoPassword((v) => !v)}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                            >
                              {showInitialAtoPassword ? (
                                <EyeOff className="w-3.5 h-3.5" />
                              ) : (
                                <Eye className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                            Phone (Optional)
                          </label>
                          <input
                            type="text"
                            value={schoolForm.initialAtoPhone}
                            onChange={(e) =>
                              setSchoolForm({
                                ...schoolForm,
                                initialAtoPhone: e.target.value,
                              })
                            }
                            placeholder="+27 82 555 0100"
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setIsSchoolModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingSchool}
                    className="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-black text-xs shadow-glow cursor-pointer disabled:opacity-60"
                  >
                    {isSavingSchool
                      ? "Saving..."
                      : isEditingSchool
                      ? "Save School Changes"
                      : "Register Flight School"}
                  </button>
                </div>
              </form>
        </ModalPortal>
      )}

      {/* ===================================================================== */}
      {/* MODAL 2: MANAGE ASSOCIATED USERS FOR A SCHOOL                         */}
      {/* ===================================================================== */}
      {managingSchool && (
        <ModalPortal
          isOpen={Boolean(managingSchool)}
          onClose={() => setManagingSchoolId(null)}
          maxWidth="max-w-5xl"
          className="overflow-hidden flex flex-col"
        >
              {/* Header */}
              <div className="px-6 py-4 bg-indigo-950 text-white flex items-center justify-between gap-4 border-b border-indigo-900">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Building2 className="w-5 h-5 text-cyan-400 flex-shrink-0" />
                    <h2 className="text-base sm:text-lg font-black truncate">
                      {managingSchool.displayName}
                    </h2>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                      Students: {managingRoster.students.length} / {managingSchool.studentSeatLimit}
                    </span>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-indigo-800 text-indigo-200 border border-indigo-700">
                      ATO Staff: {managingRoster.atoManagers.length} / {managingSchool.atoSeatLimit}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    Add new users, assign existing users, adjust ATO privileges, change access status, or transfer users to another school.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setManagingSchoolId(null)}
                  className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-indigo-900 transition-colors cursor-pointer flex-shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Action Toolbar */}
              <div className="px-6 py-3.5 bg-slate-50 dark:bg-slate-900/90 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 bg-slate-200/70 dark:bg-slate-800 p-1 rounded-xl">
                  {[
                    { id: "ALL" as const, label: `All (${managingRoster.all.length})` },
                    { id: "ATO_MANAGER" as const, label: `ATO Managers (${managingRoster.atoManagers.length})` },
                    { id: "STUDENT" as const, label: `Students (${managingRoster.students.length})` },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setRosterTab(tab.id)}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                        rosterTab === tab.id
                          ? "bg-white dark:bg-slate-900 text-indigo-950 dark:text-cyan-400 shadow-xs"
                          : "text-slate-600 dark:text-slate-400"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddNewUserForm((v) => !v);
                      setShowAssignExistingPanel(false);
                      setNewUserError(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-black text-xs transition-colors cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Add New User</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowAssignExistingPanel((v) => !v);
                      setShowAddNewUserForm(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-cyan-300 font-bold text-xs transition-colors cursor-pointer"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5" />
                    <span>Assign Existing User</span>
                  </button>
                </div>
              </div>

              {/* Scrollable Body */}
              <div className="p-6 overflow-y-auto flex-1 space-y-5">
                {/* Inline Panel A: Add New User to This School */}
                {showAddNewUserForm && (
                  <form
                    onSubmit={handleCreateUserInSchool}
                    className="p-4 sm:p-5 rounded-2xl bg-cyan-50/60 dark:bg-cyan-950/20 border-2 border-cyan-300 dark:border-cyan-800 space-y-4 animate-fadeIn"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-black text-indigo-950 dark:text-cyan-200 uppercase tracking-wider flex items-center gap-1.5">
                        <UserPlus className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                        <span>Provision New User under {managingSchool.name}</span>
                      </h3>
                      <button
                        type="button"
                        onClick={() => setShowAddNewUserForm(false)}
                        className="text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {newUserError && (
                      <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold">
                        {newUserError}
                      </div>
                    )}

                    <div className="grid sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                          Role *
                        </label>
                        <select
                          value={newUserForm.role}
                          onChange={(e) =>
                            setNewUserForm({
                              ...newUserForm,
                              role: e.target.value as "STUDENT" | "ATO_MANAGER",
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white cursor-pointer"
                        >
                          <option value="STUDENT">Student Cadet</option>
                          <option value="ATO_MANAGER">ATO Manager / Instructor</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                          Full Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={newUserForm.name}
                          onChange={(e) =>
                            setNewUserForm({ ...newUserForm, name: e.target.value })
                          }
                          placeholder="Full Name"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                          Email Address *
                        </label>
                        <input
                          type="email"
                          required
                          value={newUserForm.email}
                          onChange={(e) =>
                            setNewUserForm({ ...newUserForm, email: e.target.value })
                          }
                          placeholder="user@school.co.za"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                          Password (default: Rotorcraft2026!)
                        </label>
                        <div className="relative">
                          <input
                            type={showNewUserPassword ? "text" : "password"}
                            value={newUserForm.password}
                            onChange={(e) =>
                              setNewUserForm({ ...newUserForm, password: e.target.value })
                            }
                            placeholder="Rotorcraft2026!"
                            className="w-full px-3 py-2 pr-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                          />
                          <button
                            type="button"
                            onClick={() => setShowNewUserPassword((v) => !v)}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer"
                          >
                            {showNewUserPassword ? (
                              <EyeOff className="w-3.5 h-3.5" />
                            ) : (
                              <Eye className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                          Phone
                        </label>
                        <input
                          type="text"
                          value={newUserForm.phone}
                          onChange={(e) =>
                            setNewUserForm({ ...newUserForm, phone: e.target.value })
                          }
                          placeholder="+27 82 555 0123"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                        />
                      </div>

                      {newUserForm.role === "STUDENT" ? (
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                            Access Pass
                          </label>
                          <select
                            value={newUserForm.passType}
                            onChange={(e) =>
                              setNewUserForm({
                                ...newUserForm,
                                passType: e.target.value as NewSchoolUserForm["passType"],
                              })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white cursor-pointer"
                          >
                            <option value="ATO_BUNDLE">ATO Bundle (6 Months)</option>
                            <option value="6_MONTH">6 Month Pass</option>
                            <option value="12_MONTH">12 Month Pass</option>
                            <option value="PERPETUAL">Active Until Revoked</option>
                          </select>
                        </div>
                      ) : (
                        <div className="flex flex-col justify-center gap-2 pt-2">
                          <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={newUserForm.isSuperAto}
                              onChange={(e) =>
                                setNewUserForm({
                                  ...newUserForm,
                                  isSuperAto: e.target.checked,
                                  canAddUsers: e.target.checked ? true : newUserForm.canAddUsers,
                                })
                              }
                              className="w-4 h-4 accent-cyan-500"
                            />
                            <span>Super ATO Privilege</span>
                          </label>
                          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={newUserForm.canAddUsers}
                              onChange={(e) =>
                                setNewUserForm({
                                  ...newUserForm,
                                  canAddUsers: e.target.checked,
                                })
                              }
                              className="w-4 h-4 accent-cyan-500"
                            />
                            <span>Can Add Users</span>
                          </label>
                        </div>
                      )}
                    </div>

                    {newUserForm.role === "STUDENT" && (
                      <div className="grid sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                            SPL Number (Optional)
                          </label>
                          <input
                            type="text"
                            value={newUserForm.splNumber}
                            onChange={(e) =>
                              setNewUserForm({ ...newUserForm, splNumber: e.target.value })
                            }
                            placeholder="SACAA-SPL-084920"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                            Primary Helicopter
                          </label>
                          <select
                            value={newUserForm.primaryHelicopter}
                            onChange={(e) =>
                              setNewUserForm({
                                ...newUserForm,
                                primaryHelicopter: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white cursor-pointer"
                          >
                            {HELICOPTER_OPTIONS.map((h) => (
                              <option key={h} value={h}>
                                {h}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    )}

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowAddNewUserForm(false)}
                        className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-black text-xs cursor-pointer"
                      >
                        Create & Assign to School
                      </button>
                    </div>
                  </form>
                )}

                {/* Inline Panel B: Assign Existing User to This School */}
                {showAssignExistingPanel && (
                  <div className="p-4 sm:p-5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 space-y-3 animate-fadeIn">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-black text-indigo-950 dark:text-indigo-200 uppercase tracking-wider flex items-center gap-1.5">
                        <ArrowRightLeft className="w-4 h-4 text-indigo-600 dark:text-cyan-400" />
                        <span>Assign Existing Platform User to {managingSchool.name}</span>
                      </h3>
                      <button
                        type="button"
                        onClick={() => setShowAssignExistingPanel(false)}
                        className="text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={assignSearch}
                        onChange={(e) => setAssignSearch(e.target.value)}
                        placeholder="Search existing students or ATO managers by name, email, or current school..."
                        className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                      />
                    </div>

                    {assignableUsers.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400 italic py-2">
                        No other students or ATO managers available to assign.
                      </p>
                    ) : (
                      <div className="max-h-52 overflow-y-auto divide-y divide-indigo-100 dark:divide-indigo-900/60 bg-white dark:bg-slate-900 rounded-xl border border-indigo-100 dark:border-indigo-900">
                        {assignableUsers.map((u) => (
                          <div
                            key={u.id}
                            className="px-3.5 py-2.5 flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-indigo-950 dark:text-white truncate">
                                  {u.name}
                                </span>
                                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                  {u.role === "ATO_MANAGER" ? "ATO" : "STUDENT"}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                {u.email} • Current: {u.flightSchool || "Unassigned / Independent"}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleAssignUserToSchool(u, managingSchool)}
                              className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-black text-[11px] flex-shrink-0 cursor-pointer"
                            >
                              Assign
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Roster Search */}
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={rosterSearch}
                    onChange={(e) => setRosterSearch(e.target.value)}
                    placeholder="Filter associated users by name, email, or SPL number..."
                    className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>

                {/* Associated Users Table / List */}
                {filteredRoster.length === 0 ? (
                  <div className="text-center py-10 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                    <Users className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                    <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                      No associated users found in this view.
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Use &quot;Add New User&quot; or &quot;Assign Existing User&quot; above to associate accounts with {managingSchool.name}.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {filteredRoster.map((u) => {
                      const status = u.status || "ACTIVE";
                      const isPwdVisible = revealedPasswordIds.has(u.id);
                      const pwdDisplay = u.password || u.initialPassword || "Rotorcraft2026!";

                      return (
                        <div
                          key={u.id}
                          className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/50 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-bold text-indigo-950 dark:text-white">
                                {u.name}
                              </span>
                              <span
                                className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                                  u.role === "ATO_MANAGER"
                                    ? "bg-indigo-100 dark:bg-indigo-900 text-indigo-800 dark:text-indigo-200"
                                    : "bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300"
                                }`}
                              >
                                {u.role === "ATO_MANAGER"
                                  ? u.isSuperAto
                                    ? "SUPER ATO"
                                    : "ATO MANAGER"
                                  : "STUDENT"}
                              </span>
                              <span
                                className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                                  status === "ACTIVE"
                                    ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300"
                                    : status === "PAUSED"
                                    ? "bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300"
                                    : "bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300"
                                }`}
                              >
                                {status}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                              <span>{u.email}</span>
                              {u.splNumber && <span className="font-mono">SPL: {u.splNumber}</span>}
                              <span className="inline-flex items-center gap-1 font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                                {isPwdVisible ? pwdDisplay : "••••••••"}
                                <button
                                  type="button"
                                  onClick={() => toggleRevealPassword(u.id)}
                                  title={isPwdVisible ? "Hide password" : "Reveal password"}
                                  className="hover:text-cyan-500 cursor-pointer"
                                >
                                  {isPwdVisible ? (
                                    <EyeOff className="w-3 h-3" />
                                  ) : (
                                    <Eye className="w-3 h-3" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleCopyPassword(u)}
                                  title="Copy password"
                                  className="hover:text-cyan-500 cursor-pointer"
                                >
                                  <Copy className="w-3 h-3" />
                                </button>
                              </span>
                            </div>

                            {/* ATO Privilege Toggles */}
                            {u.role === "ATO_MANAGER" && (
                              <div className="flex flex-wrap items-center gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() => handleToggleUserSuperAto(u)}
                                  className={`text-[10px] font-bold px-2 py-1 rounded-lg border transition-colors cursor-pointer ${
                                    u.isSuperAto
                                      ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300"
                                      : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400"
                                  }`}
                                >
                                  Super ATO: {u.isSuperAto ? "ON" : "OFF"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleToggleUserCanAdd(u)}
                                  className={`text-[10px] font-bold px-2 py-1 rounded-lg border transition-colors cursor-pointer ${
                                    u.canAddUsers
                                      ? "bg-cyan-50 dark:bg-cyan-950/60 border-cyan-300 dark:border-cyan-700 text-cyan-700 dark:text-cyan-300"
                                      : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400"
                                  }`}
                                >
                                  Can Add Users: {u.canAddUsers ? "ON" : "OFF"}
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Per-User Quick Controls */}
                          <div className="flex flex-wrap items-center gap-1.5 flex-shrink-0">
                            {/* Reassign to another school */}
                            {schools.length > 1 && (
                              <select
                                aria-label={`Move ${u.name} to another school`}
                                defaultValue=""
                                onChange={(e) => {
                                  const target = schools.find((s) => s.id === e.target.value);
                                  if (target) {
                                    handleAssignUserToSchool(u, target);
                                  }
                                  e.target.value = "";
                                }}
                                className="px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                              >
                                <option value="" disabled>
                                  Move to school...
                                </option>
                                {schools
                                  .filter((s) => s.id !== managingSchool.id)
                                  .map((s) => (
                                    <option key={s.id} value={s.id}>
                                      {s.displayName}
                                    </option>
                                  ))}
                              </select>
                            )}

                            {/* Status Toggle */}
                            {status !== "ACTIVE" ? (
                              <button
                                type="button"
                                onClick={() => handleChangeUserStatus(u, "ACTIVE")}
                                title="Activate User"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold cursor-pointer"
                              >
                                <PlayCircle className="w-3.5 h-3.5" />
                                <span>Activate</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleChangeUserStatus(u, "PAUSED")}
                                title="Pause User"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 text-[11px] font-bold cursor-pointer"
                              >
                                <PauseCircle className="w-3.5 h-3.5" />
                                <span>Pause</span>
                              </button>
                            )}

                            {status !== "SUSPENDED" && (
                              <button
                                type="button"
                                onClick={() => handleChangeUserStatus(u, "SUSPENDED")}
                                title="Suspend User"
                                className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 cursor-pointer"
                              >
                                <Ban className="w-3.5 h-3.5" />
                              </button>
                            )}

                            {/* Unlink from school */}
                            <button
                              type="button"
                              onClick={() => handleUnlinkUserFromSchool(u)}
                              title="Unlink from this school (keeps user account)"
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                            >
                              <UserMinus className="w-3.5 h-3.5" />
                            </button>

                            {/* Permanently Delete User */}
                            <button
                              type="button"
                              onClick={() => handleDeleteUserFromSchool(u)}
                              title="Permanently Delete User"
                              className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-between">
                <Link
                  href="/admin/users"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-600 dark:text-cyan-400 hover:underline"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open Full User Management Directory</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setManagingSchoolId(null)}
                  className="px-4 py-2 rounded-xl bg-indigo-950 hover:bg-indigo-900 text-white font-bold text-xs cursor-pointer"
                >
                  Done
                </button>
              </div>
        </ModalPortal>
      )}

      {/* ===================================================================== */}
      {/* MODAL 3: DELETE SCHOOL CONFIRMATION                                   */}
      {/* ===================================================================== */}
      {deleteModalSchool && (
        <ModalPortal
          isOpen={Boolean(deleteModalSchool)}
          onClose={() => setDeleteModalSchool(null)}
          maxWidth="max-w-md"
          className="p-6 space-y-4 border-rose-200 dark:border-rose-900"
        >
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-rose-100 dark:bg-rose-950 text-rose-600 dark:text-rose-400 flex-shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-indigo-950 dark:text-white">
                    Remove Registered School?
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                    You are removing{" "}
                    <strong className="text-indigo-950 dark:text-white">
                      {deleteModalSchool.displayName}
                    </strong>{" "}
                    from the registered schools directory.
                  </p>
                </div>
              </div>

              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={unlinkUsersOnDelete}
                  onChange={(e) => setUnlinkUsersOnDelete(e.target.checked)}
                  className="w-4 h-4 mt-0.5 accent-rose-600"
                />
                <span className="text-xs text-slate-700 dark:text-slate-300">
                  Unlink associated users from this school (students become{" "}
                  <strong>Independent / Self-Study</strong>; user accounts are preserved).
                </span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDeleteModalSchool(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isDeletingSchool}
                  onClick={handleConfirmDeleteSchool}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs cursor-pointer disabled:opacity-60"
                >
                  {isDeletingSchool ? "Removing..." : "Remove School"}
                </button>
              </div>
        </ModalPortal>
      )}
    </div>
  );
}
