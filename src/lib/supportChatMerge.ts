import {
  SupportChatState,
  SupportChatThread,
  SupportMessage,
  SupportNotificationItem,
  SystemIssueCard,
} from "@/types";

export const DANI_ABEL_CANONICAL_EMAIL = "daniabel47@gmail.com";

export function isIssueAssociatedWithThread(
  issue: SystemIssueCard,
  thread: Pick<SupportChatThread, "id" | "userId" | "userEmail">
): boolean {
  if (!issue || !thread) return false;
  if (issue.chatId && issue.chatId === thread.id) return true;
  if (issue.submittedByUserId && thread.userId && issue.submittedByUserId === thread.userId) {
    return true;
  }
  const issueEmail = (issue.submittedByUserEmail || "").trim().toLowerCase();
  const threadEmail = (thread.userEmail || "").trim().toLowerCase();
  if (issueEmail && threadEmail && issueEmail === threadEmail) {
    return true;
  }
  return false;
}

export function isIssueResolvedByDani(issue: SystemIssueCard): boolean {
  if (!issue || issue.status !== "RESOLVED") return false;
  if (issue.resolvedByEmail) {
    return issue.resolvedByEmail.trim().toLowerCase() === DANI_ABEL_CANONICAL_EMAIL;
  }
  return true;
}

export function getUnresolvedIssuesForThread(
  thread: Pick<SupportChatThread, "id" | "userId" | "userEmail"> | null | undefined,
  issues: SystemIssueCard[] | null | undefined
): SystemIssueCard[] {
  if (!thread || !Array.isArray(issues)) return [];
  return issues.filter(
    (iss) => isIssueAssociatedWithThread(iss, thread) && !isIssueResolvedByDani(iss)
  );
}

function parseTimeMs(iso?: string): number {
  if (!iso) return 0;
  const ms = new Date(iso).getTime();
  return Number.isNaN(ms) ? 0 : ms;
}

function maxIso(a?: string, b?: string): string | undefined {
  const ma = parseTimeMs(a);
  const mb = parseTimeMs(b);
  if (ma === 0 && mb === 0) return a || b;
  return mb > ma ? b : a;
}

function minIso(a?: string, b?: string): string {
  const ma = parseTimeMs(a);
  const mb = parseTimeMs(b);
  if (ma === 0) return b || a || new Date().toISOString();
  if (mb === 0) return a || b || new Date().toISOString();
  return mb < ma ? (b as string) : (a as string);
}

export function recomputeThreadUnread(thread: SupportChatThread): SupportChatThread {
  const sortedMessages = [...(thread.messages || [])].sort((a, b) => {
    const diff = parseTimeMs(a.createdAt) - parseTimeMs(b.createdAt);
    return diff !== 0 ? diff : a.id.localeCompare(b.id);
  });

  const externalMessages = sortedMessages.filter(
    (m) => !m.internalOnly && (m.senderRole === "USER" || m.senderRole === "ADMIN")
  );
  const latestExternal = externalMessages[externalMessages.length - 1];

  const lastMessageAt = latestExternal
    ? latestExternal.createdAt
    : thread.lastMessageAt || thread.updatedAt || thread.createdAt;
  const lastMessagePreview = latestExternal
    ? latestExternal.body.slice(0, 140)
    : thread.lastMessagePreview || "";
  const lastMessageBy: "USER" | "ADMIN" = latestExternal
    ? latestExternal.senderRole === "ADMIN"
      ? "ADMIN"
      : "USER"
    : thread.lastMessageBy || "USER";

  // Admin unread: USER messages sent strictly after both lastOpenedByAdminAt and latest ADMIN reply
  const lastAdminMsgMs = externalMessages.reduce(
    (max, m) => (m.senderRole === "ADMIN" ? Math.max(max, parseTimeMs(m.createdAt)) : max),
    0
  );
  const adminSeenMs = Math.max(parseTimeMs(thread.lastOpenedByAdminAt), lastAdminMsgMs);
  const unreadAdminCount =
    thread.status === "RESOLVED"
      ? 0
      : externalMessages.filter(
          (m) => m.senderRole === "USER" && parseTimeMs(m.createdAt) > adminSeenMs
        ).length;

  // User unread: ADMIN messages sent strictly after both lastOpenedByUserAt and latest USER message
  const lastUserMsgMs = externalMessages.reduce(
    (max, m) => (m.senderRole === "USER" ? Math.max(max, parseTimeMs(m.createdAt)) : max),
    0
  );
  const userSeenMs = Math.max(parseTimeMs(thread.lastOpenedByUserAt), lastUserMsgMs);
  const unreadUserCount = externalMessages.filter(
    (m) => m.senderRole === "ADMIN" && parseTimeMs(m.createdAt) > userSeenMs
  ).length;

  return {
    ...thread,
    messages: sortedMessages,
    lastMessageAt,
    lastMessagePreview,
    lastMessageBy,
    unreadForAdmin: unreadAdminCount > 0,
    unreadAdminCount,
    unreadForUser: unreadUserCount > 0,
    unreadUserCount,
  };
}

