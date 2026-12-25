import {
  SupportChatState,
  SupportChatThread,
  SupportNotificationItem,
  SystemIssueCard,
  SystemIssuePriority,
  SystemIssueStatus,
  UserProfile,
} from "@/types";
import {
  mergeSupportChatStates,
  serverNeedsHeal,
  getUnresolvedIssuesForThread,
  isIssueAssociatedWithThread,
} from "@/lib/supportChatMerge";

export const SUPPORT_CHAT_CACHE_KEY = "rotorcraft_support_chat_state_v1";
export const SUPPORT_CHAT_USER_CACHE_KEY = "rotorcraft_support_chat_user_state_v1";
const CACHE_KEY = SUPPORT_CHAT_CACHE_KEY;
const HOURS_24_MS = 24 * 60 * 60 * 1000;

export const DANI_ABEL_ID = "usr_super_admin_dani";
export const DANI_ABEL_EMAIL = "daniabel47@gmail.com";

export interface SupportChatUserScope {
  userId: string;
  userEmail: string;
}

export class SupportChatManager {
  private static inFlightFetch: Promise<SupportChatState> | null = null;
  private static inFlightUserFetch: Promise<SupportChatState> | null = null;
  private static lastFetchAt = 0;
  private static lastUserFetchAt = 0;
  private static lastHealSyncAt = 0;
  private static healInFlight = false;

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

