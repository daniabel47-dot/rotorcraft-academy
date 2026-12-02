#!/usr/bin/env node
import assert from "assert";
import fs from "fs";
import path from "path";

const contentSecuritySrc = fs.readFileSync(
  path.resolve("src/lib/contentSecurity.ts"),
  "utf8"
);
const guardSrc = fs.readFileSync(
  path.resolve("src/components/security/ContentSecurityGuard.tsx"),
  "utf8"
);
const rootLayoutSrc = fs.readFileSync(
  path.resolve("src/app/layout.tsx"),
  "utf8"
);
const globalsCssSrc = fs.readFileSync(
  path.resolve("src/app/globals.css"),
  "utf8"
);
const atoReportsSrc = fs.readFileSync(
  path.resolve("src/app/ato/reports/page.tsx"),
  "utf8"
);
const atoSubjectModalSrc = fs.readFileSync(
  path.resolve("src/components/ato/AtoSubjectReportModal.tsx"),
  "utf8"
);

// 1. Verify global wiring
assert.ok(rootLayoutSrc.includes("<ContentSecurityGuard />"), "ContentSecurityGuard must be mounted in root layout");
assert.ok(globalsCssSrc.includes("html.rotorcraft-content-protected"), "globals.css must define anti-selection protection");
assert.ok(globalsCssSrc.includes("@media print"), "globals.css must block unauthorized browser printing");
assert.ok(globalsCssSrc.includes("rotorcraft-official-print"), "globals.css must exempt official SACAA print exports");
assert.ok(atoReportsSrc.includes("triggerOfficialPrint()"), "ATO reports must use triggerOfficialPrint()");
assert.ok(atoSubjectModalSrc.includes("triggerOfficialPrint()"), "ATO subject modal must use triggerOfficialPrint()");

// 2. Verify event interception in ContentSecurityGuard
for (const evt of ['"copy"', '"cut"', '"selectstart"', '"dragstart"', '"contextmenu"', '"keydown"', '"keyup"', '"blur"', '"focus"', '"visibilitychange"']) {
  assert.ok(guardSrc.includes(evt), `ContentSecurityGuard must listen to ${evt}`);
}

// 3. Evaluate pure helper functions from contentSecurity.ts (strip TS types cleanly)
const jsBody = contentSecuritySrc
  .replace(/import\s+[\s\S]*?;\n/g, "")
  .replace(/export interface[\s\S]*?\n\}\n/g, "")
  .replace(/declare global[\s\S]*?\n\}\n/g, "")
  .replace(/export function /g, "function ")
  .replace(/:\s*ContentSecuritySubject \| null \| undefined/g, "")
  .replace(/:\s*string\s*=\s*""/g, ' = ""')
  .replace(/:\s*KeyEventLike/g, "")
  .replace(/:\s*boolean\b/g, "")
  .replace(/\):\s*boolean\s*\{/g, ") {")
  .replace(/\):\s*void\s*\{/g, ") {")
  .replace(/\):\s*"COPY" \| "PRINT" \| "SAVE" \| "SOURCE" \| "SELECT_ALL" \| null\s*\{/g, ") {");

const helpers = new Function(
  `${jsBody}; return { shouldProtectContent, isScreenshotShortcut, isBlockedCopyOrExportShortcut, isBlockedDevToolsShortcut };`
)();

// Role & route protection matrix
assert.strictEqual(helpers.shouldProtectContent({ role: "STUDENT" }, "/student/practice"), true);
assert.strictEqual(helpers.shouldProtectContent({ role: "STUDENT" }, "/"), true);
assert.strictEqual(helpers.shouldProtectContent({ role: "STUDENT" }, "/syllabus"), true);
assert.strictEqual(helpers.shouldProtectContent({ role: "ATO_MANAGER" }, "/ato/dashboard"), true);
assert.strictEqual(helpers.shouldProtectContent({ role: "ATO_MANAGER" }, "/ato/students"), true);
assert.strictEqual(helpers.shouldProtectContent({ role: "ATO_MANAGER" }, "/pricing"), true);
assert.strictEqual(helpers.shouldProtectContent({ role: "ADMIN" }, "/admin/questions"), false);
assert.strictEqual(helpers.shouldProtectContent({ role: "ADMIN" }, "/student/practice"), false);
assert.strictEqual(helpers.shouldProtectContent({ role: "ADMIN" }, "/ato/dashboard"), false);
assert.strictEqual(helpers.shouldProtectContent(null, "/student/mock-exam"), true);
assert.strictEqual(helpers.shouldProtectContent(null, "/ato/students"), true);
assert.strictEqual(helpers.shouldProtectContent(null, "/login"), false);

// Screenshot shortcuts
assert.strictEqual(helpers.isScreenshotShortcut({ key: "PrintScreen" }), true);
assert.strictEqual(helpers.isScreenshotShortcut({ code: "PrintScreen" }), true);
assert.strictEqual(helpers.isScreenshotShortcut({ metaKey: true, shiftKey: true, key: "s" }), true);
assert.strictEqual(helpers.isScreenshotShortcut({ metaKey: true, shiftKey: true, key: "4" }), true);
assert.strictEqual(helpers.isScreenshotShortcut({ metaKey: true, shiftKey: true, code: "Digit3" }), true);
assert.strictEqual(helpers.isScreenshotShortcut({ ctrlKey: true, shiftKey: true, key: "S" }), true);
assert.strictEqual(helpers.isScreenshotShortcut({ key: "a" }), false);

// Copy / export shortcuts
assert.strictEqual(helpers.isBlockedCopyOrExportShortcut({ ctrlKey: true, key: "c" }, false), "COPY");
assert.strictEqual(helpers.isBlockedCopyOrExportShortcut({ metaKey: true, key: "c" }, true), "COPY");
assert.strictEqual(helpers.isBlockedCopyOrExportShortcut({ ctrlKey: true, key: "x" }, true), "COPY");
assert.strictEqual(helpers.isBlockedCopyOrExportShortcut({ ctrlKey: true, key: "p" }, false), "PRINT");
assert.strictEqual(helpers.isBlockedCopyOrExportShortcut({ ctrlKey: true, key: "s" }, false), "SAVE");
assert.strictEqual(helpers.isBlockedCopyOrExportShortcut({ ctrlKey: true, key: "u" }, false), "SOURCE");
assert.strictEqual(helpers.isBlockedCopyOrExportShortcut({ ctrlKey: true, key: "a" }, false), "SELECT_ALL");
// Allow Ctrl+A inside editable text inputs so users can clear/replace their own input
assert.strictEqual(helpers.isBlockedCopyOrExportShortcut({ ctrlKey: true, key: "a" }, true), null);

// DevTools shortcuts
assert.strictEqual(helpers.isBlockedDevToolsShortcut({ key: "F12" }), true);
assert.strictEqual(helpers.isBlockedDevToolsShortcut({ ctrlKey: true, shiftKey: true, key: "I" }), true);
assert.strictEqual(helpers.isBlockedDevToolsShortcut({ metaKey: true, altKey: true, key: "i" }), true);
assert.strictEqual(helpers.isBlockedDevToolsShortcut({ ctrlKey: true, key: "v" }), false);

console.log("✅ All ContentSecurityGuard role, anti-copy, and anti-screenshot tests passed!");
