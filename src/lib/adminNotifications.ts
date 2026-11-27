import { UserManager, DEMO_STUDENT_OR_ATO_IDS } from "@/lib/userManager";

export interface AdminNotification {
  id: string;
  type: 'PASS_EXPIRED' | 'PASS_EXPIRING_SOON' | 'FLAGGED_QUESTION' | 'CADET_ENROLLED' | 'EXTENSION_REQUEST' | 'SEAT_REQUEST' | 'ATO_SEAT_INCREASE_REQUEST' | 'ADD_USERS_PERMISSION_REQUEST';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  userId?: string;
  userName?: string;
  userEmail?: string;
  isDemo?: boolean;
  requestedPeriod?: string;
  requestedDays?: number;
  requestedStudentSeats?: number;
  requestedAtoSeats?: number;
  reason?: string;
  flightSchool?: string;
  ato_id?: string;
  status?: 'PENDING' | 'APPROVED' | 'REJECTED';
}

const ADMIN_NOTIFICATIONS_STORAGE_KEY = "rotorcraft_admin_notifications";

export const INITIAL_ADMIN_NOTIFICATIONS: AdminNotification[] = [];

export class AdminNotificationManager {
  public static getAllStored(): AdminNotification[] {
    if (typeof window === "undefined") return [];
    try {
      const raw = localStorage.getItem(ADMIN_NOTIFICATIONS_STORAGE_KEY);
      if (!raw) return [];
      const parsed: AdminNotification[] = JSON.parse(raw);
      const cleaned = parsed.filter(
        (n) => n && !n.id.includes("_demo") && !n.isDemo && !(n.userId && DEMO_STUDENT_OR_ATO_IDS.has(n.userId))
      );
      if (cleaned.length !== parsed.length) {
        localStorage.setItem(ADMIN_NOTIFICATIONS_STORAGE_KEY, JSON.stringify(cleaned));
      }
      return cleaned;
    } catch {
      return [];
    }
  }

  public static getAll(_options?: { includeDemo?: boolean }): AdminNotification[] {
    return this.getAllStored();
  }

