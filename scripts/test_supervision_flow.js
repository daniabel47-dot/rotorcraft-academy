// Automated test for Flight School Supervision & Independent Cadet Consent Flow
const assert = require("assert");
const fs = require("fs");

console.log("=== RUNNING SUPERVISION & CONSENT VERIFICATION ===");

// 1. Verify .data/users.json data state
const raw = fs.readFileSync(".data/users.json", "utf-8");
const users = JSON.parse(raw);

const inaAccounts = users.filter((u) => (u.email || "").toLowerCase().includes("ina"));
console.log("Ina accounts in .data/users.json:", inaAccounts.length);
assert.strictEqual(inaAccounts.length, 1, "There must be exactly ONE Ina account in users.json");
assert.strictEqual(inaAccounts[0].email, "ina@haft.co.za", "Ina email must be ina@haft.co.za");
assert.strictEqual(inaAccounts[0].name, "Ina Du Toit", "Ina name must be Ina Du Toit");

const cfiAccounts = users.filter((u) => (u.email || "").toLowerCase() === "cfi.ina@haft.co.za");
assert.strictEqual(cfiAccounts.length, 0, "cfi.ina@haft.co.za must be completely deleted");

const dante = users.find((u) => (u.email || "").toLowerCase() === "dante@gmail.com");
assert(dante, "Dante Hefer must exist in users.json");
assert.strictEqual(dante.role, "STUDENT", "Dante must have role STUDENT");
assert.strictEqual(dante.isIndependentStudent, true, "Dante must be marked isIndependentStudent: true");
assert.strictEqual(dante.ato_access_status, "NONE", "Dante initial access status must be NONE");

// 2. Simulate User Manager Isolation logic for Ina Du Toit
function getVisibleUsersForAdmin(targetAdmin, allUsers) {
  return allUsers.filter((u) => {
    if (u.id === targetAdmin.id) return true;
    if (u.isDemo) return false;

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

function getAffiliatedIndependentStudents(targetAdmin, allUsers) {
  const school = (targetAdmin.flightSchool || targetAdmin.ato_name || "").trim().toLowerCase();
  return allUsers.filter((u) => {
    if (u.isDemo) return false;
    if (u.role !== "STUDENT") return false;
    const userSchool = (u.flightSchool || u.ato_name || "").trim().toLowerCase();
    if (!userSchool || userSchool !== school) return false;
    if (u.createdBy && u.createdBy === targetAdmin.id) return false;
    return true;
  });
}

const inaAdmin = inaAccounts[0];
const visibleToInaInitially = getVisibleUsersForAdmin(inaAdmin, users);
console.log("Visible users to Ina initially (active directory):", visibleToInaInitially.length);
assert.strictEqual(visibleToInaInitially.length, 1, "Ina must only see HERSELF in the active directory initially (portal is completely blank for other users)");
assert.strictEqual(visibleToInaInitially[0].id, inaAdmin.id);

const affiliatedToIna = getAffiliatedIndependentStudents(inaAdmin, users);
console.log("Affiliated independent candidates pending consent:", affiliatedToIna.length);
assert.strictEqual(affiliatedToIna.length, 1, "Dante Hefer must be listed as an affiliated independent candidate");
assert.strictEqual(affiliatedToIna[0].id, dante.id);
assert.strictEqual(affiliatedToIna[0].ato_access_status, "NONE");

// 3. Simulate School Access Request
dante.ato_access_status = "REQUESTED";
dante.ato_access_requested_by = inaAdmin.name;
dante.ato_access_requested_school = inaAdmin.flightSchool;

// While REQUESTED, Dante is still NOT visible in active directory
const visibleWhileRequested = getVisibleUsersForAdmin(inaAdmin, users);
assert.strictEqual(visibleWhileRequested.length, 1, "Dante must NOT appear in active directory while status is REQUESTED");

// 4. Simulate Student Approval
dante.ato_access_status = "APPROVED";
const visibleAfterApproval = getVisibleUsersForAdmin(inaAdmin, users);
console.log("Visible users to Ina after cadet approval:", visibleAfterApproval.length);
assert.strictEqual(visibleAfterApproval.length, 2, "Dante must now appear in Ina's active directory after approval");
assert(visibleAfterApproval.some((u) => u.id === dante.id));

// 5. Simulate Student Denial
dante.ato_access_status = "DENIED";
const visibleAfterDenial = getVisibleUsersForAdmin(inaAdmin, users);
console.log("Visible users to Ina after cadet denial:", visibleAfterDenial.length);
assert.strictEqual(visibleAfterDenial.length, 1, "Dante must remain hidden from Ina's active directory if denied");

console.log("=== ALL SUPERVISION & PRIVACY TESTS PASSED! ===");
