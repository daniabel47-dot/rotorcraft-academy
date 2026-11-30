import {
  SupportChatState,
  SupportChatThread,
  SupportNotificationItem,
  SystemIssueCard,
  SystemIssuePriority,
  UserProfile,
} from "@/types";

const CACHE_KEY = "rotorcraft_support_chat_state_v1";
const HOURS_24_MS = 24 * 60 * 60 * 1000;

export const DANI_ABEL_ID = "usr_super_admin_dani";
export const DANI_ABEL_EMAIL = "daniabel47@gmail.com";

export class SupportChatManager {
  private static isBrowser(): boolean {
    return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
  }

  public static isDaniAbel(user?: Pick<UserProfile, "id" | "email"> | null): boolean {
    if (!user) return false;
    return (
      user.id === DANI_ABEL_ID ||
      (user.email || "").trim().toLowerCase() === DANI_ABEL_EMAIL
    );
  }

  public static canAccessLiveChat(user?: UserProfile | null): boolean {
    if (!user) return false;
    if (user.role !== "ADMIN") return false;
    if (user.status === "REVOKED" || user.status === "SUSPENDED") return false;
    // Dani Abel defaults to enabled unless explicitly toggled false by Super Admin
    if (this.isDaniAbel(user)) {
      return user.canAccessLiveChat !== false;
    }
    return user.canAccessLiveChat === true;
  }

