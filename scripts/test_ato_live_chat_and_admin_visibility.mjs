// End-to-end verification of:
// 1) Super Admin visibility of ALL users added by ATOs & other users with permission (even under concurrent CSV bursts)
// 2) ATO-added users automatically do NOT have Live Chat Support access (UI + API 403)
// 3) ATOs CANNOT grant or remove Live Chat Support permissions; only Super Admins can
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

const PORT = 3098;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const DATA_DIR = path.join(process.cwd(), ".data");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const CHAT_FILE = path.join(DATA_DIR, "support_chat_state.json");

const usersBackup = fs.existsSync(USERS_FILE) ? fs.readFileSync(USERS_FILE, "utf-8") : null;
const chatBackup = fs.existsSync(CHAT_FILE) ? fs.readFileSync(CHAT_FILE, "utf-8") : null;

async function waitForServer(timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${BASE_URL}/api/users`, { cache: "no-store" });
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("Timed out waiting for Next.js server to start");
}

async function postJson(url, body) {
  const res = await fetch(`${BASE_URL}${url}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const data = await res.json();
  return { status: res.status, data };
}

async function getJson(url) {
  const res = await fetch(`${BASE_URL}${url}`, { cache: "no-store" });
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
  if (fs.existsSync(USERS_FILE)) fs.unlinkSync(USERS_FILE);
  if (fs.existsSync(CHAT_FILE)) fs.unlinkSync(CHAT_FILE);

  await waitForServer();
  console.log("[PASS] Next.js server started on port", PORT);

  // 1. Super Admin creates an ATO manager with canAddUsers: true
  const atoUser = {
    id: "usr_ato_test_01",
    name: "Chief CFI Test",
    email: "cfi.test@flightacademy.co.za",
    role: "ATO_MANAGER",
    status: "ACTIVE",
    canAddUsers: true,
    isSuperAto: true,
    flightSchool: "Pretoria Helicopter Training Academy [ATO 0184]",
    access_expires_at: "2099-12-31T23:59:59Z",
    access_until_revoked: true,
    active_pass_type: "ATO_BUNDLE",
    createdBy: "usr_super_admin_dani",
    createdByName: "Dani Abel",
    createdByRole: "ADMIN",
  };
  const createAtoRes = await postJson("/api/users", {
    user: atoUser,
    actorId: "usr_super_admin_dani",
    actorRole: "ADMIN",
  });
  assert.equal(createAtoRes.status, 200);
  console.log("[PASS] Step 1: Super Admin created ATO Manager");

  // 2. ATO adds a student AND attempts to sneak canUseLiveSupportChat: true & canAccessLiveChat: true
  const atoStudent = {
    id: "usr_student_ato_01",
    name: "ATO Cadet One",
    email: "cadet.one@flightacademy.co.za",
    role: "STUDENT",
    status: "ACTIVE",
    canAddUsers: false,
    canAccessLiveChat: true, // malicious/accidental attempt
    canUseLiveSupportChat: true, // malicious/accidental attempt
    flightSchool: "Pretoria Helicopter Training Academy [ATO 0184]",
    access_expires_at: "2099-12-31T23:59:59Z",
    access_until_revoked: true,
    active_pass_type: "ATO_BUNDLE",
    createdBy: atoUser.id,
    createdByName: atoUser.name,
    createdByRole: "ATO_MANAGER",
  };
  const createStudentRes = await postJson("/api/users", {
    user: atoStudent,
    actorId: atoUser.id,
    actorRole: "ATO_MANAGER",
  });
  assert.equal(createStudentRes.status, 200);
  assert.equal(createStudentRes.data.user.canAccessLiveChat, false, "ATO-added user must NOT have admin chat console access");
  assert.equal(createStudentRes.data.user.canUseLiveSupportChat, false, "ATO-added user must automatically NOT have live chat support access");
  console.log("[PASS] Step 2: ATO-added student automatically has live chat support DISABLED");

  // 3. Concurrent CSV burst: ATO adds 4 more students + 1 ATO staff in parallel
  const burstUsers = [1, 2, 3, 4].map((n) => ({
    id: `usr_student_csv_${n}`,
    name: `CSV Student ${n}`,
    email: `csv.student.${n}@flightacademy.co.za`,
    role: "STUDENT",
    status: "ACTIVE",
    flightSchool: "Pretoria Helicopter Training Academy [ATO 0184]",
    access_expires_at: "2099-12-31T23:59:59Z",
    access_until_revoked: true,
    active_pass_type: "ATO_BUNDLE",
    createdBy: atoUser.id,
    createdByName: atoUser.name,
    createdByRole: "ATO_MANAGER",
  }));
  burstUsers.push({
    id: "usr_ato_staff_02",
    name: "Instructor Two",
    email: "instructor.two@flightacademy.co.za",
    role: "ATO_MANAGER",
    status: "ACTIVE",
    canAddUsers: true,
    flightSchool: "Pretoria Helicopter Training Academy [ATO 0184]",
    access_expires_at: "2099-12-31T23:59:59Z",
    access_until_revoked: true,
    active_pass_type: "ATO_BUNDLE",
    createdBy: atoUser.id,
    createdByName: atoUser.name,
    createdByRole: "ATO_MANAGER",
  });

  await Promise.all(
    burstUsers.map((u) =>
      postJson("/api/users", { user: u, actorId: atoUser.id, actorRole: "ATO_MANAGER" })
    )
  );

  // Super Admin fetches universal directory -> MUST see ALL users (Super Admin + ATO + ATO student + 4 CSV students + ATO staff = 8)
  const dirRes = await getJson("/api/users");
  assert.equal(dirRes.status, 200);
  const emails = new Set(dirRes.data.map((u) => u.email.toLowerCase()));
  assert.ok(emails.has("daniabel47@gmail.com"), "Super Admin present");
  assert.ok(emails.has(atoUser.email), "ATO present");
  assert.ok(emails.has(atoStudent.email), "ATO student present");
  for (const bu of burstUsers) {
    assert.ok(emails.has(bu.email), `Super Admin must see ATO-added user ${bu.email}`);
    const saved = dirRes.data.find((u) => u.id === bu.id);
    assert.equal(saved.canUseLiveSupportChat, false, `ATO-added user ${bu.email} must have live chat disabled`);
    assert.equal(saved.canAccessLiveChat, false, `ATO-added user ${bu.email} must not have admin chat console`);
  }
  console.log("[PASS] Step 3: Super Admin sees ALL users added by ATOs and authorized staff (zero race drops)");

  // 4. ATO-added student tries to send a Live Chat Support message -> MUST be rejected (403)
  const blockedChatRes = await postJson("/api/support-chat", {
    action: "SEND_USER_MESSAGE",
    userId: atoStudent.id,
    userName: atoStudent.name,
    userEmail: atoStudent.email,
    userRole: "STUDENT",
    body: "Hello support, can I chat?",
  });
  assert.equal(blockedChatRes.status, 403, "ATO-added user without live chat permission must be rejected with 403");
  console.log("[PASS] Step 4: Live Support Chat API strictly rejects ATO-added user (HTTP 403)");

  // 5. ATO tries to GRANT live chat support permission to their student -> MUST be ignored/blocked
  const atoGrantAttempt = await postJson("/api/users", {
    user: { ...atoStudent, canUseLiveSupportChat: true, canAccessLiveChat: true },
    actorId: atoUser.id,
    actorRole: "ATO_MANAGER",
  });
  assert.equal(atoGrantAttempt.status, 200);
  assert.equal(atoGrantAttempt.data.user.canUseLiveSupportChat, false, "ATO MUST NOT be able to grant live chat support");
  assert.equal(atoGrantAttempt.data.user.canAccessLiveChat, false, "ATO MUST NOT be able to grant admin chat console");
  console.log("[PASS] Step 5: ATO cannot grant live chat support permissions");

  // 6. Super Admin GRANTS live chat support permission to that student -> MUST succeed
  const adminGrantRes = await postJson("/api/users", {
    user: { ...atoStudent, canUseLiveSupportChat: true },
    actorId: "usr_super_admin_dani",
    actorRole: "ADMIN",
  });
  assert.equal(adminGrantRes.status, 200);
  assert.equal(adminGrantRes.data.user.canUseLiveSupportChat, true, "Super Admin must be able to grant live chat support");

  // 7. ATO tries to REMOVE the Super Admin-granted live chat permission -> MUST be blocked/preserved
  const atoRemoveAttempt = await postJson("/api/users", {
    user: { ...atoStudent, canUseLiveSupportChat: false },
    actorId: atoUser.id,
    actorRole: "ATO_MANAGER",
  });
  assert.equal(atoRemoveAttempt.status, 200);
  assert.equal(atoRemoveAttempt.data.user.canUseLiveSupportChat, true, "ATO MUST NOT be able to remove live chat support permission");
  console.log("[PASS] Step 6 & 7: Super Admin granted live chat; ATO cannot remove it");

  // 8. Now that Super Admin granted live chat, student CAN message support (HTTP 200)
  const allowedChatRes = await postJson("/api/support-chat", {
    action: "SEND_USER_MESSAGE",
    userId: atoStudent.id,
    userName: atoStudent.name,
    userEmail: atoStudent.email,
    userRole: "STUDENT",
    body: "Thanks Super Admin for enabling live chat!",
  });
  assert.equal(allowedChatRes.status, 200, "Student with Super Admin-granted live chat must be able to message support");

  // 9. Super Admin revokes live chat -> student is blocked again (HTTP 403)
  const adminRevokeRes = await postJson("/api/users", {
    user: { ...atoStudent, canUseLiveSupportChat: false },
    actorId: "usr_super_admin_dani",
    actorRole: "ADMIN",
  });
  assert.equal(adminRevokeRes.status, 200);
  assert.equal(adminRevokeRes.data.user.canUseLiveSupportChat, false);

  const reblockedChatRes = await postJson("/api/support-chat", {
    action: "SEND_USER_MESSAGE",
    userId: atoStudent.id,
    userName: atoStudent.name,
    userEmail: atoStudent.email,
    userRole: "STUDENT",
    body: "Trying again after revoke",
  });
  assert.equal(reblockedChatRes.status, 403, "Student must be blocked again after Super Admin removes permission");
  console.log("[PASS] Step 8 & 9: Super Admin grant/revoke live chat end-to-end verified!");

  console.log("=== ALL ATO LIVE CHAT & SUPER ADMIN VISIBILITY TESTS PASSED! ===");
} finally {
  if (server.pid) {
    try {
      process.kill(-server.pid, "SIGTERM");
    } catch {}
  }
  if (usersBackup !== null) {
    fs.writeFileSync(USERS_FILE, usersBackup, "utf-8");
  } else if (fs.existsSync(USERS_FILE)) {
    fs.unlinkSync(USERS_FILE);
  }
  if (chatBackup !== null) {
    fs.writeFileSync(CHAT_FILE, chatBackup, "utf-8");
  } else if (fs.existsSync(CHAT_FILE)) {
    fs.unlinkSync(CHAT_FILE);
  }
  const testProfileIds = [
    "usr_ato_test_01",
    "usr_student_ato_01",
    "usr_ato_staff_02",
    "usr_student_csv_1",
    "usr_student_csv_2",
    "usr_student_csv_3",
    "usr_student_csv_4",
  ];
  for (const tid of testProfileIds) {
    const pf = path.join(DATA_DIR, "profiles", `${tid}.json`);
    if (fs.existsSync(pf)) fs.unlinkSync(pf);
  }
}
