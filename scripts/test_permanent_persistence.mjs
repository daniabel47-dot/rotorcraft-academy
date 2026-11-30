// End-to-end verification of permanent server persistence for:
// 1. Questions (zero localStorage persistence, permanent across all users)
// 2. Support chats (never disappear, cold-container healing, concurrent POST safety)
// 3. Users (never disappear, permanent forever access across all devices)
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createClient } from "redis";

const BASE_URL = process.env.TEST_BASE_URL || "http://127.0.0.1:3005";
const DATA_DIR = path.join(process.cwd(), ".data");
const QUESTIONS_FILE = path.join(DATA_DIR, "questions.json");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const CHAT_FILE = path.join(DATA_DIR, "support_chat_state.json");
const TEST_PROFILE_FILES = [
  path.join(DATA_DIR, "profiles", "usr_student_perm_01.json"),
  path.join(DATA_DIR, "profiles", "usr_ato_perm_02.json"),
];

function getEnvRedisUrl() {
  if (process.env.REDIS_URL) return process.env.REDIS_URL;
  const envFile = path.join(process.cwd(), ".env.local");
  if (fs.existsSync(envFile)) {
    const m = fs.readFileSync(envFile, "utf-8").match(/^REDIS_URL="?([^"\n]+)"?/m);
    if (m) return m[1];
  }
  return null;
}

const REDIS_KEYS = [
  "rotorcraft:v1:questions",
  "rotorcraft:v1:users",
  "rotorcraft:v1:support_chat_state",
  "rotorcraft:v1:profile:usr_student_perm_01",
  "rotorcraft:v1:profile:usr_ato_perm_02",
];

const backups = new Map();
for (const f of [QUESTIONS_FILE, USERS_FILE, CHAT_FILE]) {
  backups.set(f, fs.existsSync(f) ? fs.readFileSync(f, "utf-8") : null);
}

const redisUrl = getEnvRedisUrl();
let redisClient = null;
const redisBackups = new Map();
if (redisUrl) {
  redisClient = createClient({ url: redisUrl, socket: { connectTimeout: 5000 } });
  redisClient.on("error", () => {});
  await redisClient.connect();
  for (const k of REDIS_KEYS) {
    redisBackups.set(k, await redisClient.get(k));
  }
}