  public static addNotification(notif: Omit<AdminNotification, "id" | "read">): AdminNotification {
    const list = this.getAllStored();
    // For PASS_EXPIRED, prevent duplicates. For EXTENSION_REQUEST, replace existing pending request for same user
    if (notif.type === "PASS_EXPIRED") {
      const existing = list.find((n) => n.userId === notif.userId && n.type === notif.type);
      if (existing) return existing;
    }

    const filteredList = notif.type === "EXTENSION_REQUEST" 
      ? list.filter((n) => !(n.userId === notif.userId && n.type === "EXTENSION_REQUEST"))
      : notif.type === "ATO_SEAT_INCREASE_REQUEST"
      ? list.filter((n) => !(n.userId === notif.userId && n.type === "ATO_SEAT_INCREASE_REQUEST"))
      : notif.type === "ADD_USERS_PERMISSION_REQUEST"
      ? list.filter((n) => !(n.userId === notif.userId && n.type === "ADD_USERS_PERMISSION_REQUEST"))
      : list;

    const newNotif: AdminNotification = {
      ...notif,
      id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      read: false,
    };

    const updated = [newNotif, ...filteredList];
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(ADMIN_NOTIFICATIONS_STORAGE_KEY, JSON.stringify(updated));
        window.dispatchEvent(new Event("rotorcraft_admin_notifications_updated"));
      } catch (e) {
        console.error("Failed to save admin notification:", e);
      }
    }
    return newNotif;
  }

  public static markAsRead(id: string): void {
    const list = this.getAllStored();
    const updated = list.map((n) => (n.id === id ? { ...n, read: true } : n));
    if (typeof window !== "undefined") {
      localStorage.setItem(ADMIN_NOTIFICATIONS_STORAGE_KEY, JSON.stringify(updated));
      window.dispatchEvent(new Event("rotorcraft_admin_notifications_updated"));
    }
  }

  public static markAllAsRead(): void {
    const list = this.getAllStored();
    const updated = list.map((n) => ({ ...n, read: true }));
    if (typeof window !== "undefined") {
      localStorage.setItem(ADMIN_NOTIFICATIONS_STORAGE_KEY, JSON.stringify(updated));
      window.dispatchEvent(new Event("rotorcraft_admin_notifications_updated"));
    }
  }

  public static removeNotification(id: string): void {
    const list = this.getAllStored();
    const updated = list.filter((n) => n.id !== id);
    if (typeof window !== "undefined") {
      localStorage.setItem(ADMIN_NOTIFICATIONS_STORAGE_KEY, JSON.stringify(updated));
      window.dispatchEvent(new Event("rotorcraft_admin_notifications_updated"));
    }
  }

  public static resolvePassExpiredNotification(userIdentifier: string): void {
    const list = this.getAllStored();
    const clean = (userIdentifier || "").trim().toLowerCase();
    const updated = list.filter((n) => {
      const matchUser =
        (n.userId && n.userId.toLowerCase() === clean) ||
        (n.userEmail && n.userEmail.toLowerCase() === clean) ||
        (n.userName && n.userName.toLowerCase() === clean);
      return !(matchUser && (n.type === "PASS_EXPIRED" || n.type === "PASS_EXPIRING_SOON"));
    });
    if (typeof window !== "undefined") {
      localStorage.setItem(ADMIN_NOTIFICATIONS_STORAGE_KEY, JSON.stringify(updated));
      window.dispatchEvent(new Event("rotorcraft_admin_notifications_updated"));
    }
  }

  public static getPendingExtensionRequests(flightSchool?: string): AdminNotification[] {
    const all = this.getAll();
    return all.filter((n) => {
      if (n.type !== "EXTENSION_REQUEST" || n.status === "APPROVED") return false;
      if (flightSchool) {
        const target = flightSchool.trim().toLowerCase();
        const notifSchool = (n.flightSchool || "").trim().toLowerCase();
        if (notifSchool && !notifSchool.includes(target) && !target.includes(notifSchool)) {
          return false;
        }
      }
      return true;
    });
  }

  public static resolveExtensionRequest(idOrUserId: string): void {
    const list = this.getAllStored();
    const clean = (idOrUserId || "").trim().toLowerCase();
    const updated = list.map((n) => {
      const isMatch = n.id === clean || (n.userId && n.userId.toLowerCase() === clean);
      if (isMatch && n.type === "EXTENSION_REQUEST") {
        return { ...n, status: 'APPROVED' as const, read: true };
      }
      return n;
    });
    if (typeof window !== "undefined") {
      localStorage.setItem(ADMIN_NOTIFICATIONS_STORAGE_KEY, JSON.stringify(updated));
      window.dispatchEvent(new Event("rotorcraft_admin_notifications_updated"));
    }
  }

  public static resolveSeatIncreaseRequest(idOrUserId: string): void {
    const list = this.getAllStored();
    const clean = (idOrUserId || "").trim().toLowerCase();
    const updated = list.map((n) => {
      const isMatch = n.id === clean || (n.userId && n.userId.toLowerCase() === clean);
      if (isMatch && n.type === "ATO_SEAT_INCREASE_REQUEST") {
        return { ...n, status: 'APPROVED' as const, read: true };
      }
      return n;
    });
    if (typeof window !== "undefined") {
      localStorage.setItem(ADMIN_NOTIFICATIONS_STORAGE_KEY, JSON.stringify(updated));
      window.dispatchEvent(new Event("rotorcraft_admin_notifications_updated"));
    }
  }

  public static resolveAddUsersPermissionRequest(idOrUserId: string, status: 'APPROVED' | 'REJECTED' = 'APPROVED'): void {
    const list = this.getAllStored();
    const clean = (idOrUserId || "").trim().toLowerCase();
    const updated = list.filter((n) => {
      const isMatch = n.id === clean || (n.userId && n.userId.toLowerCase() === clean);
      return !(isMatch && n.type === "ADD_USERS_PERMISSION_REQUEST");
    });
    if (typeof window !== "undefined") {
      localStorage.setItem(ADMIN_NOTIFICATIONS_STORAGE_KEY, JSON.stringify(updated));
      window.dispatchEvent(new Event("rotorcraft_admin_notifications_updated"));
    }
    void status;
  }
}
