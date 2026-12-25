import { NextResponse } from "next/server";
import { readUniversalStore, writeUniversalStore } from "@/lib/universalStore";
import {
  mergeSupportChatStates,
  serverNeedsHeal,
  getUnresolvedIssuesForThread,
  isIssueAssociatedWithThread,
} from "@/lib/supportChatMerge";
import {
  canAdminAccessLiveSupportTeam,
  canUserUseLiveSupportChat,
} from "@/lib/serverUserStore";
import { readPermanentUserDirectory } from "@/lib/userStoreServer";
import {
  SupportChatState,
  SupportChatThread,
  SupportMessage,
  SupportNotificationItem,
  SystemIssueCard,
  SystemIssuePriority,
  SystemIssueStatus,
  UserProfile,
  UserRole,
} from "@/types";

export const dynamic = "force-dynamic";

const HOURS_24_MS = 24 * 60 * 60 * 1000;
const DANI_USER_ID = "usr_super_admin_dani";
const DANI_NAME = "Dani Abel";
const DANI_EMAIL = "daniabel47@gmail.com";
const STORE_KEY = "support_chat_state";
const FILE_NAME = "support_chat_state.json";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

const EMPTY_STATE: SupportChatState = {
  threads: [],
  issues: [],
  notifications: [],
};

// Serialize concurrent POST read-modify-write mutations within the same server process
let mutationQueue: Promise<unknown> = Promise.resolve();
function withMutationLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = mutationQueue.then(fn, fn);
  mutationQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

function jsonResponse(payload: unknown, status = 200) {
  return NextResponse.json(payload, { status, headers: NO_STORE_HEADERS });
}

/**
 * Verifies against the authoritative permanent user directory that the acting user is a
 * Super Admin with Live Chat turned ON (part of the Customer Support Team).
 */
async function verifySupportTeamAdmin(
  adminId?: string,
  adminEmail?: string
): Promise<{ allowed: boolean; admin?: UserProfile; error?: string }> {
  const cleanId = (adminId || "").trim();
  const cleanEmail = (adminEmail || "").trim().toLowerCase();
  if (!cleanId && !cleanEmail) {
    return {
      allowed: false,
      error: "Only Super Admins with Live Chat turned ON can perform Customer Support Team actions.",
    };
  }
  try {
    const dir = await readPermanentUserDirectory();
    const allUsers = Array.isArray(dir?.users) ? dir.users : [];
    const matched = allUsers.find(
      (u) =>
        u &&
        ((cleanId && u.id === cleanId) ||
          (cleanEmail && u.email && u.email.trim().toLowerCase() === cleanEmail))
    );
    if (matched) {
      if (canAdminAccessLiveSupportTeam(matched)) {
        return { allowed: true, admin: matched };
      }
      return {
        allowed: false,
        error:
          "Access Denied: Your Super Admin account must have Live Chat turned ON in User Management to join the Customer Support Team, chat with users, or create issue tickets for Dani.",
      };
    }
    // Primary Super Admin fallback if directory hasn't seeded yet
    if (cleanId === DANI_USER_ID || cleanEmail === DANI_EMAIL) {
      return { allowed: true };
    }
    if (allUsers.length > 0) {
      return {
        allowed: false,
        error:
          "Access Denied: Only registered Super Admins with Live Chat turned ON are part of the Customer Support Team.",
      };
    }
  } catch {
    // Allow primary Super Admin on transient directory read error
    if (cleanId === DANI_USER_ID || cleanEmail === DANI_EMAIL) {
      return { allowed: true };
    }
  }
  return { allowed: true };
}

function nextMonotonicIso(refs: Array<string | undefined>): string {
  let maxMs = Date.now();
  for (const iso of refs) {
    if (!iso) continue;
    const ms = new Date(iso).getTime();
    if (!Number.isNaN(ms) && ms >= maxMs) {
      maxMs = ms + 1;
    }
  }
  return new Date(maxMs).toISOString();
}

async function readState(throwOnRedisError = false): Promise<SupportChatState> {
  try {
    const parsed = await readUniversalStore<SupportChatState>(
      STORE_KEY,
      FILE_NAME,
      EMPTY_STATE,
      { throwOnRedisError }
    );
    return {
      threads: Array.isArray(parsed?.threads) ? parsed.threads : [],
      issues: Array.isArray(parsed?.issues) ? parsed.issues : [],
      notifications: Array.isArray(parsed?.notifications) ? parsed.notifications : [],
    };
  } catch (err) {
    console.error("Failed to read support chat state:", err);
    if (throwOnRedisError) {
      throw err;
    }
    return { threads: [], issues: [], notifications: [] };
  }
}

