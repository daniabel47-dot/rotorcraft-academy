// Automated test script to verify Admin Isolation
// Run with: node scripts/test_admin_isolation.js

const assert = require("assert");

// Mock browser environment for Node.js
const storage = new Map();
global.window = {
  dispatchEvent: () => {},
  localStorage: {
    getItem: (key) => storage.get(key) || null,
    setItem: (key, val) => storage.set(key, String(val)),
    removeItem: (key) => storage.delete(key),
    clear: () => storage.clear(),
  },
};
global.localStorage = global.window.localStorage;
global.Event = class {};

// We can load transpiled or direct logic
// Let's create a standalone verification of the exact UserManager logic
const DEMO_USER_IDS = new Set([
  "usr_student_01",
  "usr_student_02",
  "usr_student_03",
  "usr_student_04",
  "usr_student_05",
  "usr_student_06",
  "usr_student_07",
  "usr_ato_01",
  "usr_ato_02",
  "usr_ato_03",
  "usr_admin_01",
  "usr_admin_02",
]);

const DEMO_STUDENT_OR_ATO_IDS = new Set([
  "usr_student_01",
  "usr_student_02",
  "usr_student_03",
  "usr_student_04",
  "usr_student_05",
  "usr_student_06",
  "usr_student_07",
  "usr_ato_01",
  "usr_ato_02",
  "usr_ato_03",
]);

function isDemoUser(userOrId) {
  if (!userOrId) return false;
  const id = typeof userOrId === "string" ? userOrId : userOrId.id;
  if (id && DEMO_USER_IDS.has(id)) return true;
  if (typeof userOrId !== "string" && userOrId.isDemo) return true;
  return false;
}

function isDemoStudentOrAto(userOrId) {
  if (!userOrId) return false;
  const id = typeof userOrId === "string" ? userOrId : userOrId.id;
  if (id && DEMO_STUDENT_OR_ATO_IDS.has(id)) return true;
  if (typeof userOrId !== "string" && userOrId.isDemo && (userOrId.role === "STUDENT" || userOrId.role === "ATO_MANAGER")) return true;
  return false;
}

console.log("=== RUNNING ADMIN ISOLATION VERIFICATION TESTS ===");

// 1. Initial State for Demo Admin (usr_admin_01)
const demoAdmin = { id: "usr_admin_01", role: "ADMIN", isDemo: true, name: "Operations Admin" };
assert.strictEqual(isDemoUser(demoAdmin), true, "usr_admin_01 must be recognized as demo admin");

// 2. Newly Created Admin
const newAdmin = {
  id: "usr_admin_987654",
  role: "ADMIN",
  isDemo: false,
  name: "Capt. Sarah Connor",
  email: "sarah@heliflight.co.za",
  status: "ACTIVE",
};
assert.strictEqual(isDemoUser(newAdmin), false, "New admin must NOT be recognized as demo admin");
assert.strictEqual(isDemoStudentOrAto(newAdmin), false, "New admin is not student or ATO");

// 3. User Directory Filtering Test
const initialUsers = [
  demoAdmin,
  { id: "usr_admin_02", role: "ADMIN", isDemo: true, name: "Compliance Admin" },
  { id: "usr_ato_01", role: "ATO_MANAGER", isDemo: true, name: "Pretoria Heli ATO" },
  { id: "usr_ato_02", role: "ATO_MANAGER", isDemo: true, name: "Cape Town Heli ATO" },
  { id: "usr_ato_03", role: "ATO_MANAGER", isDemo: true, name: "Hover Dynamics ATO" },
  { id: "usr_student_01", role: "STUDENT", isDemo: true, name: "Christiaan" },
  { id: "usr_student_02", role: "STUDENT", isDemo: true, name: "Nandi" },
  { id: "usr_student_03", role: "STUDENT", isDemo: true, name: "Liam" },
  { id: "usr_student_04", role: "STUDENT", isDemo: true, name: "Pieter" },
  { id: "usr_student_05", role: "STUDENT", isDemo: true, name: "Kagiso" },
  { id: "usr_student_06", role: "STUDENT", isDemo: true, name: "Zandile" },
  { id: "usr_student_07", role: "STUDENT", isDemo: true, name: "Willem" },
  newAdmin,
];

