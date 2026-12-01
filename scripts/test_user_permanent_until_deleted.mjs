// End-to-end verification: Super Admin, ATO, and Student user data persist permanently until explicitly deleted,
// deleted users cannot be resurrected by stale clients, and profiles + telemetry cascade-delete cleanly.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const BASE_URL = process.env.TEST_BASE_URL || "http://127.0.0.1:3005";
const DATA_DIR = path.join(process.cwd(), ".data");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const DELETED_FILE = path.join(DATA_DIR, "deleted_users.json");

const TEST_IDS = [
  "usr_admin_perm_test_01",
  "usr_ato_perm_test_02",
  "usr_student_perm_test_03",
  "usr_student_recreated_04",
];

const backups = new Map();
for (const f of [USERS_FILE, DELETED_FILE]) {
  backups.set(f, fs.existsSync(f) ? fs.readFileSync(f, "utf-8") : null);
}

function cleanupTestArtifacts() {
  for (const id of TEST_IDS) {
    const pFile = path.join(DATA_DIR, "profiles", `${id}.json`);
    const tFile = path.join(DATA_DIR, "telemetry", `${id}.json`);
    if (fs.existsSync(pFile)) fs.unlinkSync(pFile);
    if (fs.existsSync(tFile)) fs.unlinkSync(tFile);
  }
}

