const assert = require("assert");

// 1. Template generation
const headers = [
  "Full Name",
  "Email",
  "Role",
  "Password",
  "Flight School",
  "Phone",
  "SPL Number",
  "Pass Type",
  "Can Add Users",
  "Assigned Subjects",
];

const sampleRows = [
  [
    `"Liam O'Connor"`,
    "liam.testcadet@outlook.com",
    "STUDENT",
    "Rotorcraft2026!",
    `"Pretoria Helicopter Training Academy [ATO 0184]"`,
    "+27 82 555 0192",
    "SACAA-SPL-084920",
    "FULL_ACCESS",
    "NO",
    "ALL",
  ],
  [
    `"Captain Mark Thorne"`,
    "m.thorne.test@pretoriahelicopters.co.za",
    "ATO_MANAGER",
    "Rotorcraft2026!",
    `"Pretoria Helicopter Training Academy [ATO 0184]"`,
    "+27 83 444 1234",
    "",
    "ATO_BUNDLE",
    "YES",
    "ALL",
  ],
  [
    `"Sarah Jenkins"`,
    "s.jenkins.test@flyheli.co.za",
    "STUDENT",
    "Rotorcraft2026!",
    `"Cape Town Helicopters Flight Academy [ATO 0192]"`,
    "+27 82 111 8899",
    "SACAA-SPL-091234",
    "6_MONTH",
    "NO",
    `"POF_H,ATG_H,FPP_H,ALW_H,MET_H,HP_H,NAV_H,COM_H"`,
  ],
];

const templateCsv = [headers.join(","), ...sampleRows.map((r) => r.join(","))].join("\r\n");

// 2. Parser
function parseCsvText(text) {
  const clean = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const rows = [];
  let currentRow = [];
  let currentField = "";
  let inQuotes = false;
  let i = 0;

  while (i < clean.length) {
    const char = clean[i];
    const nextChar = clean[i + 1];

    if (inQuotes) {
      if (char === '"') {
        if (nextChar === '"') {
          currentField += '"';
          i += 2;
          continue;
        } else {
          inQuotes = false;
          i++;
          continue;
        }
      } else {
        currentField += char;
        i++;
        continue;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
        i++;
        continue;
      } else if (char === ',') {
        currentRow.push(currentField.trim());
        currentField = "";
        i++;
        continue;
      } else if (char === '\r') {
        if (nextChar === '\n') i++;
        currentRow.push(currentField.trim());
        currentField = "";
        if (currentRow.length > 0 && currentRow.some((c) => c.length > 0)) {
          rows.push(currentRow);
        }
        currentRow = [];
        i++;
        continue;
      } else if (char === '\n') {
        currentRow.push(currentField.trim());
        currentField = "";
        if (currentRow.length > 0 && currentRow.some((c) => c.length > 0)) {
          rows.push(currentRow);
        }
        currentRow = [];
        i++;
        continue;
      } else {
        currentField += char;
        i++;
        continue;
      }
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    if (currentRow.some((c) => c.length > 0)) {
      rows.push(currentRow);
    }
  }

  return rows;
}

const ALL_PPLH_SUBJECTS = ['POF_H', 'ATG_H', 'FPP_H', 'ALW_H', 'MET_H', 'HP_H', 'NAV_H', 'COM_H'];

function findColumnIndex(headers, candidates) {
  const normalized = headers.map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ""));
  for (const cand of candidates) {
    const normCand = cand.toLowerCase().replace(/[^a-z0-9]/g, "");
    const idx = normalized.indexOf(normCand);
    if (idx !== -1) return idx;
  }
  return -1;
}

function normalizeRole(raw) {
  if (!raw) return "STUDENT";
  const r = raw.trim().toUpperCase().replace(/[\s-_]+/g, "");
  if (r.includes("ADMIN") || r === "SUPERADMIN") return "ADMIN";
  if (r.includes("ATO") || r.includes("MANAGER") || r.includes("CFI") || r.includes("INSTRUCTOR")) return "ATO_MANAGER";
  return "STUDENT";
}

