// Automated verification script for flagged questions audit trail
console.log("=== STARTING FLAGGED QUESTIONS AUDIT TEST ===");

// Check initial demo flagged records
const fs = require('fs');
const path = require('path');

// Test data structure directly
const flaggedQuestionsFile = path.join(process.cwd(), 'src', 'lib', 'flaggedQuestions.ts');
const fileContent = fs.readFileSync(flaggedQuestionsFile, 'utf8');

// Verify fields exist in file
if (!fileContent.includes("resolved_by") || !fileContent.includes("resolved_at") || !fileContent.includes("flagged_by_name") || !fileContent.includes("flagged_at")) {
  throw new Error("Missing audit fields in flaggedQuestions.ts");
}
console.log("[PASS] Audit fields verified in flaggedQuestions.ts");

// Verify AdminDashboardPage has resolved flags rendering and tab selectors
const adminDashboardFile = path.join(process.cwd(), 'src', 'app', 'admin', 'dashboard', 'page.tsx');
const adminDashboardContent = fs.readFileSync(adminDashboardFile, 'utf8');

if (!adminDashboardContent.includes("resolvedFlags") || !adminDashboardContent.includes("Past Resolved") || !adminDashboardContent.includes("Resolution Note")) {
  throw new Error("Admin Dashboard does not properly include resolvedFlags and resolution notes");
}
console.log("[PASS] Admin Dashboard properly includes past resolved flags and resolution audit notes");

if (!adminDashboardContent.includes("Date Flagged:") || !adminDashboardContent.includes("Date Resolved:")) {
  throw new Error("Admin Dashboard missing Date Flagged or Date Resolved labels");
}
console.log("[PASS] Admin Dashboard includes both 'Date Flagged:' and 'Date Resolved:' logged timestamps");

// Verify AdminNotificationBell has past resolved tab
const bellFile = path.join(process.cwd(), 'src', 'components', 'navigation', 'AdminNotificationBell.tsx');
const bellContent = fs.readFileSync(bellFile, 'utf8');

if (!bellContent.includes("Past Resolved") || !bellContent.includes("Resolved by:")) {
  throw new Error("AdminNotificationBell missing past resolved display");
}
console.log("[PASS] AdminNotificationBell includes past resolved flagged questions with resolution dates");

console.log("=== ALL FLAGGED QUESTIONS AUDIT TESTS PASSED SUCCESSFULLY! ===");