export function mergeThread(a: SupportChatThread, b: SupportChatThread): SupportChatThread {
  const bNewer = parseTimeMs(b.updatedAt) >= parseTimeMs(a.updatedAt);
  const primary = bNewer ? b : a;
  const secondary = bNewer ? a : b;

  const msgMap = new Map<string, SupportMessage>();
  for (const m of secondary.messages || []) {
    if (m && m.id) msgMap.set(m.id, m);
  }
  for (const m of primary.messages || []) {
    if (m && m.id) msgMap.set(m.id, m);
  }

  const merged: SupportChatThread = {
    ...secondary,
    ...primary,
    id: primary.id || secondary.id,
    userId: primary.userId || secondary.userId,
    userName: primary.userName || secondary.userName,
    userEmail: primary.userEmail || secondary.userEmail,
    userRole: primary.userRole || secondary.userRole,
    flightSchool: primary.flightSchool || secondary.flightSchool,
    status: primary.status || secondary.status || "OPEN",
    createdAt: minIso(a.createdAt, b.createdAt),
    updatedAt: maxIso(a.updatedAt, b.updatedAt) || primary.updatedAt,
    lastOpenedByAdminAt: maxIso(a.lastOpenedByAdminAt, b.lastOpenedByAdminAt),
    lastOpenedByUserAt: maxIso(a.lastOpenedByUserAt, b.lastOpenedByUserAt),
    lastAdminReminder24hAt: maxIso(a.lastAdminReminder24hAt, b.lastAdminReminder24hAt),
    lastUserReminder24hAt: maxIso(a.lastUserReminder24hAt, b.lastUserReminder24hAt),
    assignedAdminId: primary.assignedAdminId || secondary.assignedAdminId,
    assignedAdminName: primary.assignedAdminName || secondary.assignedAdminName,
    assignedAdminEmail: primary.assignedAdminEmail || secondary.assignedAdminEmail,
    messages: Array.from(msgMap.values()),
  };

  return recomputeThreadUnread(merged);
}

function mergeIssue(a: SystemIssueCard, b: SystemIssueCard): SystemIssueCard {
  const viewedByAdminIds = Array.from(
    new Set([
      ...(Array.isArray(a.viewedByAdminIds) ? a.viewedByAdminIds : []),
      ...(Array.isArray(b.viewedByAdminIds) ? b.viewedByAdminIds : []),
    ])
  );
  const aStatusMs = parseTimeMs(a.statusUpdatedAt || a.resolvedAt);
  const bStatusMs = parseTimeMs(b.statusUpdatedAt || b.resolvedAt);

  if (aStatusMs !== bStatusMs) {
    const primary = bStatusMs > aStatusMs ? b : a;
    const secondary = bStatusMs > aStatusMs ? a : b;
    return {
      ...secondary,
      ...primary,
      viewedByAdminIds: viewedByAdminIds.length > 0 ? viewedByAdminIds : undefined,
      lastRemindedAt: maxIso(a.lastRemindedAt, b.lastRemindedAt),
      reminderCount: Math.max(a.reminderCount || 0, b.reminderCount || 0),
    };
  }

  if (a.status === "RESOLVED" && b.status !== "RESOLVED") {
    return {
      ...a,
      viewedByAdminIds: viewedByAdminIds.length > 0 ? viewedByAdminIds : undefined,
    };
  }
  if (b.status === "RESOLVED" && a.status !== "RESOLVED") {
    return {
      ...b,
      viewedByAdminIds: viewedByAdminIds.length > 0 ? viewedByAdminIds : undefined,
    };
  }
  const bNewer =
    parseTimeMs(b.statusUpdatedAt || b.resolvedAt || b.lastRemindedAt || b.createdAt) >=
    parseTimeMs(a.statusUpdatedAt || a.resolvedAt || a.lastRemindedAt || a.createdAt);
  const primary = bNewer ? b : a;
  const secondary = bNewer ? a : b;
  return {
    ...secondary,
    ...primary,
    viewedByAdminIds: viewedByAdminIds.length > 0 ? viewedByAdminIds : undefined,
    lastRemindedAt: maxIso(a.lastRemindedAt, b.lastRemindedAt),
    reminderCount: Math.max(a.reminderCount || 0, b.reminderCount || 0),
  };
}

