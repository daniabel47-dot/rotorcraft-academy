import { UserProfile } from "@/types";
import { AdminNotificationManager } from "@/lib/adminNotifications";
import { UserManager, DEMO_USER_IDS } from "@/lib/userManager";

const PROFILE_STORAGE_KEY = "rotorcraft_user_profile";
const USERS_STORAGE_KEY = "rotorcraft_all_users";
const THEME_STORAGE_KEY = "rotorcraft_theme_mode";

// Clean unauthenticated fallback profile (no demo data)
export const DEFAULT_STUDENT_PROFILE: UserProfile = {
  id: "",
  name: "Guest",
  email: "",
  role: "STUDENT",
  status: "ACTIVE",
  themePreference: "light",
  targetPassMark: 75,
  avatarInitials: "GU",
  access_expires_at: "",
  access_until_revoked: false,
  active_pass_type: "",
  student_flight_hours: 0,
  readiness_status: "NOT_STARTED",
  canAddUsers: false,
};

export class ProfileManager {
  private static isBrowser(): boolean {
    return typeof window !== "undefined";
  }

  public static hasAuthenticatedProfile(): boolean {
    if (!this.isBrowser()) return false;
    const p = this.getProfile();
    return Boolean(p && p.id && p.email);
  }

  public static getDaysRemaining(user?: UserProfile): number {
    const target = user || this.getProfile();
    if (!target.access_expires_at) return 0;
    const expiry = new Date(target.access_expires_at).getTime();
    if (isNaN(expiry)) return 0;
    const diff = expiry - Date.now();
    return diff <= 0 ? 0 : Math.ceil(diff / (1000 * 60 * 60 * 24));
  }

  public static isAccessUntilRevoked(user?: UserProfile): boolean {
    const target = user || this.getProfile();
    return !!target.access_until_revoked;
  }

  public static checkAndEnforcePassExpiry(user?: UserProfile): UserProfile {
    const current = user || this.getProfile();
    if (!current.id || !current.access_expires_at || current.access_until_revoked) {
      return current;
    }
    const daysRemaining = this.getDaysRemaining(current);

    if (daysRemaining <= 0 && current.status === "ACTIVE") {
      const reason = "Pass expired (0 days remaining). Automatically paused. ATO renewal required.";
      const updated: UserProfile = {
        ...current,
        status: "PAUSED",
        statusReason: reason,
        statusUpdatedAt: new Date().toISOString(),
      };

      if (this.isBrowser()) {
        try {
          localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(updated));
          window.dispatchEvent(new Event("rotorcraft_profile_updated"));
        } catch (e) {
          console.error("Failed to update profile on pass expiry:", e);
        }
      }

      UserManager.setUserStatus(current.id, "PAUSED", reason);

      AdminNotificationManager.addNotification({
        type: "PASS_EXPIRED",
        title: `Pass Expired: ${current.name}`,
        message: `Student ${current.name} (${current.email}) reached 0 days remaining on ground school pass. Access automatically paused. ATO renewal required.`,
        timestamp: new Date().toISOString(),
        userId: current.id,
        userName: current.name,
        userEmail: current.email,
      });

      return updated;
    }

