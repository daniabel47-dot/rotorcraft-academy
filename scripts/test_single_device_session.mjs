#!/usr/bin/env node
/**
 * End-to-end verification for Single-Device Session Enforcement (/api/session).
 *
 * Tests:
 * 1. Device A claims a session -> 200 OK
 * 2. Device A heartbeat -> valid: true
 * 3. Same Device A re-login -> 200 OK (same device allowed)
 * 4. Device B attempts normal login -> 409 Conflict (ACTIVE_SESSION_EXISTS) BLOCKED
 * 5. Device B attempts to spoof logout of Device A -> released: false, Device A stays valid
 * 6. Device B executes forceTakeover -> 200 OK, new sessionId issued
 * 7. Device A heartbeat -> valid: false, reason: "SIGNED_IN_ELSEWHERE" (immediately kicked out)
 * 8. Device B logs out -> released: true
 * 9. Device A logs back in cleanly -> 200 OK
 */

import assert from "node:assert/strict";

const BASE_URL = process.env.TEST_BASE_URL || "http://127.0.0.1:3011";

async function postSession(payload) {
  const res = await fetch(`${BASE_URL}/api/session`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  return { status: res.status, data };
}

async function run() {
  const userId = `usr_test_single_device_${Date.now()}`;
  const email = `${userId}@rotorcraft.test`;
  const devA = `dev_A_${Date.now()}`;
  const devB = `dev_B_${Date.now()}`;

  // 1. Device A logs in
  const loginA = await postSession({
    action: "login",
    userId,
    email,
    deviceId: devA,
    deviceLabel: "Chrome on Windows",
  });
  assert.equal(loginA.status, 200, "Device A initial login must succeed");
  assert.equal(loginA.data.ok, true);
  const sessA = loginA.data.session.sessionId;
  assert.ok(sessA, "Device A must receive a sessionId");

  // 2. Device A heartbeat valid
  const hbA1 = await postSession({
    action: "heartbeat",
    userId,
    sessionId: sessA,
    deviceId: devA,
  });
  assert.equal(hbA1.status, 200);
  assert.equal(hbA1.data.valid, true, "Device A heartbeat must be valid");

  // 3. Same Device A re-login allowed seamlessly
  const reloginA = await postSession({
    action: "login",
    userId,
    email,
    deviceId: devA,
    deviceLabel: "Chrome on Windows",
  });
  assert.equal(reloginA.status, 200, "Same device re-login must succeed");
  assert.equal(reloginA.data.session.sessionId, sessA, "Same device keeps sessionId");

  // 4. Device B normal login BLOCKED with 409 Conflict
  const loginBBlocked = await postSession({
    action: "login",
    userId,
    email,
    deviceId: devB,
    deviceLabel: "Safari on iPhone",
  });
  assert.equal(loginBBlocked.status, 409, "Second device login must be blocked with 409");
  assert.equal(loginBBlocked.data.ok, false);
  assert.equal(loginBBlocked.data.code, "ACTIVE_SESSION_EXISTS");
  assert.equal(loginBBlocked.data.activeDeviceLabel, "Chrome on Windows");

  // 5. Device B cannot silently release Device A's session
  const spoofLogout = await postSession({
    action: "logout",
    userId,
    sessionId: "sess_fake",
    deviceId: devB,
  });
  assert.equal(spoofLogout.data.released, false, "Non-owner device must not release active session");

  const hbA2 = await postSession({
    action: "heartbeat",
    userId,
    sessionId: sessA,
    deviceId: devA,
  });
  assert.equal(hbA2.data.valid, true, "Device A must remain valid after blocked Device B attempt");

  // 6. Device B performs explicit single-session takeover
  const loginBTakeover = await postSession({
    action: "login",
    userId,
    email,
    deviceId: devB,
    deviceLabel: "Safari on iPhone",
    forceTakeover: true,
  });
  assert.equal(loginBTakeover.status, 200, "Force takeover must succeed");
  assert.equal(loginBTakeover.data.ok, true);
  assert.equal(loginBTakeover.data.tookOverOtherDevice, true);
  const sessB = loginBTakeover.data.session.sessionId;
  assert.notEqual(sessB, sessA, "Takeover must issue a brand new sessionId");

  // 7. Device A heartbeat is now immediately invalidated (SIGNED_IN_ELSEWHERE)
  const hbA3 = await postSession({
    action: "heartbeat",
    userId,
    sessionId: sessA,
    deviceId: devA,
  });
  assert.equal(hbA3.data.valid, false, "Device A must be invalidated after Device B takeover");
  assert.equal(hbA3.data.reason, "SIGNED_IN_ELSEWHERE");
  assert.equal(hbA3.data.activeDeviceLabel, "Safari on iPhone");

  // 8. Device B logs out cleanly
  const logoutB = await postSession({
    action: "logout",
    userId,
    sessionId: sessB,
    deviceId: devB,
  });
  assert.equal(logoutB.data.released, true, "Owner device logout must release session");

  // 9. Device A can now log in cleanly without conflict
  const loginAClean = await postSession({
    action: "login",
    userId,
    email,
    deviceId: devA,
    deviceLabel: "Chrome on Windows",
  });
  assert.equal(loginAClean.status, 200, "Device A clean login after Device B logout must succeed");
  assert.equal(loginAClean.data.ok, true);

  // Clean up test session
  await postSession({
    action: "logout",
    userId,
    sessionId: loginAClean.data.session.sessionId,
    deviceId: devA,
  });

  console.log("✅ All 9 Single-Device Session Enforcement E2E assertions passed!");
}

run().catch((err) => {
  console.error("❌ Single-device session test failed:", err);
  process.exit(1);
});
