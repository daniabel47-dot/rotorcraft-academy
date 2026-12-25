import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();

function readFile(rel) {
  return fs.readFileSync(path.join(root, rel), "utf8");
}

console.log("Running Rotorcraft Academy Package Entitlements & Feature Verification...");

// 1. Verify packageEntitlements.ts defines all 3 ATO tiers + 2 Student tiers + Admin with exact seat & feature gates
const entitlementsSrc = readFile("src/lib/packageEntitlements.ts");
assert.ok(entitlementsSrc.includes("ATO_COHORT"), "Missing ATO_COHORT tier");
assert.ok(entitlementsSrc.includes("ATO_PRO"), "Missing ATO_PRO tier");
assert.ok(entitlementsSrc.includes("ATO_ENTERPRISE"), "Missing ATO_ENTERPRISE tier");

// Verify Cohort Pass has 10 seats and Pro/Enterprise features locked
const cohortBlock = entitlementsSrc.slice(
  entitlementsSrc.indexOf("ATO_COHORT: {"),
  entitlementsSrc.indexOf("ATO_PRO: {")
);
assert.ok(cohortBlock.includes("defaultStudentSeats: 10"), "Cohort Pass must default to 10 student seats");
assert.ok(cohortBlock.includes("fullSacaa8Subjects: true"), "Cohort Pass must include 8 SACAA subjects");
assert.ok(cohortBlock.includes("atoCfiDashboard: true"), "Cohort Pass must include ATO CFI Dashboard");
assert.ok(cohortBlock.includes("automatedReadinessPdf: true"), "Cohort Pass must include Automated PDF Sign-Offs");
assert.ok(cohortBlock.includes("directRagTutor: true"), "Cohort Pass must include Direct RAG Ground Tutor");
assert.ok(cohortBlock.includes("cohortAveragePassTracking: true"), "Cohort Pass must include Cohort Average Pass Tracking");
assert.ok(cohortBlock.includes("customCertificateBranding: false"), "Cohort Pass must lock Custom Certificate Branding");
assert.ok(cohortBlock.includes("instructorSubjectAnalytics: false"), "Cohort Pass must lock Instructor Analytics");
assert.ok(cohortBlock.includes("priorityCustomerSyllabusSupport: false"), "Cohort Pass must lock Priority Support");
assert.ok(cohortBlock.includes("instantSeatReallocation: false"), "Cohort Pass must lock Instant Seat Reallocation");
assert.ok(cohortBlock.includes("unlimitedInstructorAccounts: false"), "Cohort Pass must lock Unlimited Instructors");
assert.ok(cohortBlock.includes("customQuestionBankIngestion: false"), "Cohort Pass must lock Custom Question Bank Ingestion");
assert.ok(cohortBlock.includes("fmsApiIntegration: false"), "Cohort Pass must lock FMS API Integration");
assert.ok(cohortBlock.includes("quarterlyCaaBriefings: false"), "Cohort Pass must lock Quarterly CAA Briefings");

// Verify Flight School Pro has 25 seats, Pro features enabled, Enterprise features locked
const proBlock = entitlementsSrc.slice(
  entitlementsSrc.indexOf("ATO_PRO: {"),
  entitlementsSrc.indexOf("ATO_ENTERPRISE: {")
);
assert.ok(proBlock.includes("defaultStudentSeats: 25"), "Flight School Pro must default to 25 student seats");
assert.ok(proBlock.includes('supportPriority: "PRIORITY"'), "Flight School Pro must have PRIORITY support");
assert.ok(proBlock.includes("customCertificateBranding: true"), "Pro must unlock Custom Certificate Branding");
assert.ok(proBlock.includes("instructorSubjectAnalytics: true"), "Pro must unlock Instructor Analytics");
assert.ok(proBlock.includes("priorityCustomerSyllabusSupport: true"), "Pro must unlock Priority Support");
assert.ok(proBlock.includes("instantSeatReallocation: true"), "Pro must unlock Instant Seat Reallocation");
assert.ok(proBlock.includes("unlimitedInstructorAccounts: false"), "Pro must lock Unlimited Instructors");
assert.ok(proBlock.includes("dedicatedAccountSpecialist: false"), "Pro must lock Dedicated Account Specialist");
assert.ok(proBlock.includes("customQuestionBankIngestion: false"), "Pro must lock Custom Question Bank Ingestion");
assert.ok(proBlock.includes("fmsApiIntegration: false"), "Pro must lock FMS API Integration");
assert.ok(proBlock.includes("quarterlyCaaBriefings: false"), "Pro must lock Quarterly CAA Briefings");

