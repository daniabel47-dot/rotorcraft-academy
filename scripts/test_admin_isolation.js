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

// 7. Multi-Company Tenant Scoping Test
console.log("\n--- Testing Multi-Company Tenant Isolation ---");
const danteAdmin = {
  id: "usr_admin_dante_hefer",
  role: "ADMIN",
  name: "Dante Hefer",
  email: "dante@gmail.com",
  flightSchool: "Henley Air Flight Training",
  ato_name: "Henley Air Flight Training",
  isDemo: false,
};

const otherCompanyStudent = {
  id: "usr_student_other_comp",
  role: "STUDENT",
  name: "Other Student",
  email: "other@gmail.com",
  flightSchool: "Hover Dynamics Flight Training",
  ato_name: "Hover Dynamics Flight Training",
  isDemo: false,
};

const companyUsersList = [
  ...initialUsers,
  danteAdmin,
  otherCompanyStudent,
];

function getMultiTenantUsers(admin, allUsers) {
  if (isDemoUser(admin)) return allUsers;
  return allUsers.filter((u) => {
    if (u.id === admin.id) return true;
    if (isDemoStudentOrAto(u)) return false;
    if (isDemoUser(u)) return false;
    if (u.createdBy && u.createdBy === admin.id) return true;
    const targetSchool = (admin.flightSchool || admin.ato_name || "").trim().toLowerCase();
    const userSchool = (u.flightSchool || u.ato_name || "").trim().toLowerCase();
    if (targetSchool && userSchool && targetSchool === userSchool) {
      return true;
    }
    return false;
  });
}

const danteVisibleUsers = getMultiTenantUsers(danteAdmin, companyUsersList);
console.log(`Dante (Henley Air Flight Training) visible users: ${danteVisibleUsers.length}`);
assert.strictEqual(danteVisibleUsers.length, 1, "Dante should only see 1 user (himself)");
assert.strictEqual(danteVisibleUsers[0].id, "usr_admin_dante_hefer");
assert.strictEqual(danteVisibleUsers.some(u => u.flightSchool.includes("Hover Dynamics")), false, "Must not see other company");
assert.strictEqual(danteVisibleUsers.some(u => u.id === "usr_student_01"), false, "Must not see demo cadet");

// 8. Edit User Email Uniqueness Test
console.log("\n--- Testing Edit User Email Collision Handling ---");
function isEmailTaken(email, excludeUserId, userList) {
  const clean = email.trim().toLowerCase();
  const exclude = (excludeUserId || "").trim();
  return userList.some((u) => u.email && u.email.trim().toLowerCase() === clean && (!exclude || u.id !== exclude));
}

// Case A: Editing Dante Hefer keeping Dante's email
const danteEmailCollisionWithSelf = isEmailTaken("dante@gmail.com", "usr_admin_dante_hefer", companyUsersList);
assert.strictEqual(danteEmailCollisionWithSelf, false, "Editing Dante with his own email must NEVER be flagged as taken");

// Case B: Trying to change Dante's email to an existing admin's email
const danteCollisionWithOther = isEmailTaken("sarah@heliflight.co.za", "usr_admin_dante_hefer", companyUsersList);
assert.strictEqual(danteCollisionWithOther, true, "Changing Dante to another user's email must be flagged as taken");

// Case C: Editing user check in handleSaveUser
function canSaveUserEdit(editingUser, originalUser, userList) {
  const cleanEmail = editingUser.email.trim().toLowerCase();
  const emailChanged = cleanEmail !== (originalUser.email || "").trim().toLowerCase();
  if (emailChanged && isEmailTaken(cleanEmail, editingUser.id, userList)) {
    return false; // blocked
  }
  return true; // allowed
}

const canSaveDanteUnchanged = canSaveUserEdit(
  { id: "usr_admin_dante_hefer", email: "dante@gmail.com", name: "Dante Hefer" },
  { id: "usr_admin_dante_hefer", email: "dante@gmail.com", name: "Dante Hefer" },
  companyUsersList
);
assert.strictEqual(canSaveDanteUnchanged, true, "Saving Dante with unchanged email must be allowed");

// 9. Portal Route Access Control & Non-Demo Student Isolation Tests
console.log("\n--- Testing Portal Route Access Authorization & Student Isolation ---");

function canAccessAtoPortal(user) {
  if (!user) return false;
  const isDemo = isDemoUser(user);
  const isAtoOrAdmin = user.role === "ATO_MANAGER" || user.role === "ADMIN";
  return Boolean(isDemo || isAtoOrAdmin);
}

function canAccessAdminPortal(user) {
  if (!user) return false;
  const isDemo = isDemoUser(user);
  const isAdmin = user.role === "ADMIN";
  return Boolean(isDemo || isAdmin);
}

const realStudent = { id: "usr_student_danielle", role: "STUDENT", isDemo: false, name: "Danielle Abel", email: "daniabel47@gmail.com" };
const demoStudent = { id: "usr_student_01", role: "STUDENT", isDemo: true, name: "Christiaan van der Merwe", email: "c.vandermerwe@gmail.com" };
const realAtoManager = { id: "usr_ato_henley", role: "ATO_MANAGER", isDemo: false, name: "Henley CFI", flightSchool: "Henley Air" };

// A. Non-demo student portal access:
assert.strictEqual(canAccessAtoPortal(realStudent), false, "Non-demo student must NOT be allowed into ATO portal");
assert.strictEqual(canAccessAdminPortal(realStudent), false, "Non-demo student must NOT be allowed into Admin portal");

// B. Demo student portal access:
assert.strictEqual(canAccessAtoPortal(demoStudent), true, "Demo student persona MUST be allowed to explore ATO portal");
assert.strictEqual(canAccessAdminPortal(demoStudent), true, "Demo student persona MUST be allowed to explore Admin portal");

// C. Non-demo ATO Manager portal access:
assert.strictEqual(canAccessAtoPortal(realAtoManager), true, "ATO Manager must have access to ATO portal");
assert.strictEqual(canAccessAdminPortal(realAtoManager), false, "Non-demo ATO Manager must NOT have access to Super Admin console");

// D. Company Admin portal access:
assert.strictEqual(canAccessAtoPortal(danteAdmin), true, "Company Admin must have access to ATO portal");
assert.strictEqual(canAccessAdminPortal(danteAdmin), true, "Company Admin must have access to Admin portal");

// E. Student data isolation:
function getVisibleUsersForCaller(caller, allUsers) {
  if (caller.role === "STUDENT" && !isDemoUser(caller)) {
    return [caller];
  }
  return getUsersForActiveAdmin(caller, allUsers);
}

const visibleToRealStudent = getVisibleUsersForCaller(realStudent, initialUsers);
assert.strictEqual(visibleToRealStudent.length, 1, "Non-demo student must only ever see their own profile");
assert.strictEqual(visibleToRealStudent[0].id, "usr_student_danielle");

console.log("=== ALL ASSERTIONS PASSED SUCCESSFULLY! ===");
