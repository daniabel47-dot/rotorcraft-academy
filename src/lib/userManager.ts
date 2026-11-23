import { UserProfile, UserAccessStatus, UserRole, SubjectCode } from "@/types";
import { ProfileManager } from "./profileManager";
import { TelemetryManager } from "./telemetry";

const USERS_STORAGE_KEY = "rotorcraft_all_users";
const ACTIVE_ATO_ID_KEY = "rotorcraft_active_ato_id";
const ACTIVE_ADMIN_ID_KEY = "rotorcraft_active_admin_id";

export const DEMO_USER_IDS = new Set<string>([
  "usr_student_01",
  "usr_student_02",
  "usr_student_03",
  "usr_student_04",
  "usr_student_05",
  "usr_student_06",
  "usr_student_07",
  "usr_ato_01",
  "usr_ato_02",
  "usr_ato_03",
  "usr_admin_01",
  "usr_admin_02",
]);

export const DEMO_STUDENT_OR_ATO_IDS = new Set<string>([
  "usr_student_01",
  "usr_student_02",
  "usr_student_03",
  "usr_student_04",
  "usr_student_05",
  "usr_student_06",
  "usr_student_07",
  "usr_ato_01",
  "usr_ato_02",
  "usr_ato_03",
]);

export const INITIAL_SYSTEM_USERS: UserProfile[] = [
  {
    id: "usr_student_01",
    name: "Christiaan van der Merwe",
    email: "c.vandermerwe@gmail.com",
    role: "STUDENT",
    status: "ACTIVE",
    isDemo: true,
    phone: "+27 82 555 9182",
    splNumber: "SACAA-SPL-084920",
    ato_id: "ATO_0184",
    ato_name: "Pretoria Helicopter Training Academy",
    flightSchool: "Pretoria Helicopter Training Academy [ATO 0184]",
    primaryHelicopter: "Robinson R44 Raven II",
    targetExamDate: "2026-12-15",
    themePreference: "light",
    targetPassMark: 85,
    avatarInitials: "CM",
    bio: "PPL(H) rotary flight candidate preparing for SACAA ground theory examinations.",
    access_expires_at: new Date(Date.now() + 7 * 86400000).toISOString(),
    access_until_revoked: false,
    active_pass_type: "FULL_ACCESS",
    student_flight_hours: 24.5,
    readiness_status: "APPROACHING",
    password: "Rotorcraft2026!",
    initialPassword: "Rotorcraft2026!",
    createdAt: "2026-09-15T08:00:00Z",
    lastLoginAt: "2026-11-12T09:30:00Z",
  },
  {
    id: "usr_student_02",
    name: "Nandi Khumalo",
    email: "nandi.k@aviation.co.za",
    role: "STUDENT",
    status: "ACTIVE",
    isDemo: true,
    phone: "+27 71 444 8291",
    splNumber: "SACAA-SPL-091244",
    ato_id: "ATO_0192",
    ato_name: "Cape Town Helicopters Flight Academy",
    flightSchool: "Cape Town Helicopters Flight Academy [ATO 0192]",
    primaryHelicopter: "Bell 206B JetRanger",
    targetExamDate: "2026-12-28",
    avatarInitials: "NK",
    bio: "Commercial-track rotary pilot student completing PPL(H) ground school prerequisites.",
    access_expires_at: new Date(Date.now() + 112 * 86400000).toISOString(),
    access_until_revoked: false,
    active_pass_type: "FULL_ACCESS",
    student_flight_hours: 31.0,
    readiness_status: "EXAM_READY",
    password: "Rotorcraft2026!",
    initialPassword: "Rotorcraft2026!",
    createdAt: "2026-10-01T10:15:00Z",
    lastLoginAt: "2026-11-11T16:45:00Z",
  },
  {
    id: "usr_student_03",
    name: "Liam O'Connor",
    email: "liam.oc@outlook.com",
    role: "STUDENT",
    status: "PAUSED",
    isDemo: true,
    statusReason: "Cadet taking temporary medical leave during SPL renewal with SACAA aero-medical committee.",
    statusUpdatedAt: "2026-11-05T14:20:00Z",
    phone: "+27 83 222 1948",
    splNumber: "SACAA-SPL-077519",
    ato_id: "ATO_0140",
    ato_name: "Hover Dynamics Flight Training",
    flightSchool: "Hover Dynamics Flight Training [ATO 0140]",
    primaryHelicopter: "Robinson R22 Beta II",
    targetExamDate: "2027-02-10",
    avatarInitials: "LO",
    bio: "PPL(H) student. Access paused during aeromedical review.",
    access_expires_at: new Date(Date.now() + 45 * 86400000).toISOString(),
    access_until_revoked: false,
    active_pass_type: "FULL_ACCESS",
    student_flight_hours: 18.5,
    readiness_status: "NOT_READY",
    password: "Rotorcraft2026!",
    initialPassword: "Rotorcraft2026!",
    createdAt: "2026-10-20T11:00:00Z",
    lastLoginAt: "2026-11-04T08:12:00Z",
  },
  {
    id: "usr_student_04",
    name: "Pieter Du Plessis",
    email: "p.duplessis@flyheli.co.za",
    role: "STUDENT",
    status: "ACTIVE",
    isDemo: true,
    phone: "+27 82 890 3341",
    splNumber: "SACAA-SPL-083110",
    ato_id: "ATO_0184",
    ato_name: "Pretoria Helicopter Training Academy",
    flightSchool: "Pretoria Helicopter Training Academy [ATO 0184]",
    primaryHelicopter: "Guimbal Cabri G2",
    targetExamDate: "2026-11-30",
    avatarInitials: "PD",
    bio: "High-cadence cadet targeting all 8 SACAA theoretical exams in one sitting.",
    access_expires_at: new Date(Date.now() + 85 * 86400000).toISOString(),
    access_until_revoked: false,
    active_pass_type: "FULL_ACCESS",
    student_flight_hours: 36.0,
    readiness_status: "APPROACHING",
    password: "Rotorcraft2026!",
    initialPassword: "Rotorcraft2026!",
    createdAt: "2026-08-10T09:00:00Z",
    lastLoginAt: "2026-11-12T07:55:00Z",
  },
  {
    id: "usr_student_05",
    name: "Kagiso Molefe",
    email: "k.molefe@starlite.co.za",
    role: "STUDENT",
    status: "PAUSED",
    isDemo: true,
    statusReason: "Pass expired (0 days remaining). Automatically paused. ATO renewal required.",
    statusUpdatedAt: "2026-11-13T10:00:00Z",
    phone: "+27 76 312 9081",
    splNumber: "SACAA-SPL-094002",
    ato_id: "ATO_0014",
    ato_name: "Starlite Aviation Academy",
    flightSchool: "Starlite Aviation Academy [ATO 0014]",
    primaryHelicopter: "Schweizer S300C",
    targetExamDate: "2027-01-15",
    avatarInitials: "KM",
    bio: "Cadet account pass expired. Awaiting ATO pass renewal.",
    access_expires_at: new Date(Date.now() - 2 * 86400000).toISOString(),
    access_until_revoked: false,
    active_pass_type: "FULL_ACCESS",
    student_flight_hours: 12.0,
    readiness_status: "NOT_READY",
    password: "Rotorcraft2026!",
    initialPassword: "Rotorcraft2026!",
    createdAt: "2026-09-01T14:30:00Z",
    lastLoginAt: "2026-11-06T13:40:00Z",
  },
  {
    id: "usr_student_06",
    name: "Zandile Mthembu",
    email: "zandile.m@durbanheli.co.za",
    role: "STUDENT",
    status: "ACTIVE",
    isDemo: true,
    phone: "+27 84 602 1199",
    splNumber: "SACAA-SPL-088734",
    ato_id: "ATO_0210",
    ato_name: "Durban Helicopter Flight School",
    flightSchool: "Durban Helicopter Flight School [ATO 0210]",
    primaryHelicopter: "Robinson R44 Raven II",
    targetExamDate: "2027-01-20",
    avatarInitials: "ZM",
    bio: "PPL(H) coastal operations specialist focusing on MET(H) and Navigation.",
    access_expires_at: "2099-12-31T23:59:59Z",
    access_until_revoked: true,
    active_pass_type: "FULL_ACCESS",
    student_flight_hours: 28.5,
    readiness_status: "APPROACHING",
    password: "Rotorcraft2026!",
    initialPassword: "Rotorcraft2026!",
    createdAt: "2026-07-20T08:30:00Z",
    lastLoginAt: "2026-11-10T15:20:00Z",
  },
  {
    id: "usr_student_07",
    name: "Willem Steyn",
    email: "willem.s@base4.co.za",
    role: "STUDENT",
    status: "ACTIVE",
    isDemo: true,
    phone: "+27 82 109 4522",
    splNumber: "SACAA-SPL-095512",
    ato_id: "ATO_0098",
    ato_name: "Base 4 Aviation Academy",
    flightSchool: "Base 4 Aviation Academy [ATO 0098]",
    primaryHelicopter: "Airbus H125 (AS350 B3e)",
    targetExamDate: "2026-12-10",
    avatarInitials: "WS",
    bio: "Turbine transition candidate completing rotary ground school syllabus.",
    access_expires_at: "2099-12-31T23:59:59Z",
    access_until_revoked: true,
    active_pass_type: "FULL_ACCESS",
    student_flight_hours: 42.0,
    readiness_status: "EXAM_READY",
    password: "Rotorcraft2026!",
    initialPassword: "Rotorcraft2026!",
    createdAt: "2026-06-15T10:00:00Z",
    lastLoginAt: "2026-11-11T18:10:00Z",
  },
  {
    id: "usr_ato_01",
    name: "Capt. Mark Thorne (CFI)",
    email: "cfi@pretoriahelicopters.co.za",
    role: "ATO_MANAGER",
    status: "ACTIVE",
    isDemo: true,
    phone: "+27 82 999 1100",
    ato_id: "ATO_0184",
    ato_name: "Pretoria Helicopter Training Academy",
    flightSchool: "Pretoria Helicopter Training Academy [ATO 0184]",
    avatarInitials: "MT",
    bio: "Chief Flight Instructor overseeing 14 PPL(H) rotary flight cadets.",
    access_expires_at: "2099-12-31T23:59:59Z",
    access_until_revoked: true,
    active_pass_type: "ATO_BUNDLE",
    canAddUsers: true,
    password: "Rotorcraft2026!",
    initialPassword: "Rotorcraft2026!",
    createdAt: "2026-01-10T08:00:00Z",
    lastLoginAt: "2026-11-12T08:45:00Z",
  },
  {
    id: "usr_ato_02",
    name: "Sonja Becker (Head of Training)",
    email: "training@cthelicopters.co.za",
    role: "ATO_MANAGER",
    status: "ACTIVE",
    isDemo: true,
    phone: "+27 83 711 5020",
    ato_id: "ATO_0192",
    ato_name: "Cape Town Helicopters Flight Academy",
    flightSchool: "Cape Town Helicopters Flight Academy [ATO 0192]",
    avatarInitials: "SB",
    bio: "Director of Ground Training, Cape Town coastal rotary academy.",
    access_expires_at: "2099-12-31T23:59:59Z",
    access_until_revoked: true,
    active_pass_type: "ATO_BUNDLE",
    canAddUsers: true,
    password: "Rotorcraft2026!",
    initialPassword: "Rotorcraft2026!",
    createdAt: "2026-02-01T09:00:00Z",
    lastLoginAt: "2026-11-11T14:15:00Z",
  },
  {
    id: "usr_ato_03",
    name: "Gerhard Botha (ATO Manager)",
    email: "manager@hoverdynamics.co.za",
    role: "ATO_MANAGER",
    status: "PAUSED",
    isDemo: true,
    statusReason: "ATO license renewal pending SACAA annual facility audit and accreditation sign-off.",
    statusUpdatedAt: "2026-11-01T09:00:00Z",
    phone: "+27 82 443 8912",
    ato_id: "ATO_0140",
    ato_name: "Hover Dynamics Flight Training",
    flightSchool: "Hover Dynamics Flight Training [ATO 0140]",
    avatarInitials: "GB",
    bio: "ATO Ground School Administrator.",
    access_expires_at: "2099-12-31T23:59:59Z",
    access_until_revoked: true,
    active_pass_type: "ATO_BUNDLE",
    canAddUsers: false,
    password: "Rotorcraft2026!",
    initialPassword: "Rotorcraft2026!",
    createdAt: "2026-03-15T08:00:00Z",
    lastLoginAt: "2026-10-28T16:00:00Z",
  },
  {
    id: "usr_admin_01",
    name: "Rotorcraft Operations Admin",
    email: "admin@rotorcraftacademy.com",
    role: "ADMIN",
    status: "ACTIVE",
    isDemo: true,
    phone: "+27 11 800 2000",
    flightSchool: "Rotorcraft Academy Operations HQ",
    avatarInitials: "RO",
    bio: "Platform Super Admin managing rotary ground school syllabus and question banks.",
    access_expires_at: "2099-12-31T23:59:59Z",
    access_until_revoked: true,
    active_pass_type: "ADMIN",
    canAddUsers: true,
    password: "Rotorcraft2026!",
    initialPassword: "Rotorcraft2026!",
    createdAt: "2026-01-01T00:00:00Z",
    lastLoginAt: "2026-11-12T11:00:00Z",
  },
  {
    id: "usr_admin_02",
    name: "Syllabus Compliance Admin",
    email: "compliance@rotorcraftacademy.com",
    role: "ADMIN",
    status: "ACTIVE",
    isDemo: true,
    phone: "+27 11 800 2001",
    flightSchool: "SACAA Regulatory Alignment Division",
    avatarInitials: "SC",
    bio: "Syllabus Compliance & Technical Content Auditor.",
    access_expires_at: "2099-12-31T23:59:59Z",
    access_until_revoked: true,
    active_pass_type: "ADMIN",
    canAddUsers: false,
    password: "Rotorcraft2026!",
    initialPassword: "Rotorcraft2026!",
    createdAt: "2026-01-01T00:00:00Z",
    lastLoginAt: "2026-11-10T12:00:00Z",
  },
];