function mergeNotification(
  a: SupportNotificationItem,
  b: SupportNotificationItem
): SupportNotificationItem {
  const readByIds = Array.from(
    new Set([...(Array.isArray(a.readByIds) ? a.readByIds : []), ...(Array.isArray(b.readByIds) ? b.readByIds : [])])
  );
  const alertedByIds = Array.from(
    new Set([
      ...(Array.isArray(a.alertedByIds) ? a.alertedByIds : []),
      ...(Array.isArray(b.alertedByIds) ? b.alertedByIds : []),
    ])
  );
  return {
    ...a,
    ...b,
    readByIds,
    alertedByIds: alertedByIds.length > 0 ? alertedByIds : undefined,
  };
}

/**
 * Merges two SupportChatState snapshots losslessly so that stale or cold serverless
 * containers (or out-of-order polling responses) never wipe existing threads, messages,
 * issues, or read receipts.
 */
export function mergeSupportChatStates(
  base?: Partial<SupportChatState> | null,
  incoming?: Partial<SupportChatState> | null
): SupportChatState {
  const threadMap = new Map<string, SupportChatThread>();
  const addThreads = (list?: SupportChatThread[]) => {
    if (!Array.isArray(list)) return;
    for (const t of list) {
      if (!t || !t.id) continue;
      const existing = threadMap.get(t.id);
      threadMap.set(t.id, existing ? mergeThread(existing, t) : recomputeThreadUnread(t));
    }
  };
  addThreads(base?.threads);
  addThreads(incoming?.threads);

  const issueMap = new Map<string, SystemIssueCard>();
  const addIssues = (list?: SystemIssueCard[]) => {
    if (!Array.isArray(list)) return;
    for (const iss of list) {
      if (!iss || !iss.id) continue;
      const existing = issueMap.get(iss.id);
      issueMap.set(iss.id, existing ? mergeIssue(existing, iss) : iss);
    }
  };
  addIssues(base?.issues);
  addIssues(incoming?.issues);

  const notifMap = new Map<string, SupportNotificationItem>();
  const addNotifs = (list?: SupportNotificationItem[]) => {
    if (!Array.isArray(list)) return;
    for (const n of list) {
      if (!n || !n.id) continue;
      const existing = notifMap.get(n.id);
      notifMap.set(n.id, existing ? mergeNotification(existing, n) : { ...n, readByIds: Array.isArray(n.readByIds) ? [...n.readByIds] : [] });
    }
  };
  addNotifs(base?.notifications);
  addNotifs(incoming?.notifications);

  const threads = Array.from(threadMap.values()).sort(
    (a, b) => parseTimeMs(b.lastMessageAt) - parseTimeMs(a.lastMessageAt)
  );
  const issues = Array.from(issueMap.values()).sort(
    (a, b) => parseTimeMs(b.createdAt) - parseTimeMs(a.createdAt)
  );
  const notifications = Array.from(notifMap.values())
    .sort((a, b) => parseTimeMs(b.createdAt) - parseTimeMs(a.createdAt))
    .slice(0, 250);

  return {
    threads,
    issues,
    notifications,
    serverTime: maxIso(base?.serverTime, incoming?.serverTime) || new Date().toISOString(),
  };
}

/**
 * Returns true if `merged` contains data that `server` is missing (threads, messages,
 * issues, notifications, newer open timestamps, resolved statuses, or read receipts).
 */
export function serverNeedsHeal(
  server: SupportChatState,
  merged: SupportChatState
): boolean {
  const serverThreads = new Map((server.threads || []).map((t) => [t.id, t]));
  for (const t of merged.threads) {
    const st = serverThreads.get(t.id);
    if (!st) return true;
    if ((t.messages?.length || 0) > (st.messages?.length || 0)) return true;
    if (parseTimeMs(t.lastOpenedByAdminAt) > parseTimeMs(st.lastOpenedByAdminAt)) return true;
    if (parseTimeMs(t.lastOpenedByUserAt) > parseTimeMs(st.lastOpenedByUserAt)) return true;
    if (parseTimeMs(t.updatedAt) > parseTimeMs(st.updatedAt)) return true;
  }

  const serverIssues = new Map((server.issues || []).map((i) => [i.id, i]));
  for (const iss of merged.issues) {
    const si = serverIssues.get(iss.id);
    if (!si) return true;
    if (iss.status === "RESOLVED" && si.status !== "RESOLVED") return true;
    if (parseTimeMs(iss.statusUpdatedAt) > parseTimeMs(si.statusUpdatedAt)) return true;
    if ((iss.viewedByAdminIds?.length || 0) > (si.viewedByAdminIds?.length || 0)) return true;
  }

  const serverNotifs = new Map((server.notifications || []).map((n) => [n.id, n]));
  for (const n of merged.notifications) {
    const sn = serverNotifs.get(n.id);
    if (!sn) return true;
    if ((n.readByIds?.length || 0) > (sn.readByIds?.length || 0)) return true;
    if ((n.alertedByIds?.length || 0) > (sn.alertedByIds?.length || 0)) return true;
  }

  return false;
}
