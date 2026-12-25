import { RegisteredSchool, SchoolStatus, UserProfile } from "@/types";
import {
  DEFAULT_ENTERPRISE_SPECIALIST,
  getDefaultSeatsForSchoolTier,
  normalizeSchoolPackageTier,
} from "@/lib/packageEntitlements";

export const SCHOOLS_STORE_KEY = "registered_schools";
export const SCHOOLS_FILE_NAME = "registered-schools.json";
export const SCHOOLS_STORAGE_KEY = "rotorcraft_registered_schools";
export const SCHOOLS_UPDATED_EVENT = "rotorcraft_schools_updated";

export const DEFAULT_FALLBACK_SCHOOL_OPTIONS = [
  "Henley Air Flight Training",
];

const RESERVED_SCHOOL_KEYWORDS = [
  "independent",
  "operations hq",
  "sacaa regulatory",
  "other",
];

export function normalizeSchoolKey(raw?: string): string {
  return (raw || "")
    .trim()
    .toLowerCase()
    .replace(/\s*\[ato\s*[\w\d-]+\]/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function isSchoolNameMatch(schoolA?: string, schoolB?: string): boolean {
  const normA = normalizeSchoolKey(schoolA);
  const normB = normalizeSchoolKey(schoolB);
  if (!normA || !normB) return false;
  if (normA === normB) return true;
  if (normA.includes(normB) || normB.includes(normA)) return true;
  return false;
}

export function extractSchoolParts(raw: string): { name: string; atoNumber?: string } {
  const trimmed = (raw || "").trim();
  const match = trimmed.match(/^(.*?)\s*\[(ATO\s*[\w\d-]+)\]\s*$/i);
  if (match) {
    return {
      name: match[1].trim(),
      atoNumber: match[2].trim().toUpperCase().replace(/\s+/g, " "),
    };
  }
  return { name: trimmed };
}

export function formatSchoolDisplayName(name: string, atoNumber?: string): string {
  const cleanName = (name || "").trim().replace(/\s*\[ato\s*[\w\d-]+\]\s*$/i, "").trim();
  const cleanAto = (atoNumber || "")
    .trim()
    .replace(/^\[|\]$/g, "")
    .trim();
  if (!cleanName) return "";
  if (!cleanAto) return cleanName;
  const formattedAto = /^ato\b/i.test(cleanAto)
    ? cleanAto.toUpperCase().replace(/\s+/g, " ")
    : `ATO ${cleanAto.toUpperCase()}`;
  return `${cleanName} [${formattedAto}]`;
}

export function isReservedSchoolName(raw?: string): boolean {
  const clean = (raw || "").trim().toLowerCase();
  if (!clean) return true;
  return RESERVED_SCHOOL_KEYWORDS.some((kw) => clean === kw || clean.includes(kw));
}

export function normalizeRegisteredSchool(
  raw: Partial<RegisteredSchool> | null | undefined
): RegisteredSchool | null {
  if (!raw || typeof raw !== "object") return null;

  const extracted = raw.name
    ? extractSchoolParts(String(raw.name))
    : raw.displayName
    ? extractSchoolParts(String(raw.displayName))
    : { name: "" };

  const cleanName = extracted.name.trim();
  if (!cleanName || cleanName.length < 2) return null;

  const rawAto = (raw.atoNumber || extracted.atoNumber || "").trim();
  const atoNumber = rawAto
    ? /^ato\b/i.test(rawAto)
      ? rawAto.toUpperCase().replace(/\s+/g, " ")
      : `ATO ${rawAto.toUpperCase()}`
    : undefined;

  const displayName = formatSchoolDisplayName(cleanName, atoNumber);
  const now = new Date().toISOString();

  const statusCandidate = String(raw.status || "ACTIVE").toUpperCase();
  const status: SchoolStatus =
    statusCandidate === "PAUSED" || statusCandidate === "SUSPENDED"
      ? statusCandidate
      : "ACTIVE";

  const rawStudentSeats = Number.isFinite(Number(raw.studentSeatLimit))
    ? Math.floor(Number(raw.studentSeatLimit))
    : undefined;
  const packageTier = normalizeSchoolPackageTier(raw.packageTier, rawStudentSeats);
  const tierDefaults = getDefaultSeatsForSchoolTier(packageTier);

  const studentSeatLimit = Math.max(
    1,
    rawStudentSeats !== undefined ? rawStudentSeats : tierDefaults.studentSeatLimit
  );
  const atoSeatLimit = tierDefaults.unlimitedInstructors
    ? 9999
    : Math.max(
        1,
        Number.isFinite(Number(raw.atoSeatLimit))
          ? Math.floor(Number(raw.atoSeatLimit))
          : tierDefaults.atoSeatLimit
      );

  return {
    id:
      typeof raw.id === "string" && raw.id.trim().length > 0
        ? raw.id.trim()
        : `sch_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: cleanName,
    atoNumber,
    displayName,
    operatingAirfield: raw.operatingAirfield?.trim() || undefined,
    location: raw.location?.trim() || undefined,
    contactEmail: raw.contactEmail?.trim() || undefined,
    contactPhone: raw.contactPhone?.trim() || undefined,
    status,
    packageTier,
    poolValidUntil: raw.poolValidUntil?.trim() || undefined,
    studentSeatLimit,
    atoSeatLimit,
    branding: raw.branding && typeof raw.branding === "object" ? { ...raw.branding } : undefined,
    accountSpecialist:
      raw.accountSpecialist && typeof raw.accountSpecialist === "object"
        ? { ...raw.accountSpecialist }
        : packageTier === "ATO_ENTERPRISE"
        ? { ...DEFAULT_ENTERPRISE_SPECIALIST }
        : undefined,
    fmsIntegration:
      raw.fmsIntegration && typeof raw.fmsIntegration === "object"
        ? { ...raw.fmsIntegration }
        : undefined,
    notes: raw.notes?.trim() || undefined,
    createdAt: raw.createdAt || now,
    updatedAt: raw.updatedAt || now,
    createdBy: raw.createdBy?.trim() || undefined,
    createdByName: raw.createdByName?.trim() || undefined,
  };
}

export class SchoolManager {
  private static isBrowser(): boolean {
    return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
  }

  private static saveLocal(schools: RegisteredSchool[]): void {
    if (!this.isBrowser()) return;
    try {
      localStorage.setItem(SCHOOLS_STORAGE_KEY, JSON.stringify(schools));
      window.dispatchEvent(new Event(SCHOOLS_UPDATED_EVENT));
    } catch {}
  }

  public static getAllSchools(): RegisteredSchool[] {
    if (!this.isBrowser()) return [];
    try {
      const raw = localStorage.getItem(SCHOOLS_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .map((item) => normalizeRegisteredSchool(item))
        .filter((item): item is RegisteredSchool => Boolean(item))
        .sort((a, b) => a.name.localeCompare(b.name));
    } catch {
      return [];
    }
  }

  public static getActiveSchools(): RegisteredSchool[] {
    return this.getAllSchools().filter((s) => s.status === "ACTIVE");
  }

  public static getSchoolById(id: string): RegisteredSchool | undefined {
    return this.getAllSchools().find((s) => s.id === id);
  }

  public static findSchoolByName(nameOrDisplay: string): RegisteredSchool | undefined {
    const clean = normalizeSchoolKey(nameOrDisplay);
    if (!clean) return undefined;
    return this.getAllSchools().find(
      (s) =>
        normalizeSchoolKey(s.displayName) === clean ||
        normalizeSchoolKey(s.name) === clean
    );
  }

  public static async fetchSchoolsFromServer(): Promise<RegisteredSchool[]> {
    if (!this.isBrowser()) return [];
    try {
      const res = await fetch("/api/schools", { cache: "no-store" });
      if (!res.ok) return this.getAllSchools();
      const data = await res.json();
      const list = (Array.isArray(data?.schools) ? data.schools : [])
        .map((item: Partial<RegisteredSchool>) => normalizeRegisteredSchool(item))
        .filter((item: RegisteredSchool | null): item is RegisteredSchool => Boolean(item))
        .sort((a: RegisteredSchool, b: RegisteredSchool) => a.name.localeCompare(b.name));
      this.saveLocal(list);
      return list;
    } catch {
      return this.getAllSchools();
    }
  }

  public static async createSchool(
    input: Partial<RegisteredSchool>,
    actor?: { id?: string; name?: string } | null
  ): Promise<{ school?: RegisteredSchool; schools?: RegisteredSchool[]; error?: string }> {
    const candidate = normalizeRegisteredSchool({
      ...input,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: actor?.id || input.createdBy,
      createdByName: actor?.name || input.createdByName,
    });

    if (!candidate) {
      return { error: "Please enter a valid flight school name." };
    }

    try {
      const res = await fetch("/api/schools", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          school: candidate,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { error: data?.error || "Failed to register flight school." };
      }
      const nextList: RegisteredSchool[] = Array.isArray(data?.schools)
        ? data.schools
        : [...this.getAllSchools().filter((s) => s.id !== candidate.id), data?.school || candidate];
      this.saveLocal(nextList);
      return { school: data?.school || candidate, schools: nextList };
    } catch (err: any) {
      return { error: err?.message || "Network error while saving flight school." };
    }
  }

  public static async updateSchool(
    id: string,
    patch: Partial<RegisteredSchool>
  ): Promise<{ school?: RegisteredSchool; schools?: RegisteredSchool[]; error?: string }> {
    const existing = this.getSchoolById(id);
    const merged = normalizeRegisteredSchool({
      ...existing,
      ...patch,
      id,
      updatedAt: new Date().toISOString(),
    });

    if (!merged) {
      return { error: "Invalid school details provided." };
    }

    try {
      const res = await fetch("/api/schools", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update",
          school: merged,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { error: data?.error || "Failed to update flight school." };
      }
      const nextList: RegisteredSchool[] = Array.isArray(data?.schools)
        ? data.schools
        : this.getAllSchools().map((s) => (s.id === id ? data?.school || merged : s));
      this.saveLocal(nextList);
      return { school: data?.school || merged, schools: nextList };
    } catch (err: any) {
      return { error: err?.message || "Network error while updating flight school." };
    }
  }

  public static async deleteSchool(
    id: string
  ): Promise<{ success: boolean; schools?: RegisteredSchool[]; error?: string }> {
    try {
      const res = await fetch("/api/schools", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "delete",
          id,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { success: false, error: data?.error || "Failed to delete flight school." };
      }
      const nextList: RegisteredSchool[] = Array.isArray(data?.schools)
        ? data.schools
        : this.getAllSchools().filter((s) => s.id !== id);
      this.saveLocal(nextList);
      return { success: true, schools: nextList };
    } catch (err: any) {
      return { success: false, error: err?.message || "Network error while deleting flight school." };
    }
  }

  /**
   * Matches users belonging to a registered school (by school name/displayName, SACAA ATO number,
   * or created by one of the school's ATO managers unless explicitly reassigned elsewhere).
   */
  public static getUsersForSchool(
    school: Pick<RegisteredSchool, "name" | "displayName" | "atoNumber">,
    allUsers: UserProfile[]
  ): { atoManagers: UserProfile[]; students: UserProfile[]; all: UserProfile[] } {
    const matchesDirectly = (u: UserProfile): boolean => {
      const userSchool = (u.flightSchool || u.ato_name || "").trim();
      const nameMatch =
        Boolean(userSchool) &&
        (isSchoolNameMatch(userSchool, school.displayName) ||
          isSchoolNameMatch(userSchool, school.name));
      const atoCodeMatch = Boolean(
        school.atoNumber &&
          ((u.ato_id &&
            u.ato_id.trim().toLowerCase() === school.atoNumber.trim().toLowerCase()) ||
            (userSchool &&
              userSchool.toLowerCase().includes(school.atoNumber.trim().toLowerCase())))
      );
      return nameMatch || atoCodeMatch;
    };

    // Pass 1: Direct school name or SACAA ATO number match
    const matchedMap = new Map<string, UserProfile>();
    for (const u of allUsers) {
      if (!u || u.role === "ADMIN") continue;
      if (matchesDirectly(u)) {
        matchedMap.set(u.id, u);
      }
    }

    // Pass 2: Any user created by one of this school's ATO managers
    // (unless explicitly unlinked to Independent or reassigned to a different school)
    const schoolAtoIds = new Set<string>();
    matchedMap.forEach((u) => {
      if (u.role === "ATO_MANAGER") {
        schoolAtoIds.add(u.id);
      }
    });

    if (schoolAtoIds.size > 0) {
      for (const u of allUsers) {
        if (!u || u.role === "ADMIN" || matchedMap.has(u.id)) continue;
        if (!u.createdBy || !schoolAtoIds.has(u.createdBy)) continue;
        const userSchool = (u.flightSchool || u.ato_name || "").trim();
        if (isReservedSchoolName(userSchool)) continue;
        // If userSchool is empty or matches this school, associate them
        if (!userSchool || matchesDirectly(u)) {
          matchedMap.set(u.id, u);
        }
      }
    }

    const matched = Array.from(matchedMap.values());
    const atoManagers = matched.filter((u) => u.role === "ATO_MANAGER");
    const students = matched.filter((u) => u.role === "STUDENT");
    return { atoManagers, students, all: matched };
  }

  /**
   * Detects schools present on existing users that have not yet been formally added to the Registered Schools list.
   */
  public static getUnregisteredSchoolsFromUsers(
    allUsers: UserProfile[],
    registeredSchools: RegisteredSchool[]
  ): {
    displayName: string;
    name: string;
    atoNumber?: string;
    users: UserProfile[];
    atoCount: number;
    studentCount: number;
  }[] {
    const registeredKeys = new Set(
      registeredSchools.map((s) => normalizeSchoolKey(s.displayName || s.name))
    );
    const map = new Map<
      string,
      {
        displayName: string;
        name: string;
        atoNumber?: string;
        users: UserProfile[];
        atoCount: number;
        studentCount: number;
      }
    >();

    for (const u of allUsers) {
      if (!u || u.role === "ADMIN") continue;
      const raw = (u.flightSchool || u.ato_name || "").trim();
      if (!raw || isReservedSchoolName(raw)) continue;
      const key = normalizeSchoolKey(raw);
      if (!key || registeredKeys.has(key)) continue;

      const existing = map.get(key);
      if (existing) {
        existing.users.push(u);
        if (u.role === "ATO_MANAGER") existing.atoCount += 1;
        if (u.role === "STUDENT") existing.studentCount += 1;
        if (raw.includes("[") && !existing.displayName.includes("[")) {
          const parts = extractSchoolParts(raw);
          existing.displayName = formatSchoolDisplayName(parts.name, parts.atoNumber);
          existing.name = parts.name;
          existing.atoNumber = parts.atoNumber;
        }
      } else {
        const parts = extractSchoolParts(raw);
        map.set(key, {
          displayName: formatSchoolDisplayName(parts.name, parts.atoNumber) || raw,
          name: parts.name || raw,
          atoNumber: parts.atoNumber || u.ato_id,
          users: [u],
          atoCount: u.role === "ATO_MANAGER" ? 1 : 0,
          studentCount: u.role === "STUDENT" ? 1 : 0,
        });
      }
    }

    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }

  /**
   * Returns a deduplicated list of selectable school display names for dropdowns (User Management, etc.)
   * combining all admin-registered schools + any schools already assigned to users + fallback defaults.
   */
  public static getSelectableSchoolOptions(
    allUsers: UserProfile[] = [],
    includeHq = false
  ): string[] {
    const map = new Map<string, string>();

    // 1. Admin-registered schools first (authoritative names)
    for (const s of this.getAllSchools()) {
      const key = normalizeSchoolKey(s.displayName);
      if (key) map.set(key, s.displayName);
    }

    // 2. Existing user schools
    for (const u of allUsers) {
      const raw = (u.flightSchool || u.ato_name || "").trim();
      if (!raw || isReservedSchoolName(raw)) continue;
      const key = normalizeSchoolKey(raw);
      if (key && !map.has(key)) {
        map.set(key, raw);
      }
    }

    // 3. Fallback defaults if not already present
    for (const opt of DEFAULT_FALLBACK_SCHOOL_OPTIONS) {
      const key = normalizeSchoolKey(opt);
      if (key && !map.has(key)) {
        map.set(key, opt);
      }
    }

    const sorted = Array.from(map.values()).sort((a, b) => a.localeCompare(b));
    if (includeHq) {
      sorted.push("Rotorcraft Academy Operations HQ");
    }
    return sorted;
  }
}