export const INITIAL_USERS = INITIAL_SYSTEM_USERS;

export class UserManager {
  private static isBrowser(): boolean {
    return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
  }

  public static isDemoUser(userOrId?: UserProfile | string | null): boolean {
    if (!userOrId) return false;
    const id = typeof userOrId === "string" ? userOrId : userOrId.id;
    if (id && DEMO_USER_IDS.has(id)) return true;
    if (typeof userOrId !== "string" && userOrId.isDemo) return true;
    return false;
  }

  public static isDemoStudentOrAto(userOrId?: UserProfile | string | null): boolean {
    if (!userOrId) return false;
    const id = typeof userOrId === "string" ? userOrId : userOrId.id;
    if (id && DEMO_STUDENT_OR_ATO_IDS.has(id)) return true;
    if (typeof userOrId !== "string" && userOrId.isDemo && (userOrId.role === "STUDENT" || userOrId.role === "ATO_MANAGER")) return true;
    return false;
  }

  public static isDemoAdminActive(): boolean {
    if (!this.isBrowser()) return false;
    const activeAdmin = this.getActiveAdminUser();
    if (!activeAdmin) return false;
    return this.isDemoUser(activeAdmin);
  }

  public static getAllStoredUsers(): UserProfile[] {
    if (!this.isBrowser()) return INITIAL_SYSTEM_USERS;

    try {
      const raw = localStorage.getItem(USERS_STORAGE_KEY);
      if (!raw) {
        this.fetchUsersFromServer();
      }
      let users: UserProfile[] = raw ? JSON.parse(raw) : [...INITIAL_SYSTEM_USERS];

      // Always guarantee usr_student_01 reflects ProfileManager data
      const activeProfile = ProfileManager.getProfile();
      if (activeProfile && activeProfile.name && activeProfile.id === "usr_student_01") {
        const studentId = "usr_student_01";
        const idx = users.findIndex((u) => u.id === studentId);
        if (idx !== -1) {
          users[idx] = {
            ...users[idx],
            name: activeProfile.name,
            email: activeProfile.email || users[idx].email,
            phone: activeProfile.phone || users[idx].phone,
            splNumber: activeProfile.splNumber || users[idx].splNumber,
            flightSchool: activeProfile.flightSchool || users[idx].flightSchool,
            ato_name: activeProfile.ato_name || users[idx].ato_name,
            primaryHelicopter: activeProfile.primaryHelicopter || users[idx].primaryHelicopter,
            targetExamDate: activeProfile.targetExamDate || users[idx].targetExamDate,
            targetPassMark: activeProfile.targetPassMark || users[idx].targetPassMark,
            avatarInitials: activeProfile.avatarInitials || users[idx].avatarInitials,
            bio: activeProfile.bio || users[idx].bio,
            status: activeProfile.status || users[idx].status,
          };
        }
      }

      return users;
    } catch {
      return INITIAL_SYSTEM_USERS;
    }
  }

