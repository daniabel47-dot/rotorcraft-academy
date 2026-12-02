// End-to-end verification of:
// 1) Super Admin visibility of ALL users added by ATOs & other users with permission (even under concurrent CSV bursts)
// 2) ALL Students & ATOs (including ATO-added students like Danielle & Henro, and legacy records with stale canUseLiveSupportChat: false)
//    ALWAYS have Customer Support Chat enabled and can message support (HTTP 200)
// 3) ATOs CANNOT grant or remove Customer Support Team (`canAccessLiveChat`) permissions
// 4) Super Admins with Live Chat turned OFF cannot reply as Support Team or create Issue Tickets for Dani (HTTP 403)
// 5) Super Admins with Live Chat turned ON are part of the Customer Support Team: they CAN chat with users regarding issues,
//    ping teammates, and create Issue Tickets assigned to Dani Abel (HTTP 200), while only Dani can mark tickets resolved.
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
  assert.equal(createAtoRes.data.user.canUseLiveSupportChat, true, "ATO must always have Customer Support Chat enabled");
  assert.equal(createAtoRes.data.user.canAccessLiveChat, false, "ATO must never have Customer Support Team admin access");
  console.log("[PASS] Step 1: Super Admin created ATO Manager");

  // 2. ATO adds students (including legacy stale canUseLiveSupportChat: false and malicious canAccessLiveChat: true)
  const atoStudent = {
    id: "usr_student_ato_01",
    name: "Danielle Student Test",
    email: "danielle.test@flightacademy.co.za",
    role: "STUDENT",
    status: "ACTIVE",
    canAddUsers: false,
    canAccessLiveChat: true, // malicious/accidental attempt to become support agent
    canUseLiveSupportChat: false, // stale legacy flag from older build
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
  assert.equal(createStudentRes.data.user.canAccessLiveChat, false, "ATO-added user must NOT have Support Team admin access");
  assert.equal(createStudentRes.data.user.canUseLiveSupportChat, true, "ATO-added student MUST ALWAYS keep Customer Support Chat enabled");
  console.log("[PASS] Step 2: ATO-added student keeps Customer Support Chat enabled and has no admin console access");

  // 3. Concurrent CSV burst: ATO adds 4 more students + 1 ATO staff in parallel
  const burstUsers = [1, 2, 3, 4].map((n) => ({
    id: `usr_student_csv_${n}`,
    name: n === 1 ? "Henro Student Test" : `CSV Student ${n}`,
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

  // Super Admin fetches universal directory -> MUST see ALL users
  const dirRes = await getJson("/api/users");
  assert.equal(dirRes.status, 200);
  const emails = new Set(dirRes.data.map((u) => u.email.toLowerCase()));
  assert.ok(emails.has("daniabel47@gmail.com"), "Super Admin present");
  assert.ok(emails.has(atoUser.email), "ATO present");
  assert.ok(emails.has(atoStudent.email), "ATO student present");
  for (const bu of burstUsers) {
    assert.ok(emails.has(bu.email), `Super Admin must see ATO-added user ${bu.email}`);
    const saved = dirRes.data.find((u) => u.id === bu.id);
    assert.equal(saved.canUseLiveSupportChat, true, `ATO-added user ${bu.email} must always have customer Support Chat enabled`);
    assert.equal(saved.canAccessLiveChat, false, `ATO-added user ${bu.email} must not have Support Team admin access`);
  }
  console.log("[PASS] Step 3: Super Admin sees ALL ATO-added users and all keep Customer Support Chat enabled");

  // 4. ATO-added student sends a Customer Support Chat message -> MUST succeed (HTTP 200)
  const studentChatRes = await postJson("/api/support-chat", {
    action: "SEND_USER_MESSAGE",
    userId: atoStudent.id,
    userName: atoStudent.name,
    userEmail: atoStudent.email,
    userRole: "STUDENT",
    body: "Hi Support, I have an issue with my practice test!",
  });
  assert.equal(studentChatRes.status, 200, "ATO-added student must ALWAYS be able to message Customer Support");
  const chatId = studentChatRes.data.thread.id;
  console.log("[PASS] Step 4: ATO-added student successfully sent Customer Support Chat message");

  // 5. Super Admin creates a second Super Admin with Live Chat turned OFF initially
  const secondAdmin = {
    id: "usr_admin_support_02",
    name: "Sarah Support Admin",
    email: "sarah.admin@rotorcraft.test",
    role: "ADMIN",
    status: "ACTIVE",
    canAddUsers: true,
    canAccessLiveChat: false,
    flightSchool: "Rotorcraft Academy Operations HQ",
    access_expires_at: "2099-12-31T23:59:59Z",
    access_until_revoked: true,
    active_pass_type: "ADMIN",
  };
  const createAdminRes = await postJson("/api/users", {
    user: secondAdmin,
    actorId: "usr_super_admin_dani",
    actorRole: "ADMIN",
  });
  assert.equal(createAdminRes.status, 200);
  assert.equal(createAdminRes.data.user.canAccessLiveChat, false);

  // ATO tries to turn ON Live Chat for the second Super Admin -> MUST be ignored/blocked
  const atoToggleAttempt = await postJson("/api/users", {
    user: { ...secondAdmin, canAccessLiveChat: true },
    actorId: atoUser.id,
    actorRole: "ATO_MANAGER",
  });
  assert.equal(atoToggleAttempt.status, 200);
  assert.equal(atoToggleAttempt.data.user.canAccessLiveChat, false, "ATO MUST NOT be able to turn on Super Admin Live Chat");

  // 6. Super Admin with Live Chat OFF tries to reply & create issue ticket -> MUST be rejected (HTTP 403)
  const blockedReply = await postJson("/api/support-chat", {
    action: "SEND_ADMIN_REPLY",
    chatId,
    adminId: secondAdmin.id,
    adminName: secondAdmin.name,
    adminEmail: secondAdmin.email,
    body: "Trying to reply while Live Chat is OFF",
  });
  assert.equal(blockedReply.status, 403, "Super Admin with Live Chat OFF must be blocked from replying as Support Team");

  const blockedIssue = await postJson("/api/support-chat", {
    action: "CREATE_ISSUE",
    title: "Blocked issue test",
    description: "Should not succeed while Live Chat is OFF",
    priority: "HIGH",
    submittedByUserId: atoStudent.id,
    submittedByUserName: atoStudent.name,
    submittedByUserEmail: atoStudent.email,
    createdByAdminId: secondAdmin.id,
    createdByAdminName: secondAdmin.name,
    createdByAdminEmail: secondAdmin.email,
    chatId,
  });
  assert.equal(blockedIssue.status, 403, "Super Admin with Live Chat OFF must be blocked from creating issue tickets for Dani");
  console.log("[PASS] Step 5 & 6: Super Admin with Live Chat OFF is blocked from Support Team actions (403)");

  // 7. Super Admin Dani turns Live Chat ON for Sarah -> Sarah joins Customer Support Team
  const enableSupportRes = await postJson("/api/users", {
    user: { ...secondAdmin, canAccessLiveChat: true },
    actorId: "usr_super_admin_dani",
    actorRole: "ADMIN",
  });
  assert.equal(enableSupportRes.status, 200);
  assert.equal(enableSupportRes.data.user.canAccessLiveChat, true);

  // 8. Sarah (Super Admin with Live Chat ON) chats with the student & creates an Issue Ticket for Dani!
  const allowedReply = await postJson("/api/support-chat", {
    action: "SEND_ADMIN_REPLY",
    chatId,
    adminId: secondAdmin.id,
    adminName: secondAdmin.name,
    adminEmail: secondAdmin.email,
    body: "Hi Danielle! I am on the Customer Support Team and looking into your issue now.",
  });
  assert.equal(allowedReply.status, 200, "Super Admin with Live Chat ON must be able to chat with users");

  const createIssueRes = await postJson("/api/support-chat", {
    action: "CREATE_ISSUE",
    title: "Practice test timer issue",
    description: "Student Danielle reported practice test progress did not save.",
    priority: "HIGH",
    submittedByUserId: atoStudent.id,
    submittedByUserName: atoStudent.name,
    submittedByUserEmail: atoStudent.email,
    createdByAdminId: secondAdmin.id,
    createdByAdminName: secondAdmin.name,
    createdByAdminEmail: secondAdmin.email,
    chatId,
  });
  assert.equal(createIssueRes.status, 200, "Super Admin with Live Chat ON must be able to create issue tickets for Dani");
  assert.equal(createIssueRes.data.issue.assignedToUserEmail, "daniabel47@gmail.com", "Issue ticket must be assigned to Dani Abel");
  assert.equal(createIssueRes.data.issue.createdByAdminId, secondAdmin.id);
  const daniNotif = createIssueRes.data.notifications.find(
    (n) => n.type === "SYSTEM_ISSUE_CREATED" && n.issueId === createIssueRes.data.issue.id
  );
  assert.ok(daniNotif, "Dani Abel must receive an immediate notification for the new issue ticket");
  assert.equal(daniNotif.targetRole, "DANI_ONLY");
  console.log("[PASS] Step 7 & 8: Super Admin with Live Chat ON chatted with student and created Issue Ticket for Dani");

  // 9. Only Dani Abel can resolve issue tickets (Sarah gets 403, Dani gets 200)
  const sarahResolveAttempt = await postJson("/api/support-chat", {
    action: "RESOLVE_ISSUE",
    issueId: createIssueRes.data.issue.id,
    resolvedByName: secondAdmin.name,
    resolvedByEmail: secondAdmin.email,
    resolutionNote: "Trying to resolve",
  });
  assert.equal(sarahResolveAttempt.status, 403, "Only Dani Abel can resolve assigned issue tickets");

  const daniResolveRes = await postJson("/api/support-chat", {
    action: "RESOLVE_ISSUE",
    issueId: createIssueRes.data.issue.id,
    resolvedByName: "Dani Abel",
    resolvedByEmail: "daniabel47@gmail.com",
    resolutionNote: "Fixed in production.",
  });
  assert.equal(daniResolveRes.status, 200, "Dani Abel must be able to resolve assigned issue tickets");
  assert.equal(daniResolveRes.data.issue.status, "RESOLVED");
  console.log("[PASS] Step 9: Issue ticket resolution verified (Dani Abel only)");

  // 10. Tagging another Support Team member in chat (Sarah tags Dani Abel)
  const selfTagAttempt = await postJson("/api/support-chat", {
    action: "PING_ADMIN",
    chatId,
    fromAdminId: secondAdmin.id,
    fromAdminName: secondAdmin.name,
    fromAdminEmail: secondAdmin.email,
    targetAdminId: secondAdmin.id,
    targetAdminName: secondAdmin.name,
    targetAdminEmail: secondAdmin.email,
    note: "Self tag should fail",
  });
  assert.equal(selfTagAttempt.status, 400, "Support admin cannot tag themselves");

  const nonSupportTagAttempt = await postJson("/api/support-chat", {
    action: "PING_ADMIN",
    chatId,
    fromAdminId: secondAdmin.id,
    fromAdminName: secondAdmin.name,
    fromAdminEmail: secondAdmin.email,
    targetAdminId: atoUser.id,
    targetAdminName: atoUser.name,
    targetAdminEmail: atoUser.email,
    note: "Tagging non-support ATO should fail",
  });
  assert.equal(nonSupportTagAttempt.status, 400, "Cannot tag a user who is not on the Customer Support Team");

  const tagDaniRes = await postJson("/api/support-chat", {
    action: "PING_ADMIN",
    chatId,
    fromAdminId: secondAdmin.id,
    fromAdminName: secondAdmin.name,
    fromAdminEmail: secondAdmin.email,
    targetAdminId: "usr_super_admin_dani",
    targetAdminName: "Dani Abel",
    targetAdminEmail: "daniabel47@gmail.com",
    note: "Dani please double-check Danielle's syllabus pass.",
  });
  assert.equal(tagDaniRes.status, 200, "Support teammate tagging Dani Abel must succeed");
  const taggedThreadAdmin = tagDaniRes.data.threads.find((t) => t.id === chatId);
  assert.equal(taggedThreadAdmin.assignedAdminId, "usr_super_admin_dani");
  assert.equal(taggedThreadAdmin.assignedAdminName, "Dani Abel");
  const pingMsg = taggedThreadAdmin.messages.find(
    (m) => m.senderRole === "INTERNAL_PING" && m.pingTargetAdminId === "usr_super_admin_dani"
  );
  assert.ok(pingMsg && pingMsg.internalOnly === true, "Internal tag message must exist and be internalOnly");
  assert.equal(pingMsg.senderName, secondAdmin.name, "Support team must see tagging teammate's name");
  const pingNotif = tagDaniRes.data.notifications.find(
    (n) => n.type === "ADMIN_PING" && n.targetUserId === "usr_super_admin_dani"
  );
  assert.ok(pingNotif && pingNotif.targetRole === "SPECIFIC_ADMIN", "Tagged support teammate must receive SPECIFIC_ADMIN notification");
  console.log("[PASS] Step 10: Tagging another Customer Support Team member verified (with self/non-support validation)");

  // 11. Verify Support Team sees real teammate names while Users NEVER see support team names or internal tags
  const adminView = await getJson("/api/support-chat");
  assert.equal(adminView.status, 200);
  const adminThread = adminView.data.threads.find((t) => t.id === chatId);
  const adminReplyInAdminView = adminThread.messages.find((m) => m.senderRole === "ADMIN");
  assert.equal(adminReplyInAdminView.senderName, secondAdmin.name, "Support Team must see teammate's real name in chat");
  assert.ok(adminThread.messages.some((m) => m.internalOnly), "Support Team must see internal tag/issue notes");

  const userView = await getJson(
    `/api/support-chat?scope=user&userId=${encodeURIComponent(atoStudent.id)}&userEmail=${encodeURIComponent(atoStudent.email)}`
  );
  assert.equal(userView.status, 200);
  assert.equal(userView.data.threads.length, 1, "User must only receive their own thread");
  assert.equal(userView.data.issues.length, 0, "User must NEVER receive internal Dani issue tickets");
  const userThread = userView.data.threads[0];
  assert.equal(userThread.assignedAdminName, undefined, "User must NEVER see assigned/tagged admin name");
  assert.ok(
    userThread.messages.every((m) => !m.internalOnly && m.senderRole !== "INTERNAL_PING"),
    "User must NEVER receive internal team tags or notes"
  );
  const adminReplyInUserView = userThread.messages.find((m) => m.senderRole === "ADMIN");
  assert.equal(adminReplyInUserView.senderName, "Customer Support", "User must only see 'Customer Support', NEVER teammate name");
  assert.equal(adminReplyInUserView.senderEmail, "", "User must NEVER see teammate email");
  assert.ok(
    !JSON.stringify(userView.data).includes(secondAdmin.name) &&
      !JSON.stringify(userView.data).includes("Dani Abel"),
    "User payload must NEVER contain any support teammate's name"
  );
  console.log("[PASS] Step 11: Support Team sees teammate names; Users NEVER see teammate names or internal tags");

  console.log("=== ALL CUSTOMER SUPPORT CHAT & SUPER ADMIN SUPPORT TEAM TESTS PASSED! ===");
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
    "usr_admin_support_02",
  ];
  for (const tid of testProfileIds) {
    const pf = path.join(DATA_DIR, "profiles", `${tid}.json`);
    if (fs.existsSync(pf)) fs.unlinkSync(pf);
  }
}