function normalizeSubjects(raw) {
  if (!raw || raw.trim().toUpperCase() === "ALL" || raw.trim().toUpperCase() === "ALL 8") {
    return ALL_PPLH_SUBJECTS;
  }
  const parts = raw.split(/[,;\s|]+/).map((s) => s.trim().toUpperCase());
  const valid = parts.filter((p) => ALL_PPLH_SUBJECTS.includes(p));
  return valid.length > 0 ? valid : ALL_PPLH_SUBJECTS;
}

console.log("--- Testing Template Parsing ---");
const parsedRows = parseCsvText(templateCsv);
assert.strictEqual(parsedRows.length, 4, "Should have header + 3 rows");

const rawHeaders = parsedRows[0];
const nameIdx = findColumnIndex(rawHeaders, ["fullname", "name"]);
const emailIdx = findColumnIndex(rawHeaders, ["email"]);
const roleIdx = findColumnIndex(rawHeaders, ["role"]);
const schoolIdx = findColumnIndex(rawHeaders, ["flightschool", "ato"]);
const subjectsIdx = findColumnIndex(rawHeaders, ["assignedsubjects", "subjects"]);

assert(nameIdx !== -1, "Name header found");
assert(emailIdx !== -1, "Email header found");
assert(roleIdx !== -1, "Role header found");
assert(schoolIdx !== -1, "Flight school header found");
assert(subjectsIdx !== -1, "Subjects header found");

const row1 = parsedRows[1];
assert.strictEqual(row1[nameIdx], "Liam O'Connor");
assert.strictEqual(row1[emailIdx], "liam.testcadet@outlook.com");
assert.strictEqual(normalizeRole(row1[roleIdx]), "STUDENT");
assert.strictEqual(row1[schoolIdx], "Pretoria Helicopter Training Academy [ATO 0184]");
assert.strictEqual(normalizeSubjects(row1[subjectsIdx]).length, 8);

const row2 = parsedRows[2];
assert.strictEqual(row2[nameIdx], "Captain Mark Thorne");
assert.strictEqual(normalizeRole(row2[roleIdx]), "ATO_MANAGER");

const row3 = parsedRows[3];
assert.strictEqual(row3[nameIdx], "Sarah Jenkins");
assert.strictEqual(row3[schoolIdx], "Cape Town Helicopters Flight Academy [ATO 0192]");
assert.strictEqual(normalizeSubjects(row3[subjectsIdx]).length, 8);

console.log("✓ Template parsing succeeded without errors!");

console.log("--- Testing Validation Handling ---");
// Test invalid email and duplicate handling
const testInvalidCsv = `Full Name,Email,Role
"Valid User",valid@test.com,STUDENT
"Missing Email User",,STUDENT
"",noname@test.com,STUDENT
"Duplicate User 1",dup@test.com,STUDENT
"Duplicate User 2",dup@test.com,STUDENT
`;

const parsedInvalid = parseCsvText(testInvalidCsv);
const h = parsedInvalid[0];
const nI = findColumnIndex(h, ["fullname", "name"]);
const eI = findColumnIndex(h, ["email"]);
const rI = findColumnIndex(h, ["role"]);

const seen = new Set();
const validated = [];
for (let i = 1; i < parsedInvalid.length; i++) {
  const row = parsedInvalid[i];
  const name = row[nI] || "";
  const email = (row[eI] || "").trim().toLowerCase();
  let isValid = true;
  let err = "";

  if (!name.trim()) {
    isValid = false;
    err = "Missing Name";
  } else if (!email || !email.includes("@")) {
    isValid = false;
    err = "Invalid Email";
  } else if (seen.has(email)) {
    isValid = false;
    err = "Duplicate Email";
  }
  if (email) seen.add(email);
  validated.push({ name, email, isValid, err });
}

assert.strictEqual(validated[0].isValid, true, "First row should be valid");
assert.strictEqual(validated[1].isValid, false, "Missing email should be invalid");
assert.strictEqual(validated[2].isValid, false, "Missing name should be invalid");
assert.strictEqual(validated[3].isValid, true, "First dup should be valid");
assert.strictEqual(validated[4].isValid, false, "Second dup should be invalid");
console.log("✓ Validation handling succeeded: 2 valid, 3 invalid correctly identified!");
