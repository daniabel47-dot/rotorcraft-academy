import { UserProfile } from "@/types";
import { AdminNotificationManager } from "@/lib/adminNotifications";
import { UserManager } from "@/lib/userManager";

const PROFILE_STORAGE_KEY = "rotorcraft_user_profile";
const USERS_STORAGE_KEY = "rotorcraft_all_users";
const THEME_STORAGE_KEY = "rotorcraft_theme_mode";

// Default active student (Christiaan van der Merwe) set to 7 days remaining for demo of 10-day ATO warning
export const DEFAULT_STUDENT_PROFILE: UserProfile = {
  id: "usr_student_01",
  name: "Christiaan van der Merwe",
  email: "c.vandermerwe@gmail.com",
  role: "STUDENT",
  status: "ACTIVE",
  phone: "+27 82 555 9182",
  splNumber: "SACAA-SPL-084920",
  ato_id: "ATO_0184",
  ato_name: "Pretoria Helicopter Training Academy",
  flightSchool: "Pretoria Helicopter Training Academy [ATO 0184]",
  primaryHelicopter: "Robinson R44 Raven II",
  targetExamDate: "2026-12-15",
  subjectExamDates: {
    POF_H: new Date(Date.now() + 8 * 86400000).toISOString().split("T")[0],
    ATG_H: new Date(Date.now() + 13 * 86400000).toISOString().split("T")[0],
    FPP_H: new Date(Date.now() + 24 * 86400000).toISOString().split("T")[0],
    ALW_H: new Date(Date.now() + 35 * 86400000).toISOString().split("T")[0],
    MET_H: new Date(Date.now() + 45 * 86400000).toISOString().split("T")[0],
    HP_H: new Date(Date.now() + 60 * 86400000).toISOString().split("T")[0],
    NAV_H: new Date(Date.now() + 75 * 86400000).toISOString().split("T")[0],
    COM_H: new Date(Date.now() + 90 * 86400000).toISOString().split("T")[0],
  },
  themePreference: "light",
  targetPassMark: 85,
  avatarInitials: "CM",
  bio: "PPL(H) rotary flight candidate preparing for SACAA ground theory examinations. Focus on Principles of Flight (PoF) and Flight Planning.",
  access_expires_at: new Date(Date.now() + 7 * 86400000).toISOString(),
  access_until_revoked: false,
  active_pass_type: "FULL_ACCESS",
  student_flight_hours: 24.5,
  readiness_status: "APPROACHING",
  canAddUsers: false,
};

export class ProfileManager {
  private static isBrowser(): boolean {
    return typeof window !== "undefined";
  }

  /**
   * Continuous calendar countdown based on access_expires_at and Date.now().
   * Does NOT reset daily: strictly decreases with real-time progression.
   */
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

  /**
   * Continuously checks pass validity. When days remaining reaches 0:
   * 1. Automatically pauses the student's access (status = 'PAUSED').
   * 2. Sets statusReason requiring ATO renewal.
   * 3. Dispatches high-priority notification to the admin console.
   */
  public static checkAndEnforcePassExpiry(user?: UserProfile): UserProfile {
    const current = user || this.getProfile();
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
        message: `Cadet ${current.name} (${current.email}) reached 0 days remaining on ground school pass. Access automatically paused. ATO renewal required.`,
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
          // Safeguard: Never allow usr_student_01 to be loaded with non-Christiaan credentials
          if (parsed.id === "usr_student_01" && parsed.email && parsed.email.trim().toLowerCase() !== "c.vandermerwe@gmail.com") {
            localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(DEFAULT_STUDENT_PROFILE));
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

  /**
   * Strictly sets the active logged-in user profile without leaking previous user's mock data.
   */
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

      // Safeguard: If a non-Christiaan user somehow has usr_student_01, reassign a clean unique ID
      let assignedId = user.id;
      if (assignedId === "usr_student_01" && user.email && user.email.trim().toLowerCase() !== "c.vandermerwe@gmail.com") {
        assignedId = `usr_${Date.now()}`;
      }

      const cleanProfile: UserProfile = {
        ...user,
        id: assignedId,
        avatarInitials: initials || "ST",
      };

      // Set directly as active session profile
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(cleanProfile));

      // Synchronize directly into UserManager's storage key ("rotorcraft_all_users")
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

      // Sync to server API asynchronously
      this.syncProfileToServer(cleanProfile);

      // Broadcast events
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

      // If updating a different user ID entirely, replace cleanly
      if (updated.id && current.id && updated.id !== current.id) {
        return this.setActiveProfile(updated as UserProfile);
      }

      // compute initials if name changed
      let initials = updated.avatarInitials || current.avatarInitials;
      if (updated.name && !updated.avatarInitials) {
        const parts = updated.name.trim().split(/\s+/);
        initials = parts.length >= 2 
          ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
          : updated.name.slice(0, 2).toUpperCase();
      }

      const studentId = current.id;
      // Safeguard: Never let usr_student_01 be updated with a non-Christiaan email
      const safeUpdatedEmail = (studentId === "usr_student_01" && updated.email && updated.email.trim().toLowerCase() !== "c.vandermerwe@gmail.com")
        ? current.email
        : (updated.email || current.email);

      // Students cannot change their enrolled flight school - only Super Admin can reassign flight schools
      const safeFlightSchool = current.role === "STUDENT" ? current.flightSchool : (updated.flightSchool || current.flightSchool);
      const safeAtoName = current.role === "STUDENT" ? current.ato_name : (updated.ato_name || current.ato_name);
      const safeAtoId = current.role === "STUDENT" ? current.ato_id : (updated.ato_id || current.ato_id);

      const merged: UserProfile = {
        ...current,
        ...updated,
        email: safeUpdatedEmail,
        flightSchool: safeFlightSchool,
        ato_name: safeAtoName,
        ato_id: safeAtoId,
        avatarInitials: initials || current.avatarInitials || "ST",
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

      // Synchronize directly into UserManager's storage key ("rotorcraft_all_users")
      try {
        const rawUsers = localStorage.getItem(USERS_STORAGE_KEY);
        if (rawUsers) {
          const users: UserProfile[] = JSON.parse(rawUsers);
          const idx = users.findIndex((u) => u.id === studentId);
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

      // Sync to server API asynchronously
      this.syncProfileToServer(merged);

      // Broadcast events so every component in the system updates immediately
      window.dispatchEvent(new Event("rotorcraft_profile_updated"));
      window.dispatchEvent(new Event("rotorcraft_users_updated"));
      return merged;
    } catch (err) {
      console.error("Failed to save profile:", err);
      return DEFAULT_STUDENT_PROFILE;
    }
  }

  private static async syncProfileToServer(profile: UserProfile): Promise<void> {
    try {
      await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
    } catch (e) {
      // offline or mock
    }
  }

  public static async fetchProfileFromServer(userId?: string): Promise<UserProfile | null> {
    if (!this.isBrowser()) return null;
    try {
      const active = this.getProfile();
      const targetId = userId || active?.id;
      if (!targetId) return null;

      const url = `/api/profile?userId=${encodeURIComponent(targetId)}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        // Only update local profile if server returned the matching user
        if (data && data.id === targetId && data.name) {
          localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(data));
          window.dispatchEvent(new Event("rotorcraft_profile_updated"));
          return data;
        }
      }
    } catch (e) {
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
