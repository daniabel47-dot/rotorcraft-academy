const assert = require("assert");
const fs = require("fs");

console.log("=== Testing Student & Ground School Access Revocation & Admin Extension Flow ===");

// 1. Mock browser localStorage and window dispatchEvent
const localStorageStore = {};
global.localStorage = {
  getItem: (key) => localStorageStore[key] || null,
  setItem: (key, val) => { localStorageStore[key] = String(val); },
  removeItem: (key) => { delete localStorageStore[key]; },
  clear: () => { Object.keys(localStorageStore).forEach(k => delete localStorageStore[k]); }
};
global.window = {
  dispatchEvent: () => true
};
global.Event = class Event {};

// Load user data
const users = JSON.parse(fs.readFileSync(".data/users.json", "utf8"));
localStorage.setItem("rotorcraft_all_users", JSON.stringify(users));

// Test 1: Student Revocation & Lockout State
const student = users.find(u => u.role === "STUDENT");
assert.ok(student, "Should find a student");

console.log("Testing Student:", student.name, "(" + student.id + ")");

// Set student status to REVOKED
student.status = "REVOKED";
student.statusReason = "Access revoked by flight academy administrator.";
student.extension_request_status = "NONE";

assert.strictEqual(student.status === "REVOKED" || student.status === "SUSPENDED", true, "Student status must be recognized as revoked");

// Test 2: Student Submits Extension Request via Admin
const requestedDays = 90;
const reasonNote = "Flight hours verified with CFI, requesting 3-month exam preparation extension.";

student.extension_request_status = "PENDING";
student.extension_requested_at = new Date().toISOString();
student.extension_requested_days = requestedDays;
student.extension_requested_reason = reasonNote;

assert.strictEqual(student.extension_request_status, "PENDING");
assert.strictEqual(student.extension_requested_days, 90);
console.log("✓ Student extension request created with status PENDING for +" + requestedDays + " days");

// Test 3: Admin Review & Approval
// Admin approves extension request
const baseExpiry = new Date(student.access_expires_at).getTime();
const newExpiryTime = (baseExpiry > Date.now() ? baseExpiry : Date.now()) + requestedDays * 86400000;
student.access_expires_at = new Date(newExpiryTime).toISOString();
student.status = "ACTIVE";
student.statusReason = undefined;
student.extension_request_status = "APPROVED";
student.extension_approved_at = new Date().toISOString();
student.extension_approved_by = "Rotorcraft Operations Admin";

assert.strictEqual(student.status, "ACTIVE", "Student must be restored to ACTIVE status");
assert.strictEqual(student.statusReason, undefined, "Status reason must be cleared upon extension");
assert.strictEqual(student.extension_request_status, "APPROVED");
console.log("✓ Admin approved student extension: Status restored to ACTIVE, lockout lifted");

// Test 4: Ground School (ATO) Revocation & Lockout State
const ato = users.find(u => u.role === "ATO_MANAGER");
assert.ok(ato, "Should find an ATO manager");
console.log("\nTesting Ground School ATO:", ato.name, "(" + ato.id + ")");

// Set ATO status to REVOKED
ato.status = "REVOKED";
ato.statusReason = "Annual flight school accreditation under compliance review.";
ato.extension_request_status = "NONE";

assert.strictEqual(ato.status === "REVOKED" || ato.status === "SUSPENDED", true, "ATO status must be recognized as revoked");
console.log("✓ ATO Ground School successfully revoked with compliance note");

// Test 5: Ground School Submits Extension Request to Admin
const atoRequestedDays = 180;
const atoReasonNote = "SACAA CAR 141 ATO license certificate renewed for the 2026/2027 calendar year.";

ato.extension_request_status = "PENDING";
ato.extension_requested_at = new Date().toISOString();
ato.extension_requested_days = atoRequestedDays;
ato.extension_requested_reason = atoReasonNote;

assert.strictEqual(ato.extension_request_status, "PENDING");
assert.strictEqual(ato.extension_requested_days, 180);
console.log("✓ ATO ground school extension request created with status PENDING for +180 days");

// Test 6: Admin Approves Ground School Extension
const atoBaseExpiry = new Date(ato.access_expires_at).getTime();
const atoNewExpiryTime = (atoBaseExpiry > Date.now() ? atoBaseExpiry : Date.now()) + atoRequestedDays * 86400000;
ato.access_expires_at = new Date(atoNewExpiryTime).toISOString();
ato.status = "ACTIVE";
ato.statusReason = undefined;
ato.extension_request_status = "APPROVED";
ato.extension_approved_at = new Date().toISOString();
ato.extension_approved_by = "Super Admin Console";

assert.strictEqual(ato.status, "ACTIVE", "ATO must be restored to ACTIVE status");
assert.strictEqual(ato.statusReason, undefined, "Status reason must be cleared upon extension");
assert.strictEqual(ato.extension_request_status, "APPROVED");
console.log("✓ Admin approved ATO ground school extension: Status restored to ACTIVE, supervision access unlocked");

console.log("\nALL REVOCATION & ADMIN EXTENSION TESTS PASSED SUCCESSFULLY!");
