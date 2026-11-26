const fs = require("fs");

function parseCsv(text) {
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

const ALL_SUBJECT_CODES = ['POF_H', 'ATG_H', 'FPP_H', 'ALW_H', 'MET_H', 'HP_H', 'NAV_H', 'COM_H'];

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
    return ALL_SUBJECT_CODES;
  }
  const parts = raw.split(/[,;\s|]+/).map((s) => s.trim().toUpperCase());
  const valid = parts.filter((p) => ALL_SUBJECT_CODES.includes(p));
  return valid.length > 0 ? valid : ALL_SUBJECT_CODES;
}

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
  "Assigned Subjects"
];

const sampleRows = [
  [
    `"Liam O'Connor"`,
    "liam.cadet@outlook.com",
    "STUDENT",
    "Rotorcraft2026!",
    `"Pretoria Helicopter Training Academy [ATO 0184]"`,
    "+27 82 555 0192",
    "SACAA-SPL-084920",
    "FULL_ACCESS",
    "NO",
    "ALL"
  ],
  [
    `"Captain Mark Thorne"`,
    "m.thorne@pretoriahelicopters.co.za",
    "ATO_MANAGER",
    "Rotorcraft2026!",
    `"Pretoria Helicopter Training Academy [ATO 0184]"`,
    "+27 83 444 1234",
    "",
    "ATO_BUNDLE",
    "YES",
    "ALL"
  ],
  [
    `"Sarah Jenkins"`,
    "s.jenkins@flyheli.co.za",
    "STUDENT",
    "Rotorcraft2026!",
    `"Cape Town Helicopters Flight Academy [ATO 0192]"`,
    "+27 82 111 8899",
    "SACAA-SPL-091234",
    "6_MONTH",
    "NO",
    `"POF_H,ATG_H,FPP_H,ALW_H,MET_H,HP_H,NAV_H,COM_H"`
  ]
];

const csvText = [headers.join(","), ...sampleRows.map(r => r.join(","))].join("\r\n");

const parsed = parseCsv(csvText);
console.log("Parsed rows:", parsed.length);
if (parsed.length > 0) {
  const h = parsed[0];
  const nameIdx = findColumnIndex(h, ["fullname", "name"]);
  const emailIdx = findColumnIndex(h, ["email", "emailaddress"]);
  const roleIdx = findColumnIndex(h, ["role"]);
  const passIdx = findColumnIndex(h, ["password"]);
  const schoolIdx = findColumnIndex(h, ["flightschool", "ato"]);
  const phoneIdx = findColumnIndex(h, ["phone"]);
  const splIdx = findColumnIndex(h, ["splnumber", "spl"]);
  const passTypeIdx = findColumnIndex(h, ["passtype", "pass"]);
  const canAddIdx = findColumnIndex(h, ["canaddusers"]);
  const subjectsIdx = findColumnIndex(h, ["assignedsubjects", "subjects"]);

  for (let i = 1; i < parsed.length; i++) {
    const row = parsed[i];
    console.log(`Parsed Cadet ${i}:`, {
      name: row[nameIdx],
      email: row[emailIdx],
      role: normalizeRole(row[roleIdx]),
      school: row[schoolIdx],
      spl: row[splIdx],
      passType: row[passTypeIdx],
      canAdd: row[canAddIdx],
      subjectsCount: normalizeSubjects(row[subjectsIdx]).length
    });
  }
}