  public static getAllUsers(options?: { includeDemo?: boolean }): UserProfile[] {
    const all = this.getAllStoredUsers();

    if (options?.includeDemo !== undefined) {
      if (options.includeDemo) return all;
      return all.filter((u) => !this.isDemoStudentOrAto(u) && !this.isDemoUser(u));
    }

    if (this.isBrowser()) {
      const activeAdmin = this.getActiveAdminUser();
      const current = this.getCurrentUser();
      const targetUser = (current && current.role === "ADMIN") ? current : activeAdmin;

      // If active admin is non-demo (i.e. a newly created admin account):
      if (targetUser && !this.isDemoUser(targetUser)) {
        // A new user (admin) account: strictly exclude all demo students, demo ATOs, and demo admins
        return all.filter((u) => {
          if (u.id === targetUser.id) return true; // Always include the current admin
          if (this.isDemoStudentOrAto(u)) return false; // Zero demo students or demo ATOs
          if (this.isDemoUser(u)) return false; // Zero demo admins
          return true;
        });
      }

      // If current user is a non-demo ATO manager:
      if (current && current.role === "ATO_MANAGER" && !this.isDemoUser(current)) {
        return all.filter((u) => {
          if (u.id === current.id) return true;
          if (this.isDemoStudentOrAto(u)) return false;
          if (this.isDemoUser(u)) return false;
          return true;
        });
      }
    }

    // Default for demo persona (usr_admin_01)
    return all;
  }

