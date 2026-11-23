import { UserManager, DEMO_STUDENT_OR_ATO_IDS } from "@/lib/userManager";

export interface AdminNotification {
  id: string;
  type: 'PASS_EXPIRED' | 'PASS_EXPIRING_SOON' | 'FLAGGED_QUESTION' | 'CADET_ENROLLED';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  userId?: string;
  userName?: string;
  userEmail?: string;
  isDemo?: boolean;
}

const ADMIN_NOTIFICATIONS_STORAGE_KEY = "rotorcraft_admin_notifications";

export const INITIAL_ADMIN_NOTIFICATIONS: AdminNotification[] = [
  {
    id: "notif_exp_demo_01",
    type: "PASS_EXPIRED",
    title: "Pass Expired: Kagiso Molefe",
    message: "Cadet Kagiso Molefe (k.molefe@starlite.co.za) reached 0 days remaining on ground school pass. Access automatically paused. ATO renewal required.",
    timestamp: "2026-11-13T10:00:00Z",
    read: false,
    userId: "usr_student_05",
    userName: "Kagiso Molefe",
    userEmail: "k.molefe@starlite.co.za",
    isDemo: true,
  },
];

export class AdminNotificationManager {
  public static getAllStored(): AdminNotification[] {
    if (typeof window === "undefined") return INITIAL_ADMIN_NOTIFICATIONS;
    try {
      const raw = localStorage.getItem(ADMIN_NOTIFICATIONS_STORAGE_KEY);
      if (!raw) {
        localStorage.setItem(ADMIN_NOTIFICATIONS_STORAGE_KEY, JSON.stringify(INITIAL_ADMIN_NOTIFICATIONS));
        return INITIAL_ADMIN_NOTIFICATIONS;
      }
      return JSON.parse(raw);
    } catch {
      return INITIAL_ADMIN_NOTIFICATIONS;
    }
  }

  public static getAll(options?: { includeDemo?: boolean }): AdminNotification[] {
    const stored = this.getAllStored();
    if (options?.includeDemo !== undefined) {
      if (options.includeDemo) return stored;
      return stored.filter((n) => !n.id.includes("_demo") && !(n.userId && DEMO_STUDENT_OR_ATO_IDS.has(n.userId)));
    }

    if (typeof window !== "undefined") {
      const isDemo = UserManager.isDemoAdminActive();
      if (!isDemo) {
        return stored.filter((n) => !n.id.includes("_demo") && !(n.userId && DEMO_STUDENT_OR_ATO_IDS.has(n.userId)));
      }
    }
    return stored;
  }

  public static addNotification(notif: Omit<AdminNotification, "id" | "read">): AdminNotification {
    const list = this.getAllStored();
    // Prevent duplicate pass expired notification for the same user if already logged recently
    const existing = list.find((n) => n.userId === notif.userId && n.type === notif.type);
    if (existing) return existing;

    const newNotif: AdminNotification = {
      ...notif,
      id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      read: false,
    };

    const updated = [newNotif, ...list];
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

  public static getUnreadCount(): number {
    return this.getAll().filter((n) => !n.read).length;
  }
}
