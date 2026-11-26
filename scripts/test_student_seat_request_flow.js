// Automated Verification Test for Student Seat Request & Flight School Approval/Rejection Flow
const assert = require("assert");
const fs = require("fs");

console.log("=== RUNNING STUDENT SEAT REQUEST FLOW TESTS ===");

const raw = fs.readFileSync(".data/users.json", "utf-8");
const users = JSON.parse(raw);

// 1. Test getRegisteredSchools logic
function getRegisteredSchools(allUsers) {
  const map = new Map();
  for (const u of allUsers) {
    if (u.role === "ADMIN" || u.role === "ATO_MANAGER") {
      const school = (u.flightSchool || u.ato_name || "").trim();
      if (
        school &&
        school !== "Independent / Self-Study" &&
        school !== "OTHER" &&
        !school.toLowerCase().includes("independent") &&
        !school.toLowerCase().includes("operations hq")
      ) {
        const norm = school.toLowerCase();
        if (!map.has(norm)) {
          map.set(norm, { name: school, manager: u });
        }
      }
    }
  }
  return Array.from(map.values());
}

function isSchoolRegisteredByAdmin(schoolName, allUsers) {
  if (!schoolName || schoolName === "Independent / Self-Study" || schoolName === "OTHER") {
    return { isRegistered: false };
  }
  const clean = schoolName.trim().toLowerCase();
  const registered = getRegisteredSchools(allUsers);
  const exact = registered.find((s) => s.name.toLowerCase() === clean);
  if (exact) return { isRegistered: true, registeredSchool: exact.name, manager: exact.manager };

  const cleanNoAto = clean.replace(/\[ato\s*\d+\]/gi, "").trim();
  const fuzzy = registered.find((s) => {
    const sNoAto = s.name.toLowerCase().replace(/\[ato\s*\d+\]/gi, "").trim();
    return cleanNoAto === sNoAto || s.name.toLowerCase().includes(cleanNoAto) || cleanNoAto.includes(sNoAto);
  });
  if (fuzzy) return { isRegistered: true, registeredSchool: fuzzy.name, manager: fuzzy.manager };

  return { isRegistered: false };
}

const registered = getRegisteredSchools(users);
console.log("Registered schools count:", registered.length);
console.log("Registered schools:", registered.map((s) => s.name));
assert(registered.some((s) => s.name.includes("Henley Air")), "Henley Air must be in registered schools (Ina is Admin)");
assert(registered.some((s) => s.name.includes("Pretoria Helicopter")), "Pretoria Helicopter must be in registered schools");

// Test detection by admin vs independent student
const checkHenley = isSchoolRegisteredByAdmin("Henley Air Flight Training [ATO 0122]", users);
assert.strictEqual(checkHenley.isRegistered, true, "Henley Air must be detected as registered");

const checkFakeSchool = isSchoolRegisteredByAdmin("Random Unregistered School 123", users);
assert.strictEqual(checkFakeSchool.isRegistered, false, "Unregistered school must NOT be detected as registered");

// 2. Simulate Student Signing Up and Requesting School Seat
const newCadet = {
  id: "usr_student_test_applicant",
  name: "Liam Vance",
  email: "liam.vance@gmail.com",
  role: "STUDENT",
  isIndependentStudent: false,
  flightSchool: "Henley Air Flight Training",
  ato_name: "Henley Air Flight Training",
  seat_request_status: "PENDING",
  seat_requested_at: new Date().toISOString(),
  seat_requested_school: "Henley Air Flight Training",
  status: "PAUSED",
  statusReason: "Awaiting seat allocation from Henley Air Flight Training.",
  active_pass_type: "SEAT_REQUEST",
  access_expires_at: new Date().toISOString(),
  readiness_status: "NOT_STARTED",
  isDemo: false,
};

const inaAdmin = users.find((u) => u.email === "ina@haft.co.za");
assert(inaAdmin, "Ina admin must exist");

// In active directory for Ina:
function getActiveUsersForAdmin(targetAdmin, allUsers) {
  return allUsers.filter((u) => {
    if (u.id === targetAdmin.id) return true;
    if (u.isDemo) return false;
    if (u.seat_request_status === "PENDING" || u.seat_request_status === "REJECTED") return false;
    if (u.createdBy && u.createdBy === targetAdmin.id) return true;

    const targetSchool = (targetAdmin.flightSchool || targetAdmin.ato_name || "").trim().toLowerCase();
    const userSchool = (u.flightSchool || u.ato_name || "").trim().toLowerCase();
    if (targetSchool && userSchool && targetSchool === userSchool) {
      if (u.createdBy && u.createdBy === targetAdmin.id) return true;
      if (u.isIndependentStudent || (u.role === "STUDENT" && !u.createdBy)) {
        return u.ato_access_status === "APPROVED";
      }
      return true;
    }
    return false;
  });
}