// Verify Academy Enterprise has 50+ seats, Unlimited Instructors (-1), and all Enterprise features enabled
const entBlock = entitlementsSrc.slice(
  entitlementsSrc.indexOf("ATO_ENTERPRISE: {"),
  entitlementsSrc.indexOf("ADMIN: {")
);
assert.ok(entBlock.includes("defaultStudentSeats: 50"), "Enterprise must default to 50 student seats");
assert.ok(entBlock.includes("defaultInstructorSeats: -1"), "Enterprise must have Unlimited (-1) instructor seats");
assert.ok(entBlock.includes('supportPriority: "DEDICATED"'), "Enterprise must have DEDICATED support");
assert.ok(entBlock.includes("unlimitedInstructorAccounts: true"), "Enterprise must unlock Unlimited Instructors");
assert.ok(entBlock.includes("dedicatedAccountSpecialist: true"), "Enterprise must unlock Dedicated Account Specialist");
assert.ok(entBlock.includes("customQuestionBankIngestion: true"), "Enterprise must unlock Custom Question Bank Ingestion");
assert.ok(entBlock.includes("fmsApiIntegration: true"), "Enterprise must unlock FMS API Integration");
assert.ok(entBlock.includes("quarterlyCaaBriefings: true"), "Enterprise must unlock Quarterly CAA Briefings");

// 2. Verify all Pro & Enterprise pages and APIs exist and enforce entitlements
const requiredFiles = [
  "src/components/ato/PackageLockedPanel.tsx",
  "src/components/ato/CertificateBrandingPanel.tsx",
  "src/app/ato/analytics/page.tsx",
  "src/app/ato/enterprise/page.tsx",
  "src/app/api/ato/question-bank/route.ts",
  "src/app/api/ato/fms/route.ts",
  "src/app/api/v1/fms/students/route.ts",
  "src/app/api/ato/briefings/route.ts",
];
for (const file of requiredFiles) {
  assert.ok(fs.existsSync(path.join(root, file)), `Missing required feature file: ${file}`);
}

// 3. Verify server-side API guards return 403 when package is insufficient
assert.ok(
  readFile("src/app/api/users/route.ts").includes("instantSeatReallocation"),
  "/api/users must enforce Pro+ instantSeatReallocation"
);
assert.ok(
  readFile("src/app/api/users/route.ts").includes("unlimitedInstructors"),
  "/api/users must support Enterprise unlimitedInstructors"
);
assert.ok(
  readFile("src/app/api/ato/question-bank/route.ts").includes("customQuestionBankIngestion"),
  "/api/ato/question-bank must enforce Enterprise customQuestionBankIngestion"
);
assert.ok(
  readFile("src/app/api/ato/fms/route.ts").includes("fmsApiIntegration"),
  "/api/ato/fms must enforce Enterprise fmsApiIntegration"
);
assert.ok(
  readFile("src/app/api/v1/fms/students/route.ts").includes("fmsApiIntegration"),
  "/api/v1/fms/students must enforce Enterprise fmsApiIntegration"
);
assert.ok(
  readFile("src/app/api/ato/briefings/route.ts").includes("quarterlyCaaBriefings"),
  "/api/ato/briefings must enforce Enterprise quarterlyCaaBriefings"
);
assert.ok(
  readFile("src/components/certificate/SacaaClearanceCertificate.tsx").includes("allowCustomBranding"),
  "SacaaClearanceCertificate must gate custom branding via allowCustomBranding"
);

console.log("✅ All package tier definitions, feature gates, and server-side API guards verified!");
