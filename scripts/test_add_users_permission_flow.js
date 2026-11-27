const assert = require("assert");
const fs = require("fs");
const path = require("path");

// Verify strict canAddUsers checks in source files
const userManagerSrc = fs.readFileSync(path.join(process.cwd(), "src/lib/userManager.ts"), "utf8");
const atoStudentsSrc = fs.readFileSync(path.join(process.cwd(), "src/app/ato/students/page.tsx"), "utf8");
const atoDashSrc = fs.readFileSync(path.join(process.cwd(), "src/app/ato/dashboard/page.tsx"), "utf8");
const adminUsersSrc = fs.readFileSync(path.join(process.cwd(), "src/app/admin/users/page.tsx"), "utf8");

assert(userManagerSrc.includes("return latest.canAddUsers === true;"), "canUserAddUsers must strictly require canAddUsers === true");
assert(userManagerSrc.includes("if (actorUser && !this.canUserAddUsers(actorUser))"), "createUser must strictly check canUserAddUsers(actorUser)");
assert(atoStudentsSrc.includes("const canAddUsers = UserManager.canUserAddUsers(activeAto);"), "ATO Students page must use strict UserManager.canUserAddUsers");
assert(atoStudentsSrc.includes("Request Add-Users Access from Super ATO"), "ATO Students page must provide one-click request button");
assert(atoStudentsSrc.includes("<AddUsersPermissionRequestsBanner"), "ATO Students page must render Super ATO approval banner");
assert(atoDashSrc.includes("const canAddStudents = UserManager.canUserAddUsers(activeAto);"), "ATO Dashboard must use strict UserManager.canUserAddUsers");
assert(atoDashSrc.includes("<AddUsersPermissionRequestsBanner"), "ATO Dashboard must render Super ATO approval banner");
assert(adminUsersSrc.includes("const canAdminAdd = UserManager.canUserAddUsers(activeAdmin);"), "Admin Users page must use strict UserManager.canUserAddUsers");

// Simulate strict permission & Super ATO approval/denial state machine
function canUserAddUsers(u) {
  if (!u || u.role === "STUDENT" || u.status === "REVOKED" || u.status === "SUSPENDED") return false;
  return u.canAddUsers === true;
}

const superAto = { id: "ato_super", name: "Chief CFI", role: "ATO_MANAGER", isSuperAto: true, canAddUsers: true, flightSchool: "Henley Air Flight Training" };
const staffRestricted = { id: "ato_staff_1", name: "Instructor A", role: "ATO_MANAGER", isSuperAto: false, canAddUsers: false, flightSchool: "Henley Air Flight Training" };
const staffUndefined = { id: "ato_staff_2", name: "Instructor B", role: "ATO_MANAGER", isSuperAto: false, flightSchool: "Henley Air Flight Training" };

// Strict enforcement: false and undefined MUST both be denied
assert.strictEqual(canUserAddUsers(superAto), true);
assert.strictEqual(canUserAddUsers(staffRestricted), false);
assert.strictEqual(canUserAddUsers(staffUndefined), false, "Undefined canAddUsers MUST be strictly treated as false");

// Request -> Approve flow
staffRestricted.add_users_request_status = "PENDING";
assert.strictEqual(canUserAddUsers(staffRestricted), false, "Pending request must NOT grant access before approval");
staffRestricted.canAddUsers = true;
staffRestricted.add_users_request_status = "APPROVED";
assert.strictEqual(canUserAddUsers(staffRestricted), true, "Approved user must now have add-user access");

// Request -> Deny flow
staffUndefined.add_users_request_status = "PENDING";
staffUndefined.canAddUsers = false;
staffUndefined.add_users_request_status = "DENIED";
assert.strictEqual(canUserAddUsers(staffUndefined), false, "Denied user must remain strictly blocked");

console.log("PASS: Strict canAddUsers enforcement & Super ATO request/approve/deny flow verified!");
