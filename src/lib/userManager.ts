import { UserProfile, UserAccessStatus, UserRole, SubjectCode, RegisteredSchool } from "@/types";
import { ProfileManager } from "./profileManager";
import { TelemetryManager } from "./telemetry";
import { SchoolManager } from "./schoolManager";
import {
  getPackageEntitlements,
  resolveSchoolPackageTier,
} from "./packageEntitlements";

const USERS_STORAGE_KEY = "rotorcraft_all_users";
const ACTIVE_ATO_ID_KEY = "rotorcraft_active_ato_id";
const ACTIVE_ADMIN_ID_KEY = "rotorcraft_active_admin_id";
const PENDING_USER_OPS_KEY = "rotorcraft_pending_user_ops";
const DELETED_USER_IDS_KEY = "rotorcraft_deleted_user_ids";

interface PendingUserOp {
  opId: string;
  type: "create" | "upsert" | "delete";
  userId: string;
  user?: UserProfile;
  queuedAt: string;
}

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

export const SUPER_ADMIN_USER: UserProfile = {
  id: "usr_super_admin_dani",
  name: "Dani Abel",
  email: "daniabel47@gmail.com",
  role: "ADMIN",
  status: "ACTIVE",
  isDemo: false,
  isSuperAto: true,
  canAddUsers: true,
  canAccessLiveChat: true,
  flightSchool: "Rotorcraft Academy Operations HQ",
  avatarInitials: "DA",
  bio: "Rotorcraft Academy Platform Super Administrator.",
  access_expires_at: "2099-12-31T23:59:59Z",
  access_until_revoked: true,
  active_pass_type: "ADMIN",
  password: "142536",
  initialPassword: "142536",
  createdAt: "2026-11-27T00:00:00Z",
};

