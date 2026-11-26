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
    readiness_status: "NOT_STARTED",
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
    readiness_status: "NOT_STARTED",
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
    readiness_status: "NOT_STARTED",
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
    isSuperAto: true,
    phone: "+27 82 999 1100",
    ato_id: "ATO_0184",
    ato_name: "Pretoria Helicopter Training Academy",
    flightSchool: "Pretoria Helicopter Training Academy [ATO 0184]",
    operatingAirfield: "Wonderboom National Airport (FAWB)",
    cfiLicenseNumber: "SACAA-CPL-H-048911",
    primaryHelicopter: "Robinson R44 Raven II",
    avatarInitials: "MT",
    bio: "Chief Flight Instructor overseeing 14 PPL(H) rotary flight cadets.",
    access_expires_at: "2099-12-31T23:59:59Z",
    access_until_revoked: true,
    active_pass_type: "ATO_BUNDLE",
    student_seat_limit: 10,
    ato_seat_limit: 20,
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
    isSuperAto: false,
    phone: "+27 83 711 5020",
    ato_id: "ATO_0192",
    ato_name: "Cape Town Helicopters Flight Academy",
    flightSchool: "Cape Town Helicopters Flight Academy [ATO 0192]",
    operatingAirfield: "Cape Town International Airport (FACT)",
    cfiLicenseNumber: "SACAA-CPL-H-051182",
    primaryHelicopter: "Bell 206B JetRanger",
    avatarInitials: "SB",
    bio: "Director of Ground Training, Cape Town coastal rotary academy.",
    access_expires_at: "2099-12-31T23:59:59Z",
    access_until_revoked: true,
    active_pass_type: "ATO_BUNDLE",
    student_seat_limit: 10,
    ato_seat_limit: 20,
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
    isSuperAto: false,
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
    student_seat_limit: 10,
    ato_seat_limit: 20,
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

  public static isSuperAto(userOrId?: UserProfile | string | null): boolean {
    if (!userOrId) return false;
    const user = typeof userOrId === "string" ? this.getUserById(userOrId) : userOrId;
    if (!user) return false;
    if (user.role === "ADMIN") return true;
    return user.role === "ATO_MANAGER" && user.isSuperAto === true;
  }

  public static normalizeSchoolName(s?: string): string {
    return (s || "")
      .trim()
      .toLowerCase()
      .replace(/\s*\[ato\s*[\w\d]+\]/gi, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  public static isSchoolMatch(schoolA?: string, schoolB?: string): boolean {
    const normA = this.normalizeSchoolName(schoolA);
    const normB = this.normalizeSchoolName(schoolB);
    if (!normA || !normB) return false;
    if (normA === normB) return true;
    if (normA.includes(normB) || normB.includes(normA)) return true;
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

      // Always guarantee usr_student_01 is strictly Christiaan van der Merwe (demo cadet)
      const student01Idx = users.findIndex((u) => u.id === "usr_student_01");
      if (student01Idx !== -1) {
        if (users[student01Idx].email.trim().toLowerCase() !== "c.vandermerwe@gmail.com") {
          users[student01Idx] = { ...INITIAL_SYSTEM_USERS[0] };
        }
      } else {
        users.unshift({ ...INITIAL_SYSTEM_USERS[0] });
      }

      // Deduplicate by email: If multiple users share an email, preserve the genuine admin or non-demo record
      let hadDuplicates = false;
      const emailMap = new Map<string, UserProfile>();
      for (const u of users) {
        const cleanEmail = (u.email || "").trim().toLowerCase();
        if (!cleanEmail) continue;
        if (emailMap.has(cleanEmail)) {
          hadDuplicates = true;
          const prev = emailMap.get(cleanEmail)!;
          // Prefer non-demo over demo
          if (!u.isDemo && prev.isDemo) {
            emailMap.set(cleanEmail, u);
          }
          continue;
        }
        emailMap.set(cleanEmail, u);
      }

      if (hadDuplicates) {
        users = Array.from(emailMap.values());
        localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
      }

      // Sanitize admin users & ensure ATO seat defaults
      users = users.map((u) => {
        // Migration: Non-demo flight school registrants who were previously created as ADMIN get converted to ATO_MANAGER
        if (
          u.role === "ADMIN" &&
          !this.isDemoUser(u) &&
          u.id !== "usr_admin_01" &&
          u.id !== "usr_admin_02" &&
          (u.flightSchool || u.ato_name) &&
          !((u.flightSchool || "").toLowerCase().includes("operations hq")) &&
          !((u.flightSchool || "").toLowerCase().includes("regulatory alignment"))
        ) {
          return {
            ...u,
            role: "ATO_MANAGER" as const,
            student_seat_limit: u.student_seat_limit || 10,
            ato_seat_limit: u.ato_seat_limit || 20,
            active_pass_type: u.active_pass_type === "ADMIN" ? "ATO_BUNDLE" : (u.active_pass_type || "ATO_BUNDLE"),
            canAddUsers: true,
            isSuperAto: true,
          };
        }
        if (u.role === "ADMIN") {
          const { 
            assignedSubjects, 
            splNumber, 
            primaryHelicopter, 
            student_flight_hours, 
            targetExamDate, 
            targetPassMark, 
            readiness_status, 
            cfiLicenseNumber,
            ...rest 
          } = u as any;
          return rest;
        }
        if (u.role === "ATO_MANAGER") {
          return {
            ...u,
            student_seat_limit: u.student_seat_limit || 10,
            ato_seat_limit: u.ato_seat_limit || 20,
          };
        }
        return u;
      });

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
      const current = this.getCurrentUser();

      // 1. Non-demo STUDENT caller: Strictly isolated to themselves only!
      // Real/newly registered students must never see other users or demo cadets.
      if (current && current.role === "STUDENT" && !this.isDemoUser(current)) {
        return [current];
      }

      const activeAdmin = this.getActiveAdminUser();
      const activeAto = this.getActiveAtoUser();

      // 2. If active admin or current user is a non-demo admin (e.g. company admin):
      const targetAdmin = (current && current.role === "ADMIN") ? current : activeAdmin;
      if (targetAdmin && !this.isDemoUser(targetAdmin)) {
        // A company admin account: strictly isolate to this admin's company!
        // Independent of all other companies and zero demo data.
        return all.filter((u) => {
          if (u.id === targetAdmin.id) return true; // Always include the current admin
          if (this.isDemoStudentOrAto(u)) return false; // Zero demo students or demo ATOs
          if (this.isDemoUser(u)) return false; // Zero demo admins

          // Candidate awaiting flight school seat allocation or rejected: excluded from active directory
          if (u.seat_request_status === "PENDING" || u.seat_request_status === "REJECTED") return false;

          // User was created by this company admin:
          if (u.createdBy && u.createdBy === targetAdmin.id) return true;

          // User belongs to the same company / flight school:
          const targetSchool = targetAdmin.flightSchool || targetAdmin.ato_name || "";
          const userSchool = u.flightSchool || u.ato_name || "";
          if (this.isSchoolMatch(targetSchool, userSchool)) {
            // Direct cohort cadet provisioned by this admin
            if (u.createdBy && u.createdBy === targetAdmin.id) return true;

            // Independent self-registered candidate: Only include if cadet approved access!
            if (u.isIndependentStudent || (u.role === "STUDENT" && !u.createdBy)) {
              return u.ato_access_status === "APPROVED";
            }

            return true;
          }

          return false;
        });
      }

      // 3. If current user or active ATO is an ATO manager:
      const targetAto = (current && current.role === "ATO_MANAGER") ? current : (activeAto?.role === "ATO_MANAGER" ? activeAto : null);
      if (targetAto) {
        return all.filter((u) => {
          if (u.id === targetAto.id) return true;
          if (!this.isDemoUser(targetAto)) {
            if (this.isDemoStudentOrAto(u) || this.isDemoUser(u)) return false;
          }

          // Candidate awaiting flight school seat allocation or rejected: excluded from active roster
          if (u.seat_request_status === "PENDING" || u.seat_request_status === "REJECTED") return false;

          if (u.createdBy && u.createdBy === targetAto.id) return true;

          const targetSchool = targetAto.flightSchool || targetAto.ato_name || "";
          const userSchool = u.flightSchool || u.ato_name || "";
          if (this.isSchoolMatch(targetSchool, userSchool) || (targetAto.ato_id && u.ato_id === targetAto.ato_id)) {
            // Independent self-registered candidate: Only include if cadet approved access!
            if (u.isIndependentStudent || (u.role === "STUDENT" && !u.createdBy && !this.isDemoUser(u))) {
              return u.ato_access_status === "APPROVED";
            }

            return true;
          }

          return false;
        });
      }
    }

    // Default for demo persona (usr_admin_01)
    return all;
  }

  public static getUserById(id: string): UserProfile | undefined {
    return this.getAllStoredUsers().find((u) => u.id === id);
  }

  /**
   * Retrieves registered independent students who selected this flight school
   * but have not yet completed supervision linkage (status is NONE, REQUESTED, or DENIED).
   */
  public static getAffiliatedIndependentStudents(actorOrSchool?: UserProfile | string): UserProfile[] {
    const all = this.getAllStoredUsers();
    let school = "";
    let actorId = "";

    if (actorOrSchool) {
      if (typeof actorOrSchool === "string") {
        school = actorOrSchool.trim();
      } else {
        school = (actorOrSchool.flightSchool || actorOrSchool.ato_name || "").trim();
        actorId = actorOrSchool.id;
      }
    } else {
      const current = this.getCurrentUser();
      if (current) {
        school = (current.flightSchool || current.ato_name || "").trim();
        actorId = current.id;
      }
    }

    if (!school) return [];

    return all.filter((u) => {
      if (this.isDemoUser(u)) return false;
      if (u.role !== "STUDENT") return false;
      // Exclude students who are requesting a sponsored seat (they appear in seat requests)
      if (u.seat_request_status === "PENDING" || u.seat_request_status === "REJECTED") return false;

      const userSchool = (u.flightSchool || u.ato_name || "").trim();
      if (!userSchool || !this.isSchoolMatch(userSchool, school)) return false;
      // Exclude students provisioned directly by this ATO (they are full cohort members)
      if (actorId && u.createdBy && u.createdBy === actorId) return false;
      // If student has already approved supervision, they are in the active cohort roster
      if (u.ato_access_status === "APPROVED") return false;
      return true;
    });
  }

  /**
   * Retrieves students strictly hosted under an ATO flight school account.
   * - Students created by the ATO manager (or enrolled directly under the school's bundle).
   * - Independent students who selected this school AND accepted the school's supervision request (ato_access_status === "APPROVED").
   * - Independent students who have not accepted (status NONE, REQUESTED, or DENIED) are STRICTLY EXCLUDED.
   * - Students from other flight schools are STRICTLY EXCLUDED.
   */
  public static getStudentsForAto(actorOrSchool?: UserProfile | string | null): UserProfile[] {
    const all = this.getAllStoredUsers();
    let school = "";
    let actorId = "";
    let atoCode = "";
    let targetAto: UserProfile | undefined;

    if (actorOrSchool) {
      if (typeof actorOrSchool === "string") {
        school = actorOrSchool.trim();
        targetAto = all.find((u) => u.role === "ATO_MANAGER" && this.isSchoolMatch(u.flightSchool || u.ato_name, school));
        if (targetAto) {
          actorId = targetAto.id;
          atoCode = targetAto.ato_id || "";
        }
      } else {
        targetAto = actorOrSchool;
        school = (targetAto.flightSchool || targetAto.ato_name || "").trim();
        actorId = targetAto.id;
        atoCode = targetAto.ato_id || "";
      }
    } else {
      const current = this.getCurrentUser();
      if (current && current.role === "ATO_MANAGER") {
        targetAto = current;
      } else {
        targetAto = this.getActiveAtoUser();
      }
      if (targetAto) {
        school = (targetAto.flightSchool || targetAto.ato_name || "").trim();
        actorId = targetAto.id;
        atoCode = targetAto.ato_id || "";
      }
    }

    if (!school && !actorId && !atoCode) {
      return [];
    }

    return all.filter((u) => {
      // Must be a STUDENT
      if (u.role !== "STUDENT") return false;

      // Candidate awaiting flight school seat allocation or rejected: excluded from active roster
      if (u.seat_request_status === "PENDING" || u.seat_request_status === "REJECTED") {
        return false;
      }

      // If actor is non-demo, exclude demo students
      if (targetAto && !this.isDemoUser(targetAto) && this.isDemoUser(u)) {
        return false;
      }

      // Check if student belongs to this flight school account
      const userSchool = (u.flightSchool || u.ato_name || "").trim();
      const isCreator = Boolean(actorId && u.createdBy && u.createdBy === actorId);
      const isSchool = Boolean(school && this.isSchoolMatch(userSchool, school));
      const isAtoCodeMatch = Boolean(atoCode && (u.ato_id === atoCode || (userSchool && userSchool.toLowerCase().includes(atoCode.toLowerCase()))));

      if (!isCreator && !isSchool && !isAtoCodeMatch) {
        return false;
      }

      // If the user is an independent student (paid for own pass / self-registered):
      // STRICT PRIVACY GOVERNANCE: ATO CANNOT SEE STUDENT DATA UNLESS APPROVED!
      if (u.isIndependentStudent || (u.role === "STUDENT" && !u.createdBy && !this.isDemoUser(u))) {
        return u.ato_access_status === "APPROVED";
      }

      return true;
    });
  }

  /**
   * Retrieves all flight schools registered by an administrator or ATO manager
   * (Strictly ignores schools that were only entered by independent student candidates).
   */
  public static getRegisteredSchools(): { name: string; manager: UserProfile }[] {
    const allUsers = this.getAllStoredUsers();
    const map = new Map<string, { name: string; manager: UserProfile }>();

    for (const u of allUsers) {
      // Must be an admin or ATO manager to register an institution
      if (u.role === "ADMIN" || u.role === "ATO_MANAGER") {
        const school = (u.flightSchool || u.ato_name || "").trim();
        if (
          school &&
          school !== "Independent / Self-Study" &&
          school !== "OTHER" &&
          !school.toLowerCase().includes("independent") &&
          !school.toLowerCase().includes("operations hq")
        ) {
          const norm = school.toLowerCase();
          if (!map.has(norm)) {
            map.set(norm, { name: school, manager: u });
          }
        }
      }
    }
    return Array.from(map.values());
  }

  /**
   * Checks whether a school name is registered by an administrator or ATO manager
   */
  public static isSchoolRegisteredByAdmin(schoolName: string): { isRegistered: boolean; registeredSchool?: string; manager?: UserProfile } {
    if (!schoolName || schoolName === "Independent / Self-Study" || schoolName === "OTHER") {
      return { isRegistered: false };
    }
    const clean = schoolName.trim().toLowerCase();
    const registered = this.getRegisteredSchools();

    // 1. Direct match
    const exact = registered.find((s) => s.name.toLowerCase() === clean);
    if (exact) {
      return { isRegistered: true, registeredSchool: exact.name, manager: exact.manager };
    }

    // 2. Normalized match (stripping [ATO xxxx])
    const cleanNoAto = clean.replace(/\[ato\s*\d+\]/gi, "").trim();
    const fuzzy = registered.find((s) => {
      const sNoAto = s.name.toLowerCase().replace(/\[ato\s*\d+\]/gi, "").trim();
      return (
        cleanNoAto === sNoAto ||
        s.name.toLowerCase().includes(cleanNoAto) ||
        cleanNoAto.includes(sNoAto)
      );
    });

    if (fuzzy) {
      return { isRegistered: true, registeredSchool: fuzzy.name, manager: fuzzy.manager };
    }

    return { isRegistered: false };
  }

  /**
   * Retrieves all students who submitted a request to be added to a flight school's seats.
   */
  public static getPendingSeatRequests(actorOrSchool?: UserProfile | string): UserProfile[] {
    const all = this.getAllStoredUsers();
    let school = "";

    if (actorOrSchool) {
      if (typeof actorOrSchool === "string") {
        school = actorOrSchool.trim().toLowerCase();
      } else {
        school = (actorOrSchool.flightSchool || actorOrSchool.ato_name || "").trim().toLowerCase();
      }
    } else {
      const current = this.getCurrentUser();
      if (current) {
        school = (current.flightSchool || current.ato_name || "").trim().toLowerCase();
      }
    }

    if (!school) return [];
    const cleanNoAto = school.replace(/\[ato\s*\d+\]/gi, "").trim();

    return all.filter((u) => {
      if (this.isDemoUser(u)) return false;
      if (u.role !== "STUDENT") return false;
      if (u.seat_request_status !== "PENDING") return false;

      const userSchool = (u.flightSchool || u.ato_name || "").trim().toLowerCase();
      const userSchoolNoAto = userSchool.replace(/\[ato\s*\d+\]/gi, "").trim();
      return (
        userSchool === school ||
        userSchoolNoAto === cleanNoAto ||
        userSchool.includes(cleanNoAto) ||
        cleanNoAto.includes(userSchoolNoAto)
      );
    });
  }

  /**
   * Flight school accepts a student's seat request and allocates an active ground theory seat.
   */
  public static acceptSeatRequest(studentId: string, actor: UserProfile): UserProfile | null {
    const student = this.getUserById(studentId);
    if (!student) return null;

    const school = actor.flightSchool || actor.ato_name || student.flightSchool || "Flight School";
    const expiresAt = new Date(Date.now() + 180 * 86400000).toISOString();

    const updated = this.updateUser(studentId, {
      seat_request_status: "APPROVED",
      seat_approved_at: new Date().toISOString(),
      seat_approved_by: actor.name,
      status: "ACTIVE",
      statusReason: undefined,
      active_pass_type: "ATO_BUNDLE",
      access_expires_at: expiresAt,
      access_until_revoked: true,
      ato_access_status: "APPROVED",
      createdBy: actor.id,
      flightSchool: school,
      ato_name: school,
      isIndependentStudent: false,
    });

    if (this.isBrowser()) {
      const current = ProfileManager.getProfile();
      if (current && current.id === studentId && updated) {
        ProfileManager.setActiveProfile(updated);
      }
      window.dispatchEvent(new Event("rotorcraft_users_updated"));
      window.dispatchEvent(new Event("rotorcraft_profile_updated"));
    }
    return updated;
  }

  /**
   * Flight school rejects a student's seat request.
   */
  public static rejectSeatRequest(studentId: string, reason?: string): UserProfile | null {
    const student = this.getUserById(studentId);
    if (!student) return null;

    const finalReason = reason?.trim() || "Seat request declined by flight school. Seat capacity may be full or cadet enrollment unconfirmed.";
    const updated = this.updateUser(studentId, {
      seat_request_status: "REJECTED",
      seat_rejected_reason: finalReason,
      status: "PAUSED",
      statusReason: finalReason,
    });

    if (this.isBrowser()) {
      const current = ProfileManager.getProfile();
      if (current && current.id === studentId && updated) {
        ProfileManager.setActiveProfile(updated);
      }
      window.dispatchEvent(new Event("rotorcraft_users_updated"));
      window.dispatchEvent(new Event("rotorcraft_profile_updated"));
    }
    return updated;
  }

  /**
   * Flight school sends an access/supervision request to an independent candidate.
   */
  public static requestStudentSupervision(studentId: string, actor: UserProfile): UserProfile | null {
    const student = this.getUserById(studentId);
    if (!student) return null;

    const school = actor.flightSchool || actor.ato_name || "Flight School";
    const updated = this.updateUser(studentId, {
      ato_access_status: "REQUESTED",
      ato_access_requested_at: new Date().toISOString(),
      ato_access_requested_by: actor.name,
      ato_access_requested_by_id: actor.id,
      ato_access_requested_school: school,
    });

    if (this.isBrowser()) {
      window.dispatchEvent(new Event("rotorcraft_users_updated"));
    }
    return updated;
  }

  /**
   * Candidate approves flight school access to supervise their ground school test metrics.
   */
  public static approveStudentSupervision(studentId: string): UserProfile | null {
    const student = this.getUserById(studentId);
    if (!student) return null;

    const updated = this.updateUser(studentId, {
      ato_access_status: "APPROVED",
    });

    if (this.isBrowser()) {
      const current = ProfileManager.getProfile();
      if (current && current.id === studentId && updated) {
        ProfileManager.setActiveProfile(updated);
      }
      window.dispatchEvent(new Event("rotorcraft_users_updated"));
      window.dispatchEvent(new Event("rotorcraft_profile_updated"));
    }
    return updated;
  }

  /**
   * Candidate denies flight school access, keeping their license results completely private.
   */
  public static denyStudentSupervision(studentId: string): UserProfile | null {
    const student = this.getUserById(studentId);
    if (!student) return null;

    const updated = this.updateUser(studentId, {
      ato_access_status: "DENIED",
    });

    if (this.isBrowser()) {
      const current = ProfileManager.getProfile();
      if (current && current.id === studentId && updated) {
        ProfileManager.setActiveProfile(updated);
      }
      window.dispatchEvent(new Event("rotorcraft_users_updated"));
      window.dispatchEvent(new Event("rotorcraft_profile_updated"));
    }
    return updated;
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
    const exclude = (excludeUserId || "").trim();
    const users = this.getAllStoredUsers();
    return users.some((u) => u.email && u.email.trim().toLowerCase() === clean && (!exclude || u.id !== exclude));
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
      access_until_revoked: userData.access_until_revoked !== undefined ? userData.access_until_revoked : (userData.role === "ADMIN"),
      active_pass_type: userData.active_pass_type || (userData.role === "ADMIN" ? "ADMIN" : userData.role === "ATO_MANAGER" ? "ATO_BUNDLE" : "FULL_ACCESS"),
      student_seat_limit: userData.role === "ATO_MANAGER" ? (userData.student_seat_limit || 10) : undefined,
      ato_seat_limit: userData.role === "ATO_MANAGER" ? (userData.ato_seat_limit || 20) : undefined,
      assignedSubjects: userData.role === "ADMIN"
        ? undefined
        : (userData.assignedSubjects && userData.assignedSubjects.length > 0
            ? userData.assignedSubjects
            : defaultSubjects),
      password: userData.password || userData.initialPassword || "Rotorcraft2026!",
      initialPassword: userData.initialPassword || userData.password || "Rotorcraft2026!",
      student_flight_hours: userData.student_flight_hours || 0,
      readiness_status: "NOT_STARTED",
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
    const users = this.getAllStoredUsers();
    const idx = users.findIndex((u) => u.id === id);
    if (idx === -1) return null;

    const emailChanged = updates.email && updates.email.trim().toLowerCase() !== users[idx].email.trim().toLowerCase();
    if (emailChanged && this.isEmailTaken(updates.email!, id)) {
      throw new Error("A user with this email address already exists. Emails must be strictly unique.");
    }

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

    if (updatedUser.role === "ADMIN") {
      delete updatedUser.assignedSubjects;
      delete updatedUser.splNumber;
      delete updatedUser.primaryHelicopter;
      delete updatedUser.student_flight_hours;
      delete updatedUser.targetExamDate;
      delete updatedUser.targetPassMark;
      delete updatedUser.readiness_status;
      delete updatedUser.cfiLicenseNumber;
    }

    users[idx] = updatedUser;
    this.saveUsers(users);

    // Sync active student profile if this exact active profile was updated
    const active = ProfileManager.getProfile();
    if (active?.id === id) {
      ProfileManager.saveProfile(updates);
    }

    return updatedUser;
  }

  public static setUserStatus(id: string, status: UserAccessStatus, reason?: string): UserProfile | null {
    const users = this.getAllStoredUsers();
    const idx = users.findIndex((u) => u.id === id);
    if (idx === -1) return null;

    let expiresAt = users[idx].access_expires_at;
    let accessUntilRevoked = users[idx].access_until_revoked;

    // When reinstating a user to ACTIVE, ensure their expiry is valid
    if (status === "ACTIVE") {
      const currentExp = new Date(expiresAt).getTime();
      if (isNaN(currentExp) || currentExp <= Date.now()) {
        expiresAt = new Date(Date.now() + 180 * 86400000).toISOString();
      }
    }

    const updatedUser: UserProfile = {
      ...users[idx],
      status,
      statusReason: status === "ACTIVE" ? undefined : (reason || users[idx].statusReason),
      statusUpdatedAt: new Date().toISOString(),
      access_expires_at: expiresAt,
      access_until_revoked: accessUntilRevoked,
      extension_request_status: status === "ACTIVE" ? "APPROVED" : users[idx].extension_request_status,
      extension_approved_at: status === "ACTIVE" ? new Date().toISOString() : users[idx].extension_approved_at,
    };

    users[idx] = updatedUser;
    this.saveUsers(users);

    // If changing the active logged-in student, sync immediately to their local session
    const active = ProfileManager.getProfile();
    if (active?.id === id) {
      ProfileManager.saveProfile({
        status,
        statusReason: updatedUser.statusReason,
        statusUpdatedAt: updatedUser.statusUpdatedAt,
        access_expires_at: expiresAt,
        extension_request_status: updatedUser.extension_request_status,
      });
    }

    return updatedUser;
  }

  public static extendAccess(idOrEmail: string, additionalDays: number): UserProfile | null {
    const users = this.getAllStoredUsers();
    const clean = (idOrEmail || "").trim().toLowerCase();
    let idx = users.findIndex(
      (u) =>
        u.id.toLowerCase() === clean ||
        (u.email && u.email.toLowerCase() === clean) ||
        u.name.toLowerCase() === clean
    );

    if (idx === -1) {
      const active = ProfileManager.getProfile();
      if (
        active &&
        (active.id.toLowerCase() === clean ||
          active.email.toLowerCase() === clean ||
          active.name.toLowerCase() === clean)
      ) {
        users.push({ ...active });
        idx = users.length - 1;
      } else {
        return null;
      }
    }

    const currentExpiry = new Date(users[idx].access_expires_at).getTime();
    const baseTime = !isNaN(currentExpiry) && currentExpiry > Date.now() ? currentExpiry : Date.now();
    const newExpiry = new Date(baseTime + additionalDays * 86400000).toISOString();

    // When an account's access is extended, restore ACTIVE status and clear any holds/revocations
    const updatedUser: UserProfile = {
      ...users[idx],
      access_expires_at: newExpiry,
      status: "ACTIVE", // Restored to active upon approved extension
      statusReason: undefined,
      extension_request_status: "APPROVED",
      extension_approved_at: new Date().toISOString(),
      statusUpdatedAt: new Date().toISOString(),
    };

    users[idx] = updatedUser;
    this.saveUsers(users);

    const active = ProfileManager.getProfile();
    if (
      active &&
      (active.id === users[idx].id ||
        (active.email && users[idx].email && active.email.toLowerCase() === users[idx].email.toLowerCase()))
    ) {
      ProfileManager.saveProfile({
        access_expires_at: newExpiry,
        status: "ACTIVE",
        statusReason: undefined,
        extension_request_status: "APPROVED",
        extension_approved_at: updatedUser.extension_approved_at,
        statusUpdatedAt: updatedUser.statusUpdatedAt,
      });
    }

    return updatedUser;
  }

  public static requestAccountExtension(userId: string, requestedDays: number, reason: string): UserProfile | null {
    const users = this.getAllStoredUsers();
    const idx = users.findIndex((u) => u.id === userId);
    if (idx === -1) return null;

    const updatedUser: UserProfile = {
      ...users[idx],
      extension_request_status: "PENDING",
      extension_requested_at: new Date().toISOString(),
      extension_requested_days: requestedDays,
      extension_requested_reason: reason.trim(),
    };

    users[idx] = updatedUser;
    this.saveUsers(users);

    const active = ProfileManager.getProfile();
    if (active && (active.id === userId || active.email === updatedUser.email)) {
      ProfileManager.saveProfile({
        extension_request_status: "PENDING",
        extension_requested_at: updatedUser.extension_requested_at,
        extension_requested_days: requestedDays,
        extension_requested_reason: reason.trim(),
      });
    }

    try {
      const { AdminNotificationManager } = require("./adminNotifications");
      AdminNotificationManager.addNotification({
        type: "EXTENSION_REQUEST",
        title: `${updatedUser.role === "ATO_MANAGER" ? "ATO Flight School" : "Cadet"} Extension Request: ${updatedUser.name}`,
        message: `${updatedUser.role === "ATO_MANAGER" ? "Flight School" : "Cadet"} ${updatedUser.name} requested +${requestedDays} days account extension. Reason: "${reason.trim()}"`,
        timestamp: new Date().toISOString(),
        userId: updatedUser.id,
        userName: updatedUser.name,
        userEmail: updatedUser.email,
        requestedPeriod: `+${requestedDays} Days`,
        requestedDays: requestedDays,
        reason: reason.trim(),
        flightSchool: updatedUser.flightSchool || updatedUser.ato_name,
        ato_id: updatedUser.ato_id,
        isDemo: updatedUser.isDemo,
        status: "PENDING",
      });
    } catch (e) {
      console.warn("Failed to dispatch admin notification for extension:", e);
    }

    window.dispatchEvent(new Event("rotorcraft_users_updated"));
    window.dispatchEvent(new Event("rotorcraft_profile_updated"));
    return updatedUser;
  }

  public static approveAccountExtension(userId: string, days?: number, approver?: UserProfile | string): UserProfile | null {
    const users = this.getAllStoredUsers();
    const idx = users.findIndex((u) => u.id === userId);
    if (idx === -1) return null;

    const user = users[idx];
    const addDays = days || user.extension_requested_days || 90;
    const approverName = typeof approver === "string" ? approver : approver?.name || "Admin Operations";

    // 1. Extend access and restore ACTIVE status
    const updated = this.extendAccess(userId, addDays);
    if (!updated) return null;

    // 2. Resolve admin notification
    try {
      const { AdminNotificationManager } = require("./adminNotifications");
      AdminNotificationManager.resolveExtensionRequest(userId);
      AdminNotificationManager.resolvePassExpiredNotification(userId);
    } catch (e) {
      console.warn("Failed to resolve admin notification for extension:", e);
    }

    // 3. Update audit fields
    const finalUser = this.updateUser(userId, {
      status: "ACTIVE",
      statusReason: undefined,
      extension_request_status: "APPROVED",
      extension_approved_at: new Date().toISOString(),
      extension_approved_by: approverName,
    });

    window.dispatchEvent(new Event("rotorcraft_users_updated"));
    window.dispatchEvent(new Event("rotorcraft_profile_updated"));
    return finalUser;
  }

  public static rejectAccountExtension(userId: string, reason: string): UserProfile | null {
    const updated = this.updateUser(userId, {
      extension_request_status: "REJECTED",
      extension_rejected_reason: reason,
    });

    try {
      const { AdminNotificationManager } = require("./adminNotifications");
      AdminNotificationManager.resolveExtensionRequest(userId);
    } catch (e) {
      console.warn("Failed to update admin notification for extension:", e);
    }

    window.dispatchEvent(new Event("rotorcraft_users_updated"));
    window.dispatchEvent(new Event("rotorcraft_profile_updated"));
    return updated;
  }

  public static getPendingAccountExtensionRequests(actor?: UserProfile): UserProfile[] {
    const all = this.getAllStoredUsers();
    return all.filter((u) => {
      if (u.extension_request_status !== "PENDING") return false;
      if (actor && actor.role === "ATO_MANAGER") {
        const actorSchool = (actor.flightSchool || actor.ato_name || "").trim().toLowerCase();
        const userSchool = (u.flightSchool || u.ato_name || "").trim().toLowerCase();
        if (actorSchool && userSchool && !userSchool.includes(actorSchool) && !actorSchool.includes(userSchool)) {
          return false;
        }
      }
      return true;
    });
  }

  public static getAtoSeatStats(atoUser?: UserProfile | null) {
    const ato = atoUser || this.getActiveAtoUser();
    const allUsers = this.getAllStoredUsers();
    const atoSchool = ato?.flightSchool || ato?.ato_name || "";

    const studentSeatsTotal = ato?.student_seat_limit || 10;
    const atoSeatsTotal = ato?.ato_seat_limit || 20;

    // Enrolled student cadets belonging strictly to this flight school account
    const enrolledStudents = this.getStudentsForAto(ato);

    // Other ATO managers / instructors for this flight school
    const allAtoStaff = allUsers.filter((u) => {
      if (u.role !== "ATO_MANAGER") return false;
      if (ato && !this.isDemoUser(ato) && this.isDemoUser(u)) return false;
      return this.isSchoolMatch(u.flightSchool || u.ato_name, atoSchool) || Boolean(ato?.ato_id && u.ato_id === ato.ato_id);
    });

    // "Other" ATO staff count (excluding primary/current ATO manager)
    const otherAtoStaff = allAtoStaff.filter((u) => u.id !== ato?.id);

    const studentSeatsUsed = enrolledStudents.length;
    const atoSeatsUsed = otherAtoStaff.length;

    return {
      studentSeatsTotal,
      studentSeatsUsed,
      studentSeatsAvailable: Math.max(0, studentSeatsTotal - studentSeatsUsed),
      isStudentSeatLimitReached: studentSeatsUsed >= studentSeatsTotal,
      atoSeatsTotal,
      atoSeatsUsed,
      atoSeatsAvailable: Math.max(0, atoSeatsTotal - atoSeatsUsed),
      isAtoSeatLimitReached: atoSeatsUsed >= atoSeatsTotal,
      canAddStudent: (ato?.canAddUsers !== false) && (studentSeatsUsed < studentSeatsTotal),
      canAddAto: (ato?.canAddUsers !== false) && (atoSeatsUsed < atoSeatsTotal),
      enrolledStudents,
      allAtoStaff,
      otherAtoStaff,
    };
  }

  public static requestSeatIncrease(atoId: string, requestedStudentSeats: number, requestedAtoSeats: number, reason: string): UserProfile | null {
    const users = this.getAllStoredUsers();
    const idx = users.findIndex((u) => u.id === atoId);
    if (idx === -1) return null;

    const ato = users[idx];
    const updatedUser: UserProfile = {
      ...ato,
      seat_increase_status: "PENDING",
      seat_increase_requested_at: new Date().toISOString(),
      seat_increase_student_seats: requestedStudentSeats,
      seat_increase_ato_seats: requestedAtoSeats,
      seat_increase_reason: reason.trim(),
    };

    users[idx] = updatedUser;
    this.saveUsers(users);

    const active = ProfileManager.getProfile();
    if (active && (active.id === atoId || active.email === updatedUser.email)) {
      ProfileManager.saveProfile({
        seat_increase_status: "PENDING",
        seat_increase_requested_at: updatedUser.seat_increase_requested_at,
        seat_increase_student_seats: requestedStudentSeats,
        seat_increase_ato_seats: requestedAtoSeats,
        seat_increase_reason: reason.trim(),
      });
    }

    try {
      const { AdminNotificationManager } = require("./adminNotifications");
      AdminNotificationManager.addNotification({
        type: "ATO_SEAT_INCREASE_REQUEST",
        title: `ATO Seat Increase Request: ${updatedUser.flightSchool || updatedUser.name}`,
        message: `${updatedUser.flightSchool || updatedUser.name} requested +${requestedStudentSeats} Student Seats and +${requestedAtoSeats} ATO Staff Seats. Reason: "${reason.trim()}"`,
        timestamp: new Date().toISOString(),
        userId: updatedUser.id,
        userName: updatedUser.name,
        userEmail: updatedUser.email,
        requestedStudentSeats,
        requestedAtoSeats,
        reason: reason.trim(),
        flightSchool: updatedUser.flightSchool || updatedUser.ato_name,
        ato_id: updatedUser.ato_id,
        isDemo: updatedUser.isDemo,
        status: "PENDING",
      });
    } catch (e) {
      console.warn("Failed to dispatch admin notification for seat increase:", e);
    }

    window.dispatchEvent(new Event("rotorcraft_users_updated"));
    window.dispatchEvent(new Event("rotorcraft_profile_updated"));
    return updatedUser;
  }

  public static approveSeatIncrease(atoId: string, addStudentSeats?: number, addAtoSeats?: number, approver?: UserProfile | string): UserProfile | null {
    const users = this.getAllStoredUsers();
    const idx = users.findIndex((u) => u.id === atoId);
    if (idx === -1) return null;

    const ato = users[idx];
    const studentIncrease = addStudentSeats !== undefined ? addStudentSeats : (ato.seat_increase_student_seats || 5);
    const atoIncrease = addAtoSeats !== undefined ? addAtoSeats : (ato.seat_increase_ato_seats || 5);
    const approverName = typeof approver === "string" ? approver : approver?.name || "Rotorcraft Operations Super Admin";

    const updatedUser: UserProfile = {
      ...ato,
      student_seat_limit: (ato.student_seat_limit || 10) + studentIncrease,
      ato_seat_limit: (ato.ato_seat_limit || 20) + atoIncrease,
      seat_increase_status: "APPROVED",
      seat_increase_approved_at: new Date().toISOString(),
      seat_increase_approved_by: approverName,
    };

    users[idx] = updatedUser;
    this.saveUsers(users);

    try {
      const { AdminNotificationManager } = require("./adminNotifications");
      AdminNotificationManager.resolveSeatIncreaseRequest(atoId);
    } catch (e) {
      console.warn("Failed to resolve admin notification for seat increase:", e);
    }

    window.dispatchEvent(new Event("rotorcraft_users_updated"));
    window.dispatchEvent(new Event("rotorcraft_profile_updated"));
    return updatedUser;
  }

  public static rejectSeatIncrease(atoId: string, reason: string): UserProfile | null {
    const updated = this.updateUser(atoId, {
      seat_increase_status: "REJECTED",
      seat_increase_rejected_reason: reason,
    });

    try {
      const { AdminNotificationManager } = require("./adminNotifications");
      AdminNotificationManager.resolveSeatIncreaseRequest(atoId);
    } catch (e) {
      console.warn("Failed to resolve admin notification for seat increase:", e);
    }

    window.dispatchEvent(new Event("rotorcraft_users_updated"));
    window.dispatchEvent(new Event("rotorcraft_profile_updated"));
    return updated;
  }

  public static getPendingSeatIncreaseRequests(): UserProfile[] {
    const all = this.getAllStoredUsers();
    return all.filter((u) => u.role === "ATO_MANAGER" && u.seat_increase_status === "PENDING");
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
      const match = allUsers.find((u) => u.id === savedId && u.role === "ATO_MANAGER");
      if (match) return match;
    }
    const firstAto = allUsers.find((u) => u.role === "ATO_MANAGER");
    return firstAto || INITIAL_SYSTEM_USERS[7];
  }

  public static setActiveAtoUser(id: string): void {
    if (!this.isBrowser()) return;
    const current = this.getCurrentUser();
    // Non-demo users cannot switch active ATO persona to another profile
    if (current && !this.isDemoUser(current) && current.id !== id) {
      return;
    }
    localStorage.setItem(ACTIVE_ATO_ID_KEY, id);
    const user = this.getUserById(id);
    if (user && current?.role === "ATO_MANAGER") {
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
      if (match) {
        // If current user is non-demo, prevent savedId from leaking another admin
        if (current && !this.isDemoUser(current) && match.id !== current.id) {
          return current;
        }
        return match;
      }
    }
    const firstAdmin = allUsers.find((u) => u.role === "ADMIN");
    return firstAdmin || INITIAL_SYSTEM_USERS[10];
  }

  public static setActiveAdminUser(id: string): void {
    if (!this.isBrowser()) return;
    const current = this.getCurrentUser();
    // Non-demo users cannot switch active admin persona to another profile
    if (current && !this.isDemoUser(current) && current.id !== id) {
      return;
    }
    localStorage.setItem(ACTIVE_ADMIN_ID_KEY, id);
    const user = this.getUserById(id);
    if (user && current?.role === "ADMIN") {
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

          // Always guarantee demo cadet usr_student_01 is Christiaan van der Merwe
          const st01 = map.get("usr_student_01");
          if (!st01 || (st01.email && st01.email.trim().toLowerCase() !== "c.vandermerwe@gmail.com")) {
            map.set("usr_student_01", { ...INITIAL_SYSTEM_USERS[0] });
          }

          // Deduplicate by email so duplicate stale records are pruned
          const emailMap = new Map<string, UserProfile>();
          for (const u of Array.from(map.values())) {
            const cleanEmail = (u.email || "").trim().toLowerCase();
            if (!cleanEmail) continue;
            if (emailMap.has(cleanEmail)) {
              const prev = emailMap.get(cleanEmail)!;
              if (!u.isDemo && prev.isDemo) {
                emailMap.set(cleanEmail, u);
              }
              continue;
            }
            emailMap.set(cleanEmail, u);
          }

          const merged = Array.from(emailMap.values());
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
