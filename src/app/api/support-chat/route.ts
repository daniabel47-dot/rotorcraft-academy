import { NextResponse } from "next/server";
import { readUniversalStore, writeUniversalStore } from "@/lib/universalStore";
import {
  SupportChatState,
  SupportChatThread,
  SupportMessage,
  SupportNotificationItem,
  SystemIssueCard,
  SystemIssuePriority,
  UserRole,
} from "@/types";

export const dynamic = "force-dynamic";

const HOURS_24_MS = 24 * 60 * 60 * 1000;
const DANI_USER_ID = "usr_super_admin_dani";
const DANI_NAME = "Dani Abel";
const DANI_EMAIL = "daniabel47@gmail.com";
const STORE_KEY = "support_chat_state";
const FILE_NAME = "support_chat_state.json";

const EMPTY_STATE: SupportChatState = {
  threads: [],
  issues: [],
  notifications: [],
};

async function readState(): Promise<SupportChatState> {
  try {
    const parsed = await readUniversalStore<SupportChatState>(STORE_KEY, FILE_NAME, EMPTY_STATE);
    return {
      threads: Array.isArray(parsed?.threads) ? parsed.threads : [],
      issues: Array.isArray(parsed?.issues) ? parsed.issues : [],
      notifications: Array.isArray(parsed?.notifications) ? parsed.notifications : [],
    };
  } catch (err) {
    console.error("Failed to read support chat state:", err);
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

/**
 * Evaluates and generates:
 * 1) 24-hour unopened chat message reminders (for both Support Admins and Users).
 * 2) Daily system issue reminders strictly for Dani Abel until each issue is marked RESOLVED.
 */
function runReminderEngine(state: SupportChatState): boolean {
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  let mutated = false;

  // 1. 24-hour unopened chat reminders
  for (const thread of state.threads) {
    if (thread.status !== "OPEN") continue;
    const lastMsgMs = new Date(thread.lastMessageAt).getTime();
    if (isNaN(lastMsgMs)) continue;

    // Unopened by Support Admin >= 24h
    if (thread.unreadForAdmin && nowMs - lastMsgMs >= HOURS_24_MS) {
      const lastRemMs = thread.lastAdminReminder24hAt
        ? new Date(thread.lastAdminReminder24hAt).getTime()
        : 0;
      if (!lastRemMs || nowMs - lastRemMs >= HOURS_24_MS) {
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

    // Unopened reply by User >= 24h
    if (thread.unreadForUser && nowMs - lastMsgMs >= HOURS_24_MS) {
      const lastRemMs = thread.lastUserReminder24hAt
        ? new Date(thread.lastUserReminder24hAt).getTime()
        : 0;
      if (!lastRemMs || nowMs - lastRemMs >= HOURS_24_MS) {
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

  // 2. Daily System Issue Reminders strictly for Dani Abel until RESOLVED
  for (const issue of state.issues) {
    if (issue.status !== "OPEN") continue;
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

export async function GET() {
  try {
    const state = await readState();
    const mutated = runReminderEngine(state);
    if (mutated) {
      await writeState(state);
    }
    return NextResponse.json({
      ...state,
      serverTime: new Date().toISOString(),
    });
  } catch (err) {
    console.error("GET /api/support-chat error:", err);
    return NextResponse.json(
      { threads: [], issues: [], notifications: [], serverTime: new Date().toISOString() },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const action = String(body?.action || "");
    const state = await readState();
    const nowIso = new Date().toISOString();

    if (action === "SEND_USER_MESSAGE") {
      const userId = String(body.userId || "").trim();
      const userName = String(body.userName || "").trim();
      const userEmail = String(body.userEmail || "").trim().toLowerCase();
      const userRole = (body.userRole || "STUDENT") as UserRole;
      const flightSchool = body.flightSchool ? String(body.flightSchool).trim() : undefined;
      const text = String(body.body || "").trim();

      if (!userId || !userEmail || !text) {
        return NextResponse.json({ error: "Missing user details or message body." }, { status: 400 });
      }

      const chatId = `chat_${userId}`;
      let thread = state.threads.find((t) => t.id === chatId || t.userId === userId);
      const msg: SupportMessage = {
        id: makeId("smsg"),
        chatId,
        senderId: userId,
        senderName: userName || userEmail,
        senderEmail: userEmail,
        senderRole: "USER",
        body: text,
        createdAt: nowIso,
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
          status: "OPEN",
          createdAt: nowIso,
          updatedAt: nowIso,
          lastMessageAt: nowIso,
          lastMessagePreview: text.slice(0, 140),
          lastMessageBy: "USER",
          lastOpenedByUserAt: nowIso,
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
        thread.status = "OPEN";
        thread.updatedAt = nowIso;
        thread.lastMessageAt = nowIso;
        thread.lastMessagePreview = text.slice(0, 140);
        thread.lastMessageBy = "USER";
        thread.lastOpenedByUserAt = nowIso;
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
        createdAt: nowIso,
        targetRole: "CHAT_ADMINS",
        chatId: thread.id,
        readByIds: [],
      });

      runReminderEngine(state);
      await writeState(state);
      return NextResponse.json({ success: true, thread, ...state, serverTime: nowIso });
    }

    if (action === "SEND_ADMIN_REPLY") {
      const chatId = String(body.chatId || "").trim();
      const adminId = String(body.adminId || "").trim();
      const adminName = String(body.adminName || "").trim();
      const adminEmail = String(body.adminEmail || "").trim().toLowerCase();
      const text = String(body.body || "").trim();

      if (!chatId || !adminId || !text) {
        return NextResponse.json({ error: "Missing chat ID, admin details, or reply text." }, { status: 400 });
      }

      const thread = state.threads.find((t) => t.id === chatId);
      if (!thread) {
        return NextResponse.json({ error: "Support chat thread not found." }, { status: 404 });
      }

      const msg: SupportMessage = {
        id: makeId("smsg"),
        chatId,
        senderId: adminId,
        senderName: adminName || "Customer Support",
        senderEmail: adminEmail,
        senderRole: "ADMIN",
        body: text,
        createdAt: nowIso,
        internalOnly: false,
      };

      thread.messages.push(msg);
      thread.status = "OPEN";
      thread.updatedAt = nowIso;
      thread.lastMessageAt = nowIso;
      thread.lastMessagePreview = text.slice(0, 140);
      thread.lastMessageBy = "ADMIN";
      thread.lastOpenedByAdminAt = nowIso;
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
        createdAt: nowIso,
        targetRole: "SPECIFIC_USER",
        targetUserId: thread.userId,
        targetEmail: thread.userEmail,
        chatId: thread.id,
        readByIds: [],
      });

      await writeState(state);
      return NextResponse.json({ success: true, thread, ...state, serverTime: nowIso });
    }

    if (action === "MARK_OPENED_BY_USER") {
      const chatId = String(body.chatId || "").trim();
      const userId = String(body.userId || "").trim();
      const thread = state.threads.find((t) => t.id === chatId || t.userId === userId);
      if (thread) {
        thread.unreadForUser = false;
        thread.unreadUserCount = 0;
        thread.lastOpenedByUserAt = nowIso;
        thread.lastUserReminder24hAt = undefined;
        for (const n of state.notifications) {
          if (n.chatId === thread.id && n.targetRole === "SPECIFIC_USER" && userId && !n.readByIds.includes(userId)) {
            n.readByIds.push(userId);
          }
        }
        await writeState(state);
      }
      return NextResponse.json({ success: true, ...state, serverTime: nowIso });
    }

    if (action === "MARK_OPENED_BY_ADMIN") {
      const chatId = String(body.chatId || "").trim();
      const adminId = String(body.adminId || "").trim();
      const thread = state.threads.find((t) => t.id === chatId);
      if (thread) {
        thread.unreadForAdmin = false;
        thread.unreadAdminCount = 0;
        thread.lastOpenedByAdminAt = nowIso;
        thread.lastAdminReminder24hAt = undefined;
        for (const n of state.notifications) {
          if (
            n.chatId === thread.id &&
            (n.targetRole === "CHAT_ADMINS" || (n.targetRole === "SPECIFIC_ADMIN" && n.targetUserId === adminId)) &&
            adminId &&
            !n.readByIds.includes(adminId)
          ) {
            n.readByIds.push(adminId);
          }
        }
        await writeState(state);
      }
      return NextResponse.json({ success: true, ...state, serverTime: nowIso });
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
        return NextResponse.json({ error: "Missing chat or target Support Admin." }, { status: 400 });
      }

      const thread = state.threads.find((t) => t.id === chatId);
      if (!thread) {
        return NextResponse.json({ error: "Support chat thread not found." }, { status: 404 });
      }

      const pingBody = note
        ? `Pinged ${targetAdminName} to handle this chat: "${note}"`
        : `Pinged ${targetAdminName} to take over this support chat.`;

      const internalMsg: SupportMessage = {
        id: makeId("sping"),
        chatId,
        senderId: fromAdminId,
        senderName: fromAdminName || "Support Admin",
        senderEmail: fromAdminEmail,
        senderRole: "INTERNAL_PING",
        body: pingBody,
        createdAt: nowIso,
        internalOnly: true,
        pingTargetAdminId: targetAdminId,
        pingTargetAdminName: targetAdminName,
        pingTargetAdminEmail: targetAdminEmail,
      };

      thread.messages.push(internalMsg);
      thread.assignedAdminId = targetAdminId;
      thread.assignedAdminName = targetAdminName;
      thread.assignedAdminEmail = targetAdminEmail;
      thread.updatedAt = nowIso;

      state.notifications.unshift({
        id: makeId("snotif"),
        type: "ADMIN_PING",
        title: `${fromAdminName} pinged you on ${thread.userName}'s chat`,
        message: note || `Please take over and assist ${thread.userName} (${thread.userEmail}).`,
        createdAt: nowIso,
        targetRole: "SPECIFIC_ADMIN",
        targetUserId: targetAdminId,
        targetEmail: targetAdminEmail,
        chatId: thread.id,
        readByIds: [],
      });

      await writeState(state);
      return NextResponse.json({ success: true, thread, ...state, serverTime: nowIso });
    }

    if (action === "SET_CHAT_STATUS") {
      const chatId = String(body.chatId || "").trim();
      const status = body.status === "RESOLVED" ? "RESOLVED" : "OPEN";
      const thread = state.threads.find((t) => t.id === chatId);
      if (!thread) {
        return NextResponse.json({ error: "Chat thread not found." }, { status: 404 });
      }
      thread.status = status;
      thread.updatedAt = nowIso;
      if (status === "RESOLVED") {
        thread.unreadForAdmin = false;
        thread.unreadAdminCount = 0;
      }
      await writeState(state);
      return NextResponse.json({ success: true, thread, ...state, serverTime: nowIso });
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
      const chatId = body.chatId ? String(body.chatId).trim() : undefined;

      // Mandatory field enforcement
      if (!title || !description) {
        return NextResponse.json(
          { error: "Mandatory fields missing: Please specify what the system issue is (title and details)." },
          { status: 400 }
        );
      }
      if (!submittedByUserName || !submittedByUserEmail) {
        return NextResponse.json(
          { error: "Mandatory fields missing: Please specify the name and email of the user who submitted this issue." },
          { status: 400 }
        );
      }
      if (!createdByAdminId || !createdByAdminEmail) {
        return NextResponse.json(
          { error: "Only approved Support Chat Admins can create system issue cards." },
          { status: 403 }
        );
      }

      const issueId = nextIssueId(state.issues);
      const issue: SystemIssueCard = {
        id: issueId,
        title,
        description,
        priority,
        status: "OPEN",
        submittedByUserId,
        submittedByUserName,
        submittedByUserEmail,
        createdByAdminId,
        createdByAdminName: createdByAdminName || createdByAdminEmail,
        createdByAdminEmail,
        assignedToUserId: DANI_USER_ID,
        assignedToUserName: DANI_NAME,
        assignedToUserEmail: DANI_EMAIL,
        chatId,
        createdAt: nowIso,
        reminderCount: 0,
      };

      state.issues.unshift(issue);

      // If created from a live support chat, record an internal-only card note in the thread
      if (chatId) {
        const thread = state.threads.find((t) => t.id === chatId);
        if (thread) {
          thread.messages.push({
            id: makeId("siss"),
            chatId,
            senderId: createdByAdminId,
            senderName: createdByAdminName || "Support Admin",
            senderEmail: createdByAdminEmail,
            senderRole: "INTERNAL_PING",
            body: `Created System Issue Card ${issueId} for Dani Abel (${priority}): "${title}" — Reported by ${submittedByUserName} (${submittedByUserEmail}).`,
            createdAt: nowIso,
            internalOnly: true,
            linkedIssueId: issueId,
          });
          thread.updatedAt = nowIso;
        }
      }

      // Immediately notify Dani Abel ONLY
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
        chatId,
        readByIds: [],
      });

      await writeState(state);
      return NextResponse.json({ success: true, issue, ...state, serverTime: nowIso });
    }

    if (action === "RESOLVE_ISSUE") {
      const issueId = String(body.issueId || "").trim();
      const resolvedByName = String(body.resolvedByName || DANI_NAME).trim();
      const resolvedByEmail = String(body.resolvedByEmail || "").trim().toLowerCase();
      const resolutionNote = String(body.resolutionNote || "").trim();

      if (resolvedByEmail && resolvedByEmail !== DANI_EMAIL) {
        return NextResponse.json(
          { error: "Only Dani Abel can mark assigned System Issue Cards as resolved." },
          { status: 403 }
        );
      }

      const issue = state.issues.find((i) => i.id === issueId);
      if (!issue) {
        return NextResponse.json({ error: "System issue card not found." }, { status: 404 });
      }

      issue.status = "RESOLVED";
      issue.resolvedAt = nowIso;
      issue.resolvedByName = resolvedByName || DANI_NAME;
      issue.resolutionNote = resolutionNote || "Resolved by Dani Abel.";

      // Mark Dani's notifications for this issue read so reminders stop cleanly
      for (const n of state.notifications) {
        if (n.issueId === issueId && !n.readByIds.includes(DANI_USER_ID)) {
          n.readByIds.push(DANI_USER_ID);
        }
      }

      await writeState(state);
      return NextResponse.json({ success: true, issue, ...state, serverTime: nowIso });
    }

    if (action === "MARK_NOTIFICATIONS_READ") {
      const actorId = String(body.actorId || "").trim();
      const ids: string[] = Array.isArray(body.notificationIds) ? body.notificationIds : [];
      if (actorId) {
        for (const n of state.notifications) {
          if (ids.length === 0 || ids.includes(n.id)) {
            if (!n.readByIds.includes(actorId)) {
              n.readByIds.push(actorId);
            }
          }
        }
        await writeState(state);
      }
      return NextResponse.json({ success: true, ...state, serverTime: nowIso });
    }

    return NextResponse.json({ error: `Unknown support chat action: ${action}` }, { status: 400 });
  } catch (err) {
    console.error("POST /api/support-chat error:", err);
    return NextResponse.json({ error: "Failed to process support chat request." }, { status: 500 });
  }
}