async function writeState(state: SupportChatState): Promise<void> {
  const trimmed: SupportChatState = {
    threads: state.threads,
    issues: state.issues,
    notifications: state.notifications.slice(0, 250),
  };
  await writeUniversalStore(STORE_KEY, FILE_NAME, trimmed);
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function nextIssueId(issues: SystemIssueCard[]): string {
  let maxNum = 100;
  for (const iss of issues) {
    const m = /^ISS-(\d+)$/.exec(iss.id);
    if (m) {
      const n = parseInt(m[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `ISS-${String(maxNum + 1).padStart(5, "0")}`;
}

function buildReceiptKeys(actorId?: string, actorEmail?: string): string[] {
  const keys = new Set<string>();
  const cleanId = (actorId || "").trim();
  const cleanEmail = (actorEmail || "").trim().toLowerCase();
  if (cleanId) keys.add(cleanId);
  if (cleanEmail) keys.add(`email:${cleanEmail}`);
  if (cleanId === DANI_USER_ID || cleanEmail === DANI_EMAIL) {
    keys.add(DANI_USER_ID);
  }
  return Array.from(keys);
}

/**
 * Evaluates and generates:
 * 1) One-time 24-hour unopened chat message reminders (for both Support Admins and Users)
 *    that never repeat for the same latest message.
 * 2) One-time system issue reminders strictly for Dani Abel if an open ticket has not yet
 *    been viewed, read, or reminded.
 */
function runReminderEngine(state: SupportChatState): boolean {
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  let mutated = false;

  // 1. One-time 24-hour unopened chat reminders (never repeat for the same message)
  for (const thread of state.threads) {
    if (thread.status !== "OPEN") continue;
    const lastMsgMs = new Date(thread.lastMessageAt).getTime();
    if (isNaN(lastMsgMs)) continue;

    // Unopened by Support Admin >= 24h (only once per latest unread message)
    if (thread.unreadForAdmin && nowMs - lastMsgMs >= HOURS_24_MS) {
      const lastRemMs = thread.lastAdminReminder24hAt
        ? new Date(thread.lastAdminReminder24hAt).getTime()
        : 0;
      const alreadyRemindedForLatest =
        (lastRemMs > 0 && lastRemMs >= lastMsgMs) ||
        state.notifications.some(
          (n) =>
            n.type === "UNOPENED_24H_REMINDER" &&
            n.targetRole === "CHAT_ADMINS" &&
            n.chatId === thread.id &&
            new Date(n.createdAt).getTime() >= lastMsgMs
        );
      if (!alreadyRemindedForLatest) {
        const hoursWaiting = Math.max(24, Math.floor((nowMs - lastMsgMs) / 3600000));
        const notif: SupportNotificationItem = {
          id: makeId("snotif"),
          type: "UNOPENED_24H_REMINDER",
          title: `24h+ Unopened Support Chat: ${thread.userName}`,
          message: `Support message from ${thread.userName} (${thread.userEmail}) has remained unopened for ${hoursWaiting} hours. Latest: "${thread.lastMessagePreview}"`,
          createdAt: nowIso,
          targetRole: "CHAT_ADMINS",
          chatId: thread.id,
          readByIds: [],
        };
        state.notifications.unshift(notif);
        thread.lastAdminReminder24hAt = nowIso;
        mutated = true;
      }
    }

    // Unopened reply by User >= 24h (only once per latest unread reply)
    if (thread.unreadForUser && nowMs - lastMsgMs >= HOURS_24_MS) {
      const lastRemMs = thread.lastUserReminder24hAt
        ? new Date(thread.lastUserReminder24hAt).getTime()
        : 0;
      const alreadyRemindedForLatest =
        (lastRemMs > 0 && lastRemMs >= lastMsgMs) ||
        state.notifications.some(
          (n) =>
            n.type === "UNOPENED_24H_REMINDER" &&
            n.targetRole === "SPECIFIC_USER" &&
            n.chatId === thread.id &&
            new Date(n.createdAt).getTime() >= lastMsgMs
        );
      if (!alreadyRemindedForLatest) {
        const notif: SupportNotificationItem = {
          id: makeId("snotif"),
          type: "UNOPENED_24H_REMINDER",
          title: "Reminder: Unread Reply from Customer Support",
          message: `You have an unopened reply from Customer Support waiting for over 24 hours: "${thread.lastMessagePreview}"`,
          createdAt: nowIso,
          targetRole: "SPECIFIC_USER",
          targetUserId: thread.userId,
          targetEmail: thread.userEmail,
          chatId: thread.id,
          readByIds: [],
        };
        state.notifications.unshift(notif);
        thread.lastUserReminder24hAt = nowIso;
        mutated = true;
      }
    }
  }

  // 2. System Issue Reminders strictly for Dani Abel — never repeat for tickets that have
  // already been viewed, acknowledged, read, or reminded.
  for (const issue of state.issues) {
    if (issue.status === "RESOLVED") continue;

    const issueNotifs = state.notifications.filter(
      (n) =>
        n.issueId === issue.id &&
        (n.type === "SYSTEM_ISSUE_CREATED" || n.type === "SYSTEM_ISSUE_DAILY_REMINDER")
    );
    const alreadyViewedByDani =
      Array.isArray(issue.viewedByAdminIds) && issue.viewedByAdminIds.includes(DANI_USER_ID);
    const alreadyAcknowledgedOrRead = issueNotifs.some(
      (n) =>
        (Array.isArray(n.readByIds) && n.readByIds.length > 0) ||
        (Array.isArray(n.alertedByIds) && n.alertedByIds.length > 0)
    );
    const alreadyHasDailyReminder =
      (issue.reminderCount || 0) > 0 ||
      issueNotifs.some((n) => n.type === "SYSTEM_ISSUE_DAILY_REMINDER");
    if (alreadyViewedByDani || alreadyAcknowledgedOrRead || alreadyHasDailyReminder) {
      continue;
    }

    const baseIso = issue.lastRemindedAt || issue.createdAt;
    const baseMs = new Date(baseIso).getTime();
    if (isNaN(baseMs)) continue;

    if (nowMs - baseMs >= HOURS_24_MS) {
      const daysOpen = Math.max(1, Math.floor((nowMs - new Date(issue.createdAt).getTime()) / HOURS_24_MS));
      const notif: SupportNotificationItem = {
        id: makeId("snotif"),
        type: "SYSTEM_ISSUE_DAILY_REMINDER",
        title: `Daily Issue Reminder (${issue.id}): ${issue.title}`,
        message: `Open for ${daysOpen} day${daysOpen === 1 ? "" : "s"} — Reported by ${issue.submittedByUserName} (${issue.submittedByUserEmail}), logged by ${issue.createdByAdminName}. Please review and mark resolved once fixed.`,
        createdAt: nowIso,
        targetRole: "DANI_ONLY",
        targetUserId: DANI_USER_ID,
        targetEmail: DANI_EMAIL,
        issueId: issue.id,
        chatId: issue.chatId,
        readByIds: [],
      };
      state.notifications.unshift(notif);
      issue.lastRemindedAt = nowIso;
      issue.reminderCount = (issue.reminderCount || 0) + 1;
      mutated = true;
    }
  }

  return mutated;
}

/**
 * Sanitizes SupportChatState for customer (non-support-team) viewers so that:
 * - Only the requesting user's own thread is returned.
 * - ALL internal-only team tags/pings & issue notes are stripped out.
 * - Every support team reply has its real admin name/email/id redacted to "Customer Support".
 * - Assigned/tagged admin metadata and internal Dani issue tickets are never exposed.
 * - Only SPECIFIC_USER notifications targeting this user are returned.
 */
function sanitizeStateForUser(
  state: SupportChatState,
  userId?: string,
  userEmail?: string
): SupportChatState {
  const cleanId = (userId || "").trim();
  const cleanEmail = (userEmail || "").trim().toLowerCase();

  const matchesUser = (uId?: string, uEmail?: string) =>
    Boolean(
      (cleanId && uId && uId === cleanId) ||
        (cleanEmail && uEmail && uEmail.trim().toLowerCase() === cleanEmail)
    );

  const threads: SupportChatThread[] = (state.threads || [])
    .filter((t) => matchesUser(t.userId, t.userEmail))
    .map((t) => {
      const publicMessages: SupportMessage[] = (t.messages || [])
        .filter((m) => !m.internalOnly && m.senderRole !== "INTERNAL_PING")
        .map((m) =>
          m.senderRole === "ADMIN"
            ? {
                ...m,
                senderId: "support_team",
                senderName: "Customer Support",
                senderEmail: "",
                pingTargetAdminId: undefined,
                pingTargetAdminName: undefined,
                pingTargetAdminEmail: undefined,
              }
            : m
        );

      return {
        ...t,
        assignedAdminId: undefined,
        assignedAdminName: undefined,
        assignedAdminEmail: undefined,
        messages: publicMessages,
      };
    });

  const notifications: SupportNotificationItem[] = (state.notifications || []).filter(
    (n) => n.targetRole === "SPECIFIC_USER" && matchesUser(n.targetUserId, n.targetEmail)
  );

  return {
    threads,
    issues: [],
    notifications,
  };
}

export async function GET(request: Request) {
  try {
    let state = await readState(false);
    const previewState: SupportChatState = {
      threads: state.threads.map((t) => ({ ...t })),
      issues: state.issues.map((i) => ({ ...i })),
      notifications: state.notifications.map((n) => ({ ...n, readByIds: [...(n.readByIds || [])] })),
    };
    if (runReminderEngine(previewState)) {
      state = await withMutationLock(async () => {
        const fresh = await readState(false);
        if (runReminderEngine(fresh)) {
          await writeState(fresh);
        }
        return fresh;
      });
    }
    const { searchParams } = new URL(request.url);
    const scope = (searchParams.get("scope") || "").trim().toLowerCase();
    if (scope === "user") {
      const userId = searchParams.get("userId") || undefined;
      const userEmail = searchParams.get("userEmail") || undefined;
      const sanitized = sanitizeStateForUser(state, userId, userEmail);
      return jsonResponse({
        ...sanitized,
        serverTime: new Date().toISOString(),
      });
    }
    return jsonResponse({
      ...state,
      serverTime: new Date().toISOString(),
    });
  } catch (err) {
    console.error("GET /api/support-chat error:", err);
    return jsonResponse(
      { threads: [], issues: [], notifications: [], serverTime: new Date().toISOString() },
      500
    );
  }
}

export async function POST(request: Request) {
  let body: any;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON payload." }, 400);
  }

  return withMutationLock(async () => {
    try {
      const action = String(body?.action || "");
      let state: SupportChatState;
      try {
        state = await readState(true);
      } catch (readErr) {
        console.error("POST /api/support-chat read error (refusing to overwrite store):", readErr);
        return jsonResponse(
          { error: "Support chat store temporarily unavailable. Please retry." },
          503
        );
      }

      // Losslessly merge optional client snapshots so a cold serverless container
      // never drops threads/messages/issues/notifications when an admin opens a chat.
      // Never merge user-scoped (redacted) snapshots back into the authoritative store.
      let mergedFromClient = false;
      if (body?.scope !== "user") {
        const clientSnapshot: Partial<SupportChatState> = {};
        if (body?.state && typeof body.state === "object") {
          clientSnapshot.threads = Array.isArray(body.state.threads) ? body.state.threads : [];
          clientSnapshot.issues = Array.isArray(body.state.issues) ? body.state.issues : [];
          clientSnapshot.notifications = Array.isArray(body.state.notifications)
            ? body.state.notifications
            : [];
        }
        if (body?.threadSnapshot && typeof body.threadSnapshot === "object" && body.threadSnapshot.id) {
          clientSnapshot.threads = [...(clientSnapshot.threads || []), body.threadSnapshot];
        }
        if (body?.issueSnapshot && typeof body.issueSnapshot === "object" && body.issueSnapshot.id) {
          clientSnapshot.issues = [...(clientSnapshot.issues || []), body.issueSnapshot];
        }
        if (Array.isArray(body?.issueSnapshots) && body.issueSnapshots.length > 0) {
          clientSnapshot.issues = [
            ...(clientSnapshot.issues || []),
            ...body.issueSnapshots.filter((i: any) => i && typeof i === "object" && i.id),
          ];
        }
        if (Array.isArray(body?.notificationSnapshots) && body.notificationSnapshots.length > 0) {
          clientSnapshot.notifications = [
            ...(clientSnapshot.notifications || []),
            ...body.notificationSnapshots,
          ];
        }

        if (
          (clientSnapshot.threads && clientSnapshot.threads.length > 0) ||
          (clientSnapshot.issues && clientSnapshot.issues.length > 0) ||
          (clientSnapshot.notifications && clientSnapshot.notifications.length > 0)
        ) {
          const merged = mergeSupportChatStates(state, clientSnapshot);
          if (serverNeedsHeal(state, merged)) {
            state = merged;
            mergedFromClient = true;
          }
        }
      }

      const nowIso = new Date().toISOString();

      if (action === "SYNC_MERGE") {
        const remMutated = runReminderEngine(state);
        if (mergedFromClient || remMutated) {
          await writeState(state);
        }
        return jsonResponse({ success: true, ...state, serverTime: nowIso });
      }

      if (action === "SEND_USER_MESSAGE") {
        const userId = String(body.userId || "").trim();
        const userName = String(body.userName || "").trim();
        const userEmail = String(body.userEmail || "").trim().toLowerCase();
        const userRole = (body.userRole || "STUDENT") as UserRole;
        const flightSchool = body.flightSchool ? String(body.flightSchool).trim() : undefined;
        const text = String(body.body || "").trim();

        if (!userId || !userEmail || !text) {
          return jsonResponse({ error: "Missing user details or message body." }, 400);
        }

        // Enforce live chat support permissions & resolve package-based support priority
        let resolvedSupportPriority: "STANDARD" | "PRIORITY" | "DEDICATED" = "STANDARD";
        let resolvedPackageLabel: string | undefined;
        try {
          const dir = await readPermanentUserDirectory();
          const allUsers = Array.isArray(dir?.users) ? dir.users : [];
          let matchedUser: UserProfile | undefined;
          if (allUsers.length > 0) {
            matchedUser = allUsers.find(
              (u) =>
                u &&
                (u.id === userId ||
                  (u.email && u.email.trim().toLowerCase() === userEmail))
            );
            if (matchedUser && !canUserUseLiveSupportChat(matchedUser, allUsers)) {
              return jsonResponse(
                {
                  error:
                    "Live chat support is not enabled for your account. Please contact your flight school (ATO) or a Super Admin.",
                },
                403
              );
            }
          }
          const { SCHOOLS_FILE_NAME, SCHOOLS_STORE_KEY, isSchoolNameMatch, normalizeRegisteredSchool } =
            await import("@/lib/schoolManager");
          const { getPackageEntitlements } = await import("@/lib/packageEntitlements");
          const rawSchools = await readUniversalStore<any[]>(
            SCHOOLS_STORE_KEY,
            SCHOOLS_FILE_NAME,
            []
          ).catch(() => []);
          const targetSchoolName = (flightSchool || matchedUser?.flightSchool || matchedUser?.ato_name || "").trim();
          const matchedSchool = (Array.isArray(rawSchools) ? rawSchools : [])
            .map((s) => normalizeRegisteredSchool(s))
            .find((s) => s && targetSchoolName && isSchoolNameMatch(s.displayName, targetSchoolName));
          const entitlements = getPackageEntitlements(matchedUser || { role: userRole, flightSchool }, matchedSchool);
          resolvedSupportPriority = entitlements.supportPriority;
          resolvedPackageLabel = entitlements.definition.shortLabel;
        } catch {
          // Do not fail open/closed on transient read error; widget also enforces locally
        }

        const chatId = `chat_${userId}`;
        let thread = state.threads.find((t) => t.id === chatId || t.userId === userId);
        const msgIso = nextMonotonicIso([
          thread?.lastMessageAt,
          thread?.lastOpenedByAdminAt,
          thread?.lastOpenedByUserAt,
        ]);
        const msg: SupportMessage = {
          id: makeId("smsg"),
          chatId: thread?.id || chatId,
          senderId: userId,
          senderName: userName || userEmail,
          senderEmail: userEmail,
          senderRole: "USER",
          body: text,
          createdAt: msgIso,
          internalOnly: false,
        };

        if (!thread) {
          thread = {
            id: chatId,
            userId,
            userName: userName || userEmail,
            userEmail,
            userRole,
            flightSchool,
            supportPriority: resolvedSupportPriority,
            packageLabel: resolvedPackageLabel,
            status: "OPEN",
            createdAt: msgIso,
            updatedAt: msgIso,
            lastMessageAt: msgIso,
            lastMessagePreview: text.slice(0, 140),
            lastMessageBy: "USER",
            lastOpenedByUserAt: msgIso,
            unreadForAdmin: true,
            unreadForUser: false,
            unreadAdminCount: 1,
            unreadUserCount: 0,
            messages: [msg],
          };
          state.threads.unshift(thread);
        } else {
          thread.userName = userName || thread.userName;
          thread.userEmail = userEmail || thread.userEmail;
          thread.flightSchool = flightSchool || thread.flightSchool;
          thread.supportPriority = resolvedSupportPriority;
          thread.packageLabel = resolvedPackageLabel || thread.packageLabel;
          thread.status = "OPEN";
          thread.updatedAt = msgIso;
          thread.lastMessageAt = msgIso;
          thread.lastMessagePreview = text.slice(0, 140);
          thread.lastMessageBy = "USER";
          thread.lastOpenedByUserAt = msgIso;
          thread.unreadForAdmin = true;
          thread.unreadAdminCount = (thread.unreadAdminCount || 0) + 1;
          thread.unreadForUser = false;
          thread.unreadUserCount = 0;
          thread.lastAdminReminder24hAt = undefined;
          thread.messages.push(msg);
          // Move to top
          state.threads = [thread, ...state.threads.filter((t) => t.id !== thread!.id)];
        }

        state.notifications.unshift({
          id: makeId("snotif"),
          type: "NEW_USER_MESSAGE",
          title: `New Live Support Message from ${thread.userName}`,
          message: text.slice(0, 180),
          createdAt: msgIso,
          targetRole: "CHAT_ADMINS",
          chatId: thread.id,
          readByIds: [],
        });

        runReminderEngine(state);
        await writeState(state);
        if (body.scope === "user") {
          const sanitized = sanitizeStateForUser(state, userId, userEmail);
          return jsonResponse({
            success: true,
            thread: sanitized.threads[0] || null,
            ...sanitized,
            serverTime: msgIso,
          });
        }
        return jsonResponse({ success: true, thread, ...state, serverTime: msgIso });
      }

      if (action === "SEND_ADMIN_REPLY") {
        const chatId = String(body.chatId || "").trim();
        const adminId = String(body.adminId || "").trim();
        const adminName = String(body.adminName || "").trim();
        const adminEmail = String(body.adminEmail || "").trim().toLowerCase();
        const text = String(body.body || "").trim();

        if (!chatId || !adminId || !text) {
          return jsonResponse({ error: "Missing chat ID, admin details, or reply text." }, 400);
        }

        const adminCheck = await verifySupportTeamAdmin(adminId, adminEmail);
        if (!adminCheck.allowed) {
          return jsonResponse({ error: adminCheck.error }, 403);
        }

        const thread = state.threads.find((t) => t.id === chatId || t.userId === chatId);
        if (!thread) {
          return jsonResponse({ error: "Support chat thread not found." }, 404);
        }

        const msgIso = nextMonotonicIso([
          thread.lastMessageAt,
          thread.lastOpenedByAdminAt,
          thread.lastOpenedByUserAt,
        ]);

        const msg: SupportMessage = {
          id: makeId("smsg"),
          chatId: thread.id,
          senderId: adminId,
          senderName: adminName || "Customer Support",
          senderEmail: adminEmail,
          senderRole: "ADMIN",
          body: text,
          createdAt: msgIso,
          internalOnly: false,
        };

        thread.messages.push(msg);
        thread.status = "OPEN";
        thread.updatedAt = msgIso;
        thread.lastMessageAt = msgIso;
        thread.lastMessagePreview = text.slice(0, 140);
        thread.lastMessageBy = "ADMIN";
        thread.lastOpenedByAdminAt = msgIso;
        thread.unreadForAdmin = false;
        thread.unreadAdminCount = 0;
        thread.unreadForUser = true;
        thread.unreadUserCount = (thread.unreadUserCount || 0) + 1;
        thread.lastUserReminder24hAt = undefined;
        state.threads = [thread, ...state.threads.filter((t) => t.id !== thread.id)];

        state.notifications.unshift({
          id: makeId("snotif"),
          type: "ADMIN_REPLY",
          title: "Customer Support Replied",
          message: text.slice(0, 180),
          createdAt: msgIso,
          targetRole: "SPECIFIC_USER",
          targetUserId: thread.userId,
          targetEmail: thread.userEmail,
          chatId: thread.id,
          readByIds: [],
        });

        await writeState(state);
        return jsonResponse({ success: true, thread, ...state, serverTime: msgIso });
      }

      if (action === "MARK_OPENED_BY_USER") {
        const chatId = String(body.chatId || "").trim();
        const userId = String(body.userId || "").trim();
        const thread = state.threads.find((t) => t.id === chatId || t.userId === userId);
        let mutated = mergedFromClient;
        if (thread) {
          const openIso = nextMonotonicIso([thread.lastMessageAt, thread.lastOpenedByUserAt]);
          thread.unreadForUser = false;
          thread.unreadUserCount = 0;
          thread.lastOpenedByUserAt = openIso;
          thread.lastUserReminder24hAt = undefined;
          mutated = true;
          const threadEmailLower = (thread.userEmail || "").trim().toLowerCase();
          const userReceiptKeys = buildReceiptKeys(userId, body.userEmail || threadEmailLower);
          for (const n of state.notifications) {
            const matchesUserTarget =
              n.targetRole === "SPECIFIC_USER" &&
              (n.chatId === thread.id ||
                (userId && n.targetUserId === userId) ||
                (threadEmailLower && n.targetEmail?.toLowerCase() === threadEmailLower));
            if (matchesUserTarget && userReceiptKeys.length > 0) {
              if (!Array.isArray(n.readByIds)) n.readByIds = [];
              if (!Array.isArray(n.alertedByIds)) n.alertedByIds = [];
              for (const k of userReceiptKeys) {
                if (!n.readByIds.includes(k)) n.readByIds.push(k);
                if (!n.alertedByIds.includes(k)) n.alertedByIds.push(k);
              }
            }
          }
        }
        if (mutated) {
          await writeState(state);
        }
        if (body.scope === "user") {
          const userEmail = body.userEmail ? String(body.userEmail).trim().toLowerCase() : undefined;
          const sanitized = sanitizeStateForUser(state, userId, userEmail);
          return jsonResponse({ success: true, ...sanitized, serverTime: nowIso });
        }
        return jsonResponse({ success: true, ...state, serverTime: nowIso });
      }

      if (action === "MARK_OPENED_BY_ADMIN") {
        const chatId = String(body.chatId || "").trim();
        const adminId = String(body.adminId || "").trim();
        const adminEmail = String(body.adminEmail || "").trim().toLowerCase();
        if (adminId || adminEmail) {
          const adminCheck = await verifySupportTeamAdmin(adminId, adminEmail);
          if (!adminCheck.allowed) {
            return jsonResponse({ error: adminCheck.error }, 403);
          }
        }
        const thread = state.threads.find((t) => t.id === chatId || t.userId === chatId);
        let mutated = mergedFromClient;
        if (thread) {
          const openIso = nextMonotonicIso([thread.lastMessageAt, thread.lastOpenedByAdminAt]);
          thread.unreadForAdmin = false;
          thread.unreadAdminCount = 0;
          thread.lastOpenedByAdminAt = openIso;
          thread.lastAdminReminder24hAt = undefined;
          mutated = true;
          const adminReceiptKeys = buildReceiptKeys(adminId, adminEmail);
          for (const n of state.notifications) {
            const matchesAdminTarget =
              n.targetRole === "CHAT_ADMINS" ||
              (n.targetRole === "SPECIFIC_ADMIN" &&
                (n.targetUserId === adminId ||
                  (adminEmail && n.targetEmail?.toLowerCase() === adminEmail)));
            if (n.chatId === thread.id && matchesAdminTarget && adminReceiptKeys.length > 0) {
              if (!Array.isArray(n.readByIds)) n.readByIds = [];
              if (!Array.isArray(n.alertedByIds)) n.alertedByIds = [];
              for (const k of adminReceiptKeys) {
                if (!n.readByIds.includes(k)) n.readByIds.push(k);
                if (!n.alertedByIds.includes(k)) n.alertedByIds.push(k);
              }
            }
          }
        }
        if (mutated) {
          await writeState(state);
        }
        return jsonResponse({ success: true, ...state, serverTime: nowIso });
      }

      if (action === "PING_ADMIN") {
        const chatId = String(body.chatId || "").trim();
        const fromAdminId = String(body.fromAdminId || "").trim();
        const fromAdminName = String(body.fromAdminName || "").trim();
        const fromAdminEmail = String(body.fromAdminEmail || "").trim().toLowerCase();
        const targetAdminId = String(body.targetAdminId || "").trim();
        const targetAdminName = String(body.targetAdminName || "").trim();
        const targetAdminEmail = String(body.targetAdminEmail || "").trim().toLowerCase();
        const note = String(body.note || "").trim();

        if (!chatId || !fromAdminId || !targetAdminId) {
          return jsonResponse({ error: "Missing chat or target Support Admin." }, 400);
        }

        if (fromAdminId === targetAdminId) {
          return jsonResponse({ error: "Please select another Customer Support Team member to tag." }, 400);
        }

        const fromCheck = await verifySupportTeamAdmin(fromAdminId, fromAdminEmail);
        if (!fromCheck.allowed) {
          return jsonResponse({ error: fromCheck.error }, 403);
        }

        const targetCheck = await verifySupportTeamAdmin(targetAdminId, targetAdminEmail);
        if (!targetCheck.allowed) {
          return jsonResponse(
            {
              error:
                "You can only tag another Super Admin who has Live Chat turned ON (part of the Customer Support Team).",
            },
            400
          );
        }

        const resolvedFromName = fromCheck.admin?.name || fromAdminName || "Support Admin";
        const resolvedFromEmail = (fromCheck.admin?.email || fromAdminEmail || "").toLowerCase();
        const resolvedTargetName = targetCheck.admin?.name || targetAdminName || "Support Teammate";
        const resolvedTargetEmail = (targetCheck.admin?.email || targetAdminEmail || "").toLowerCase();

        const thread = state.threads.find((t) => t.id === chatId || t.userId === chatId);
        if (!thread) {
          return jsonResponse({ error: "Support chat thread not found." }, 404);
        }

        const pingIso = nextMonotonicIso([thread.updatedAt]);
        const pingBody = note
          ? `Tagged @${resolvedTargetName}: "${note}"`
          : `Tagged @${resolvedTargetName} to assist with this support chat.`;

        const internalMsg: SupportMessage = {
          id: makeId("sping"),
          chatId: thread.id,
          senderId: fromAdminId,
          senderName: resolvedFromName,
          senderEmail: resolvedFromEmail,
          senderRole: "INTERNAL_PING",
          body: pingBody,
          createdAt: pingIso,
          internalOnly: true,
          pingTargetAdminId: targetAdminId,
          pingTargetAdminName: resolvedTargetName,
          pingTargetAdminEmail: resolvedTargetEmail,
        };

        thread.messages.push(internalMsg);
        thread.assignedAdminId = targetAdminId;
        thread.assignedAdminName = resolvedTargetName;
        thread.assignedAdminEmail = resolvedTargetEmail;
        thread.updatedAt = pingIso;

        state.notifications.unshift({
          id: makeId("snotif"),
          type: "ADMIN_PING",
          title: `${resolvedFromName} tagged you on ${thread.userName}'s chat`,
          message: note || `Please review and assist ${thread.userName} (${thread.userEmail}).`,
          createdAt: pingIso,
          targetRole: "SPECIFIC_ADMIN",
          targetUserId: targetAdminId,
          targetEmail: resolvedTargetEmail,
          chatId: thread.id,
          readByIds: [],
        });

        await writeState(state);
        return jsonResponse({ success: true, thread, ...state, serverTime: pingIso });
      }

      if (action === "SET_CHAT_STATUS") {
        const chatId = String(body.chatId || "").trim();
        const status = body.status === "RESOLVED" ? "RESOLVED" : "OPEN";
        const adminId = String(body.adminId || "").trim();
        const adminEmail = String(body.adminEmail || "").trim().toLowerCase();
        if (adminId || adminEmail) {
          const adminCheck = await verifySupportTeamAdmin(adminId, adminEmail);
          if (!adminCheck.allowed) {
            return jsonResponse({ error: adminCheck.error }, 403);
          }
        }
        const thread = state.threads.find((t) => t.id === chatId || t.userId === chatId);
        if (!thread) {
          return jsonResponse({ error: "Chat thread not found." }, 404);
        }

        // Strict governance rule: a user support chat CANNOT be marked RESOLVED until
        // every associated System Issue Card has been marked RESOLVED by Dani Abel.
        if (status === "RESOLVED") {
          const blockingIssues = getUnresolvedIssuesForThread(thread, state.issues);
          if (blockingIssues.length > 0) {
            const issueIds = blockingIssues.map((i) => i.id).join(", ");
            return jsonResponse(
              {
                error: `Cannot mark this support chat as resolved while ${blockingIssues.length} associated System Issue Card${
                  blockingIssues.length === 1 ? "" : "s"
                } (${issueIds}) ${
                  blockingIssues.length === 1 ? "is" : "are"
                } still open. All associated issue cards must be marked as resolved by Dani Abel first.`,
                blockingIssueIds: blockingIssues.map((i) => i.id),
              },
              409
            );
          }
        }

        const statusIso = nextMonotonicIso([thread.updatedAt]);
        thread.status = status;
        thread.updatedAt = statusIso;
        if (status === "RESOLVED") {
          thread.unreadForAdmin = false;
          thread.unreadAdminCount = 0;
        }
        await writeState(state);
        return jsonResponse({ success: true, thread, ...state, serverTime: statusIso });
      }

      if (action === "CREATE_ISSUE") {
        const title = String(body.title || "").trim();
        const description = String(body.description || "").trim();
        const submittedByUserName = String(body.submittedByUserName || "").trim();
        const submittedByUserEmail = String(body.submittedByUserEmail || "").trim().toLowerCase();
        const submittedByUserId = body.submittedByUserId ? String(body.submittedByUserId).trim() : undefined;
        const priority = (["LOW", "MEDIUM", "HIGH", "CRITICAL"].includes(body.priority)
          ? body.priority
          : "HIGH") as SystemIssuePriority;
        const createdByAdminId = String(body.createdByAdminId || "").trim();
        const createdByAdminName = String(body.createdByAdminName || "").trim();
        const createdByAdminEmail = String(body.createdByAdminEmail || "").trim().toLowerCase();
        const rawChatId = body.chatId ? String(body.chatId).trim() : undefined;

        // Mandatory field enforcement
        if (!title || !description) {
          return jsonResponse(
            { error: "Mandatory fields missing: Please specify what the system issue is (title and details)." },
            400
          );
        }
        if (!submittedByUserName || !submittedByUserEmail) {
          return jsonResponse(
            { error: "Mandatory fields missing: Please specify the name and email of the user who submitted this issue." },
            400
          );
        }
        if (!createdByAdminId || !createdByAdminEmail) {
          return jsonResponse(
            { error: "Only Super Admins with Live Chat turned ON can create issue tickets for Dani Abel." },
            403
          );
        }

        const adminCheck = await verifySupportTeamAdmin(createdByAdminId, createdByAdminEmail);
        if (!adminCheck.allowed) {
          return jsonResponse({ error: adminCheck.error }, 403);
        }

        // Resolve associated user support chat thread by explicit chatId, userId, or email
        const linkedThread = state.threads.find(
          (t) =>
            (rawChatId && (t.id === rawChatId || t.userId === rawChatId)) ||
            (submittedByUserId && t.userId === submittedByUserId) ||
            (submittedByUserEmail && t.userEmail.trim().toLowerCase() === submittedByUserEmail)
        );
        const resolvedChatId = linkedThread?.id || rawChatId;

        const createdByDani =
          createdByAdminId === DANI_USER_ID || createdByAdminEmail === DANI_EMAIL;
        const initialViewedBy = Array.from(
          new Set([createdByAdminId, ...(createdByDani ? [DANI_USER_ID] : [])].filter(Boolean))
        );

        const issueId = nextIssueId(state.issues);
        const issue: SystemIssueCard = {
          id: issueId,
          title,
          description,
          priority,
          status: "OPEN",
          submittedByUserId: submittedByUserId || linkedThread?.userId,
          submittedByUserName,
          submittedByUserEmail,
          createdByAdminId,
          createdByAdminName: createdByAdminName || createdByAdminEmail,
          createdByAdminEmail,
          assignedToUserId: DANI_USER_ID,
          assignedToUserName: DANI_NAME,
          assignedToUserEmail: DANI_EMAIL,
          chatId: resolvedChatId,
          createdAt: nowIso,
          viewedByAdminIds: initialViewedBy,
          reminderCount: 0,
        };

        state.issues.unshift(issue);

        // Record an internal-only card note AND a user-visible ticket creation notice in the associated support thread
        if (linkedThread) {
          const issueThreadIso = nextMonotonicIso([
            linkedThread.updatedAt,
            linkedThread.lastMessageAt,
            linkedThread.lastOpenedByUserAt,
          ]);
          const userNoticeIso = nextMonotonicIso([issueThreadIso]);
          const userTicketBody = `Support Ticket ${issueId} Created — "${title}" (${priority} Priority). Our team has logged your issue and will notify you as soon as it is resolved.`;

          linkedThread.messages.push({
            id: makeId("siss"),
            chatId: linkedThread.id,
            senderId: createdByAdminId,
            senderName: createdByAdminName || "Support Admin",
            senderEmail: createdByAdminEmail,
            senderRole: "INTERNAL_PING",
            body: `Created System Issue Ticket ${issueId} for Dani Abel (${priority}): "${title}" — Reported by ${submittedByUserName} (${submittedByUserEmail}). This chat cannot be marked resolved until Dani resolves ${issueId}.`,
            createdAt: issueThreadIso,
            internalOnly: true,
            linkedIssueId: issueId,
          });

          linkedThread.messages.push({
            id: makeId("stkt"),
            chatId: linkedThread.id,
            senderId: createdByAdminId,
            senderName: createdByAdminName || "Customer Support",
            senderEmail: createdByAdminEmail,
            senderRole: "ADMIN",
            body: userTicketBody,
            createdAt: userNoticeIso,
            internalOnly: false,
            linkedIssueId: issueId,
          });

          if (linkedThread.status === "RESOLVED") {
            linkedThread.status = "OPEN";
          }
          linkedThread.updatedAt = userNoticeIso;
          linkedThread.lastMessageAt = userNoticeIso;
          linkedThread.lastMessagePreview = userTicketBody.slice(0, 140);
          linkedThread.lastMessageBy = "ADMIN";
          linkedThread.unreadForUser = true;
          linkedThread.unreadUserCount = (linkedThread.unreadUserCount || 0) + 1;
          linkedThread.lastUserReminder24hAt = undefined;
        }

        // Immediately notify Dani Abel ONLY (Admin System Issue notification)
        state.notifications.unshift({
          id: makeId("snotif"),
          type: "SYSTEM_ISSUE_CREATED",
          title: `New System Issue (${issueId}): ${title}`,
          message: `Reported by ${submittedByUserName} (${submittedByUserEmail}) • Logged by ${createdByAdminName || createdByAdminEmail} • Priority: ${priority}. ${description.slice(0, 160)}`,
          createdAt: nowIso,
          targetRole: "DANI_ONLY",
          targetUserId: DANI_USER_ID,
          targetEmail: DANI_EMAIL,
          issueId,
          chatId: resolvedChatId,
          readByIds: createdByDani ? Array.from(new Set([createdByAdminId, DANI_USER_ID])) : [],
        });

        // Also notify the associated user immediately that their support ticket was created
        state.notifications.unshift({
          id: makeId("snotif"),
          type: "USER_TICKET_CREATED",
          title: `Support Ticket Created (${issueId}): ${title}`,
          message: `Our support team logged ticket ${issueId} for your issue ("${title}") and escalated it to our technical team. You will be notified as soon as it is resolved.`,
          createdAt: nowIso,
          targetRole: "SPECIFIC_USER",
          targetUserId: issue.submittedByUserId,
          targetEmail: submittedByUserEmail,
          issueId,
          chatId: resolvedChatId,
          readByIds: [],
        });

        await writeState(state);
        return jsonResponse({ success: true, issue, ...state, serverTime: nowIso });
      }

      if (action === "UPDATE_ISSUE_STATUS") {
        const issueId = String(body.issueId || "").trim();
        const rawStatus = String(body.status || "").trim().toUpperCase();
        const updatedByName = String(body.updatedByName || DANI_NAME).trim();
        const updatedByEmail = String(body.updatedByEmail || "").trim().toLowerCase();
        const statusNote = String(body.statusNote || "").trim();

        const validStatuses: SystemIssueStatus[] = [
          "OPEN",
          "IN_PROGRESS",
          "BLOCKED",
          "WAITING_ON_USER",
          "RESOLVED",
        ];

        if (!updatedByEmail || updatedByEmail !== DANI_EMAIL) {
          return jsonResponse(
            { error: "Only Dani Abel can update System Issue Ticket statuses." },
            403
          );
        }

        if (!validStatuses.includes(rawStatus as SystemIssueStatus)) {
          return jsonResponse(
            { error: `Invalid ticket status: ${rawStatus}` },
            400
          );
        }

        const issue = state.issues.find((i) => i.id === issueId);
        if (!issue) {
          return jsonResponse({ error: "System issue card not found." }, 404);
        }

        const nextStatus = rawStatus as SystemIssueStatus;
        const statusIso = nextMonotonicIso([issue.statusUpdatedAt, issue.resolvedAt, issue.createdAt]);
        const prevStatus = issue.status;

        issue.status = nextStatus;
        issue.statusNote = statusNote || undefined;
        issue.statusUpdatedAt = statusIso;
        issue.statusUpdatedByName = updatedByName || DANI_NAME;
        issue.statusUpdatedByEmail = DANI_EMAIL;
        issue.viewedByAdminIds = Array.from(
          new Set([...(Array.isArray(issue.viewedByAdminIds) ? issue.viewedByAdminIds : []), DANI_USER_ID])
        );

        for (const n of state.notifications) {
          if (
            n.issueId === issueId &&
            n.targetRole === "DANI_ONLY" &&
            !n.readByIds.includes(DANI_USER_ID)
          ) {
            n.readByIds.push(DANI_USER_ID);
          }
        }

        const associatedThread = state.threads.find((t) => isIssueAssociatedWithThread(issue, t));

        if (nextStatus === "RESOLVED") {
          issue.resolvedAt = statusIso;
          issue.resolvedByName = updatedByName || DANI_NAME;
          issue.resolvedByEmail = DANI_EMAIL;
          issue.resolutionNote = statusNote || issue.resolutionNote || "Resolved by Dani Abel.";

          if (associatedThread) {
            const remainingOpen = getUnresolvedIssuesForThread(associatedThread, state.issues);
            const noteIso = nextMonotonicIso([
              associatedThread.updatedAt,
              associatedThread.lastMessageAt,
              associatedThread.lastOpenedByUserAt,
            ]);
            const userResolvedIso = nextMonotonicIso([noteIso]);
            const suffix =
              remainingOpen.length === 0
                ? "All associated issue cards are now resolved — this support chat can now be marked resolved."
                : `${remainingOpen.length} associated issue card${remainingOpen.length === 1 ? "" : "s"} (${remainingOpen
                    .map((i) => i.id)
                    .join(", ")}) still awaiting Dani's resolution.`;
            const userResolvedBody = `Support Ticket ${issue.id} Resolved — "${issue.title}".${
              statusNote ? ` Resolution note: ${statusNote}` : " Your issue has been resolved by our technical team."
            }`;

            associatedThread.messages.push({
              id: makeId("sissres"),
              chatId: associatedThread.id,
              senderId: DANI_USER_ID,
              senderName: updatedByName || DANI_NAME,
              senderEmail: DANI_EMAIL,
              senderRole: "INTERNAL_PING",
              body: `Marked System Issue Card ${issue.id} ("${issue.title}") as RESOLVED${
                statusNote ? ` — Note: "${statusNote}"` : ""
              }. ${suffix}`,
              createdAt: noteIso,
              internalOnly: true,
              linkedIssueId: issue.id,
            });

            associatedThread.messages.push({
              id: makeId("stktres"),
              chatId: associatedThread.id,
              senderId: DANI_USER_ID,
              senderName: "Customer Support",
              senderEmail: DANI_EMAIL,
              senderRole: "ADMIN",
              body: userResolvedBody,
              createdAt: userResolvedIso,
              internalOnly: false,
              linkedIssueId: issue.id,
            });

            associatedThread.updatedAt = userResolvedIso;
            associatedThread.lastMessageAt = userResolvedIso;
            associatedThread.lastMessagePreview = userResolvedBody.slice(0, 140);
            associatedThread.lastMessageBy = "ADMIN";
            associatedThread.unreadForUser = true;
            associatedThread.unreadUserCount = (associatedThread.unreadUserCount || 0) + 1;
            associatedThread.lastUserReminder24hAt = undefined;
          }

          for (const n of state.notifications) {
            if (
              n.issueId === issueId &&
              n.targetRole === "DANI_ONLY" &&
              !n.readByIds.includes(DANI_USER_ID)
            ) {
              n.readByIds.push(DANI_USER_ID);
            }
          }

          state.notifications.unshift({
            id: makeId("snotif"),
            type: "USER_TICKET_RESOLVED",
            title: `Support Ticket Resolved (${issue.id}): ${issue.title}`,
            message: `Your support ticket ${issue.id} ("${issue.title}") has been resolved.${
              statusNote ? ` Resolution note: ${statusNote}` : ""
            }`,
            createdAt: statusIso,
            targetRole: "SPECIFIC_USER",
            targetUserId: issue.submittedByUserId || associatedThread?.userId,
            targetEmail: (issue.submittedByUserEmail || associatedThread?.userEmail || "").trim().toLowerCase() || undefined,
            issueId: issue.id,
            chatId: issue.chatId || associatedThread?.id,
            readByIds: [],
          });
        } else {
          // If reopening from RESOLVED, clear resolved fields
          if (prevStatus === "RESOLVED") {
            issue.resolvedAt = undefined;
            issue.resolvedByName = undefined;
            issue.resolvedByEmail = undefined;
          }

          if (associatedThread) {
            const noteIso = nextMonotonicIso([associatedThread.updatedAt, associatedThread.lastMessageAt]);
            const statusLabel = nextStatus.replace(/_/g, " ");
            associatedThread.messages.push({
              id: makeId("sissupd"),
              chatId: associatedThread.id,
              senderId: DANI_USER_ID,
              senderName: updatedByName || DANI_NAME,
              senderEmail: DANI_EMAIL,
              senderRole: "INTERNAL_PING",
              body: `Updated Ticket ${issue.id} ("${issue.title}") status to ${statusLabel}${
                statusNote ? ` — "${statusNote}"` : ""
              }.`,
              createdAt: noteIso,
              internalOnly: true,
              linkedIssueId: issue.id,
            });
            associatedThread.updatedAt = noteIso;
          }
        }

        await writeState(state);
        return jsonResponse({ success: true, issue, ...state, serverTime: statusIso });
      }

      if (action === "RESOLVE_ISSUE") {
        const issueId = String(body.issueId || "").trim();
        const resolvedByName = String(body.resolvedByName || DANI_NAME).trim();
        const resolvedByEmail = String(body.resolvedByEmail || "").trim().toLowerCase();
        const resolutionNote = String(body.resolutionNote || "").trim();

        if (!resolvedByEmail || resolvedByEmail !== DANI_EMAIL) {
          return jsonResponse(
            { error: "Only Dani Abel can mark assigned System Issue Tickets as resolved." },
            403
          );
        }

        const issue = state.issues.find((i) => i.id === issueId);
        if (!issue) {
          return jsonResponse({ error: "System issue card not found." }, 404);
        }

        const resolveIso = nextMonotonicIso([issue.statusUpdatedAt, issue.createdAt]);
        issue.status = "RESOLVED";
        issue.statusUpdatedAt = resolveIso;
        issue.statusUpdatedByName = resolvedByName || DANI_NAME;
        issue.statusUpdatedByEmail = DANI_EMAIL;
        issue.resolvedAt = resolveIso;
        issue.resolvedByName = resolvedByName || DANI_NAME;
        issue.resolvedByEmail = DANI_EMAIL;
        issue.resolutionNote = resolutionNote || "Resolved by Dani Abel.";
        issue.viewedByAdminIds = Array.from(
          new Set([...(Array.isArray(issue.viewedByAdminIds) ? issue.viewedByAdminIds : []), DANI_USER_ID])
        );

        // Append internal team note AND user-visible ticket resolution notice on associated support chat
        const associatedThread = state.threads.find((t) => isIssueAssociatedWithThread(issue, t));
        if (associatedThread) {
          const remainingOpen = getUnresolvedIssuesForThread(associatedThread, state.issues);
          const noteIso = nextMonotonicIso([
            associatedThread.updatedAt,
            associatedThread.lastMessageAt,
            associatedThread.lastOpenedByUserAt,
          ]);
          const userResolvedIso = nextMonotonicIso([noteIso]);
          const suffix =
            remainingOpen.length === 0
              ? "All associated issue cards are now resolved — this support chat can now be marked resolved."
              : `${remainingOpen.length} associated issue card${remainingOpen.length === 1 ? "" : "s"} (${remainingOpen
                  .map((i) => i.id)
                  .join(", ")}) still awaiting Dani's resolution.`;
          const userResolvedBody = `Support Ticket ${issue.id} Resolved — "${issue.title}".${
            resolutionNote ? ` Resolution note: ${resolutionNote}` : " Your issue has been resolved by our technical team."
          }`;

          associatedThread.messages.push({
            id: makeId("sissres"),
            chatId: associatedThread.id,
            senderId: DANI_USER_ID,
            senderName: resolvedByName || DANI_NAME,
            senderEmail: DANI_EMAIL,
            senderRole: "INTERNAL_PING",
            body: `Marked System Issue Card ${issue.id} ("${issue.title}") as RESOLVED${
              resolutionNote ? ` — Note: "${resolutionNote}"` : ""
            }. ${suffix}`,
            createdAt: noteIso,
            internalOnly: true,
            linkedIssueId: issue.id,
          });

          associatedThread.messages.push({
            id: makeId("stktres"),
            chatId: associatedThread.id,
            senderId: DANI_USER_ID,
            senderName: "Customer Support",
            senderEmail: DANI_EMAIL,
            senderRole: "ADMIN",
            body: userResolvedBody,
            createdAt: userResolvedIso,
            internalOnly: false,
            linkedIssueId: issue.id,
          });

          associatedThread.updatedAt = userResolvedIso;
          associatedThread.lastMessageAt = userResolvedIso;
          associatedThread.lastMessagePreview = userResolvedBody.slice(0, 140);
          associatedThread.lastMessageBy = "ADMIN";
          associatedThread.unreadForUser = true;
          associatedThread.unreadUserCount = (associatedThread.unreadUserCount || 0) + 1;
          associatedThread.lastUserReminder24hAt = undefined;
        }

        // Mark Dani's notifications for this issue read so reminders stop cleanly
        for (const n of state.notifications) {
          if (
            n.issueId === issueId &&
            n.targetRole === "DANI_ONLY" &&
            !n.readByIds.includes(DANI_USER_ID)
          ) {
            n.readByIds.push(DANI_USER_ID);
          }
        }

        // Notify the associated user that their support ticket has been resolved
        state.notifications.unshift({
          id: makeId("snotif"),
          type: "USER_TICKET_RESOLVED",
          title: `Support Ticket Resolved (${issue.id}): ${issue.title}`,
          message: `Your support ticket ${issue.id} ("${issue.title}") has been resolved.${
            resolutionNote ? ` Resolution note: ${resolutionNote}` : ""
          }`,
          createdAt: resolveIso,
          targetRole: "SPECIFIC_USER",
          targetUserId: issue.submittedByUserId || associatedThread?.userId,
          targetEmail: (issue.submittedByUserEmail || associatedThread?.userEmail || "").trim().toLowerCase() || undefined,
          issueId: issue.id,
          chatId: issue.chatId || associatedThread?.id,
          readByIds: [],
        });

        await writeState(state);
        return jsonResponse({ success: true, issue, ...state, serverTime: resolveIso });
      }

      if (action === "MARK_ISSUES_VIEWED") {
        const actorId = String(body.actorId || "").trim();
        const actorEmail = String(body.actorEmail || body.userEmail || "").trim().toLowerCase();
        const issueIds: string[] = Array.isArray(body.issueIds) ? body.issueIds : [];
        let mutated = mergedFromClient;

        const readIdsToAdd = buildReceiptKeys(actorId, actorEmail);
        if (readIdsToAdd.length > 0) {
          const viewedIssueIds = new Set<string>();
          for (const iss of state.issues) {
            const shouldMark =
              issueIds.length === 0 ? iss.status !== "RESOLVED" : issueIds.includes(iss.id);
            if (!shouldMark) continue;
            viewedIssueIds.add(iss.id);
            if (!Array.isArray(iss.viewedByAdminIds)) iss.viewedByAdminIds = [];
            readIdsToAdd.forEach((rid) => {
              if (!iss.viewedByAdminIds!.includes(rid)) {
                iss.viewedByAdminIds!.push(rid);
                mutated = true;
              }
            });
            if (iss.lastRemindedAt !== nowIso) {
              iss.lastRemindedAt = nowIso;
              mutated = true;
            }
          }

          for (const n of state.notifications) {
            if (
              (n.type === "SYSTEM_ISSUE_CREATED" || n.type === "SYSTEM_ISSUE_DAILY_REMINDER") &&
              (issueIds.length === 0 || (n.issueId && viewedIssueIds.has(n.issueId)))
            ) {
              if (!Array.isArray(n.readByIds)) n.readByIds = [];
              if (!Array.isArray(n.alertedByIds)) n.alertedByIds = [];
              readIdsToAdd.forEach((rid) => {
                if (!n.readByIds.includes(rid)) {
                  n.readByIds.push(rid);
                  mutated = true;
                }
                if (!n.alertedByIds!.includes(rid)) {
                  n.alertedByIds!.push(rid);
                  mutated = true;
                }
              });
            }
          }
        }

        if (mutated) {
          await writeState(state);
        }
        return jsonResponse({ success: true, ...state, serverTime: nowIso });
      }

      if (action === "MARK_NOTIFICATIONS_ALERTED") {
        const actorId = String(body.actorId || "").trim();
        const actorEmail = String(body.actorEmail || body.userEmail || "").trim().toLowerCase();
        const ids: string[] = Array.isArray(body.notificationIds) ? body.notificationIds : [];
        let mutated = mergedFromClient;
        const receiptKeys = buildReceiptKeys(actorId, actorEmail);
        if (receiptKeys.length > 0 && ids.length > 0) {
          for (const n of state.notifications) {
            if (ids.includes(n.id)) {
              if (!Array.isArray(n.alertedByIds)) n.alertedByIds = [];
              receiptKeys.forEach((rid) => {
                if (!n.alertedByIds!.includes(rid)) {
                  n.alertedByIds!.push(rid);
                  mutated = true;
                }
              });
            }
          }
        }
        if (mutated) {
          await writeState(state);
        }
        if (body?.scope === "user") {
          const sanitized = sanitizeStateForUser(state, actorId, actorEmail || undefined);
          return jsonResponse({ success: true, ...sanitized, serverTime: nowIso });
        }
        return jsonResponse({ success: true, ...state, serverTime: nowIso });
      }

      if (action === "MARK_NOTIFICATIONS_READ") {
        const actorId = String(body.actorId || "").trim();
        const actorEmail = String(body.actorEmail || body.userEmail || "").trim().toLowerCase();
        const ids: string[] = Array.isArray(body.notificationIds) ? body.notificationIds : [];
        let mutated = mergedFromClient;
        const readIdsToAdd = buildReceiptKeys(actorId, actorEmail);
        if (readIdsToAdd.length > 0) {
          const acknowledgedIssueIds = new Set<string>();

          for (const n of state.notifications) {
            if (ids.length === 0 || ids.includes(n.id)) {
              if (!Array.isArray(n.readByIds)) n.readByIds = [];
              if (!Array.isArray(n.alertedByIds)) n.alertedByIds = [];
              readIdsToAdd.forEach((rid) => {
                if (!n.readByIds.includes(rid)) {
                  n.readByIds.push(rid);
                  mutated = true;
                }
                if (!n.alertedByIds!.includes(rid)) {
                  n.alertedByIds!.push(rid);
                  mutated = true;
                }
              });
              if (
                n.issueId &&
                (n.type === "SYSTEM_ISSUE_CREATED" || n.type === "SYSTEM_ISSUE_DAILY_REMINDER")
              ) {
                acknowledgedIssueIds.add(n.issueId);
              }
            }
          }

          // Mark ALL notifications belonging to any acknowledged ticket as read too,
          // record viewedByAdminIds, and bump issue.lastRemindedAt so no previous or duplicate reminders repeat.
          if (acknowledgedIssueIds.size > 0) {
            for (const n of state.notifications) {
              if (
                n.issueId &&
                acknowledgedIssueIds.has(n.issueId) &&
                (n.type === "SYSTEM_ISSUE_CREATED" || n.type === "SYSTEM_ISSUE_DAILY_REMINDER")
              ) {
                if (!Array.isArray(n.readByIds)) n.readByIds = [];
                if (!Array.isArray(n.alertedByIds)) n.alertedByIds = [];
                readIdsToAdd.forEach((rid) => {
                  if (!n.readByIds.includes(rid)) {
                    n.readByIds.push(rid);
                    mutated = true;
                  }
                  if (!n.alertedByIds!.includes(rid)) {
                    n.alertedByIds!.push(rid);
                    mutated = true;
                  }
                });
              }
            }
            for (const iss of state.issues) {
              if (acknowledgedIssueIds.has(iss.id)) {
                if (!Array.isArray(iss.viewedByAdminIds)) iss.viewedByAdminIds = [];
                readIdsToAdd.forEach((rid) => {
                  if (!iss.viewedByAdminIds!.includes(rid)) {
                    iss.viewedByAdminIds!.push(rid);
                  }
                });
                iss.lastRemindedAt = nowIso;
                mutated = true;
              }
            }
          }
        }
        if (mutated) {
          await writeState(state);
        }
        if (body?.scope === "user") {
          const sanitized = sanitizeStateForUser(state, actorId, actorEmail || undefined);
          return jsonResponse({ success: true, ...sanitized, serverTime: nowIso });
        }
        return jsonResponse({ success: true, ...state, serverTime: nowIso });
      }

      return jsonResponse({ error: `Unknown support chat action: ${action}` }, 400);
    } catch (err) {
      console.error("POST /api/support-chat error:", err);
      return jsonResponse({ error: "Failed to process support chat request." }, 500);
    }
  });
}
