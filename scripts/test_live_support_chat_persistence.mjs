// Automated end-to-end verification of Live Support Chat persistence & Dani notification flow
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

const PORT = 3097;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const STATE_FILE = path.join(process.cwd(), ".data", "support_chat_state.json");

const backupExists = fs.existsSync(STATE_FILE);
const backupContent = backupExists ? fs.readFileSync(STATE_FILE, "utf-8") : null;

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

async function apiGet() {
  const res = await fetch(`${BASE_URL}/api/support-chat`, { cache: "no-store" });
  assert.equal(res.status, 200, "GET /api/support-chat should return 200");
  assert.match(res.headers.get("cache-control") || "", /no-store/i, "Response must have Cache-Control: no-store");
  return res.json();
}

async function apiPost(body) {
  const res = await fetch(`${BASE_URL}/api/support-chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const json = await res.json();
  return { status: res.status, data: json };
}

const nextBin = path.join(process.cwd(), "node_modules", ".bin", "next");
const server = spawn(nextBin, ["start", "-p", String(PORT)], {
  stdio: ["ignore", "pipe", "pipe"],
  detached: true,
  env: { ...process.env, NODE_ENV: "production" },
});

try {
  // Clean slate for test
  if (fs.existsSync(STATE_FILE)) fs.unlinkSync(STATE_FILE);

  await waitForServer();
  console.log("[PASS] Next.js server started on port", PORT);

  // 1. Student sends a live chat message
  const sendRes = await apiPost({
    action: "SEND_USER_MESSAGE",
    userId: "usr_student_test_01",
    userName: "Cadet Test Pilot",
    userEmail: "cadet.test@rotorcraft.test",
    userRole: "STUDENT",
    body: "Help! My timed mock exam froze on question 12.",
  });
  assert.equal(sendRes.status, 200);
  assert.equal(sendRes.data.threads.length, 1);
  assert.equal(sendRes.data.threads[0].unreadForAdmin, true);
  assert.equal(sendRes.data.notifications.length, 1);
  const threadSnapshot = sendRes.data.threads[0];
  const notifSnapshot = sendRes.data.notifications[0];
  console.log("[PASS] Step 1: Student message persisted and notification created for Dani");

  // 2. Dani polls and sees the notification + thread
  const poll1 = await apiGet();
  assert.equal(poll1.threads.length, 1);
  assert.equal(poll1.notifications.length, 1);
  assert.equal(poll1.notifications[0].readByIds.length, 0);
  console.log("[PASS] Step 2: Dani sees unread notification and thread");

  // 3. SIMULATE COLD SERVERLESS CONTAINER WIPE right before Dani opens the notification!
  if (fs.existsSync(STATE_FILE)) fs.unlinkSync(STATE_FILE);
  const coldRead = await apiGet();
  assert.equal(coldRead.threads.length, 0, "Simulated cold container starts empty");

  // Dani clicks the notification -> MARK_OPENED_BY_ADMIN carries cached thread & notification snapshots
  const openRes = await apiPost({
    action: "MARK_OPENED_BY_ADMIN",
    chatId: threadSnapshot.id,
    adminId: "usr_super_admin_dani",
    adminEmail: "daniabel47@gmail.com",
    threadSnapshot,
    notificationSnapshots: [notifSnapshot],
  });
  assert.equal(openRes.status, 200);
  assert.equal(openRes.data.threads.length, 1, "Thread MUST NOT disappear when opened on cold container");
  assert.equal(openRes.data.threads[0].messages.length, 1, "Message MUST remain intact");
  assert.equal(openRes.data.threads[0].messages[0].body, "Help! My timed mock exam froze on question 12.");
  assert.equal(openRes.data.threads[0].unreadForAdmin, false, "Thread marked opened by Dani");
  assert.equal(openRes.data.notifications[0].readByIds.includes("usr_super_admin_dani"), true, "Notification marked read for Dani");
  console.log("[PASS] Step 3: Cold container self-healed when Dani opened notification — message did NOT disappear!");

  // 4. Verify subsequent GET still has the healed thread and message
  const poll2 = await apiGet();
  assert.equal(poll2.threads.length, 1);
  assert.equal(poll2.threads[0].messages.length, 1);
  console.log("[PASS] Step 4: Subsequent GET preserves healed thread & message");

  // 5. Concurrent POST storm (Dani replies while student sends follow-up and notification marked read)
  const [replyRes, followUpRes, markReadRes] = await Promise.all([
    apiPost({
      action: "SEND_ADMIN_REPLY",
      chatId: threadSnapshot.id,
      adminId: "usr_super_admin_dani",
      adminName: "Dani Abel",
      adminEmail: "daniabel47@gmail.com",
      body: "Hi! Checking your mock exam session right now.",
    }),
    apiPost({
      action: "SEND_USER_MESSAGE",
      userId: "usr_student_test_01",
      userName: "Cadet Test Pilot",
      userEmail: "cadet.test@rotorcraft.test",
      userRole: "STUDENT",
      body: "Thanks Dani, I am on Safari iPad.",
    }),
    apiPost({
      action: "MARK_NOTIFICATIONS_READ",
      actorId: "usr_super_admin_dani",
      notificationIds: [notifSnapshot.id],
    }),
  ]);
  assert.equal(replyRes.status, 200);
  assert.equal(followUpRes.status, 200);
  assert.equal(markReadRes.status, 200);

  const poll3 = await apiGet();
  assert.equal(poll3.threads.length, 1);
  assert.equal(
    poll3.threads[0].messages.length,
    3,
    `All 3 messages must survive concurrent POSTs (got ${poll3.threads[0].messages.length})`
  );
  console.log("[PASS] Step 5: Concurrent POST serialization preserved all 3 messages with zero loss");

  // 6. Test SYNC_MERGE heals a wiped container from client state
  const fullState = poll3;
  if (fs.existsSync(STATE_FILE)) fs.unlinkSync(STATE_FILE);
  const healRes = await apiPost({
    action: "SYNC_MERGE",
    state: fullState,
  });
  assert.equal(healRes.status, 200);
  assert.equal(healRes.data.threads.length, 1);
  assert.equal(healRes.data.threads[0].messages.length, 3);
  console.log("[PASS] Step 6: SYNC_MERGE restored all 3 messages to a freshly wiped container");

  console.log("=== ALL LIVE SUPPORT CHAT PERSISTENCE TESTS PASSED! ===");
} finally {
  if (server.pid) {
    try {
      process.kill(-server.pid, "SIGTERM");
    } catch {}
  }
  if (backupExists && backupContent !== null) {
    fs.writeFileSync(STATE_FILE, backupContent, "utf-8");
  } else if (fs.existsSync(STATE_FILE)) {
    fs.unlinkSync(STATE_FILE);
  }
}
