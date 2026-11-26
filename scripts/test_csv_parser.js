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

const sampleCsv = `Full Name,Email,Role,Password,Flight School,Phone,SPL Number,Pass Type,Can Add Users,Assigned Subjects\r
"Liam O'Connor",liam.oc@outlook.com,STUDENT,Rotorcraft2026!,"Pretoria Helicopter Training Academy [ATO 0184]",+27 82 555 0192,SACAA-SPL-084920,FULL_ACCESS,NO,ALL\r
"Captain Mark Thorne",cfi@pretoriahelicopters.co.za,ATO_MANAGER,Rotorcraft2026!,"Pretoria Helicopter Training Academy [ATO 0184]",+27 83 444 1234,,ATO_BUNDLE,YES,ALL\r
"Sarah ""Skye"" Jenkins",s.jenkins@flyheli.co.za,STUDENT,Rotorcraft2026!,"Cape Town Helicopters Flight Academy [ATO 0192]",+27 82 111 8899,SACAA-SPL-091234,6_MONTH,NO,"POF_H,ATG_H,MET_H"\r
`;

const parsed = parseCsv(sampleCsv);
console.log("Parsed rows count:", parsed.length);
parsed.forEach((r, idx) => {
  console.log(`Row ${idx}: [${r.join(" | ")}]`);
});