  public static getCachedState(): SupportChatState {
    if (!this.isBrowser()) {
      return { threads: [], issues: [], notifications: [] };
    }
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return { threads: [], issues: [], notifications: [] };
      const parsed = JSON.parse(raw);
      return {
        threads: Array.isArray(parsed?.threads) ? parsed.threads : [],
        issues: Array.isArray(parsed?.issues) ? parsed.issues : [],
        notifications: Array.isArray(parsed?.notifications) ? parsed.notifications : [],
        serverTime: parsed?.serverTime,
      };
    } catch {
      return { threads: [], issues: [], notifications: [] };
    }
  }

  private static setCachedState(state: SupportChatState): void {
    if (!this.isBrowser()) return;
    try {
      localStorage.setItem(
        CACHE_KEY,
        JSON.stringify({
          threads: state.threads || [],
          issues: state.issues || [],
          notifications: state.notifications || [],
          serverTime: state.serverTime || new Date().toISOString(),
        })
      );
      window.dispatchEvent(new Event("rotorcraft_support_chat_updated"));
    } catch {}
  }

  public static async fetchState(): Promise<SupportChatState> {
    try {
      const res = await fetch("/api/support-chat", { cache: "no-store" });
      if (res.ok) {
        const data: SupportChatState = await res.json();
        this.setCachedState(data);
        return data;
      }
    } catch {}
    return this.getCachedState();
  }

  private static async postAction(payload: Record<string, any>): Promise<SupportChatState & { error?: string }> {
    const res = await fetch("/api/support-chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error || "Support chat request failed.");
    }
    const nextState: SupportChatState = {
      threads: Array.isArray(data?.threads) ? data.threads : [],
      issues: Array.isArray(data?.issues) ? data.issues : [],
      notifications: Array.isArray(data?.notifications) ? data.notifications : [],
      serverTime: data?.serverTime,
    };
    this.setCachedState(nextState);
    return { ...data, ...nextState };
  }

  public static async sendUserMessage(user: UserProfile, body: string): Promise<SupportChatState> {
    return this.postAction({
      action: "SEND_USER_MESSAGE",
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
      userRole: user.role,
      flightSchool: user.flightSchool || user.ato_name,
      body,
    });
  }

  public static async sendAdminReply(
    chatId: string,
    admin: UserProfile,
    body: string
  ): Promise<SupportChatState> {
    return this.postAction({
      action: "SEND_ADMIN_REPLY",
      chatId,
      adminId: admin.id,
      adminName: admin.name,
      adminEmail: admin.email,
      body,
    });
  }

  public static async markOpenedByUser(chatId: string, userId: string): Promise<SupportChatState> {
    return this.postAction({
      action: "MARK_OPENED_BY_USER",
      chatId,
      userId,
    });
  }

  public static async markOpenedByAdmin(chatId: string, adminId: string): Promise<SupportChatState> {
    return this.postAction({
      action: "MARK_OPENED_BY_ADMIN",
      chatId,
      adminId,
    });
  }

  public static async pingAdmin(params: {
    chatId: string;
    fromAdmin: UserProfile;
    targetAdmin: UserProfile;
    note?: string;
  }): Promise<SupportChatState> {
    return this.postAction({
      action: "PING_ADMIN",
      chatId: params.chatId,
      fromAdminId: params.fromAdmin.id,
      fromAdminName: params.fromAdmin.name,
      fromAdminEmail: params.fromAdmin.email,
      targetAdminId: params.targetAdmin.id,
      targetAdminName: params.targetAdmin.name,
      targetAdminEmail: params.targetAdmin.email,
      note: params.note || "",
    });
  }

  public static async setChatStatus(
    chatId: string,
    status: "OPEN" | "RESOLVED"
  ): Promise<SupportChatState> {
    return this.postAction({
      action: "SET_CHAT_STATUS",
      chatId,
      status,
    });
  }

  public static async createSystemIssue(params: {
    title: string;
    description: string;
    priority: SystemIssuePriority;
    submittedByUserId?: string;
    submittedByUserName: string;
    submittedByUserEmail: string;
    createdByAdmin: UserProfile;
    chatId?: string;
  }): Promise<SupportChatState & { issue?: SystemIssueCard }> {
    return this.postAction({
      action: "CREATE_ISSUE",
      title: params.title,
      description: params.description,
      priority: params.priority,
      submittedByUserId: params.submittedByUserId,
      submittedByUserName: params.submittedByUserName,
      submittedByUserEmail: params.submittedByUserEmail,
      createdByAdminId: params.createdByAdmin.id,
      createdByAdminName: params.createdByAdmin.name,
      createdByAdminEmail: params.createdByAdmin.email,
      chatId: params.chatId,
    });
  }

  public static async resolveSystemIssue(params: {
    issueId: string;
    resolver: UserProfile;
    resolutionNote?: string;
  }): Promise<SupportChatState> {
    return this.postAction({
      action: "RESOLVE_ISSUE",
      issueId: params.issueId,
      resolvedByName: params.resolver.name,
      resolvedByEmail: params.resolver.email,
      resolutionNote: params.resolutionNote || "",
    });
  }

  public static async markNotificationsRead(
    actorId: string,
    notificationIds: string[]
  ): Promise<SupportChatState> {
    return this.postAction({
      action: "MARK_NOTIFICATIONS_READ",
      actorId,
      notificationIds,
    });
  }

  public static isThreadOverdue24h(thread: SupportChatThread, perspective: "ADMIN" | "USER"): boolean {
    if (thread.status !== "OPEN") return false;
    const isUnread = perspective === "ADMIN" ? thread.unreadForAdmin : thread.unreadForUser;
    if (!isUnread) return false;
    const lastMs = new Date(thread.lastMessageAt).getTime();
    if (isNaN(lastMs)) return false;
    return Date.now() - lastMs >= HOURS_24_MS;
  }

  public static getNotificationsForActor(
    state: SupportChatState,
    actor?: UserProfile | null
  ): SupportNotificationItem[] {
    if (!actor || !actor.id) return [];
    const actorEmail = (actor.email || "").trim().toLowerCase();
    const isDani = this.isDaniAbel(actor);
    const hasChatAccess = this.canAccessLiveChat(actor);

    return (state.notifications || []).filter((n) => {
      if (n.targetRole === "DANI_ONLY") {
        return isDani;
      }
      if (n.targetRole === "CHAT_ADMINS") {
        return hasChatAccess;
      }
      if (n.targetRole === "SPECIFIC_ADMIN") {
        return (
          hasChatAccess &&
          (n.targetUserId === actor.id ||
            (n.targetEmail && n.targetEmail.toLowerCase() === actorEmail))
        );
      }
      if (n.targetRole === "SPECIFIC_USER") {
        return (
          n.targetUserId === actor.id ||
          (n.targetEmail && n.targetEmail.toLowerCase() === actorEmail)
        );
      }
      return false;
    });
  }

  public static getUnreadNotificationCount(
    state: SupportChatState,
    actor?: UserProfile | null
  ): number {
    if (!actor || !actor.id) return 0;
    const relevant = this.getNotificationsForActor(state, actor);
    return relevant.filter((n) => !n.readByIds.includes(actor.id)).length;
  }
}