    return current;
  }

  public static getProfile(): UserProfile {
    if (!this.isBrowser()) return DEFAULT_STUDENT_PROFILE;
    try {
      const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.id && parsed.name) {
          // Purge any stale removed demo persona from browser storage
          if (DEMO_USER_IDS.has(parsed.id) || parsed.isDemo) {
            localStorage.removeItem(PROFILE_STORAGE_KEY);
            return DEFAULT_STUDENT_PROFILE;
          }
          if (parsed.role === "ADMIN") {
            delete (parsed as any).assignedSubjects;
            delete (parsed as any).splNumber;
            delete (parsed as any).primaryHelicopter;
            delete (parsed as any).student_flight_hours;
            delete (parsed as any).targetExamDate;
            delete (parsed as any).targetPassMark;
            delete (parsed as any).readiness_status;
            delete (parsed as any).cfiLicenseNumber;
          }
          return parsed as UserProfile;
        }
      }
      return DEFAULT_STUDENT_PROFILE;
    } catch {
      return DEFAULT_STUDENT_PROFILE;
    }
  }

  public static setActiveProfile(user: UserProfile): UserProfile {
    if (!this.isBrowser()) return user;
    try {
      let initials = user.avatarInitials;
      if (!initials && user.name) {
        const parts = user.name.trim().split(/\s+/);
        initials = parts.length >= 2
          ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
          : user.name.slice(0, 2).toUpperCase();
      }

      // Monotonically preserve tour completion state from any existing stored copy of this user
      let preservedTourCompleted = Boolean(user.hasCompletedTour || user.tourCompletedAt);
      let preservedTourCompletedAt = user.tourCompletedAt;
      try {
        const existingRaw = localStorage.getItem(USERS_STORAGE_KEY);
        if (existingRaw) {
          const allStored: UserProfile[] = JSON.parse(existingRaw);
          const match = allStored.find((u) => u.id === user.id);
          if (match && (match.hasCompletedTour || match.tourCompletedAt)) {
            preservedTourCompleted = true;
            preservedTourCompletedAt = match.tourCompletedAt || preservedTourCompletedAt;
          }
        }
      } catch {}

      const cleanProfile: UserProfile = {
        ...user,
        avatarInitials: initials || "RA",
        ...(preservedTourCompleted
          ? { hasCompletedTour: true, tourCompletedAt: preservedTourCompletedAt }
          : {}),
      };

      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(cleanProfile));

      try {
        const rawUsers = localStorage.getItem(USERS_STORAGE_KEY);
        if (rawUsers) {
          const users: UserProfile[] = JSON.parse(rawUsers);
          const idx = users.findIndex((u) => u.id === cleanProfile.id);
          if (idx !== -1) {
            users[idx] = { ...users[idx], ...cleanProfile };
            localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
          } else {
            users.push(cleanProfile);
            localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
          }
        }
      } catch (err) {
        console.error("Failed to sync profile to all_users:", err);
      }

      this.syncProfileToServer(cleanProfile);

      window.dispatchEvent(new Event("rotorcraft_profile_updated"));
      window.dispatchEvent(new Event("rotorcraft_users_updated"));
      return cleanProfile;
    } catch (err) {
      console.error("Failed to set active profile:", err);
      return user;
    }
  }

  public static saveProfile(updated: Partial<UserProfile>): UserProfile {
    if (!this.isBrowser()) return { ...DEFAULT_STUDENT_PROFILE, ...updated };
    try {
      const current = this.getProfile();

      if (updated.id && current.id && updated.id !== current.id) {
        return this.setActiveProfile(updated as UserProfile);
      }

      let initials = updated.avatarInitials || current.avatarInitials;
      if (updated.name && !updated.avatarInitials) {
        const parts = updated.name.trim().split(/\s+/);
        initials = parts.length >= 2
          ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
          : updated.name.slice(0, 2).toUpperCase();
      }

      const safeFlightSchool =
        current.role === "STUDENT"
          ? current.flightSchool
          : updated.flightSchool !== undefined
          ? updated.flightSchool
          : current.flightSchool;
      const safeAtoName =
        current.role === "STUDENT"
          ? current.ato_name
          : updated.ato_name !== undefined
          ? updated.ato_name
          : current.ato_name;
      const safeAtoId =
        current.role === "STUDENT"
          ? current.ato_id
          : updated.ato_id !== undefined
          ? updated.ato_id
          : current.ato_id;

      const merged: UserProfile = {
        ...current,
        ...updated,
        email: updated.email || current.email,
        flightSchool: safeFlightSchool,
        ato_name: safeAtoName,
        ato_id: safeAtoId,
        avatarInitials: initials || current.avatarInitials || "RA",
        updatedAt: new Date().toISOString(),
      };

      if (current.role === "ADMIN") {
        delete (merged as any).assignedSubjects;
        delete (merged as any).splNumber;
        delete (merged as any).primaryHelicopter;
        delete (merged as any).student_flight_hours;
        delete (merged as any).targetExamDate;
        delete (merged as any).targetPassMark;
        delete (merged as any).readiness_status;
        delete (merged as any).cfiLicenseNumber;
      }

      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(merged));

      try {
        const rawUsers = localStorage.getItem(USERS_STORAGE_KEY);
        if (rawUsers) {
          const users: UserProfile[] = JSON.parse(rawUsers);
          const idx = users.findIndex((u) => u.id === current.id);
          if (idx !== -1) {
            users[idx] = {
              ...users[idx],
              ...merged,
            };
            localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
          }
        }
      } catch (err) {
        console.error("Failed to sync profile to all_users:", err);
      }

      this.syncProfileToServer(merged);

      window.dispatchEvent(new Event("rotorcraft_profile_updated"));
      window.dispatchEvent(new Event("rotorcraft_users_updated"));
      return merged;
    } catch (err) {
      console.error("Failed to save profile:", err);
      return DEFAULT_STUDENT_PROFILE;
    }
  }

  private static async syncProfileToServer(profile: UserProfile): Promise<void> {
    if (!profile.id) return;
    const run = () =>
      fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        keepalive: true,
        body: JSON.stringify(profile),
      });

    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await run();
        if (res.status === 410) {
          this.clearProfile();
          return;
        }
        if (res.ok || (res.status >= 400 && res.status < 500)) {
          return;
        }
      } catch {
        // retry on transient network errors
      }
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 350 * (attempt + 1)));
      }
    }
  }

  public static async fetchProfileFromServer(userId?: string): Promise<UserProfile | null> {
    if (!this.isBrowser()) return null;
    try {
      const active = this.getProfile();
      const targetId = userId || active?.id;
      if (!targetId) return null;

      const url = `/api/profile?userId=${encodeURIComponent(targetId)}`;
      const res = await fetch(url, { cache: "no-store" });
      if (res.status === 410) {
        if (active?.id === targetId) {
          this.clearProfile();
        }
        return null;
      }
      if (res.ok) {
        const data = await res.json();
        if (data && data.id === targetId && data.name) {
          localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(data));
          window.dispatchEvent(new Event("rotorcraft_profile_updated"));
          return data;
        }
      }
    } catch {
      // ignore network errors
    }
    return null;
  }

  public static clearProfile(): void {
    if (!this.isBrowser()) return;
    try {
      localStorage.removeItem(PROFILE_STORAGE_KEY);
      localStorage.removeItem("rotorcraft_active_admin_id");
      localStorage.removeItem("rotorcraft_active_ato_id");
      window.dispatchEvent(new Event("rotorcraft_profile_updated"));
      window.dispatchEvent(new Event("rotorcraft_users_updated"));
    } catch (e) {
      console.warn("Failed to clear profile:", e);
    }
  }

  public static getTheme(): "light" | "dark" {
    if (!this.isBrowser()) return "light";
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === "dark" || saved === "light") return saved;
      return "light";
    } catch {
      return "light";
    }
  }

  public static setTheme(theme: "light" | "dark") {
    if (!this.isBrowser()) return;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
      if (theme === "dark") {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
      window.dispatchEvent(new CustomEvent("rotorcraft_theme_changed", { detail: { theme } }));
    } catch (err) {
      console.error("Failed to set theme:", err);
    }
  }

  public static toggleTheme(): "light" | "dark" {
    const current = this.getTheme();
    const next = current === "light" ? "dark" : "light";
    this.setTheme(next);
    return next;
  }

  public static applyInitialTheme() {
    if (!this.isBrowser()) return;
    const theme = this.getTheme();
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }
}