try {
  // 0. Verify src/lib/questionBank.ts NEVER writes questions to localStorage
  const qbSource = fs.readFileSync(path.join(process.cwd(), "src", "lib", "questionBank.ts"), "utf-8");
  assert.equal(
    qbSource.includes("localStorage.setItem"),
    false,
    "questionBank.ts must NEVER call localStorage.setItem"
  );
  console.log("[PASS] Step 0: questionBank.ts has zero localStorage.setItem calls (server-only persistence)");

  // 1. Questions persistence + concurrent saves + cross-user visibility
  const q1 = {
    question_id: "POF-PERM-001",
    subject_code: "POF_H",
    subject_name: "Principles of Flight — Helicopter",
    sub_topic_id: "VRS",
    sub_topic_name: "Vortex Ring State",
    difficulty_level: "MEDIUM",
    question_type: "BOTH",
    question_text: "What three conditions are required for a helicopter to enter Vortex Ring State?",
    options: [
      { option_id: "A", text: "Low airspeed, high rate of descent, power applied", is_correct: true, explanation: "Correct." },
      { option_id: "B", text: "High airspeed, low descent, autorotation", is_correct: false, explanation: "Incorrect." },
      { option_id: "C", text: "Hover IGE with zero wind", is_correct: false, explanation: "Incorrect." },
      { option_id: "D", text: "Cruise flight above Vne", is_correct: false, explanation: "Incorrect." },
    ],
    syllabus_reference: "SACAA PPL(H) POF",
    status: "APPROVED",
    is_active: true,
  };
  const q2 = {
    ...q1,
    question_id: "MET-PERM-002",
    subject_code: "MET_H",
    subject_name: "Meteorology",
    question_text: "Which cloud type is most strongly associated with severe icing and turbulence?",
  };

  const [resQ1, resQ2] = await Promise.all([
    fetch(`${BASE_URL}/api/questions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(q1),
    }),
    fetch(`${BASE_URL}/api/questions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "upsert_batch", questions: [q2] }),
    }),
  ]);
  assert.equal(resQ1.status, 200);
  assert.equal(resQ2.status, 200);

  const getQRes = await fetch(`${BASE_URL}/api/questions`, { cache: "no-store" });
  assert.equal(getQRes.status, 200);
  assert.match(getQRes.headers.get("cache-control") || "", /no-store/i);
  const allQuestions = await getQRes.json();
  assert.ok(allQuestions.some((q) => q.question_id === "POF-PERM-001"), "q1 must persist permanently on server");
  assert.ok(allQuestions.some((q) => q.question_id === "MET-PERM-002"), "q2 must persist permanently on server");
  console.log("[PASS] Step 1: Questions persisted permanently on server across concurrent writes with no-store headers");

  // 2. Users persistence + forever access + concurrent creation safety
  const u1 = {
    id: "usr_student_perm_01",
    name: "Permanent Student",
    email: "perm.student@rotorcraft.test",
    role: "STUDENT",
    status: "ACTIVE",
    password: "TestPassword123",
    initialPassword: "TestPassword123",
  };
  const u2 = {
    id: "usr_ato_perm_02",
    name: "Permanent ATO",
    email: "perm.ato@rotorcraft.test",
    role: "ATO_MANAGER",
    status: "ACTIVE",
    password: "TestPassword123",
    initialPassword: "TestPassword123",
  };

  const [resU1, resU2, resP1] = await Promise.all([
    fetch(`${BASE_URL}/api/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(u1),
    }),
    fetch(`${BASE_URL}/api/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(u2),
    }),
    fetch(`${BASE_URL}/api/profile`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(u1),
    }),
  ]);
  assert.equal(resU1.status, 200);
  assert.equal(resU2.status, 200);
  assert.equal(resP1.status, 200);

  const getURes = await fetch(`${BASE_URL}/api/users`, { cache: "no-store" });
  assert.equal(getURes.status, 200);
  assert.match(getURes.headers.get("cache-control") || "", /no-store/i);
  const allUsers = await getURes.json();
  const savedU1 = allUsers.find((u) => u.id === "usr_student_perm_01");
  const savedU2 = allUsers.find((u) => u.id === "usr_ato_perm_02");
  assert.ok(savedU1, "Student user must persist permanently");
  assert.ok(savedU2, "ATO user must persist permanently");
  assert.equal(savedU1.access_until_revoked, true, "Student must have forever access by default");
  assert.equal(savedU1.access_expires_at, "2099-12-31T23:59:59Z");
  assert.equal(savedU2.access_until_revoked, true, "ATO must have forever access by default");
  assert.equal(savedU2.access_expires_at, "2099-12-31T23:59:59Z");
  console.log("[PASS] Step 2: Users persisted permanently with forever access across concurrent writes");

  // 3. Support chat persistence + Dani open healing
  const sendChatRes = await fetch(`${BASE_URL}/api/support-chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "SEND_USER_MESSAGE",
      userId: u1.id,
      userName: u1.name,
      userEmail: u1.email,
      userRole: "STUDENT",
      body: "Checking permanent live chat persistence!",
    }),
  });
  assert.equal(sendChatRes.status, 200);
  const chatCreated = await sendChatRes.json();
  const threadSnap = chatCreated.threads.find((t) => t.userId === u1.id);
  const notifSnap = chatCreated.notifications.find((n) => n.chatId === threadSnap.id);
  assert.ok(threadSnap && notifSnap);

  // Wipe chat store to simulate cold container, then open as Dani with snapshot
  if (fs.existsSync(CHAT_FILE)) fs.unlinkSync(CHAT_FILE);
  if (redisClient) await redisClient.del("rotorcraft:v1:support_chat_state");
  const openRes = await fetch(`${BASE_URL}/api/support-chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "MARK_OPENED_BY_ADMIN",
      chatId: threadSnap.id,
      adminId: "usr_super_admin_dani",
      adminEmail: "daniabel47@gmail.com",
      threadSnapshot: threadSnap,
      notificationSnapshots: [notifSnap],
    }),
  });
  assert.equal(openRes.status, 200);
  const openedState = await openRes.json();
  const healedThread = openedState.threads.find((t) => t.id === threadSnap.id);
  assert.ok(healedThread, "Support chat must survive opening on a cold container");
  assert.equal(healedThread.messages.length, 1);
  assert.equal(healedThread.unreadForAdmin, false);
  if (redisClient) {
    const rawChat = await redisClient.get("rotorcraft:v1:support_chat_state");
    assert.ok(rawChat && rawChat.includes("Checking permanent live chat persistence!"), "Healed chat must be persisted in Redis Cloud");
  }
  console.log("[PASS] Step 3: Support chat persisted in Redis Cloud and self-healed cleanly when Dani opened it");

  console.log("=== ALL PERMANENT PERSISTENCE TESTS PASSED! ===");
} finally {
  for (const [f, content] of backups.entries()) {
    if (content !== null) {
      fs.writeFileSync(f, content, "utf-8");
    } else if (fs.existsSync(f)) {
      fs.unlinkSync(f);
    }
  }
  for (const pf of TEST_PROFILE_FILES) {
    if (fs.existsSync(pf)) fs.unlinkSync(pf);
  }
  if (redisClient) {
    for (const [k, val] of redisBackups.entries()) {
      if (val !== null) {
        await redisClient.set(k, val);
      } else {
        await redisClient.del(k);
      }
    }
    await redisClient.disconnect();
  }
}
