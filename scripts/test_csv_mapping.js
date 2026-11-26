// Standalone test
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

function parseUserRows(parsedRows) {
  if (parsedRows.length === 0) return [];

  const rawHeaders = parsedRows[0];
  const nameIdx = findColumnIndex(rawHeaders, ["fullname", "name", "candidatename", "studentname"]);
  const emailIdx = findColumnIndex(rawHeaders, ["email", "emailaddress"]);
  const roleIdx = findColumnIndex(rawHeaders, ["role", "platformrole", "userrole"]);
  const passwordIdx = findColumnIndex(rawHeaders, ["password", "initialpassword"]);
  const schoolIdx = findColumnIndex(rawHeaders, ["flightschool", "ato", "atoname", "school", "organization", "company"]);
  const phoneIdx = findColumnIndex(rawHeaders, ["phone", "phonenumber", "contactphone", "mobile"]);
  const splIdx = findColumnIndex(rawHeaders, ["splnumber", "spl", "license"]);
  const passTypeIdx = findColumnIndex(rawHeaders, ["passtype", "pass", "licenseplan"]);
  const canAddIdx = findColumnIndex(rawHeaders, ["canaddusers", "canadduser", "permissions"]);
  const subjectsIdx = findColumnIndex(rawHeaders, ["assignedsubjects", "subjects", "groundschoolsubjects", "syllabus"]);

  const hasHeaders = emailIdx !== -1 || roleIdx !== -1 || nameIdx !== -1;
  const startRow = hasHeaders ? 1 : 0;

  const results = [];
  for (let i = startRow; i < parsedRows.length; i++) {
    const row = parsedRows[i];
    if (row.length === 0 || row.every((c) => c === "")) continue;

    const name = nameIdx !== -1 ? row[nameIdx] : row[0] || "";
    const email = emailIdx !== -1 ? row[emailIdx] : row[1] || "";
    const rawRole = roleIdx !== -1 ? row[roleIdx] : row[2] || "STUDENT";
    const role = normalizeRole(rawRole);
    const password = (passwordIdx !== -1 ? row[passwordIdx] : row[3]) || "Rotorcraft2026!";
    const flightSchool = (schoolIdx !== -1 ? row[schoolIdx] : row[4]) || "Pretoria Helicopter Training Academy [ATO 0184]";
    const phone = (phoneIdx !== -1 ? row[phoneIdx] : row[5]) || "+27 82 000 0000";
    const splNumber = (splIdx !== -1 ? row[splIdx] : row[6]) || "SACAA-SPL-PENDING";
    const passType = (passTypeIdx !== -1 ? row[passTypeIdx] : row[7]) || (role === "ADMIN" ? "ADMIN" : role === "ATO_MANAGER" ? "ATO_BUNDLE" : "FULL_ACCESS");
    const rawCanAdd = canAddIdx !== -1 ? row[canAddIdx] : (role !== "STUDENT" ? "YES" : "NO");
    const canAddUsers = rawCanAdd ? (rawCanAdd.toUpperCase() === "YES" || rawCanAdd.toUpperCase() === "TRUE" || rawCanAdd === "1") : (role !== "STUDENT");
    const rawSubjects = subjectsIdx !== -1 ? row[subjectsIdx] : "ALL";
    const assignedSubjects = normalizeSubjects(rawSubjects);

    results.push({
      rowIndex: i + 1,
      name,
      email,
      role,
      password,
      flightSchool,
      phone,
      splNumber,
      passType,
      canAddUsers,
      assignedSubjects,
    });
  }
  return results;
}

const testParsed = [
  ["Full Name", "Email", "Role", "Password", "Flight School", "Phone", "SPL Number", "Pass Type", "Can Add Users", "Assigned Subjects"],
  ["Liam O'Connor", "liam.oc@outlook.com", "STUDENT", "Rotorcraft2026!", "Pretoria Heli [ATO 0184]", "+27 82 555 0192", "SACAA-SPL-084920", "FULL_ACCESS", "NO", "ALL"],
  ["Capt Mark Thorne", "cfi@pretoriahelicopters.co.za", "ATO_MANAGER", "Rotorcraft2026!", "Pretoria Heli [ATO 0184]", "+27 83 444 1234", "", "ATO_BUNDLE", "YES", "ALL"]
];

console.log(JSON.stringify(parseUserRows(testParsed), null, 2));