function getPendingSeatRequests(targetAdmin, allUsers) {
  const school = (targetAdmin.flightSchool || targetAdmin.ato_name || "").trim().toLowerCase();
  const cleanNoAto = school.replace(/\[ato\s*\d+\]/gi, "").trim();
  return allUsers.filter((u) => {
    if (u.isDemo) return false;
    if (u.role !== "STUDENT") return false;
    if (u.seat_request_status !== "PENDING") return false;
    const userSchool = (u.flightSchool || u.ato_name || "").trim().toLowerCase();
    const userSchoolNoAto = userSchool.replace(/\[ato\s*\d+\]/gi, "").trim();
    return userSchool === school || userSchoolNoAto === cleanNoAto || userSchool.includes(cleanNoAto);
  });
}

const testUserList = [...users, newCadet];

// While PENDING:
const inaActiveDirectory = getActiveUsersForAdmin(inaAdmin, testUserList);
console.log("Ina active directory with pending applicant:", inaActiveDirectory.length);
assert.strictEqual(inaActiveDirectory.length, 1, "Ina active directory must still only have 1 user (herself), applicant is not in active roster");

const pendingRequests = getPendingSeatRequests(inaAdmin, testUserList);
console.log("Pending seat requests for Ina:", pendingRequests.length);
assert.strictEqual(pendingRequests.length, 1, "Liam Vance must be in pending seat requests");
assert.strictEqual(pendingRequests[0].id, newCadet.id);

// 3. Simulate School Accepting the Seat Request
newCadet.seat_request_status = "APPROVED";
newCadet.seat_approved_at = new Date().toISOString();
newCadet.seat_approved_by = inaAdmin.name;
newCadet.status = "ACTIVE";
newCadet.statusReason = undefined;
newCadet.active_pass_type = "ATO_BUNDLE";
newCadet.access_expires_at = new Date(Date.now() + 180 * 86400000).toISOString();
newCadet.access_until_revoked = true;
newCadet.ato_access_status = "APPROVED";
newCadet.createdBy = inaAdmin.id;

const inaActiveDirectoryAfterAccept = getActiveUsersForAdmin(inaAdmin, testUserList);
console.log("Ina active directory after accepting seat:", inaActiveDirectoryAfterAccept.length);
assert.strictEqual(inaActiveDirectoryAfterAccept.length, 2, "Liam Vance must now appear in Ina's active roster after acceptance");
assert(inaActiveDirectoryAfterAccept.some((u) => u.id === newCadet.id));

const pendingRequestsAfterAccept = getPendingSeatRequests(inaAdmin, testUserList);
assert.strictEqual(pendingRequestsAfterAccept.length, 0, "No more pending requests after acceptance");

// 4. Simulate School Rejecting a Seat Request
const secondCadet = {
  id: "usr_student_rejected_test",
  name: "Rejected Applicant",
  email: "rejected@gmail.com",
  role: "STUDENT",
  flightSchool: "Henley Air Flight Training",
  seat_request_status: "PENDING",
  status: "PAUSED",
};
const testUserList2 = [...testUserList, secondCadet];
const pendingRequests2 = getPendingSeatRequests(inaAdmin, testUserList2);
assert.strictEqual(pendingRequests2.length, 1);

// Reject
secondCadet.seat_request_status = "REJECTED";
secondCadet.seat_rejected_reason = "Cohort full";
secondCadet.statusReason = "Cohort full";

const pendingRequestsAfterReject = getPendingSeatRequests(inaAdmin, testUserList2);
assert.strictEqual(pendingRequestsAfterReject.length, 0, "Request should no longer be pending");

const inaActiveDirectoryAfterReject = getActiveUsersForAdmin(inaAdmin, testUserList2);
assert.strictEqual(inaActiveDirectoryAfterReject.length, 2, "Rejected cadet must NOT be in active directory");

console.log("=== ALL SEAT REQUEST FLOW TESTS PASSED! ===");