export const INITIAL_SYSTEM_USERS: UserProfile[] = [SUPER_ADMIN_USER];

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

  public static purgeLegacyDemoStorage(): void {
    if (!this.isBrowser()) return;
    try {
      const PURGE_FLAG = "rotorcraft_demo_purge_v1";
      if (localStorage.getItem(PURGE_FLAG) === "done") return;

      // Clear legacy demo textbook chunks, demo ATO students, demo flags/notifications, and demo telemetry
      localStorage.removeItem("rotorcraft_custom_knowledge_chunks");
      localStorage.removeItem("rotorcraft_custom_ato_students");

      // Purge any stored profile belonging to a removed demo persona
      const rawProfile = localStorage.getItem("rotorcraft_user_profile");
      if (rawProfile) {
        try {
          const p = JSON.parse(rawProfile);
          if (p && (DEMO_USER_IDS.has(p.id) || p.isDemo)) {
            localStorage.removeItem("rotorcraft_user_profile");
          }
        } catch {}
      }

      // Clear demo admin/ATO active pointers
      const activeAto = localStorage.getItem(ACTIVE_ATO_ID_KEY);
      if (activeAto && DEMO_USER_IDS.has(activeAto)) {
        localStorage.removeItem(ACTIVE_ATO_ID_KEY);
      }
      const activeAdmin = localStorage.getItem(ACTIVE_ADMIN_ID_KEY);
      if (activeAdmin && DEMO_USER_IDS.has(activeAdmin)) {
        localStorage.removeItem(ACTIVE_ADMIN_ID_KEY);
      }

      // Remove demo telemetry keys
      for (const demoId of Array.from(DEMO_USER_IDS)) {
        localStorage.removeItem(`rotorcraft_subtopic_performance_${demoId}`);
        localStorage.removeItem(`rotorcraft_subject_scores_${demoId}`);
        localStorage.removeItem(`rotorcraft_test_sessions_${demoId}`);
        localStorage.removeItem(`rotorcraft_total_study_hours_${demoId}`);
        localStorage.removeItem(`rotorcraft_question_history_${demoId}`);
        localStorage.removeItem(`rotorcraft_bot_queries_${demoId}`);
      }

      // Reset stored users to only non-demo users + SUPER_ADMIN_USER
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify([SUPER_ADMIN_USER]));
      localStorage.setItem(PURGE_FLAG, "done");
    } catch {}
  }

  public static getAllStoredUsers(): UserProfile[] {
    if (!this.isBrowser()) return INITIAL_SYSTEM_USERS;

    try {
      this.purgeLegacyDemoStorage();
      const raw = localStorage.getItem(USERS_STORAGE_KEY);
      if (!raw) {
        this.fetchUsersFromServer();
      }
      let users: UserProfile[] = raw ? JSON.parse(raw) : [...INITIAL_SYSTEM_USERS];

      // Strip any removed demo profiles that may still be cached in browser storage
      const beforeCount = users.length;
      users = users.filter((u) => u && u.id && !DEMO_USER_IDS.has(u.id) && !u.isDemo);

      // Always guarantee the Super Admin account (daniabel47@gmail.com) exists
      const hasSuperAdmin = users.some(
        (u) => (u.email || "").trim().toLowerCase() === SUPER_ADMIN_USER.email.toLowerCase()
      );
      if (!hasSuperAdmin) {
        users.unshift({ ...SUPER_ADMIN_USER });
      }

      let hadDuplicates = users.length !== beforeCount;
      const emailMap = new Map<string, UserProfile>();
      for (const u of users) {
        const cleanEmail = (u.email || "").trim().toLowerCase();
        if (!cleanEmail) continue;
        if (emailMap.has(cleanEmail)) {
          hadDuplicates = true;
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
          return {
            ...rest,
            isSuperAto: true,
            access_until_revoked: true,
            active_pass_type: rest.active_pass_type || "ADMIN",
          };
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

      // 2. Rotorcraft Super Admin (role === "ADMIN"):
      // Full platform visibility — sees EVERY SINGLE USER across all flight schools,
      // independent students, ATO managers, and administrators without restriction.
      if (current && current.role === "ADMIN") {
        return all;
      }

      // 3. ATO Manager (role === "ATO_MANAGER"):
      // Strictly isolated to their own flight school cohort.
      if (current && current.role === "ATO_MANAGER") {
        const targetAto = current;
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
            // Independent self-registered candidate: Only include if student approved access!
            if (u.isIndependentStudent || (u.role === "STUDENT" && !u.createdBy && !this.isDemoUser(u))) {
              return u.ato_access_status === "APPROVED";
            }

            return true;
          }

          return false;
        });
      }
    }

    // Fallback (SSR / Admin): return full platform user list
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
  public static getRegisteredSchools(): { name: string; manager?: UserProfile; school?: RegisteredSchool }[] {
    const allUsers = this.getAllStoredUsers();
    const map = new Map<string, { name: string; manager?: UserProfile; school?: RegisteredSchool }>();

    // 1. Authoritative admin-registered schools from SchoolManager
    const activeRegistered = SchoolManager.getActiveSchools();
    for (const s of activeRegistered) {
      const display = (s.displayName || s.name || "").trim();
      if (!display) continue;
      const norm = this.normalizeSchoolName(display);
      const matchedManager = allUsers.find(
        (u) =>
          u.role === "ATO_MANAGER" &&
          u.status !== "REVOKED" &&
          u.status !== "SUSPENDED" &&
          (this.isSchoolMatch(u.flightSchool || u.ato_name, display) ||
            (s.atoNumber && u.ato_id && u.ato_id.trim().toLowerCase() === s.atoNumber.trim().toLowerCase()))
      );
      if (norm && !map.has(norm)) {
        map.set(norm, { name: display, manager: matchedManager, school: s });
      }
    }

    // 2. Active ATO_MANAGER / ADMIN institution profiles (backwards compatibility)
    for (const u of allUsers) {
      // Must be an active admin or ATO manager to register an institution
      if (
        (u.role === "ADMIN" || u.role === "ATO_MANAGER") &&
        u.status !== "REVOKED" &&
        u.status !== "SUSPENDED"
      ) {
        const school = (u.flightSchool || u.ato_name || "").trim();
        if (
          school &&
          school !== "Independent / Self-Study" &&
          school !== "OTHER" &&
          !school.toLowerCase().includes("independent") &&
          !school.toLowerCase().includes("operations hq") &&
          !school.toLowerCase().includes("sacaa regulatory")
        ) {
          const norm = this.normalizeSchoolName(school);
          if (norm && !map.has(norm)) {
            map.set(norm, { name: school, manager: u });
          }
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }

  /**
   * Checks whether a school name is registered by an administrator or ATO manager
   */
  public static isSchoolRegisteredByAdmin(schoolName: string): { isRegistered: boolean; registeredSchool?: string; manager?: UserProfile } {
    if (!schoolName || !schoolName.trim() || schoolName === "Independent / Self-Study" || schoolName === "OTHER") {
      return { isRegistered: false };
    }
    const clean = schoolName.trim().toLowerCase();
    const registered = this.getRegisteredSchools();

    // 1. Direct exact match
    const exact = registered.find((s) => s.name.trim().toLowerCase() === clean);
    if (exact) {
      return { isRegistered: true, registeredSchool: exact.name, manager: exact.manager };
    }

    // 2. Normalized exact match (stripping [ATO xxxx] tag and normalizing whitespace)
    const cleanNoAto = clean.replace(/\[ato\s*\d+\]/gi, "").replace(/\s+/g, " ").trim();
    if (cleanNoAto.length < 3) {
      return { isRegistered: false };
    }

    const normalized = registered.find((s) => {
      const sNoAto = s.name.toLowerCase().replace(/\[ato\s*\d+\]/gi, "").replace(/\s+/g, " ").trim();
      return cleanNoAto === sNoAto;
    });

    if (normalized) {
      return { isRegistered: true, registeredSchool: normalized.name, manager: normalized.manager };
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

    if (actor.role === "ATO_MANAGER") {
      const seatStats = this.getAtoSeatStats(actor);
      if (seatStats.isStudentSeatLimitReached) {
        throw new Error(
          `Student seat limit reached (${seatStats.studentSeatsUsed} / ${seatStats.studentSeatsTotal}). Request additional student seats from Rotorcraft Admin before approving new students.`
        );
      }
    }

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

    const finalReason = reason?.trim() || "Seat request declined by flight school. Seat capacity may be full or student enrollment unconfirmed.";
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
    let actorUser: UserProfile | undefined;
    if (actor) {
      actorUser = typeof actor === "string" ? this.getUserById(actor) : actor;
      if (actorUser && !this.canUserAddUsers(actorUser)) {
        if (actorUser.role === "ATO_MANAGER") {
          throw new Error("Access Denied: Your ATO account does not have 'Can add users' permission and cannot add students or staff.");
        }
        if (actorUser.role === "ADMIN") {
          throw new Error("Access Denied: Your administrator account does not have 'Can add users' permission and cannot create users.");
        }
        throw new Error("Access Denied: You do not have permission to add users.");
      }
      if (actorUser && actorUser.role === "ATO_MANAGER" && userData.role === "ADMIN") {
        throw new Error("Access Denied: ATO accounts cannot create Super Admin users.");
      }
      if (actorUser && actorUser.role === "ATO_MANAGER") {
        const seatStats = this.getAtoSeatStats(actorUser);
        if (userData.role === "STUDENT" && seatStats.isStudentSeatLimitReached) {
          throw new Error(
            `Student seat limit reached (${seatStats.studentSeatsUsed} / ${seatStats.studentSeatsTotal}). Request additional student seats from Rotorcraft Admin.`
          );
        }
        if (userData.role === "ATO_MANAGER" && seatStats.isAtoSeatLimitReached) {
          throw new Error(
            `ATO / Instructor seat limit reached (${seatStats.atoSeatsUsed} / ${seatStats.atoSeatsTotal}). Request additional ATO seats from Rotorcraft Admin.`
          );
        }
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

    const accessUntilRevoked =
      userData.access_until_revoked !== undefined ? userData.access_until_revoked : true;

    const nowIso = new Date().toISOString();
    const isAtoCreator = actorUser?.role === "ATO_MANAGER";

    // When an ATO Manager creates a user (Student or ATO Staff), ALWAYS bind them to the ATO's school
    // so they are automatically associated with the school and immediately consume their respective seat.
    let resolvedFlightSchool = userData.flightSchool;
    let resolvedAtoName = userData.ato_name;
    let resolvedAtoId = userData.ato_id;
    let resolvedOperatingAirfield = userData.operatingAirfield;
    let resolvedStudentSeatLimit = userData.role === "ATO_MANAGER" ? (userData.student_seat_limit || 10) : undefined;
    let resolvedAtoSeatLimit = userData.role === "ATO_MANAGER" ? (userData.ato_seat_limit || 20) : undefined;

    if (isAtoCreator && actorUser) {
      const actorRawSchool = (actorUser.flightSchool || actorUser.ato_name || "").trim();
      const matchedRegSchool = actorRawSchool
        ? SchoolManager.findSchoolByName(actorRawSchool)
        : undefined;
      const canonicalSchool = matchedRegSchool?.displayName || actorRawSchool || userData.flightSchool || "";
      resolvedFlightSchool = canonicalSchool;
      resolvedAtoName = canonicalSchool;
      resolvedAtoId = matchedRegSchool?.atoNumber || actorUser.ato_id || userData.ato_id;
      if (userData.role === "ATO_MANAGER") {
        resolvedOperatingAirfield =
          userData.operatingAirfield ||
          matchedRegSchool?.operatingAirfield ||
          actorUser.operatingAirfield;
        resolvedStudentSeatLimit =
          matchedRegSchool?.studentSeatLimit || actorUser.student_seat_limit || 10;
        resolvedAtoSeatLimit =
          matchedRegSchool?.atoSeatLimit || actorUser.ato_seat_limit || 20;
      }
    }

    // Only Super Admins can grant Customer Support Team (`canAccessLiveChat`) access to ADMIN users.
    // All Students & ATOs (including ATO-added users) always have access to the customer Support Chat widget.
    const resolvedCanAccessLiveChat =
      !isAtoCreator && userData.role === "ADMIN" ? Boolean(userData.canAccessLiveChat) : false;
    const resolvedCanUseLiveSupportChat = userData.role === "ADMIN" ? false : true;

    const newUser: UserProfile = {
      ...userData,
      id: (userData as any).id || `usr_${userData.role.toLowerCase()}_${Date.now().toString().slice(-6)}_${Math.random().toString(36).slice(2, 5)}`,
      status: userData.status || "ACTIVE",
      flightSchool: resolvedFlightSchool,
      ato_name: resolvedAtoName,
      ato_id: resolvedAtoId,
      operatingAirfield: resolvedOperatingAirfield,
      avatarInitials: userData.avatarInitials || initials,
      createdAt: userData.createdAt || nowIso,
      updatedAt: nowIso,
      lastLoginAt: userData.lastLoginAt || "Never",
      access_expires_at: accessUntilRevoked
        ? "2099-12-31T23:59:59Z"
        : userData.access_expires_at || "2099-12-31T23:59:59Z",
      access_until_revoked: accessUntilRevoked,
      active_pass_type: userData.active_pass_type || (userData.role === "ADMIN" ? "ADMIN" : userData.role === "ATO_MANAGER" ? "ATO_BUNDLE" : "FULL_ACCESS"),
      canAddUsers: userData.role === "STUDENT" ? false : (userData.canAddUsers !== undefined ? userData.canAddUsers : userData.role === "ADMIN"),
      canAccessLiveChat: resolvedCanAccessLiveChat,
      canUseLiveSupportChat: resolvedCanUseLiveSupportChat,
      isSuperAto: userData.role === "ADMIN" ? true : userData.isSuperAto,
      student_seat_limit: resolvedStudentSeatLimit,
      ato_seat_limit: resolvedAtoSeatLimit,
      isIndependentStudent: isAtoCreator && userData.role === "STUDENT" ? false : userData.isIndependentStudent,
      ato_access_status: isAtoCreator && userData.role === "STUDENT" ? "APPROVED" : userData.ato_access_status,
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
      createdBy: typeof actor === "string" ? actor : actorUser?.id,
      createdByName: actorUser?.name,
      createdByRole: actorUser?.role,
    };

    const updated = [newUser, ...users];
    if (this.isBrowser()) {
      try {
        localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(updated));
        window.dispatchEvent(new Event("rotorcraft_users_updated"));
      } catch {}
    }

    // Initialize telemetry stats to strictly 0 for this new user
    TelemetryManager.initZeroTelemetry(newUser.id);

    // Atomically persist the new user to permanent server store via durable outbox
    if (this.isBrowser()) {
      this.persistSingleUserToServer(newUser, "create", actorUser);
    }

    return newUser;
  }

  public static updateUser(
    id: string,
    updates: Partial<UserProfile>,
    actor?: UserProfile | string
  ): UserProfile | null {
    const users = this.getAllStoredUsers();
    const idx = users.findIndex((u) => u.id === id);
    if (idx === -1) return null;

    const actorUser = actor
      ? typeof actor === "string"
        ? this.getUserById(actor)
        : actor
      : this.isBrowser()
      ? this.getCurrentUser()
      : null;

    const emailChanged = updates.email && updates.email.trim().toLowerCase() !== users[idx].email.trim().toLowerCase();
    if (emailChanged && this.isEmailTaken(updates.email!, id)) {
      throw new Error("A user with this email address already exists. Emails must be strictly unique.");
    }

    // STRICT GOVERNANCE: ATOs (and any non-ADMIN users) can NEVER grant or remove live chat support permissions
    const safeUpdates: Partial<UserProfile> = { ...updates };
    if (actorUser && actorUser.role !== "ADMIN") {
      delete safeUpdates.canAccessLiveChat;
      delete safeUpdates.canUseLiveSupportChat;
    }

    let initials = safeUpdates.avatarInitials || users[idx].avatarInitials;
    if (safeUpdates.name && !safeUpdates.avatarInitials) {
      const parts = safeUpdates.name.trim().split(/\s+/);
      initials = parts.length >= 2
        ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
        : safeUpdates.name.slice(0, 2).toUpperCase();
    }

    const updatedUser: UserProfile = {
      ...users[idx],
      ...safeUpdates,
      updatedAt: new Date().toISOString(),
      avatarInitials: initials,
    };

    if (updatedUser.role !== "ADMIN") {
      updatedUser.canAccessLiveChat = false;
      updatedUser.canUseLiveSupportChat = true;
    }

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

    const seatLimitsChanged =
      updatedUser.role === "ATO_MANAGER" &&
      ((safeUpdates.student_seat_limit !== undefined &&
        safeUpdates.student_seat_limit !== users[idx].student_seat_limit) ||
        (safeUpdates.ato_seat_limit !== undefined &&
          safeUpdates.ato_seat_limit !== users[idx].ato_seat_limit));

    users[idx] = updatedUser;

    // If an ATO Manager's seat allowance was updated, sync to sibling ATO managers of the same school
    const siblingAtosToPersist: UserProfile[] = [];
    if (seatLimitsChanged) {
      const targetSchool = (updatedUser.flightSchool || updatedUser.ato_name || "").trim();
      if (targetSchool) {
        for (let i = 0; i < users.length; i++) {
          if (i === idx) continue;
          const sib = users[i];
          if (
            sib.role === "ATO_MANAGER" &&
            this.isSchoolMatch(sib.flightSchool || sib.ato_name, targetSchool) &&
            (sib.student_seat_limit !== updatedUser.student_seat_limit ||
              sib.ato_seat_limit !== updatedUser.ato_seat_limit)
          ) {
            const updatedSib: UserProfile = {
              ...sib,
              student_seat_limit: updatedUser.student_seat_limit,
              ato_seat_limit: updatedUser.ato_seat_limit,
              updatedAt: updatedUser.updatedAt,
            };
            users[i] = updatedSib;
            siblingAtosToPersist.push(updatedSib);
          }
        }
      }
    }

    if (this.isBrowser()) {
      try {
        localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
        window.dispatchEvent(new Event("rotorcraft_users_updated"));
      } catch {}
    }

    // Atomically persist only the updated user record via durable outbox with actor governance
    if (this.isBrowser() && !updatedUser.isDemo) {
      this.persistSingleUserToServer(updatedUser, "upsert", actorUser || undefined);
      for (const sib of siblingAtosToPersist) {
        if (!sib.isDemo) {
          this.persistSingleUserToServer(sib, "upsert", actorUser || undefined);
        }
      }
    }

    // Sync updated ATO seat allowance to the RegisteredSchool record so /admin/schools stays in sync
    if (this.isBrowser() && seatLimitsChanged) {
      const targetSchool = (updatedUser.flightSchool || updatedUser.ato_name || "").trim();
      const matchedSchool = targetSchool ? SchoolManager.findSchoolByName(targetSchool) : undefined;
      if (
        matchedSchool &&
        (matchedSchool.studentSeatLimit !== updatedUser.student_seat_limit ||
          matchedSchool.atoSeatLimit !== updatedUser.ato_seat_limit)
      ) {
        SchoolManager.updateSchool(matchedSchool.id, {
          studentSeatLimit: updatedUser.student_seat_limit || matchedSchool.studentSeatLimit,
          atoSeatLimit: updatedUser.ato_seat_limit || matchedSchool.atoSeatLimit,
        }).catch(() => {});
      }
    }

    // Sync active student profile if this exact active profile was updated
    const active = ProfileManager.getProfile();
    if (active?.id === id) {
      ProfileManager.saveProfile(safeUpdates);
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

    const nowIso = new Date().toISOString();
    const updatedUser: UserProfile = {
      ...users[idx],
      status,
      statusReason: status === "ACTIVE" ? undefined : (reason || users[idx].statusReason),
      statusUpdatedAt: nowIso,
      updatedAt: nowIso,
      access_expires_at: expiresAt,
      access_until_revoked: accessUntilRevoked,
      extension_request_status: status === "ACTIVE" ? "APPROVED" : users[idx].extension_request_status,
      extension_approved_at: status === "ACTIVE" ? nowIso : users[idx].extension_approved_at,
    };

    users[idx] = updatedUser;
    this.saveUsers(users, updatedUser);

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

    const nowIso = new Date().toISOString();
    // When an account's access is extended, restore ACTIVE status and clear any holds/revocations
    const updatedUser: UserProfile = {
      ...users[idx],
      access_expires_at: newExpiry,
      status: "ACTIVE", // Restored to active upon approved extension
      statusReason: undefined,
      extension_request_status: "APPROVED",
      extension_approved_at: nowIso,
      statusUpdatedAt: nowIso,
      updatedAt: nowIso,
    };

    users[idx] = updatedUser;
    this.saveUsers(users, updatedUser);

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

    const nowIso = new Date().toISOString();
    const updatedUser: UserProfile = {
      ...users[idx],
      extension_request_status: "PENDING",
      extension_requested_at: nowIso,
      extension_requested_days: requestedDays,
      extension_requested_reason: reason.trim(),
      updatedAt: nowIso,
    };

    users[idx] = updatedUser;
    this.saveUsers(users, updatedUser);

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
        title: `${updatedUser.role === "ATO_MANAGER" ? "ATO Flight School" : "Student"} Extension Request: ${updatedUser.name}`,
        message: `${updatedUser.role === "ATO_MANAGER" ? "Flight School" : "Student"} ${updatedUser.name} requested +${requestedDays} days account extension. Reason: "${reason.trim()}"`,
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

  public static getPackageContextForUser(user?: UserProfile | null) {
    const resolvedUser = user || this.getCurrentUser();
    const schoolName = (resolvedUser?.flightSchool || resolvedUser?.ato_name || "").trim();
    const registeredSchool = schoolName ? SchoolManager.findSchoolByName(schoolName) : undefined;
    const entitlements = getPackageEntitlements(resolvedUser, registeredSchool);
    return {
      user: resolvedUser,
      school: registeredSchool,
      entitlements,
    };
  }

  public static getAtoSeatStats(atoUser?: UserProfile | null) {
    const ato = atoUser || this.getActiveAtoUser();
    const allUsers = this.getAllStoredUsers();
    const atoSchool = ato?.flightSchool || ato?.ato_name || "";
    const registeredSchool = atoSchool ? SchoolManager.findSchoolByName(atoSchool) : undefined;
    const schoolTier = resolveSchoolPackageTier(registeredSchool, ato);
    const entitlements = getPackageEntitlements(ato, registeredSchool);

    const schoolUpdatedTs = registeredSchool?.updatedAt ? Date.parse(registeredSchool.updatedAt) || 0 : 0;
    const atoUpdatedTs = ato?.updatedAt ? Date.parse(ato.updatedAt) || 0 : 0;
    const preferAtoLimits = Boolean(ato && atoUpdatedTs > schoolUpdatedTs);

    const studentSeatsTotal = preferAtoLimits
      ? ato?.student_seat_limit || registeredSchool?.studentSeatLimit || entitlements.definition.defaultStudentSeats
      : registeredSchool?.studentSeatLimit || ato?.student_seat_limit || entitlements.definition.defaultStudentSeats;
    const unlimitedInstructors = entitlements.unlimitedInstructors;
    const atoSeatsTotal = unlimitedInstructors
      ? 9999
      : preferAtoLimits
      ? ato?.ato_seat_limit || registeredSchool?.atoSeatLimit || entitlements.definition.defaultInstructorSeats
      : registeredSchool?.atoSeatLimit || ato?.ato_seat_limit || entitlements.definition.defaultInstructorSeats;

    // Enrolled students belonging strictly to this flight school account
    const enrolledStudents = this.getStudentsForAto(ato);
    const activeEnrolledStudents = enrolledStudents.filter((u) => !u.isGraduated);
    const graduatedStudents = enrolledStudents.filter((u) => Boolean(u.isGraduated));

    // Other ATO managers / instructors for this flight school (by school match, ATO number, or creator)
    const allAtoStaff = allUsers.filter((u) => {
      if (u.role !== "ATO_MANAGER") return false;
      if (ato && !this.isDemoUser(ato) && this.isDemoUser(u)) return false;
      const isCreatorMatch = Boolean(ato?.id && u.createdBy && u.createdBy === ato.id);
      const isNameMatch = Boolean(atoSchool && this.isSchoolMatch(u.flightSchool || u.ato_name, atoSchool));
      const isAtoCodeMatch = Boolean(
        (ato?.ato_id && u.ato_id && u.ato_id.trim().toLowerCase() === ato.ato_id.trim().toLowerCase()) ||
          (registeredSchool?.atoNumber &&
            u.ato_id &&
            u.ato_id.trim().toLowerCase() === registeredSchool.atoNumber.trim().toLowerCase())
      );
      return isCreatorMatch || isNameMatch || isAtoCodeMatch;
    });

    // "Other" ATO staff count (excluding primary/current ATO manager)
    const otherAtoStaff = allAtoStaff.filter((u) => u.id !== ato?.id);

    // Graduated students do NOT consume an active seat (Pro & Enterprise Instant Seat Reallocation)
    const studentSeatsUsed = activeEnrolledStudents.length;
    const atoSeatsUsed = allAtoStaff.length;

    return {
      packageTier: schoolTier,
      entitlements,
      unlimitedInstructors,
      studentSeatsTotal,
      studentSeatsUsed,
      studentSeatsAvailable: Math.max(0, studentSeatsTotal - studentSeatsUsed),
      isStudentSeatLimitReached: studentSeatsUsed >= studentSeatsTotal,
      atoSeatsTotal,
      atoSeatsUsed,
      atoSeatsAvailable: unlimitedInstructors ? 9999 : Math.max(0, atoSeatsTotal - atoSeatsUsed),
      isAtoSeatLimitReached: unlimitedInstructors ? false : atoSeatsUsed >= atoSeatsTotal,
      canAddStudent: this.canUserAddUsers(ato) && studentSeatsUsed < studentSeatsTotal,
      canAddAto: this.canUserAddUsers(ato) && (unlimitedInstructors || atoSeatsUsed < atoSeatsTotal),
      enrolledStudents,
      activeEnrolledStudents,
      graduatedStudents,
      allAtoStaff,
      otherAtoStaff,
    };
  }

  /**
   * Flight School Pro & Academy Enterprise feature:
   * Marks a student as graduated so their historical clearance & telemetry are preserved
   * while immediately releasing their active seat back to the school's seat pool.
   */
  public static graduateStudentAndFreeSeat(
    studentId: string,
    actor?: UserProfile | null,
    note?: string
  ): { success: boolean; user?: UserProfile; error?: string } {
    const actingUser = actor || this.getActiveAtoUser();
    const { entitlements } = this.getPackageContextForUser(actingUser);
    if (!entitlements.features.instantSeatReallocation) {
      return {
        success: false,
        error:
          "Instant Seat Reallocation for graduated students requires Flight School Pro or Academy Enterprise.",
      };
    }

    const updated = this.updateUser(studentId, {
      isGraduated: true,
      graduatedAt: new Date().toISOString(),
      graduatedBy: actingUser?.name || "ATO Chief Flight Instructor",
      graduationNote: note?.trim() || "Graduated — seat reallocated to school pool",
      readiness_status: "EXAM_READY",
    });

    if (!updated) {
      return { success: false, error: "Student account not found." };
    }

    return { success: true, user: updated };
  }

  public static assignInstructorToStudent(
    studentId: string,
    instructorId?: string,
    instructorName?: string
  ): UserProfile | null {
    return this.updateUser(studentId, {
      assignedInstructorId: instructorId || undefined,
      assignedInstructorName: instructorName || undefined,
    });
  }

  public static requestSeatIncrease(atoId: string, requestedStudentSeats: number, requestedAtoSeats: number, reason: string): UserProfile | null {
    const users = this.getAllStoredUsers();
    const idx = users.findIndex((u) => u.id === atoId);
    if (idx === -1) return null;

    const ato = users[idx];
    const nowIso = new Date().toISOString();
    const updatedUser: UserProfile = {
      ...ato,
      seat_increase_status: "PENDING",
      seat_increase_requested_at: nowIso,
      seat_increase_student_seats: requestedStudentSeats,
      seat_increase_ato_seats: requestedAtoSeats,
      seat_increase_reason: reason.trim(),
      updatedAt: nowIso,
    };

    users[idx] = updatedUser;
    this.saveUsers(users, updatedUser);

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
    const nowIso = new Date().toISOString();

    const updatedUser: UserProfile = {
      ...ato,
      student_seat_limit: (ato.student_seat_limit || 10) + studentIncrease,
      ato_seat_limit: (ato.ato_seat_limit || 20) + atoIncrease,
      seat_increase_status: "APPROVED",
      seat_increase_approved_at: nowIso,
      seat_increase_approved_by: approverName,
      updatedAt: nowIso,
    };

    users[idx] = updatedUser;
    this.saveUsers(users, updatedUser);

    if (this.isBrowser()) {
      const targetSchool = (updatedUser.flightSchool || updatedUser.ato_name || "").trim();
      const matchedSchool = targetSchool ? SchoolManager.findSchoolByName(targetSchool) : undefined;
      if (matchedSchool) {
        SchoolManager.updateSchool(matchedSchool.id, {
          studentSeatLimit: updatedUser.student_seat_limit || matchedSchool.studentSeatLimit,
          atoSeatLimit: updatedUser.ato_seat_limit || matchedSchool.atoSeatLimit,
        }).catch(() => {});
      }
    }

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
    if (!id || id === SUPER_ADMIN_USER.id) return false;
    const users = this.getAllStoredUsers();
    const filtered = users.filter((u) => u.id !== id);
    if (filtered.length === users.length) return false;

    if (this.isBrowser()) {
      this.recordDeletedUserIds([id]);
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(filtered));

      // Clean up local telemetry caches for the deleted user
      try {
        localStorage.removeItem(`rotorcraft_subtopic_performance_${id}`);
        localStorage.removeItem(`rotorcraft_subject_scores_${id}`);
        localStorage.removeItem(`rotorcraft_test_sessions_${id}`);
        localStorage.removeItem(`rotorcraft_total_study_hours_${id}`);
        localStorage.removeItem(`rotorcraft_question_history_${id}`);
        localStorage.removeItem(`rotorcraft_bot_queries_${id}`);
      } catch {}

      const active = ProfileManager.getProfile();
      if (active?.id === id) {
        ProfileManager.clearProfile();
      }

      window.dispatchEvent(new Event("rotorcraft_users_updated"));
      this.persistDeleteToServer(id);
    }
    return true;
  }

  public static getActiveAtoUser(): UserProfile {
    const allUsers = this.getAllStoredUsers();
    if (!this.isBrowser()) {
      return allUsers.find((u) => u.role === "ATO_MANAGER") || SUPER_ADMIN_USER;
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
    return firstAto || current || SUPER_ADMIN_USER;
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
      return allUsers.find((u) => u.role === "ADMIN") || SUPER_ADMIN_USER;
    }
    const current = this.getCurrentUser();
    if (current && current.role === "ADMIN") {
      return current;
    }
    const savedId = localStorage.getItem(ACTIVE_ADMIN_ID_KEY);
    if (savedId) {
      const match = allUsers.find((u) => u.id === savedId && u.role === "ADMIN");
      if (match) {
        if (current && !this.isDemoUser(current) && match.id !== current.id) {
          return current;
        }
        return match;
      }
    }
    const firstAdmin = allUsers.find((u) => u.role === "ADMIN");
    return firstAdmin || SUPER_ADMIN_USER;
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

  public static canUserAddUsers(userOrId?: UserProfile | string | null): boolean {
    if (!userOrId) return false;
    const raw = typeof userOrId === "string" ? this.getUserById(userOrId) : userOrId;
    if (!raw) return false;
    // Always consult latest stored directory record when available so revoked/changed permissions apply immediately
    const latest = raw.id ? this.getUserById(raw.id) || raw : raw;
    if (latest.role === "STUDENT") return false;
    if (latest.status === "REVOKED" || latest.status === "SUSPENDED") return false;
    // STRICT ENFORCEMENT: Must be explicitly true
    return latest.canAddUsers === true;
  }

  public static canAccessLiveChat(userOrId?: UserProfile | string | null): boolean {
    if (!userOrId) return false;
    const raw = typeof userOrId === "string" ? this.getUserById(userOrId) : userOrId;
    if (!raw) return false;
    const latest = raw.id ? this.getUserById(raw.id) || raw : raw;
    if (latest.role !== "ADMIN") return false;
    if (latest.status === "REVOKED" || latest.status === "SUSPENDED") return false;
    const isDani =
      latest.id === SUPER_ADMIN_USER.id ||
      (latest.email || "").trim().toLowerCase() === SUPER_ADMIN_USER.email.toLowerCase();
    if (isDani) {
      return latest.canAccessLiveChat !== false;
    }
    return latest.canAccessLiveChat === true;
  }

  public static getChatEnabledAdmins(): UserProfile[] {
    const all = this.getAllStoredUsers();
    return all.filter((u) => this.canAccessLiveChat(u));
  }

  /**
   * Returns true if the target user was created/provisioned by an ATO Manager.
   */
  public static isCreatedByAto(userOrId?: UserProfile | string | null): boolean {
    if (!userOrId) return false;
    const raw = typeof userOrId === "string" ? this.getUserById(userOrId) : userOrId;
    if (!raw) return false;
    const latest = raw.id ? this.getUserById(raw.id) || raw : raw;
    if (latest.createdByRole === "ATO_MANAGER") return true;
    if (latest.createdBy) {
      const creator = this.getUserById(latest.createdBy);
      if (creator && creator.role === "ATO_MANAGER") return true;
    }
    return false;
  }

  /**
   * Determines whether a user should see the customer-facing Live Support Chat widget.
   * - ALL Students and ATO Managers (including ATO-added & seat-approved students)
   *   ALWAYS have access to the Customer Support Chat button.
   * - Super Admins with Live Chat turned ON (`canAccessLiveChat`) are part of the
   *   Customer Support Team and use `/admin/support-chat` instead of the customer widget.
   */
  public static canUseLiveSupportChat(userOrId?: UserProfile | string | null): boolean {
    if (!userOrId) return false;
    const raw = typeof userOrId === "string" ? this.getUserById(userOrId) : userOrId;
    if (!raw) return false;
    const latest = raw.id ? this.getUserById(raw.id) || raw : raw;
    if (latest.role === "ADMIN") {
      // Chat-enabled Super Admins are part of the Customer Support Team (/admin/support-chat), not customers.
      return !this.canAccessLiveChat(latest);
    }
    return true;
  }

  /**
   * STRICT GOVERNANCE: Only Super Admin / Admin accounts can grant or remove live chat support permissions.
   * ATOs (even Super ATOs) can NEVER grant or remove live chat support permissions.
   */
  public static canManageLiveChatPermissions(actorOrId?: UserProfile | string | null): boolean {
    if (!actorOrId) return false;
    const raw = typeof actorOrId === "string" ? this.getUserById(actorOrId) : actorOrId;
    if (!raw) return false;
    const latest = raw.id ? this.getUserById(raw.id) || raw : raw;
    if (latest.status === "REVOKED" || latest.status === "SUSPENDED") return false;
    return latest.role === "ADMIN";
  }

  /**
   * Restricted ATO / Admin requests "Can add users" permission from their school's Super ATO (or Super Admin).
   */
  public static requestAddUsersPermission(userId: string): UserProfile | null {
    const target = this.getUserById(userId);
    if (!target) return null;
    if (this.canUserAddUsers(target)) return target;

    const now = new Date().toISOString();
    const updated = this.updateUser(userId, {
      canAddUsers: false,
      add_users_request_status: "PENDING",
      add_users_requested_at: now,
      add_users_denied_reason: undefined,
    });

    try {
      const { AdminNotificationManager } = require("./adminNotifications");
      const schoolLabel = target.flightSchool || target.ato_name || "Flight Academy";
      AdminNotificationManager.addNotification({
        type: "ADD_USERS_PERMISSION_REQUEST",
        title: `Add-Users Access Request: ${target.name}`,
        message: `${target.name} (${target.email}) from ${schoolLabel} is requesting "Can add users" permission to enroll students and staff.`,
        timestamp: now,
        userId: target.id,
        userName: target.name,
        userEmail: target.email,
        flightSchool: schoolLabel,
        ato_id: target.ato_id,
        status: "PENDING",
      });
    } catch (e) {
      console.warn("Failed to create add-users permission notification:", e);
    }

    if (this.isBrowser()) {
      window.dispatchEvent(new Event("rotorcraft_users_updated"));
      window.dispatchEvent(new Event("rotorcraft_profile_updated"));
    }
    return updated;
  }

  /**
   * Lists pending "Can add users" permission requests visible to a Super ATO (same school) or Super Admin.
   */
  public static getPendingAddUsersPermissionRequests(actor?: UserProfile | null): UserProfile[] {
    if (!actor || !this.isSuperAto(actor)) return [];

    const all = this.getAllStoredUsers();
    const actorIsDemo = this.isDemoUser(actor);
    const actorSchool = actor.flightSchool || actor.ato_name || "";

    return all.filter((u) => {
      if (u.id === actor.id) return false;
      if (u.add_users_request_status !== "PENDING") return false;
      if (u.canAddUsers === true) return false;

      if (actor.role === "ADMIN") {
        // Super Admin sees all pending requests across the entire platform
        return true;
      }

      if (!actorIsDemo && this.isDemoUser(u)) return false;

      if (actor.role === "ATO_MANAGER") {
        // Super ATO sees requests from staff in their own flight school
        return (
          this.isSchoolMatch(u.flightSchool || u.ato_name, actorSchool) ||
          Boolean(actor.ato_id && u.ato_id && actor.ato_id === u.ato_id)
        );
      }

      return false;
    });
  }

  /**
   * Super ATO or Super Admin approves a pending "Can add users" permission request.
   */
  public static approveAddUsersPermission(
    targetUserId: string,
    approver?: UserProfile | string
  ): UserProfile | null {
    const approverUser = typeof approver === "string" ? this.getUserById(approver) : approver;
    if (approverUser && !this.isSuperAto(approverUser)) {
      throw new Error("Access Denied: Only a Super ATO or Super Admin can approve Add-Users permissions.");
    }

    const approverName = approverUser?.name || "Super ATO";
    const now = new Date().toISOString();

    const updated = this.updateUser(targetUserId, {
      canAddUsers: true,
      add_users_request_status: "APPROVED",
      add_users_approved_at: now,
      add_users_approved_by: approverName,
      add_users_denied_reason: undefined,
    });

    try {
      const { AdminNotificationManager } = require("./adminNotifications");
      AdminNotificationManager.resolveAddUsersPermissionRequest(targetUserId, "APPROVED");
    } catch (e) {
      console.warn("Failed to resolve add-users permission notification:", e);
    }

    if (this.isBrowser()) {
      window.dispatchEvent(new Event("rotorcraft_users_updated"));
      window.dispatchEvent(new Event("rotorcraft_profile_updated"));
    }
    return updated;
  }

  /**
   * Super ATO or Super Admin denies a pending "Can add users" permission request.
   */
  public static denyAddUsersPermission(
    targetUserId: string,
    approver?: UserProfile | string,
    reason?: string
  ): UserProfile | null {
    const approverUser = typeof approver === "string" ? this.getUserById(approver) : approver;
    if (approverUser && !this.isSuperAto(approverUser)) {
      throw new Error("Access Denied: Only a Super ATO or Super Admin can deny Add-Users permissions.");
    }

    const approverName = approverUser?.name || "Super ATO";
    const now = new Date().toISOString();

    const updated = this.updateUser(targetUserId, {
      canAddUsers: false,
      add_users_request_status: "DENIED",
      add_users_denied_at: now,
      add_users_denied_by: approverName,
      add_users_denied_reason: reason || "Request declined by Super ATO.",
    });

    try {
      const { AdminNotificationManager } = require("./adminNotifications");
      AdminNotificationManager.resolveAddUsersPermissionRequest(targetUserId, "REJECTED");
    } catch (e) {
      console.warn("Failed to resolve add-users permission notification:", e);
    }

    if (this.isBrowser()) {
      window.dispatchEvent(new Event("rotorcraft_users_updated"));
      window.dispatchEvent(new Event("rotorcraft_profile_updated"));
    }
    return updated;
  }

  private static inFlightUsersFetch: Promise<UserProfile[]> | null = null;
  private static inFlightOutboxFlush: Promise<void> | null = null;

  private static getDeletedUserIds(): Set<string> {
    if (!this.isBrowser()) return new Set();
    try {
      const raw = localStorage.getItem(DELETED_USER_IDS_KEY);
      if (!raw) return new Set();
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? new Set(parsed.filter((id) => typeof id === "string")) : new Set();
    } catch {
      return new Set();
    }
  }

  private static recordDeletedUserIds(ids: string[]): Set<string> {
    const existing = this.getDeletedUserIds();
    for (const id of ids) {
      if (id && id !== SUPER_ADMIN_USER.id) {
        existing.add(id);
      }
    }
    if (this.isBrowser()) {
      try {
        localStorage.setItem(DELETED_USER_IDS_KEY, JSON.stringify(Array.from(existing)));
      } catch {}
    }
    return existing;
  }

  private static getPendingUserOps(): PendingUserOp[] {
    if (!this.isBrowser()) return [];
    try {
      const raw = localStorage.getItem(PENDING_USER_OPS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private static savePendingUserOps(ops: PendingUserOp[]): void {
    if (!this.isBrowser()) return;
    try {
      if (ops.length === 0) {
        localStorage.removeItem(PENDING_USER_OPS_KEY);
      } else {
        localStorage.setItem(PENDING_USER_OPS_KEY, JSON.stringify(ops));
      }
    } catch {}
  }

  private static enqueuePendingUserOp(op: Omit<PendingUserOp, "opId" | "queuedAt">): PendingUserOp {
    const entry: PendingUserOp = {
      ...op,
      opId: `op_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      queuedAt: new Date().toISOString(),
    };
    const existing = this.getPendingUserOps();
    const filtered = existing.filter((prev) => {
      if (prev.userId !== op.userId) return true;
      // A delete supersedes any pending create/upsert for the same user
      if (op.type === "delete") return false;
      // An upsert replaces any prior pending upsert for the same user (keeps latest fields)
      if (op.type === "upsert" && prev.type === "upsert") return false;
      if (op.type === "upsert" && prev.type === "create") {
        // Upgrade the pending create payload with the latest fields
        entry.type = "create";
        return false;
      }
      return true;
    });
    filtered.push(entry);
    this.savePendingUserOps(filtered);
    return entry;
  }

  private static removePendingUserOp(opId: string): void {
    const remaining = this.getPendingUserOps().filter((op) => op.opId !== opId);
    this.savePendingUserOps(remaining);
  }

  private static async postUsersWithRetry(bodyObj: unknown): Promise<Response> {
    const run = () =>
      fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        keepalive: true,
        body: JSON.stringify(bodyObj),
      });

    let lastErr: unknown = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await run();
        if (res.ok || (res.status >= 400 && res.status < 500)) {
          return res;
        }
        lastErr = new Error(`HTTP ${res.status}`);
      } catch (err) {
        lastErr = err;
      }
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 350 * (attempt + 1)));
      }
    }
    throw lastErr || new Error("Failed to sync user mutation");
  }

  private static syncActiveProfileFromDirectory(
    users: UserProfile[],
    deletedIds: Set<string>
  ): void {
    if (!this.isBrowser()) return;
    try {
      const active = ProfileManager.getProfile();
      if (!active || !active.id) return;

      if (active.id !== SUPER_ADMIN_USER.id && deletedIds.has(active.id)) {
        ProfileManager.clearProfile();
        return;
      }

      const fresh = users.find((u) => u.id === active.id);
      if (fresh) {
        const mergedActive: UserProfile = {
          ...fresh,
          hasCompletedTour: Boolean(fresh.hasCompletedTour || active.hasCompletedTour) || undefined,
          tourCompletedAt: fresh.tourCompletedAt || active.tourCompletedAt,
        };
        if (JSON.stringify(mergedActive) !== JSON.stringify(active)) {
          localStorage.setItem("rotorcraft_user_profile", JSON.stringify(mergedActive));
          window.dispatchEvent(new Event("rotorcraft_profile_updated"));
        }
      }
    } catch {}
  }

  private static mergeUserLists(
    serverUsers: UserProfile[],
    localUsers: UserProfile[],
    deletedIds: Set<string>,
    pendingOps: PendingUserOp[]
  ): UserProfile[] {
    const map = new Map<string, UserProfile>();
    const pendingByUserId = new Map<string, PendingUserOp>();
    for (const op of pendingOps) {
      pendingByUserId.set(op.userId, op);
    }

    const parseMs = (iso?: string) => {
      if (!iso) return 0;
      const ms = Date.parse(iso);
      return Number.isNaN(ms) ? 0 : ms;
    };

    serverUsers.forEach((u) => {
      if (!u || !u.id || DEMO_USER_IDS.has(u.id) || u.isDemo) return;
      if (u.id !== SUPER_ADMIN_USER.id && deletedIds.has(u.id)) return;
      const pending = pendingByUserId.get(u.id);
      if (pending?.type === "delete") return;

      map.set(u.id, {
        ...u,
        access_until_revoked: u.access_until_revoked !== false,
        access_expires_at:
          u.access_until_revoked !== false
            ? "2099-12-31T23:59:59Z"
            : u.access_expires_at || "2099-12-31T23:59:59Z",
      });
    });

    // Only keep local-only users or local edits that are still queued in pending ops
    // (Never resurrect users that were explicitly deleted on another device!)
    for (const op of pendingOps) {
      if (op.type === "delete" || !op.user) continue;
      const u = op.user;
      if (!u.id || DEMO_USER_IDS.has(u.id) || u.isDemo) continue;
      if (u.id !== SUPER_ADMIN_USER.id && deletedIds.has(u.id)) continue;

      const existing = map.get(u.id);
      if (!existing || parseMs(u.updatedAt) >= parseMs(existing.updatedAt)) {
        map.set(u.id, {
          ...existing,
          ...u,
          access_until_revoked: u.access_until_revoked !== false,
          access_expires_at:
            u.access_until_revoked !== false
              ? "2099-12-31T23:59:59Z"
              : u.access_expires_at || "2099-12-31T23:59:59Z",
          hasCompletedTour: Boolean(existing?.hasCompletedTour || u.hasCompletedTour) || undefined,
          tourCompletedAt: existing?.tourCompletedAt || u.tourCompletedAt,
        });
      }
    }

    // Monotonically preserve tour completion from local cache for existing non-deleted users
    localUsers.forEach((u) => {
      if (!u || !u.id || DEMO_USER_IDS.has(u.id) || u.isDemo) return;
      if (u.id !== SUPER_ADMIN_USER.id && deletedIds.has(u.id)) return;
      const existing = map.get(u.id);
      if (existing && (u.hasCompletedTour || u.tourCompletedAt) && !existing.hasCompletedTour) {
        map.set(u.id, {
          ...existing,
          hasCompletedTour: true,
          tourCompletedAt: existing.tourCompletedAt || u.tourCompletedAt,
        });
      }
    });

    const hasSuperAdmin = Array.from(map.values()).some(
      (u) => (u.email || "").trim().toLowerCase() === SUPER_ADMIN_USER.email.toLowerCase()
    );
    if (!hasSuperAdmin) {
      map.set(SUPER_ADMIN_USER.id, { ...SUPER_ADMIN_USER });
    }

    const emailMap = new Map<string, UserProfile>();
    for (const u of Array.from(map.values())) {
      const cleanEmail = (u.email || "").trim().toLowerCase();
      if (!cleanEmail) continue;
      if (!emailMap.has(cleanEmail)) {
        emailMap.set(cleanEmail, u);
      }
    }

    return Array.from(emailMap.values());
  }

  private static applyServerDirectoryResponse(
    serverUsers: UserProfile[],
    serverDeletedIds?: string[]
  ): UserProfile[] {
    const deletedIds = this.recordDeletedUserIds(serverDeletedIds || []);
    const pendingOps = this.getPendingUserOps();
    const localRaw = localStorage.getItem(USERS_STORAGE_KEY);
    const localUsers: UserProfile[] = localRaw ? JSON.parse(localRaw) : [];

    const merged = this.mergeUserLists(serverUsers, localUsers, deletedIds, pendingOps);
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(merged));
    this.syncActiveProfileFromDirectory(merged, deletedIds);
    window.dispatchEvent(new Event("rotorcraft_users_updated"));
    return merged;
  }

  private static persistQueue: Promise<void> = Promise.resolve();

  private static persistSingleUserToServer(
    user: UserProfile,
    action: "create" | "upsert" = "upsert",
    actor?: UserProfile | null
  ): void {
    if (!this.isBrowser()) return;
    const queued = this.enqueuePendingUserOp({
      type: action,
      userId: user.id,
      user,
    });

    const resolvedActor = actor || this.getCurrentUser();
    const payload = {
      action,
      user,
      actorId: resolvedActor?.id,
      actorRole: resolvedActor?.role,
    };

    // Serialize server writes so bulk CSV imports or rapid edits by ATOs/Admins never race
    this.persistQueue = this.persistQueue
      .then(async () => {
        const res = await this.postUsersWithRetry(payload);
        if (res.ok) {
          this.removePendingUserOp(queued.opId);
          const data = await res.json().catch(() => null);
          if (data && Array.isArray(data.users)) {
            this.applyServerDirectoryResponse(data.users, data.deletedIds);
          }
        } else if (res.status === 410) {
          // User was explicitly deleted on the server — drop pending op & purge locally
          this.removePendingUserOp(queued.opId);
          const deletedIds = this.recordDeletedUserIds([user.id]);
          const localRaw = localStorage.getItem(USERS_STORAGE_KEY);
          const localUsers: UserProfile[] = localRaw ? JSON.parse(localRaw) : [];
          const remaining = localUsers.filter((u) => u.id !== user.id);
          localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(remaining));
          this.syncActiveProfileFromDirectory(remaining, deletedIds);
          window.dispatchEvent(new Event("rotorcraft_users_updated"));
        }
      })
      .catch(() => {
        // Op stays in rotorcraft_pending_user_ops and will be flushed automatically on next sync
      });
  }

  private static persistDeleteToServer(userId: string): void {
    if (!this.isBrowser()) return;
    const queued = this.enqueuePendingUserOp({
      type: "delete",
      userId,
    });

    this.postUsersWithRetry({ action: "delete", id: userId })
      .then(async (res) => {
        if (res.ok || res.status === 404 || res.status === 410) {
          this.removePendingUserOp(queued.opId);
          const data = await res.json().catch(() => null);
          if (data && Array.isArray(data.users)) {
            this.applyServerDirectoryResponse(data.users, data.deletedIds);
          }
        }
      })
      .catch(() => {
        // Delete op stays queued and will be retried automatically on next sync
      });
  }

  public static async flushPendingUserOps(): Promise<void> {
    if (!this.isBrowser()) return;
    if (this.inFlightOutboxFlush) return this.inFlightOutboxFlush;

    const ops = this.getPendingUserOps();
    if (ops.length === 0) return;

    const currentActor = this.getCurrentUser();

    const flushTask = (async () => {
      for (const op of ops) {
        try {
          const payload =
            op.type === "delete"
              ? { action: "delete", id: op.userId }
              : {
                  action: op.type,
                  user: op.user,
                  actorId: currentActor?.id,
                  actorRole: currentActor?.role,
                };
          const res = await this.postUsersWithRetry(payload);
          if (res.ok || res.status === 410 || res.status === 400) {
            this.removePendingUserOp(op.opId);
            if (res.status === 410) {
              this.recordDeletedUserIds([op.userId]);
            }
          }
        } catch {
          // Stop flushing on connectivity loss; remaining ops stay safely queued
          break;
        }
      }
    })();

    this.inFlightOutboxFlush = flushTask;
    try {
      await flushTask;
    } finally {
      if (this.inFlightOutboxFlush === flushTask) {
        this.inFlightOutboxFlush = null;
      }
    }
  }

  public static async fetchUsersFromServer(): Promise<UserProfile[]> {
    if (!this.isBrowser()) return INITIAL_SYSTEM_USERS;
    if (this.inFlightUsersFetch) return this.inFlightUsersFetch;

    const req = (async () => {
      try {
        this.purgeLegacyDemoStorage();
        // Commit any queued creates/updates/deletes before pulling authoritative server state
        await this.flushPendingUserOps();

        const res = await fetch("/api/users?includeMeta=1", { cache: "no-store" });
        if (res.ok) {
          const payload = await res.json();
          const serverUsers: UserProfile[] = Array.isArray(payload)
            ? payload
            : Array.isArray(payload?.users)
            ? payload.users
            : [];
          const serverDeletedIds: string[] = Array.isArray(payload?.deletedIds)
            ? payload.deletedIds
            : [];

          if (serverUsers.length > 0) {
            return this.applyServerDirectoryResponse(serverUsers, serverDeletedIds);
          }
        }
      } catch {
        // Preserve local cache if temporarily offline
      }
      return this.getAllStoredUsers();
    })();

    this.inFlightUsersFetch = req;
    try {
      return await req;
    } finally {
      if (this.inFlightUsersFetch === req) {
        this.inFlightUsersFetch = null;
      }
    }
  }

  public static resetToDefaults(): void {
    if (!this.isBrowser()) return;
    // Never wipe permanent server users — only reset local browser cache and re-sync from server
    localStorage.removeItem(USERS_STORAGE_KEY);
    localStorage.removeItem(PENDING_USER_OPS_KEY);
    this.fetchUsersFromServer();
  }

  private static saveUsers(users: UserProfile[], changedUser?: UserProfile) {
    if (!this.isBrowser()) return;
    try {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
      window.dispatchEvent(new Event("rotorcraft_users_updated"));

      if (changedUser) {
        this.persistSingleUserToServer(changedUser, "upsert");
        return;
      }

      // Fallback batch sync (still respects server tombstones & timestamps)
      this.postUsersWithRetry(users)
        .then(async (res) => {
          if (res.ok) {
            const data = await res.json().catch(() => null);
            if (data && Array.isArray(data.users)) {
              this.applyServerDirectoryResponse(data.users, data.deletedIds);
            }
          }
        })
        .catch(() => {});
    } catch (err) {
      console.error("Failed to save users:", err);
    }
  }
}