  public static getUserById(id: string): UserProfile | undefined {
    return this.getAllStoredUsers().find((u) => u.id === id);
  }

  public static getCurrentUser(): UserProfile | null {
    if (!this.isBrowser()) return null;
    const active = ProfileManager.getProfile();
    if (!active || !active.id) return null;
    return this.getUserById(active.id) || active;
  }

  public static isEmailTaken(email: string, excludeUserId?: string): boolean {
    if (!email) return false;
    const clean = email.trim().toLowerCase();
    const users = this.getAllStoredUsers();
    return users.some((u) => u.email.trim().toLowerCase() === clean && u.id !== excludeUserId);
  }

  public static createUser(userData: Omit<UserProfile, "id">, actor?: UserProfile | string): UserProfile {
    if (actor) {
      const actorUser = typeof actor === "string" ? this.getUserById(actor) : actor;
      if (actorUser && actorUser.canAddUsers === false) {
        if (actorUser.role === "ATO_MANAGER") {
          throw new Error("Access Denied: Your ATO account has 'Cant add users' permission and cannot add students/cadets.");
        }
        if (actorUser.role === "ADMIN") {
          throw new Error("Access Denied: Your administrator account has 'Cant add users' permission and cannot create other admins, students, or ATOs.");
        }
        throw new Error("Access Denied: You do not have permission to add users.");
      }
    }
    if (this.isEmailTaken(userData.email)) {
      throw new Error("A user with this email address already exists. Emails must be strictly unique.");
    }
    const users = this.getAllStoredUsers();
    const initials = userData.name
      ? userData.name.trim().split(/\s+/).map((n) => n[0]).slice(0, 2).join("").toUpperCase()
      : "XX";

    const defaultSubjects: SubjectCode[] = ['POF_H', 'ATG_H', 'FPP_H', 'ALW_H', 'MET_H', 'HP_H', 'NAV_H', 'COM_H'];

    const newUser: UserProfile = {
      ...userData,
      id: (userData as any).id || `usr_${userData.role.toLowerCase()}_${Date.now().toString().slice(-6)}`,
      status: userData.status || "ACTIVE",
      avatarInitials: userData.avatarInitials || initials,
      createdAt: userData.createdAt || new Date().toISOString(),
      lastLoginAt: userData.lastLoginAt || "Never",
      access_expires_at: userData.access_expires_at || new Date(Date.now() + 180 * 86400000).toISOString(),
      access_until_revoked: false,
      active_pass_type: userData.active_pass_type || "FULL_ACCESS",
      assignedSubjects: userData.assignedSubjects && userData.assignedSubjects.length > 0
        ? userData.assignedSubjects
        : defaultSubjects,
      password: userData.password || userData.initialPassword || "Rotorcraft2026!",
      initialPassword: userData.initialPassword || userData.password || "Rotorcraft2026!",
      student_flight_hours: userData.student_flight_hours || 0,
      readiness_status: "NOT_READY",
      isDemo: false,
      createdBy: typeof actor === "string" ? actor : actor?.id,
    };

    const updated = [newUser, ...users];
    this.saveUsers(updated);

    // Initialize telemetry stats to strictly 0 for this new user
    TelemetryManager.initZeroTelemetry(newUser.id);

    // Sync individual profile file to server so it is ready across devices
    if (this.isBrowser()) {
      fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newUser),
      }).catch(() => {});
    }

    return newUser;
  }

  public static updateUser(id: string, updates: Partial<UserProfile>): UserProfile | null {
    if (updates.email && this.isEmailTaken(updates.email, id)) {
      throw new Error("A user with this email address already exists. Emails must be strictly unique.");
    }
    const users = this.getAllStoredUsers();
    const idx = users.findIndex((u) => u.id === id);
    if (idx === -1) return null;

    let initials = updates.avatarInitials || users[idx].avatarInitials;
    if (updates.name && !updates.avatarInitials) {
      const parts = updates.name.trim().split(/\s+/);
      initials = parts.length >= 2
        ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
        : updates.name.slice(0, 2).toUpperCase();
    }

    const updatedUser: UserProfile = {
      ...users[idx],
      ...updates,
      avatarInitials: initials,
    };

    users[idx] = updatedUser;
    this.saveUsers(users);

    // Sync active student profile if updated
    const active = ProfileManager.getProfile();
    if (id === "usr_student_01" || active?.id === id) {
      ProfileManager.saveProfile(updates);
    }

    return updatedUser;
  }

  public static setUserStatus(id: string, status: UserAccessStatus, reason?: string): UserProfile | null {
    const users = this.getAllStoredUsers();
    const idx = users.findIndex((u) => u.id === id);
    if (idx === -1) return null;

    const updatedUser: UserProfile = {
      ...users[idx],
      status,
      statusReason: reason || (status === "ACTIVE" ? undefined : users[idx].statusReason),
      statusUpdatedAt: new Date().toISOString(),
    };

    users[idx] = updatedUser;
    this.saveUsers(users);

    // If changing the active logged-in student, sync immediately to their local session
    const active = ProfileManager.getProfile();
    if (id === "usr_student_01" || active?.id === id) {
      ProfileManager.saveProfile({
        status,
        statusReason: updatedUser.statusReason,
        statusUpdatedAt: updatedUser.statusUpdatedAt,
      });
    }

    return updatedUser;
  }

  public static extendAccess(id: string, additionalDays: number): UserProfile | null {
    const users = this.getAllStoredUsers();
    const idx = users.findIndex((u) => u.id === id);
    if (idx === -1) return null;

    const currentExpiry = new Date(users[idx].access_expires_at).getTime();
    const baseTime = !isNaN(currentExpiry) && currentExpiry > Date.now() ? currentExpiry : Date.now();
    const newExpiry = new Date(baseTime + additionalDays * 86400000).toISOString();

    const wasPausedForExpiry = users[idx].status === "PAUSED" && (
      (users[idx].statusReason && users[idx].statusReason.toLowerCase().includes("expired")) ||
      (users[idx].statusReason && users[idx].statusReason.toLowerCase().includes("pass")) ||
      !users[idx].statusReason
    );

    const updatedUser: UserProfile = {
      ...users[idx],
      access_expires_at: newExpiry,
      status: wasPausedForExpiry ? "ACTIVE" : users[idx].status,
      statusReason: wasPausedForExpiry ? undefined : users[idx].statusReason,
      statusUpdatedAt: new Date().toISOString(),
    };

    users[idx] = updatedUser;
    this.saveUsers(users);

    const active = ProfileManager.getProfile();
    if (id === "usr_student_01" || active?.id === id) {
      ProfileManager.saveProfile({
        access_expires_at: newExpiry,
        status: updatedUser.status,
        statusReason: updatedUser.statusReason,
        statusUpdatedAt: updatedUser.statusUpdatedAt,
      });
    }

    return updatedUser;
  }

  public static deleteUser(id: string): boolean {
    const users = this.getAllStoredUsers();
    const filtered = users.filter((u) => u.id !== id);
    if (filtered.length === users.length) return false;

    this.saveUsers(filtered);
    return true;
  }

  public static getActiveAtoUser(): UserProfile {
    const allUsers = this.getAllStoredUsers();
    if (!this.isBrowser()) {
      return allUsers.find((u) => u.role === "ATO_MANAGER") || INITIAL_SYSTEM_USERS[7];
    }
    const current = this.getCurrentUser();
    if (current && current.role === "ATO_MANAGER") {
      return current;
    }
    const savedId = localStorage.getItem(ACTIVE_ATO_ID_KEY);
    if (savedId) {
      const match = allUsers.find((u) => u.id === savedId);
      if (match) return match;
    }
    const firstAto = allUsers.find((u) => u.role === "ATO_MANAGER");
    return firstAto || INITIAL_SYSTEM_USERS[7];
  }

  public static setActiveAtoUser(id: string): void {
    if (!this.isBrowser()) return;
    localStorage.setItem(ACTIVE_ATO_ID_KEY, id);
    const user = this.getUserById(id);
    if (user && this.getCurrentUser()?.role === "ATO_MANAGER") {
      ProfileManager.saveProfile(user);
    }
    window.dispatchEvent(new Event("rotorcraft_users_updated"));
    window.dispatchEvent(new Event("rotorcraft_profile_updated"));
  }

  public static getActiveAdminUser(): UserProfile {
    const allUsers = this.getAllStoredUsers();
    if (!this.isBrowser()) {
      return allUsers.find((u) => u.role === "ADMIN") || INITIAL_SYSTEM_USERS[10];
    }
    const current = this.getCurrentUser();
    if (current && current.role === "ADMIN") {
      return current;
    }
    const savedId = localStorage.getItem(ACTIVE_ADMIN_ID_KEY);
    if (savedId) {
      const match = allUsers.find((u) => u.id === savedId);
      if (match) return match;
    }
    const firstAdmin = allUsers.find((u) => u.role === "ADMIN");
    return firstAdmin || INITIAL_SYSTEM_USERS[10];
  }

  public static setActiveAdminUser(id: string): void {
    if (!this.isBrowser()) return;
    localStorage.setItem(ACTIVE_ADMIN_ID_KEY, id);
    const user = this.getUserById(id);
    if (user && this.getCurrentUser()?.role === "ADMIN") {
      ProfileManager.saveProfile(user);
    }
    window.dispatchEvent(new Event("rotorcraft_users_updated"));
    window.dispatchEvent(new Event("rotorcraft_profile_updated"));
  }

  public static canUserAddUsers(userOrId: UserProfile | string): boolean {
    const user = typeof userOrId === "string" ? this.getUserById(userOrId) : userOrId;
    if (!user) return false;
    // Admins and ATO Managers default to true unless explicitly restricted
    if (user.role === "STUDENT") return false;
    return user.canAddUsers !== false;
  }

  public static async fetchUsersFromServer(): Promise<UserProfile[]> {
    if (!this.isBrowser()) return INITIAL_SYSTEM_USERS;
    try {
      const res = await fetch("/api/users");
      if (res.ok) {
        const serverUsers: UserProfile[] = await res.json();
        if (Array.isArray(serverUsers) && serverUsers.length > 0) {
          // Merge local users and server users so newly created users are never lost
          const localRaw = localStorage.getItem(USERS_STORAGE_KEY);
          const localUsers: UserProfile[] = localRaw ? JSON.parse(localRaw) : [];

          const map = new Map<string, UserProfile>();
          serverUsers.forEach((u) => {
            if (u.id) map.set(u.id, u);
          });
          localUsers.forEach((u) => {
            if (u.id && !map.has(u.id)) {
              map.set(u.id, u);
            }
          });

          const merged = Array.from(map.values());
          localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(merged));
          window.dispatchEvent(new Event("rotorcraft_users_updated"));

          if (merged.length > serverUsers.length) {
            // Push missing local users up to server
            fetch("/api/users", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(merged),
            }).catch(() => {});
          }

          return merged;
        }
      }
    } catch (e) {
      // ignore network errors
    }
    return this.getAllUsers();
  }

  public static resetToDefaults(): void {
    if (!this.isBrowser()) return;
    localStorage.removeItem(USERS_STORAGE_KEY);
    this.saveUsers(INITIAL_SYSTEM_USERS);
  }

  private static saveUsers(users: UserProfile[]) {
    if (!this.isBrowser()) return;
    try {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
      window.dispatchEvent(new Event("rotorcraft_users_updated"));

      // Direct sync with server API to guarantee cross-device persistence
      fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(users),
      }).then(async (res) => {
        if (res.ok) {
          const data = await res.json();
          if (data && Array.isArray(data.users)) {
            localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(data.users));
          }
        }
      }).catch(() => {});
    } catch (err) {
      console.error("Failed to save users:", err);
    }
  }
}