try {
  // 1. Storage health check
  const healthRes = await fetch(`${BASE_URL}/api/storage-health`, { cache: "no-store" });
  assert.equal(healthRes.status, 200);
  assert.match(healthRes.headers.get("cache-control") || "", /no-store/i);
  const health = await healthRes.json();
  assert.ok(health.mode, "Storage health must report mode");
  assert.ok(health.durabilityLevel, "Storage health must report durabilityLevel");
  assert.equal(health.connected, true, "Storage backend must report connected=true");
  console.log(`[PASS] Step 1: /api/storage-health verified (${health.mode} / ${health.durabilityLevel})`);

  // 2. Create Super Admin, ATO, and Student concurrently
  const superAdmin2 = {
    id: "usr_admin_perm_test_01",
    name: "Second Super Admin",
    email: "admin2.perm@rotorcraft.test",
    role: "ADMIN",
    status: "ACTIVE",
    canAddUsers: true,
    password: "AdminPassword123",
    initialPassword: "AdminPassword123",
  };
  const atoUser = {
    id: "usr_ato_perm_test_02",
    name: "Chief Flight Instructor ATO",
    email: "ato.perm@rotorcraft.test",
    role: "ATO_MANAGER",
    status: "ACTIVE",
    flightSchool: "Highveld Rotorcraft ATO [ATO 0999]",
    ato_name: "Highveld Rotorcraft ATO [ATO 0999]",
    canAddUsers: true,
    password: "AtoPassword123",
    initialPassword: "AtoPassword123",
  };
  const studentUser = {
    id: "usr_student_perm_test_03",
    name: "Permanent PPL-H Student",
    email: "student.perm@rotorcraft.test",
    role: "STUDENT",
    status: "ACTIVE",
    splNumber: "SACAA-SPL-998877",
    flightSchool: "Highveld Rotorcraft ATO [ATO 0999]",
    password: "StudentPassword123",
    initialPassword: "StudentPassword123",
  };

  const [rAdmin, rAto, rStudent] = await Promise.all([
    fetch(`${BASE_URL}/api/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "create", user: superAdmin2 }),
    }),
    fetch(`${BASE_URL}/api/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "create", user: atoUser }),
    }),
    fetch(`${BASE_URL}/api/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "create", user: studentUser }),
    }),
  ]);
  assert.equal(rAdmin.status, 200);
  assert.equal(rAto.status, 200);
  assert.equal(rStudent.status, 200);

  const listRes = await fetch(`${BASE_URL}/api/users`, { cache: "no-store" });
  assert.equal(listRes.status, 200);
  const allUsers = await listRes.json();
  for (const expectedId of [superAdmin2.id, atoUser.id, studentUser.id, "usr_super_admin_dani"]) {
    const found = allUsers.find((u) => u.id === expectedId);
    assert.ok(found, `User ${expectedId} must persist permanently`);
    assert.equal(found.access_until_revoked, true);
    assert.equal(found.access_expires_at, "2099-12-31T23:59:59Z");
  }
  console.log("[PASS] Step 2: Concurrent Super Admin, ATO, and Student creation persisted permanently");

  // 3. Edit user + verify stale older-timestamp batch sync cannot overwrite newer edits
  const editRes = await fetch(`${BASE_URL}/api/profile`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...studentUser,
      name: "Updated Permanent Student",
      phone: "+27 82 555 0199",
    }),
  });
  assert.equal(editRes.status, 200);

  // Simulate stale browser sending older updatedAt in batch sync
  const staleRes = await fetch(`${BASE_URL}/api/users`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify([
      {
        ...studentUser,
        name: "Stale Old Name",
        updatedAt: "2020-01-01T00:00:00.000Z",
      },
    ]),
  });
  assert.equal(staleRes.status, 200);
  const afterStale = await (await fetch(`${BASE_URL}/api/profile?userId=${studentUser.id}`, { cache: "no-store" })).json();
  assert.equal(afterStale.name, "Updated Permanent Student", "Stale batch sync must not overwrite newer edits");
  console.log("[PASS] Step 3: Profile edits persisted and protected against stale overwrites");

  // 4. Student practice-only telemetry persists even with 0 mock sessions
  const telPost = await fetch(`${BASE_URL}/api/telemetry`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      userId: studentUser.id,
      subjectScores: {
        POF_H: { code: "POF_H", score: 88, hours: 1.5, totalAnswered: 12 },
      },
      botInteractionCount: 4,
      totalStudyHours: 2.25,
    }),
  });
  assert.equal(telPost.status, 200);
  const telGet = await fetch(`${BASE_URL}/api/telemetry?userId=${studentUser.id}`, { cache: "no-store" });
  assert.equal(telGet.status, 200);
  assert.match(telGet.headers.get("cache-control") || "", /no-store/i);
  const telData = await telGet.json();
  assert.equal(telData.botInteractionCount, 4);
  assert.equal(telData.totalStudyHours, 2.25);
  assert.equal(telData.subjectScores.POF_H.score, 88);
  console.log("[PASS] Step 4: Practice-only telemetry & AI Tutor study hours persisted permanently");

  // 5. Primary Super Admin cannot be deleted
  const delPrimaryRes = await fetch(`${BASE_URL}/api/users`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "delete", id: "usr_super_admin_dani" }),
  });
  assert.equal(delPrimaryRes.status, 400);
  console.log("[PASS] Step 5: Primary Super Admin protected from accidental deletion");

  // 6. Explicitly delete additional Super Admin, ATO, and Student + verify cascade delete & anti-resurrection
  for (const id of [superAdmin2.id, atoUser.id, studentUser.id]) {
    const delRes = await fetch(`${BASE_URL}/api/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "delete", id }),
    });
    assert.equal(delRes.status, 200);
  }

  const metaRes = await fetch(`${BASE_URL}/api/users?includeMeta=1`, { cache: "no-store" });
  assert.equal(metaRes.status, 200);
  const meta = await metaRes.json();
  for (const id of [superAdmin2.id, atoUser.id, studentUser.id]) {
    assert.equal(meta.users.some((u) => u.id === id), false, `Deleted user ${id} must not exist in users list`);
    assert.ok(meta.deletedIds.includes(id), `Deleted user ${id} must be recorded in deletedIds tombstone`);
  }

  // Cascade delete verification (410 Gone)
  const deletedProfileGet = await fetch(`${BASE_URL}/api/profile?userId=${studentUser.id}`, { cache: "no-store" });
  assert.equal(deletedProfileGet.status, 410, "Deleted user's profile must return 410 Gone");
  const deletedTelGet = await fetch(`${BASE_URL}/api/telemetry?userId=${studentUser.id}`, { cache: "no-store" });
  assert.equal(deletedTelGet.status, 410, "Deleted user's telemetry must return 410 Gone");

  // Anti-resurrection: stale browser sending deleted users in array sync or profile POST
  const zombieArrayRes = await fetch(`${BASE_URL}/api/users`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify([superAdmin2, atoUser, studentUser]),
  });
  assert.equal(zombieArrayRes.status, 200);
  const zombieProfileRes = await fetch(`${BASE_URL}/api/profile`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(studentUser),
  });
  assert.equal(zombieProfileRes.status, 410, "Stale profile POST must return 410 Gone and never resurrect deleted user");

  const afterZombieUsers = await (await fetch(`${BASE_URL}/api/users`, { cache: "no-store" })).json();
  for (const id of [superAdmin2.id, atoUser.id, studentUser.id]) {
    assert.equal(
      afterZombieUsers.some((u) => u.id === id),
      false,
      `Deleted user ${id} must NEVER be resurrected by stale clients`
    );
  }
  console.log("[PASS] Step 6: Explicit deletion cascade-cleaned profiles/telemetry and blocked stale client resurrection");

  // 7. Creating a brand-new user with a new ID reusing a previously deleted email succeeds
  const recreatedStudent = {
    ...studentUser,
    id: "usr_student_recreated_04",
    name: "Re-Enrolled Student",
  };
  const recreateRes = await fetch(`${BASE_URL}/api/users`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "create", user: recreatedStudent }),
  });
  assert.equal(recreateRes.status, 200);
  const afterRecreate = await (await fetch(`${BASE_URL}/api/users`, { cache: "no-store" })).json();
  assert.ok(afterRecreate.some((u) => u.id === recreatedStudent.id), "New user with fresh ID must be created cleanly");
  console.log("[PASS] Step 7: Brand-new user creation with previously deleted email succeeded cleanly");

  console.log("=== ALL PERMANENT USER DATA TESTS PASSED! ===");
} finally {
  for (const [f, content] of backups.entries()) {
    if (content !== null) {
      fs.writeFileSync(f, content, "utf-8");
    } else if (fs.existsSync(f)) {
      fs.unlinkSync(f);
    }
  }
  cleanupTestArtifacts();
}