  public static getCachedState(options?: { userScoped?: boolean }): SupportChatState {
    if (!this.isBrowser()) {
      return { threads: [], issues: [], notifications: [] };
    }
    const key = options?.userScoped ? SUPPORT_CHAT_USER_CACHE_KEY : CACHE_KEY;
    try {
      const raw = localStorage.getItem(key);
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

  private static setCachedState(
    state: SupportChatState,
    options?: { userScoped?: boolean }
  ): void {
    if (!this.isBrowser()) return;
    const key = options?.userScoped ? SUPPORT_CHAT_USER_CACHE_KEY : CACHE_KEY;
    try {
      localStorage.setItem(
        key,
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

  private static scheduleServerHeal(merged: SupportChatState): void {
    if (!this.isBrowser() || this.healInFlight) return;
    const now = Date.now();
    if (now - this.lastHealSyncAt < 3000) return;
    this.lastHealSyncAt = now;
    this.healInFlight = true;

    fetch("/api/support-chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
      body: JSON.stringify({
        action: "SYNC_MERGE",
        state: merged,
      }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        const healed = mergeSupportChatStates(this.getCachedState(), {
          threads: Array.isArray(data?.threads) ? data.threads : [],
          issues: Array.isArray(data?.issues) ? data.issues : [],
          notifications: Array.isArray(data?.notifications) ? data.notifications : [],
          serverTime: data?.serverTime,
        });
        this.setCachedState(healed);
      })
      .catch(() => {})
      .finally(() => {
        this.healInFlight = false;
      });
  }

  private static lastUserScopeKey = "";

  public static async fetchState(options?: {
    force?: boolean;
    userScope?: SupportChatUserScope;
  }): Promise<SupportChatState> {
    if (options?.userScope) {
      const { userId, userEmail } = options.userScope;
      const scopeKey = `${(userId || "").trim()}|${(userEmail || "").trim().toLowerCase()}`;
      const scopeChanged = Boolean(this.lastUserScopeKey && this.lastUserScopeKey !== scopeKey);
      this.lastUserScopeKey = scopeKey;

      if (this.inFlightUserFetch && !scopeChanged) {
        return this.inFlightUserFetch;
      }
      if (!options.force && !scopeChanged && Date.now() - this.lastUserFetchAt < 1200) {
        return this.getCachedState({ userScoped: true });
      }
      const req = (async () => {
        try {
          const url = `/api/support-chat?scope=user&userId=${encodeURIComponent(userId)}&userEmail=${encodeURIComponent(userEmail)}`;
          const res = await fetch(url, { cache: "no-store" });
          this.lastUserFetchAt = Date.now();
          if (res.ok) {
            const data: SupportChatState = await res.json();
            const serverState: SupportChatState = {
              threads: Array.isArray(data?.threads) ? data.threads : [],
              issues: [],
              notifications: Array.isArray(data?.notifications) ? data.notifications : [],
              serverTime: data?.serverTime,
            };
            const cached = scopeChanged ? null : this.getCachedState({ userScoped: true });
            const merged = cached
              ? mergeSupportChatStates(cached, serverState)
              : serverState;
            const scopedMerged: SupportChatState = {
              ...merged,
              issues: [],
            };
            this.setCachedState(scopedMerged, { userScoped: true });
            return scopedMerged;
          }
        } catch {}
        return this.getCachedState({ userScoped: true });
      })();
      this.inFlightUserFetch = req;
      try {
        return await req;
      } finally {
        if (this.inFlightUserFetch === req) {
          this.inFlightUserFetch = null;
        }
      }
    }

    if (this.inFlightFetch) {
      return this.inFlightFetch;
    }
    if (!options?.force && Date.now() - this.lastFetchAt < 1200) {
      return this.getCachedState();
    }

    const req = (async () => {
      try {
        const res = await fetch("/api/support-chat", { cache: "no-store" });
        this.lastFetchAt = Date.now();
        if (res.ok) {
          const data: SupportChatState = await res.json();
          const serverState: SupportChatState = {
            threads: Array.isArray(data?.threads) ? data.threads : [],
            issues: Array.isArray(data?.issues) ? data.issues : [],
            notifications: Array.isArray(data?.notifications) ? data.notifications : [],
            serverTime: data?.serverTime,
          };
          const cached = this.getCachedState();
          const merged = mergeSupportChatStates(cached, serverState);
          this.setCachedState(merged);
          if (serverNeedsHeal(serverState, merged)) {
            this.scheduleServerHeal(merged);
          }
          return merged;
        }
      } catch {}
      return this.getCachedState();
    })();

    this.inFlightFetch = req;
    try {
      return await req;
    } finally {
      if (this.inFlightFetch === req) {
        this.inFlightFetch = null;
      }
    }
  }

  private static async postAction(
    payload: Record<string, any>,
    options?: { userScoped?: boolean }
  ): Promise<SupportChatState & { error?: string }> {
    const isUserScoped = Boolean(options?.userScoped);
    const cached = this.getCachedState({ userScoped: isUserScoped });
    const enrichedPayload: Record<string, any> = isUserScoped
      ? { ...payload, scope: "user" }
      : { ...payload };

    // Attach cached thread/issue/notification snapshots for admin actions so a cold
    // serverless container can seamlessly restore context before applying the action.
    if (!isUserScoped) {
      if (payload.chatId || payload.userId) {
        const matchedThread = cached.threads.find(
          (t) =>
            (payload.chatId && (t.id === payload.chatId || t.userId === payload.chatId)) ||
            (payload.userId && t.userId === payload.userId)
        );
        if (matchedThread && !enrichedPayload.threadSnapshot) {
          enrichedPayload.threadSnapshot = matchedThread;
        }
        if (matchedThread && !enrichedPayload.notificationSnapshots) {
          const relatedNotifs = cached.notifications.filter((n) => n.chatId === matchedThread.id);
          if (relatedNotifs.length > 0) {
            enrichedPayload.notificationSnapshots = relatedNotifs;
          }
        }
        if (matchedThread && !enrichedPayload.issueSnapshots) {
          const relatedIssues = cached.issues.filter((iss) =>
            isIssueAssociatedWithThread(iss, matchedThread)
          );
          if (relatedIssues.length > 0) {
            enrichedPayload.issueSnapshots = relatedIssues;
          }
        }
      }

      if (payload.issueId && !enrichedPayload.issueSnapshot) {
        const matchedIssue = cached.issues.find((i) => i.id === payload.issueId);
        if (matchedIssue) {
          enrichedPayload.issueSnapshot = matchedIssue;
        }
      }

      if (payload.action === "MARK_NOTIFICATIONS_READ" && !enrichedPayload.notificationSnapshots) {
        const ids: string[] = Array.isArray(payload.notificationIds) ? payload.notificationIds : [];
        const matchingNotifs =
          ids.length > 0
            ? cached.notifications.filter((n) => ids.includes(n.id))
            : cached.notifications;
        if (matchingNotifs.length > 0) {
          enrichedPayload.notificationSnapshots = matchingNotifs;
        }
      }
    }

    const res = await fetch("/api/support-chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
      body: JSON.stringify(enrichedPayload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error || "Support chat request failed.");
    }
    const serverState: SupportChatState = {
      threads: Array.isArray(data?.threads) ? data.threads : [],
      issues: isUserScoped ? [] : Array.isArray(data?.issues) ? data.issues : [],
      notifications: Array.isArray(data?.notifications) ? data.notifications : [],
      serverTime: data?.serverTime,
    };

    if (isUserScoped) {
      const mergedUser = mergeSupportChatStates(this.getCachedState({ userScoped: true }), serverState);
      const scopedMerged: SupportChatState = {
        ...mergedUser,
        issues: [],
      };
      this.lastUserFetchAt = Date.now();
      this.setCachedState(scopedMerged, { userScoped: true });
      return { ...data, ...scopedMerged };
    }

    const merged = mergeSupportChatStates(this.getCachedState(), serverState);
    this.lastFetchAt = Date.now();
    this.setCachedState(merged);
    if (serverNeedsHeal(serverState, merged)) {
      this.scheduleServerHeal(merged);
    }
    return { ...data, ...merged };
  }

  public static async sendUserMessage(user: UserProfile, body: string): Promise<SupportChatState> {
    return this.postAction(
      {
        action: "SEND_USER_MESSAGE",
        userId: user.id,
        userName: user.name,
        userEmail: user.email,
        userRole: user.role,
        flightSchool: user.flightSchool || user.ato_name,
        body,
      },
      { userScoped: true }
    );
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

  public static async markOpenedByUser(
    chatId: string,
    userId: string,
    userEmail?: string
  ): Promise<SupportChatState> {
    return this.postAction(
      {
        action: "MARK_OPENED_BY_USER",
        chatId,
        userId,
        userEmail,
      },
      { userScoped: true }
    );
  }

  public static async markOpenedByAdmin(
    chatId: string,
    adminId: string,
    adminEmail?: string
  ): Promise<SupportChatState> {
    return this.postAction({
      action: "MARK_OPENED_BY_ADMIN",
      chatId,
      adminId,
      adminEmail,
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
    status: "OPEN" | "RESOLVED",
    admin?: Pick<UserProfile, "id" | "email">
  ): Promise<SupportChatState> {
    return this.postAction({
      action: "SET_CHAT_STATUS",
      chatId,
      status,
      ...(admin ? { adminId: admin.id, adminEmail: admin.email } : {}),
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

  public static async updateSystemIssueStatus(params: {
    issueId: string;
    status: SystemIssueStatus;
    actor: UserProfile;
    statusNote?: string;
  }): Promise<SupportChatState> {
    return this.postAction({
      action: "UPDATE_ISSUE_STATUS",
      issueId: params.issueId,
      status: params.status,
      updatedByName: params.actor.name,
      updatedByEmail: params.actor.email,
      statusNote: params.statusNote || "",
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

  public static getActorReceiptKeys(
    actor?: Pick<UserProfile, "id" | "email"> | null
  ): string[] {
    if (!actor) return [];
    const keys = new Set<string>();
    const cleanId = (actor.id || "").trim();
    const cleanEmail = (actor.email || "").trim().toLowerCase();
    if (cleanId) keys.add(cleanId);
    if (cleanEmail) keys.add(`email:${cleanEmail}`);
    if (this.isDaniAbel(actor)) keys.add(DANI_ABEL_ID);
    return Array.from(keys);
  }

  public static isIssueViewedByActor(
    issue: SystemIssueCard,
    actor?: Pick<UserProfile, "id" | "email"> | null
  ): boolean {
    const keys = this.getActorReceiptKeys(actor);
    if (keys.length === 0) return false;
    const viewedBy = Array.isArray(issue?.viewedByAdminIds) ? issue.viewedByAdminIds : [];
    return keys.some((k) => viewedBy.includes(k));
  }

  public static isNotificationReadByActor(
    notif: SupportNotificationItem,
    actor?: Pick<UserProfile, "id" | "email"> | null
  ): boolean {
    const keys = this.getActorReceiptKeys(actor);
    if (keys.length === 0) return false;
    const readBy = Array.isArray(notif?.readByIds) ? notif.readByIds : [];
    return keys.some((k) => readBy.includes(k));
  }

  public static isNotificationAlertedForActor(
    notif: SupportNotificationItem,
    actor?: Pick<UserProfile, "id" | "email"> | null
  ): boolean {
    if (this.isNotificationReadByActor(notif, actor)) return true;
    const keys = this.getActorReceiptKeys(actor);
    if (keys.length === 0) return false;
    const alertedBy = Array.isArray(notif?.alertedByIds) ? notif.alertedByIds : [];
    return keys.some((k) => alertedBy.includes(k));
  }

  public static async markNotificationsAlerted(
    actorId: string,
    notificationIds: string[],
    options?: { userScoped?: boolean; userEmail?: string }
  ): Promise<SupportChatState> {
    const isUserScoped = Boolean(options?.userScoped);
    const keys = this.getActorReceiptKeys({ id: actorId, email: options?.userEmail || "" });
    const idsSet = new Set((notificationIds || []).filter(Boolean));
    if (keys.length === 0 || idsSet.size === 0) {
      return this.getCachedState({ userScoped: isUserScoped });
    }

    if (this.isBrowser()) {
      const cached = this.getCachedState({ userScoped: isUserScoped });
      let changed = false;
      const updatedNotifs = cached.notifications.map((n) => {
        if (!idsSet.has(n.id)) return n;
        const existing = Array.isArray(n.alertedByIds) ? n.alertedByIds : [];
        const nextAlertedBy = Array.from(new Set([...existing, ...keys]));
        if (nextAlertedBy.length !== existing.length) changed = true;
        return { ...n, alertedByIds: nextAlertedBy };
      });
      if (changed) {
        this.setCachedState(
          {
            ...cached,
            notifications: updatedNotifs,
          },
          { userScoped: isUserScoped }
        );
      }
    }

    return this.postAction(
      {
        action: "MARK_NOTIFICATIONS_ALERTED",
        actorId,
        actorEmail: options?.userEmail,
        notificationIds: Array.from(idsSet),
      },
      { userScoped: isUserScoped }
    );
  }

  public static async markIssuesViewed(
    actorId: string,
    issueIds: string[],
    options?: { userEmail?: string }
  ): Promise<SupportChatState> {
    const readIdsToAdd = new Set<string>(
      this.getActorReceiptKeys({ id: actorId, email: options?.userEmail || "" })
    );

    if (this.isBrowser() && readIdsToAdd.size > 0) {
      const cached = this.getCachedState();
      const idsSet = new Set(issueIds || []);
      const updatedIssues = cached.issues.map((iss) => {
        const shouldMark = idsSet.size === 0 ? iss.status !== "RESOLVED" : idsSet.has(iss.id);
        if (!shouldMark) return iss;
        const nextViewedBy = Array.from(
          new Set([
            ...(Array.isArray(iss.viewedByAdminIds) ? iss.viewedByAdminIds : []),
            ...Array.from(readIdsToAdd),
          ])
        );
        return { ...iss, viewedByAdminIds: nextViewedBy };
      });
      const updatedNotifs = cached.notifications.map((n) => {
        if (
          n.type !== "SYSTEM_ISSUE_CREATED" &&
          n.type !== "SYSTEM_ISSUE_DAILY_REMINDER"
        ) {
          return n;
        }
        const shouldMark =
          idsSet.size === 0 || (Boolean(n.issueId) && idsSet.has(n.issueId!));
        if (!shouldMark) return n;
        const nextReadBy = Array.from(
          new Set([
            ...(Array.isArray(n.readByIds) ? n.readByIds : []),
            ...Array.from(readIdsToAdd),
          ])
        );
        const nextAlertedBy = Array.from(
          new Set([
            ...(Array.isArray(n.alertedByIds) ? n.alertedByIds : []),
            ...Array.from(readIdsToAdd),
          ])
        );
        return { ...n, readByIds: nextReadBy, alertedByIds: nextAlertedBy };
      });
      this.setCachedState({
        ...cached,
        issues: updatedIssues,
        notifications: updatedNotifs,
      });
    }

    return this.postAction({
      action: "MARK_ISSUES_VIEWED",
      actorId,
      actorEmail: options?.userEmail,
      issueIds,
    });
  }

  public static async markNotificationsRead(
    actorId: string,
    notificationIds: string[],
    options?: { userScoped?: boolean; userEmail?: string }
  ): Promise<SupportChatState> {
    const isUserScoped = Boolean(options?.userScoped);
    const readIdsToAdd = new Set<string>(
      this.getActorReceiptKeys({ id: actorId, email: options?.userEmail || "" })
    );

    // Optimistically update local cache immediately so concurrent polls or immediate navigation/logout
    // never revert read receipts back to unread.
    if (this.isBrowser() && readIdsToAdd.size > 0) {
      const cached = this.getCachedState({ userScoped: isUserScoped });
      const idsSet = new Set(notificationIds || []);
      const ackIssueIds = new Set<string>();
      for (const n of cached.notifications) {
        if (
          (idsSet.size === 0 || idsSet.has(n.id)) &&
          n.issueId &&
          (n.type === "SYSTEM_ISSUE_CREATED" || n.type === "SYSTEM_ISSUE_DAILY_REMINDER")
        ) {
          ackIssueIds.add(n.issueId);
        }
      }
      const updatedNotifs = cached.notifications.map((n) => {
        const shouldMark =
          idsSet.size === 0 ||
          idsSet.has(n.id) ||
          (Boolean(n.issueId) &&
            ackIssueIds.has(n.issueId!) &&
            (n.type === "SYSTEM_ISSUE_CREATED" || n.type === "SYSTEM_ISSUE_DAILY_REMINDER"));
        if (!shouldMark) return n;
        const nextReadBy = Array.from(
          new Set([...(Array.isArray(n.readByIds) ? n.readByIds : []), ...Array.from(readIdsToAdd)])
        );
        const nextAlertedBy = Array.from(
          new Set([
            ...(Array.isArray(n.alertedByIds) ? n.alertedByIds : []),
            ...Array.from(readIdsToAdd),
          ])
        );
        return { ...n, readByIds: nextReadBy, alertedByIds: nextAlertedBy };
      });
      const updatedIssues =
        !isUserScoped && ackIssueIds.size > 0
          ? cached.issues.map((iss) => {
              if (!ackIssueIds.has(iss.id)) return iss;
              const nextViewedBy = Array.from(
                new Set([
                  ...(Array.isArray(iss.viewedByAdminIds) ? iss.viewedByAdminIds : []),
                  ...Array.from(readIdsToAdd),
                ])
              );
              return { ...iss, viewedByAdminIds: nextViewedBy };
            })
          : cached.issues;
      this.setCachedState(
        {
          ...cached,
          issues: updatedIssues,
          notifications: updatedNotifs,
        },
        { userScoped: isUserScoped }
      );
    }

    return this.postAction(
      {
        action: "MARK_NOTIFICATIONS_READ",
        actorId,
        actorEmail: options?.userEmail,
        notificationIds,
      },
      { userScoped: isUserScoped }
    );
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
    return relevant.filter((n) => !this.isNotificationReadByActor(n, actor)).length;
  }

  /**
   * Counts ONLY brand-new tickets that have not been viewed or acted on yet by `actor`.
   * Excludes daily reminders, resolved or status-updated tickets, tickets created by the
   * actor themselves, and any ticket already viewed or acknowledged.
   */
  public static getUnviewedNewTicketsCount(
    state: SupportChatState,
    actor?: UserProfile | null
  ): number {
    if (!actor || !actor.id) return 0;
    const actorEmail = (actor.email || "").trim().toLowerCase();
    const actorIsDani = this.isDaniAbel(actor);
    const relevantNotifs = this.getNotificationsForActor(state, actor);

    const unreadCreatedIssueIds = new Set<string>();
    const acknowledgedIssueIds = new Set<string>();

    for (const n of relevantNotifs) {
      if (!n.issueId) continue;
      if (n.type !== "SYSTEM_ISSUE_CREATED" && n.type !== "SYSTEM_ISSUE_DAILY_REMINDER") {
        continue;
      }
      if (this.isNotificationReadByActor(n, actor)) {
        acknowledgedIssueIds.add(n.issueId);
      } else if (n.type === "SYSTEM_ISSUE_CREATED") {
        unreadCreatedIssueIds.add(n.issueId);
      }
    }

    return (state.issues || []).filter((issue) => {
      if (!issue || !issue.id) return false;
      if (issue.status !== "OPEN" || issue.statusUpdatedAt || issue.resolvedAt) return false;
      if (this.isIssueViewedByActor(issue, actor)) return false;

      const creatorEmail = (issue.createdByAdminEmail || "").trim().toLowerCase();
      const createdBySelf =
        issue.createdByAdminId === actor.id ||
        (Boolean(actorEmail) && creatorEmail === actorEmail) ||
        (actorIsDani &&
          (issue.createdByAdminId === DANI_ABEL_ID || creatorEmail === DANI_ABEL_EMAIL));
      if (createdBySelf) return false;

      return unreadCreatedIssueIds.has(issue.id) && !acknowledgedIssueIds.has(issue.id);
    }).length;
  }

  public static getUnresolvedIssuesForThread(
    thread: Pick<SupportChatThread, "id" | "userId" | "userEmail"> | null | undefined,
    issues: SystemIssueCard[] | null | undefined
  ): SystemIssueCard[] {
    return getUnresolvedIssuesForThread(thread, issues);
  }
}
