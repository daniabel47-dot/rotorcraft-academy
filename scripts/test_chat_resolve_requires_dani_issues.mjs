// End-to-end verification that a user support chat CANNOT be marked RESOLVED
// until ALL associated System Issue Cards have been marked RESOLVED by Dani Abel.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

const PORT = 3099;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const STATE_FILE = path.join(process.cwd(), ".data", "support_chat_state.json");
const USERS_FILE = path.join(process.cwd(), ".data", "users.json");

const backupExists = fs.existsSync(STATE_FILE);
const backupContent = backupExists ? fs.readFileSync(STATE_FILE, "utf-8") : null;
const usersBackupExists = fs.existsSync(USERS_FILE);
const usersBackupContent = usersBackupExists ? fs.readFileSync(USERS_FILE, "utf-8") : null;

async function waitForServer(timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${BASE_URL}/api/support-chat`, { cache: "no-store" });
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("Timed out waiting for Next.js server to start");
}

async function apiPost(body, endpoint = "/api/support-chat") {
  const res = await fetch(`${BASE_URL}${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const data = await res.json();
  return { status: res.status, data };
}

async function apiGet(endpoint) {
  const res = await fetch(`${BASE_URL}${endpoint}`, { cache: "no-store" });
  const data = await res.json();
  return { status: res.status, data };
}

const nextBin = path.join(process.cwd(), "node_modules", ".bin", "next");
const server = spawn(nextBin, ["start", "-p", String(PORT)], {
  stdio: ["ignore", "pipe", "pipe"],
  detached: true,
  env: { ...process.env, NODE_ENV: "production" },
});

try {
  if (fs.existsSync(STATE_FILE)) fs.unlinkSync(STATE_FILE);
  if (fs.existsSync(USERS_FILE)) fs.unlinkSync(USERS_FILE);

  await waitForServer();
  console.log("[PASS] Next.js server started on port", PORT);

  // Register Support Admin Two in permanent directory (required by verifySupportTeamAdmin)
  const adminCreateRes = await apiPost(
    {
      user: {
        id: "usr_admin_support_02",
        name: "Support Admin Two",
        email: "support2@rotorcraft.co.za",
        role: "ADMIN",
        status: "ACTIVE",
        canAddUsers: true,
        canAccessLiveChat: true,
        access_expires_at: "2099-12-31T23:59:59Z",
        access_until_revoked: true,
        active_pass_type: "ADMIN",
      },
      actorId: "usr_super_admin_dani",
      actorRole: "ADMIN",
    },
    "/api/users"
  );
  assert.equal(adminCreateRes.status, 200, "Support Admin Two should register cleanly");

  // 1. Student opens a support chat
  const msgRes = await apiPost({
    action: "SEND_USER_MESSAGE",
    userId: "usr_student_issue_gate_01",
    userName: "Pilot Gate Tester",
    userEmail: "gate.tester@rotorcraft.test",
    userRole: "STUDENT",
    body: "My Air Law mock exam crashed on submission.",
  });
  assert.equal(msgRes.status, 200);
  const chatId = msgRes.data.thread.id;
  console.log("[PASS] Step 1: Student support chat created:", chatId);

  // 2. With 0 associated issues, chat CAN be resolved
  const resolveClean = await apiPost({
    action: "SET_CHAT_STATUS",
    chatId,
    status: "RESOLVED",
  });
  assert.equal(resolveClean.status, 200);
  assert.equal(resolveClean.data.thread.status, "RESOLVED");
  console.log("[PASS] Step 2: Chat with no associated issues resolves cleanly");

  // 3. Support Admin creates Issue Card #1 linked to this chat -> auto-reopens chat to OPEN
  const issue1Res = await apiPost({
    action: "CREATE_ISSUE",
    title: "Air Law exam submission crash",
    description: "500 error on final submit",
    priority: "CRITICAL",
    submittedByUserId: "usr_student_issue_gate_01",
    submittedByUserName: "Pilot Gate Tester",
    submittedByUserEmail: "gate.tester@rotorcraft.test",
    createdByAdminId: "usr_admin_support_02",
    createdByAdminName: "Support Admin Two",
    createdByAdminEmail: "support2@rotorcraft.co.za",
    chatId,
  });
  assert.equal(issue1Res.status, 200);
  const issue1 = issue1Res.data.issue;
  const threadAfterIssue1 = issue1Res.data.threads.find((t) => t.id === chatId);
  assert.equal(threadAfterIssue1.status, "OPEN", "Creating an issue card on a resolved chat must reopen it to OPEN");
  assert.equal(threadAfterIssue1.unreadForUser, true, "User must have unread ticket creation update");
  const userTicketCreatedNotif = issue1Res.data.notifications.find(
    (n) =>
      n.type === "USER_TICKET_CREATED" &&
      n.issueId === issue1.id &&
      n.targetRole === "SPECIFIC_USER" &&
      n.targetEmail === "gate.tester@rotorcraft.test"
  );
  assert.ok(userTicketCreatedNotif, "Associated user MUST receive USER_TICKET_CREATED notification");
  const visibleCreatedMsg = threadAfterIssue1.messages.find(
    (m) => !m.internalOnly && m.senderRole === "ADMIN" && m.linkedIssueId === issue1.id
  );
  assert.ok(visibleCreatedMsg, "Associated user's chat MUST contain a visible ticket creation message");
  console.log("[PASS] Step 3: Issue Card #1 created, chat reopened, and associated user notified:", issue1.id);

  // 4. Attempting to resolve chat while Issue Card #1 is OPEN must FAIL with HTTP 409
  const blocked1 = await apiPost({
    action: "SET_CHAT_STATUS",
    chatId,
    status: "RESOLVED",
  });
  assert.equal(blocked1.status, 409, "Resolving chat with open issue must return 409 Conflict");
  assert.deepEqual(blocked1.data.blockingIssueIds, [issue1.id]);
  assert.match(blocked1.data.error, /Dani Abel/i);
  console.log("[PASS] Step 4: Chat resolution strictly blocked (HTTP 409) while Issue #1 is open");

  // 5. Create Issue Card #2 associated by user email (no explicit chatId passed)
  const issue2Res = await apiPost({
    action: "CREATE_ISSUE",
    title: "Score history missing attempt",
    description: "Attempt does not appear in analytics",
    priority: "HIGH",
    submittedByUserName: "Pilot Gate Tester",
    submittedByUserEmail: "gate.tester@rotorcraft.test",
    createdByAdminId: "usr_admin_support_02",
    createdByAdminName: "Support Admin Two",
    createdByAdminEmail: "support2@rotorcraft.co.za",
  });
  assert.equal(issue2Res.status, 200);
  const issue2 = issue2Res.data.issue;
  assert.equal(issue2.chatId, chatId, "Issue #2 should auto-link to user's chat thread by email");
  console.log("[PASS] Step 5: Issue Card #2 auto-linked by email:", issue2.id);

  // 6. Non-Dani admin & empty email MUST be blocked from resolving issue cards (HTTP 403)
  const nonDaniResolve = await apiPost({
    action: "RESOLVE_ISSUE",
    issueId: issue1.id,
    resolvedByName: "Support Admin Two",
    resolvedByEmail: "support2@rotorcraft.co.za",
    resolutionNote: "Trying to resolve",
  });
  assert.equal(nonDaniResolve.status, 403, "Non-Dani admin must not resolve issue cards");

  const emptyEmailResolve = await apiPost({
    action: "RESOLVE_ISSUE",
    issueId: issue1.id,
    resolvedByName: "Someone",
    resolvedByEmail: "",
  });
  assert.equal(emptyEmailResolve.status, 403, "Missing resolver email must be rejected with 403");
  console.log("[PASS] Step 6: Non-Dani and empty-email issue resolutions strictly rejected (HTTP 403)");

  // 7. Dani resolves Issue #1, but Issue #2 is STILL OPEN -> chat STILL cannot be resolved
  const daniResolve1 = await apiPost({
    action: "RESOLVE_ISSUE",
    issueId: issue1.id,
    resolvedByName: "Dani Abel",
    resolvedByEmail: "daniabel47@gmail.com",
    resolutionNote: "Fixed submission handler",
  });
  assert.equal(daniResolve1.status, 200);
  assert.equal(daniResolve1.data.issue.status, "RESOLVED");
  assert.equal(daniResolve1.data.issue.resolvedByEmail, "daniabel47@gmail.com");

  const userTicketResolvedNotif = daniResolve1.data.notifications.find(
    (n) =>
      n.type === "USER_TICKET_RESOLVED" &&
      n.issueId === issue1.id &&
      n.targetRole === "SPECIFIC_USER" &&
      n.targetEmail === "gate.tester@rotorcraft.test"
  );
  assert.ok(userTicketResolvedNotif, "Associated user MUST receive USER_TICKET_RESOLVED notification");
  assert.equal(userTicketResolvedNotif.readByIds.length, 0, "User ticket resolved notification must start unread for the user");
  assert.match(userTicketResolvedNotif.message, /Fixed submission handler/);

  const threadAfterResolve1 = daniResolve1.data.threads.find((t) => t.id === chatId);
  const visibleResolvedMsg = threadAfterResolve1.messages.find(
    (m) => !m.internalOnly && m.senderRole === "ADMIN" && m.linkedIssueId === issue1.id && /Resolved/i.test(m.body)
  );
  assert.ok(visibleResolvedMsg, "Associated user's chat MUST contain a visible ticket resolution message");

  const blocked2 = await apiPost({
    action: "SET_CHAT_STATUS",
    chatId,
    status: "RESOLVED",
  });
  assert.equal(blocked2.status, 409, "Chat must remain blocked while Issue #2 is still open");
  assert.deepEqual(blocked2.data.blockingIssueIds, [issue2.id]);
  console.log("[PASS] Step 7: User notified of Issue #1 resolution; chat remains blocked while #2 is still open");

  // 8. Cold container test: wipe file and pass threadSnapshot + issueSnapshots with open issue #2 -> still HTTP 409
  const threadSnap = daniResolve1.data.threads.find((t) => t.id === chatId);
  if (fs.existsSync(STATE_FILE)) fs.unlinkSync(STATE_FILE);
  const coldBlocked = await apiPost({
    action: "SET_CHAT_STATUS",
    chatId,
    status: "RESOLVED",
    threadSnapshot: threadSnap,
    issueSnapshots: [daniResolve1.data.issue, issue2],
  });
  assert.equal(coldBlocked.status, 409, "Cold container must heal issueSnapshots and still block resolution");
  assert.deepEqual(coldBlocked.data.blockingIssueIds, [issue2.id]);
  console.log("[PASS] Step 8: Cold container snapshot healing still enforces resolution lock");

  // 9. Dani resolves Issue #2 -> ALL associated issue cards are now resolved -> chat CAN be resolved!
  const daniResolve2 = await apiPost({
    action: "RESOLVE_ISSUE",
    issueId: issue2.id,
    resolvedByName: "Dani Abel",
    resolvedByEmail: "daniabel47@gmail.com",
    resolutionNote: "Backfilled missing analytics record",
    threadSnapshot: threadSnap,
    issueSnapshots: [daniResolve1.data.issue, issue2],
  });
  assert.equal(daniResolve2.status, 200);
  assert.equal(daniResolve2.data.issue.status, "RESOLVED");

  const resolveAllowed = await apiPost({
    action: "SET_CHAT_STATUS",
    chatId,
    status: "RESOLVED",
  });
  assert.equal(resolveAllowed.status, 200, "Chat must now be resolvable once ALL associated issues are resolved by Dani");
  assert.equal(resolveAllowed.data.thread.status, "RESOLVED");
  console.log("[PASS] Step 9: Chat successfully marked RESOLVED once all associated issue cards were resolved by Dani!");

  // 10. Verify user-scoped API returns ticket notifications & visible messages WITHOUT leaking admin names
  const userScoped = await apiGet(
    `/api/support-chat?scope=user&userId=${encodeURIComponent("usr_student_issue_gate_01")}&userEmail=${encodeURIComponent("gate.tester@rotorcraft.test")}`
  );
  assert.equal(userScoped.status, 200);
  assert.equal(userScoped.data.issues.length, 0, "Internal Dani issue cards must stay hidden from user payload");
  assert.ok(
    userScoped.data.notifications.some((n) => n.type === "USER_TICKET_RESOLVED" && n.issueId === issue2.id),
    "User-scoped payload must include USER_TICKET_RESOLVED notification"
  );
  const rawUserJson = JSON.stringify(userScoped.data);
  assert.ok(
    !rawUserJson.includes("Dani Abel") && !rawUserJson.includes("Support Admin Two"),
    "User-scoped ticket notifications & messages must NEVER leak support team member names"
  );
  console.log("[PASS] Step 10: User-scoped payload includes ticket notifications while redacting all admin names!");

  console.log("\n=== ALL SUPPORT CHAT ISSUE-GATE TESTS PASSED! ===");
} finally {
  try {
    process.kill(-server.pid);
  } catch {
    try {
      server.kill("SIGKILL");
    } catch {}
  }
  if (backupExists && backupContent !== null) {
    fs.writeFileSync(STATE_FILE, backupContent, "utf-8");
  } else if (fs.existsSync(STATE_FILE)) {
    fs.unlinkSync(STATE_FILE);
  }
  if (usersBackupExists && usersBackupContent !== null) {
    fs.writeFileSync(USERS_FILE, usersBackupContent, "utf-8");
  } else if (fs.existsSync(USERS_FILE)) {
    fs.unlinkSync(USERS_FILE);
  }
}