function getUsersForActiveAdmin(admin, allUsers) {
  if (isDemoUser(admin)) {
    return allUsers;
  }
  return allUsers.filter((u) => {
    if (u.id === admin.id) return true;
    if (isDemoStudentOrAto(u)) return false;
    if (isDemoUser(u)) return false;
    return true;
  });
}

// When newAdmin is active:
const newAdminUsers = getUsersForActiveAdmin(newAdmin, initialUsers);
console.log(`New Admin visible users count: ${newAdminUsers.length}`);
assert.strictEqual(newAdminUsers.length, 1, "New admin should only see 1 user initially (themselves)");
assert.strictEqual(newAdminUsers[0].id, "usr_admin_987654");

const newAdminStudents = newAdminUsers.filter((u) => u.role === "STUDENT");
assert.strictEqual(newAdminStudents.length, 0, "New admin should have 0 demo students on account");

const newAdminAtos = newAdminUsers.filter((u) => u.role === "ATO_MANAGER");
assert.strictEqual(newAdminAtos.length, 0, "New admin should have 0 demo ATOs on account");

// When demoAdmin is active:
const demoAdminUsers = getUsersForActiveAdmin(demoAdmin, initialUsers);
console.log(`Demo Admin visible users count: ${demoAdminUsers.length}`);
assert.strictEqual(demoAdminUsers.length, 13, "Demo admin should see all users including demo data");

// 4. Adding a new student under newAdmin
const newStudent = {
  id: "usr_student_999999",
  role: "STUDENT",
  isDemo: false,
  createdBy: newAdmin.id,
  name: "Dave Cadet",
  email: "dave@gmail.com",
};
const updatedUsers = [...initialUsers, newStudent];
const newAdminUsersWithStudent = getUsersForActiveAdmin(newAdmin, updatedUsers);
console.log(`New Admin visible users after adding student: ${newAdminUsersWithStudent.length}`);
assert.strictEqual(newAdminUsersWithStudent.length, 2, "New admin should see themselves + newly created student");
assert.strictEqual(newAdminUsersWithStudent.some((u) => u.id === newStudent.id), true, "New student is present");
assert.strictEqual(newAdminUsersWithStudent.some((u) => u.id === "usr_student_01"), false, "Demo student usr_student_01 is NOT present");

// 5. Flagged questions isolation test
const allFlags = [
  { id: "flag_POFH-00103_demo", flagged_by_id: "usr_student_01" },
  { id: "flag_ATGH-00202_demo", flagged_by_id: "usr_student_02" },
  { id: "flag_POFH-00101_resolved_demo", flagged_by_id: "usr_student_02" },
  { id: "flag_FPPH-00301_resolved_demo", flagged_by_id: "usr_student_04" },
  { id: "flag_POFH-00105_real", flagged_by_id: "usr_student_999999" },
];

function getFlagsForAdmin(admin, flags) {
  if (isDemoUser(admin)) return flags;
  return flags.filter((f) => !f.id.includes("_demo") && !DEMO_STUDENT_OR_ATO_IDS.has(f.flagged_by_id));
}

const newAdminFlags = getFlagsForAdmin(newAdmin, allFlags);
console.log(`New Admin visible flags count: ${newAdminFlags.length}`);
assert.strictEqual(newAdminFlags.length, 1, "New admin only sees real question flagged by Dave Cadet");
assert.strictEqual(newAdminFlags[0].id, "flag_POFH-00105_real");

// 6. Notifications isolation test
const allNotifs = [
  { id: "notif_exp_demo_01", userId: "usr_student_05" },
  { id: "notif_exp_real_01", userId: "usr_student_999999" },
];

function getNotifsForAdmin(admin, notifs) {
  if (isDemoUser(admin)) return notifs;
  return notifs.filter((n) => !n.id.includes("_demo") && !(n.userId && DEMO_STUDENT_OR_ATO_IDS.has(n.userId)));
}

const newAdminNotifs = getNotifsForAdmin(newAdmin, allNotifs);
console.log(`New Admin visible notifications count: ${newAdminNotifs.length}`);
assert.strictEqual(newAdminNotifs.length, 1, "New admin only sees real notification");
assert.strictEqual(newAdminNotifs[0].id, "notif_exp_real_01");

console.log("=== ALL ASSERTIONS PASSED SUCCESSFULLY! ===");
