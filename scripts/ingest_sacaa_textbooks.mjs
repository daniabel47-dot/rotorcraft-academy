#!/usr/bin/env node
/**
 * Rotorcraft Academy — SACAA PPL(H) Textbook Ingestion Script
 *
 * Uploads SACAA-approved helicopter textbooks and supplemental PDFs from a local
 * directory (including nested subfolders) into the persistent Google Gemini File
 * Search Store (Managed RAG).
 *
 * Usage:
 *   node scripts/ingest_sacaa_textbooks.mjs
 *   node scripts/ingest_sacaa_textbooks.mjs "C:\path\to\SAACA_Textbooks"
 *   node scripts/ingest_sacaa_textbooks.mjs "C:\path\to\folder" --subject POF_H
 *
 * Safe to re-run anytime! Already-uploaded PDFs (matched by exact source_file
 * or displayName) are skipped automatically, while additional PDFs in the same
 * subject are uploaded side-by-side without overwriting existing ones.
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const ENV_LOCAL_PATH = path.join(ROOT_DIR, ".env.local");
const CATALOG_PATH = path.join(ROOT_DIR, "src", "lib", "data", "textbookCatalog.json");

const DEFAULT_TEXTBOOKS_DIR = "C:\\Users\\vande\\Downloads\\SAACA_Textbooks";
const STORE_DISPLAY_NAME = "Rotorcraft Academy - SACAA PPL(H) Approved Textbooks";

const SUBJECT_NAMES = {
  POF_H: "Principles of Flight - Helicopter",
  ATG_H: "Aircraft Technical & General - Helicopter",
  FPP_H: "Flight Planning & Performance - Helicopter",
  ALW_H: "Air Law & Operational Procedures",
  MET_H: "Meteorology",
  HP_H: "Human Performance",
  NAV_H: "Navigation",
  COM_H: "Radiotelephony / Communications",
};

const MANDATORY_CODE_ALIASES = [
  { code: "POF_H", patterns: [/\bPOF[\s_-]*\(?\s*H\s*\)?\b/i, /^POF(?:\s*[-—–_:]|\b)/i] },
  { code: "ATG_H", patterns: [/\bATG[\s_-]*\(?\s*H\s*\)?\b/i, /^ATG(?:\s*[-—–_:]|\b)/i] },
  { code: "FPP_H", patterns: [/\bFPP[\s_-]*\(?\s*H\s*\)?\b/i, /^FPP(?:\s*[-—–_:]|\b)/i] },
  { code: "ALW_H", patterns: [/\bALW[\s_-]*\(?\s*H\s*\)?\b/i, /^ALW(?:\s*[-—–_:]|\b)/i] },
  { code: "MET_H", patterns: [/\bMET[\s_-]*\(?\s*H\s*\)?\b/i, /^MET(?:\s*[-—–_:]|\b)/i] },
  { code: "HP_H", patterns: [/\bHP[\s_-]*\(?\s*H\s*\)?\b/i, /\bHPL\b/i, /^HP(?:\s*[-—–_:]|\b)/i] },
  { code: "NAV_H", patterns: [/\bNAV[\s_-]*\(?\s*H\s*\)?\b/i, /^NAV(?:\s*[-—–_:]|\b)/i] },
  { code: "COM_H", patterns: [/\bCOM[\s_-]*\(?\s*H\s*\)?\b/i, /\bRTF\b/i, /^COM(?:\s*[-—–_:]|\b)/i] },
];

const GENERIC_NON_SUBJECT_PREFIXES = new Set([
  "FAA",
  "SACAA",
  "SAACA",
  "CAA",
  "ICAO",
  "PPL",
  "PPLH",
  "CPL",
  "CAR",
  "CATS",
  "AIC",
  "AIP",
  "NOTAM",
  "PART",
  "VOL",
  "DOC",
  "PDF",
  "CH",
  "CHAPTER",
  "SEC",
  "SECTION",
  "SUPP",
  "SUPPLEMENT",
  "NOTES",
  "BOOK",
  "MANUAL",
  "GUIDE",
  "NEW",
  "FINAL",
  "DRAFT",
  "REV",
]);

function toAscii(str) {
  return String(str || "")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[^\x20-\x7E]/g, "");
}

function parseEnvFile(filePath) {
  const vars = {};
  if (!fs.existsSync(filePath)) return vars;
  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    vars[key] = val;
  }
  return vars;
}

function upsertEnvVar(filePath, key, value) {
  let content = fs.existsSync(filePath) ? fs.readFileSync(filePath, "utf8") : "";
  const regex = new RegExp(`^\\s*${key}\\s*=.*$`, "m");
  if (regex.test(content)) {
    content = content.replace(regex, `${key}=${value}`);
  } else {
    if (content.length > 0 && !content.endsWith("\n")) {
      content += "\n";
    }
    content += `${key}=${value}\n`;
  }
  fs.writeFileSync(filePath, content, "utf8");
}

function normalizeMandatoryAlias(text) {
  const cleaned = String(text || "").trim().toUpperCase();
  if (!cleaned) return null;
  for (const { code, patterns } of MANDATORY_CODE_ALIASES) {
    if (cleaned === code) return code;
    if (patterns.some((p) => p.test(cleaned))) return code;
  }
  return null;
}

function detectMandatoryByKeywords(text) {
  const upper = String(text || "").toUpperCase();
  if (!upper) return null;

  // Check Flight Planning & Performance before generic "FLIGHT"
  if (
    (upper.includes("PERFORMANCE") && upper.includes("PLANNING")) ||
    upper.includes("FLIGHT PLANNING") ||
    upper.includes("FLIGHT PERFORMANCE") ||
    upper.includes("MASS AND BALANCE") ||
    upper.includes("MASS & BALANCE") ||
    upper.includes("WEIGHT AND BALANCE") ||
    upper.includes("WEIGHT & BALANCE")
  ) {
    return "FPP_H";
  }
  if (
    upper.includes("PRINCIPLES OF FLIGHT") ||
    upper.includes("PRINCIPLES") ||
    upper.includes("AERODYNAMICS") ||
    upper.includes("HELICOPTER FLYING HANDBOOK") ||
    upper.includes("ROTORCRAFT FLYING HANDBOOK")
  ) {
    return "POF_H";
  }
  if (
    upper.includes("AIRCRAFT TECHNICAL") ||
    upper.includes("TECHNICAL & GENERAL") ||
    upper.includes("TECHNICAL AND GENERAL") ||
    upper.includes("TECHNICAL") ||
    upper.includes("PISTON ENGINE") ||
    upper.includes("AIRFRAME")
  ) {
    return "ATG_H";
  }
  if (
    upper.includes("AIR LAW") ||
    upper.includes("AIRLAW") ||
    upper.includes("OPERATIONAL PROCEDURES") ||
    upper.includes("CIVIL AVIATION REG") ||
    upper.includes("RULES OF THE AIR") ||
    /\bCAR\s*PART\b/i.test(upper)
  ) {
    return "ALW_H";
  }
  if (
    upper.includes("METEOROLOGY") ||
    upper.includes("WEATHER") ||
    upper.includes("CLIMATOLOGY") ||
    upper.includes("SYNOPTIC")
  ) {
    return "MET_H";
  }
  if (
    upper.includes("HUMAN PERFORMANCE") ||
    upper.includes("HUMAN FACTORS") ||
    upper.includes("HUMAN") ||
    upper.includes("AVIATION MEDICINE") ||
    upper.includes("PHYSIOLOGY")
  ) {
    return "HP_H";
  }
  if (
    upper.includes("NAVIGATION") ||
    upper.includes("AERONAUTICAL CHART") ||
    upper.includes("E6-B") ||
    upper.includes("E6B") ||
    upper.includes("PLOTTING")
  ) {
    return "NAV_H";
  }
  if (
    upper.includes("RADIOTELEPHONY") ||
    upper.includes("RADIO TELEPHONY") ||
    upper.includes("COMMUNICATION") ||
    upper.includes("RESTRICTED RADIO") ||
    upper.includes("RADIO COMMS") ||
    upper.includes("PHRASEOLOGY") ||
    upper.includes("RADIO")
  ) {
    return "COM_H";
  }
  return null;
}

function detectSubjectCode(fileName, forcedSubjectCode, folderHint = "") {
  if (forcedSubjectCode) {
    const normalizedForced = normalizeMandatoryAlias(forcedSubjectCode);
    if (normalizedForced) return normalizedForced;
    return forcedSubjectCode.toUpperCase().replace(/[^A-Z0-9_]+/g, "_");
  }

  const candidates = [String(fileName || "").trim(), String(folderHint || "").trim()].filter(Boolean);

  // 1. Check mandatory code aliases (POF_H, POF-H, POF -, COM_H, COM-H, COM -, etc.)
  for (const text of candidates) {
    const alias = normalizeMandatoryAlias(text);
    if (alias) return alias;
  }

  // 2. Check subject keywords across filename and parent subfolder
  for (const text of candidates) {
    const byKeyword = detectMandatoryByKeywords(text);
    if (byKeyword) return byKeyword;
  }

  // 3. Support optional subject prefixes like "R44_POH - Robinson R44 Flight Manual.pdf"
  for (const text of candidates) {
    const prefixMatch = text.match(/^([A-Z][A-Z0-9_]{2,19})\s*[-—–:]/);
    if (prefixMatch && prefixMatch[1]) {
      const code = prefixMatch[1].toUpperCase();
      if (!GENERIC_NON_SUBJECT_PREFIXES.has(code)) {
        return code;
      }
    }
  }

  return "GENERAL";
}

function collectPdfFilesRecursively(rootDir, currentDir = rootDir) {
  const results = [];
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name.startsWith(".")) continue;
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectPdfFilesRecursively(rootDir, fullPath));
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith(".pdf")) {
      const relDir = path.relative(rootDir, currentDir);
      results.push({
        fullPath,
        fileName: entry.name,
        relativePath: path.relative(rootDir, fullPath),
        folderHint: relDir && relDir !== "." ? relDir.replace(/[\\/]+/g, " ") : "",
      });
    }
  }
  return results.sort((a, b) => a.relativePath.localeCompare(b.relativePath));
}

function buildLegacyDisplayTitle(subjectCode) {
  if (subjectCode !== "GENERAL" && SUBJECT_NAMES[subjectCode]) {
    return toAscii(`${subjectCode} - ${SUBJECT_NAMES[subjectCode]} (SACAA PPL-H Textbook)`);
  }
  return null;
}

function buildDisplayTitle(fileName, subjectCode) {
  const baseName = toAscii(fileName.replace(/\.pdf$/i, "").trim());
  const isMandatory = Boolean(SUBJECT_NAMES[subjectCode]);
  const tag = isMandatory ? "SACAA PPL-H Source" : "Optional Reference";
  if (baseName.toUpperCase().startsWith(subjectCode.toUpperCase())) {
    return toAscii(`${baseName} (${tag})`);
  }
  return toAscii(`${subjectCode} - ${baseName} (${tag})`);
}

async function waitForOperation(ai, operation, label) {
  let current = operation;
  const startMs = Date.now();
  while (!current.done) {
    const elapsedSec = Math.round((Date.now() - startMs) / 1000);
    process.stdout.write(`\r   ⏳ Indexing "${label}"... (${elapsedSec}s)   `);
    await new Promise((r) => setTimeout(r, 4000));
    current = await ai.operations.get({ operation: current });
  }
  const totalSec = Math.round((Date.now() - startMs) / 1000);
  process.stdout.write(`\r   ✅ Indexed "${label}" in ${totalSec}s                    \n`);
  if (current.error) {
    throw new Error(`Operation failed for ${label}: ${JSON.stringify(current.error)}`);
  }
  return current;
}

async function main() {
  // Support optional --subject CODE flag so admins can batch-upload multiple PDFs into any mandatory or optional subject
  let forcedSubjectCode = null;
  let textbooksDir = DEFAULT_TEXTBOOKS_DIR;
  const cliArgs = process.argv.slice(2);
  for (let i = 0; i < cliArgs.length; i++) {
    if (cliArgs[i] === "--subject" && cliArgs[i + 1]) {
      forcedSubjectCode = cliArgs[++i];
    } else if (!cliArgs[i].startsWith("--")) {
      textbooksDir = cliArgs[i];
    }
  }
  const envVars = parseEnvFile(ENV_LOCAL_PATH);
  const apiKey = process.env.GEMINI_API_KEY || envVars.GEMINI_API_KEY;

  if (!apiKey) {
    console.error("❌ GEMINI_API_KEY not found in .env.local or environment.");
    process.exit(1);
  }

  if (!fs.existsSync(textbooksDir)) {
    console.error(`❌ Textbooks folder not found: ${textbooksDir}`);
    process.exit(1);
  }

  const pdfFiles = collectPdfFilesRecursively(textbooksDir);

  if (pdfFiles.length === 0) {
    console.error(`❌ No PDF files found in ${textbooksDir} (including subfolders).`);
    process.exit(1);
  }

  console.log(`\n🚁 Rotorcraft Academy — Gemini File Search Textbook Ingestion`);
  console.log(`📂 Source folder: ${textbooksDir}`);
  console.log(`📚 Found ${pdfFiles.length} PDF textbook(s):\n`);
  for (const item of pdfFiles) {
    const stat = fs.statSync(item.fullPath);
    const mb = (stat.size / (1024 * 1024)).toFixed(1);
    const code = detectSubjectCode(item.fileName, forcedSubjectCode, item.folderHint);
    console.log(`   • [${code}] ${item.relativePath} (${mb} MB)`);
  }

  const ai = new GoogleGenAI({ apiKey });

  // 1. Find existing store or create a new persistent store
  let storeName = process.env.GEMINI_FILE_SEARCH_STORE_NAME || envVars.GEMINI_FILE_SEARCH_STORE_NAME;

  if (!storeName) {
    console.log(`\n🔍 Checking existing Gemini File Search Stores...`);
    const existingPager = await ai.fileSearchStores.list();
    for await (const s of existingPager) {
      if (s.displayName === STORE_DISPLAY_NAME && s.name) {
        storeName = s.name;
        console.log(`♻️  Reusing existing store: ${storeName}`);
        break;
      }
    }
  } else {
    console.log(`\n♻️  Using configured store from .env.local: ${storeName}`);
  }

  if (!storeName) {
    console.log(`\n✨ Creating persistent File Search Store: "${STORE_DISPLAY_NAME}"...`);
    const created = await ai.fileSearchStores.create({
      config: { displayName: STORE_DISPLAY_NAME },
    });
    storeName = created.name;
    console.log(`✅ Created store: ${storeName}`);
  }

  // Persist store name to .env.local immediately
  upsertEnvVar(ENV_LOCAL_PATH, "GEMINI_FILE_SEARCH_STORE_NAME", storeName);
  console.log(`💾 Saved GEMINI_FILE_SEARCH_STORE_NAME to .env.local`);

  // 2. List already-indexed documents so re-runs are idempotent across MULTIPLE PDFs per subject!
  const existingDocsByTitle = new Map();
  const existingDocsBySourceFile = new Map();
  const docSourceFileByName = new Map();
  const existingDocs = [];
  try {
    const docPager = await ai.fileSearchStores.documents.list({ parent: storeName });
    for await (const doc of docPager) {
      existingDocs.push(doc);
      if (doc.displayName) {
        existingDocsByTitle.set(doc.displayName, doc);
      }
      const metaList = Array.isArray(doc.customMetadata) ? doc.customMetadata : [];
      const srcMeta = metaList.find((m) => m.key === "source_file")?.stringValue;
      const subjMeta = metaList.find((m) => m.key === "subject_code")?.stringValue;
      const normalizedSubj = detectSubjectCode(srcMeta || doc.displayName || "", subjMeta || null);
      if (srcMeta) {
        const key = `${normalizedSubj.toUpperCase()}::${toAscii(srcMeta).toLowerCase()}`;
        existingDocsBySourceFile.set(key, doc);
        if (doc.name) {
          docSourceFileByName.set(doc.name, toAscii(srcMeta).toLowerCase());
        }
      }
    }
  } catch (err) {
    console.warn(`⚠️  Could not list existing documents (continuing): ${err.message}`);
  }

  console.log(`\n📄 Documents currently in store: ${existingDocs.length}`);

  // Pre-compute which existing documents are already claimed by an exact source_file match
  // so legacyTitle fallback NEVER steals a match from an additional PDF in the same subject!
  const claimedDocNames = new Set();
  for (const item of pdfFiles) {
    const subjectCode = detectSubjectCode(item.fileName, forcedSubjectCode, item.folderHint);
    const sourceKey = `${subjectCode.toUpperCase()}::${toAscii(item.fileName).toLowerCase()}`;
    const exactMatch = existingDocsBySourceFile.get(sourceKey);
    if (exactMatch?.name) {
      claimedDocNames.add(exactMatch.name);
    }
  }

  // 3. Upload each missing PDF (supports MULTIPLE PDFs per subject!)
  const catalogEntries = [];
  const usedLegacySubjectTitles = new Set();
  let uploadedCount = 0;

  for (const item of pdfFiles) {
    const { fullPath, fileName, folderHint } = item;
    const stat = fs.statSync(fullPath);
    const subjectCode = detectSubjectCode(fileName, forcedSubjectCode, folderHint);
    const asciiFile = toAscii(fileName);
    const displayName = buildDisplayTitle(fileName, subjectCode);
    const legacyTitle = buildLegacyDisplayTitle(subjectCode);
    const sourceKey = `${subjectCode.toUpperCase()}::${asciiFile.toLowerCase()}`;

    let matchedExisting =
      existingDocsBySourceFile.get(sourceKey) ||
      existingDocsByTitle.get(displayName) ||
      null;

    // Only allow legacyTitle fallback if that legacy doc has NO conflicting source_file metadata
    // and is not already claimed by another local file!
    if (!matchedExisting && legacyTitle && !usedLegacySubjectTitles.has(legacyTitle)) {
      const legacyCandidate = existingDocsByTitle.get(legacyTitle);
      if (legacyCandidate) {
        const legacySrc = legacyCandidate.name ? docSourceFileByName.get(legacyCandidate.name) : null;
        const isClaimedElsewhere = legacyCandidate.name && claimedDocNames.has(legacyCandidate.name);
        const hasDifferentSourceFile = Boolean(legacySrc && legacySrc !== asciiFile.toLowerCase());
        if (!isClaimedElsewhere && !hasDifferentSourceFile) {
          matchedExisting = legacyCandidate;
          usedLegacySubjectTitles.add(legacyTitle);
        }
      }
    }

    if (matchedExisting) {
      console.log(`\n⏭️  Skipping already-indexed PDF: [${subjectCode}] ${item.relativePath}`);
      catalogEntries.push({
        subjectCode,
        subjectName: SUBJECT_NAMES[subjectCode] || subjectCode,
        displayName: matchedExisting.displayName || displayName,
        fileName,
        fileSizeBytes: stat.size,
        documentName: matchedExisting.name || null,
        state: "ACTIVE",
        indexedAt: matchedExisting.createTime || new Date().toISOString(),
        isOptional: !Boolean(SUBJECT_NAMES[subjectCode]),
      });
      continue;
    }

    const mb = (stat.size / (1024 * 1024)).toFixed(1);
    console.log(`\n📤 Uploading [${subjectCode}] ${item.relativePath} (${mb} MB)...`);

    const pdfBuffer = fs.readFileSync(fullPath);
    const pdfBlob = new Blob([pdfBuffer], { type: "application/pdf" });

    const op = await ai.fileSearchStores.uploadToFileSearchStore({
      fileSearchStoreName: storeName,
      file: pdfBlob,
      config: {
        displayName,
        mimeType: "application/pdf",
        customMetadata: [
          { key: "subject_code", stringValue: subjectCode },
          {
            key: "curriculum",
            stringValue: SUBJECT_NAMES[subjectCode] ? "SACAA_PPL_H" : "OPTIONAL_SUPPLEMENTAL",
          },
          { key: "source_file", stringValue: asciiFile },
        ],
      },
    });

    const completed = await waitForOperation(ai, op, displayName);
    const docName = completed?.response?.documentName || null;
    uploadedCount += 1;

    catalogEntries.push({
      subjectCode,
      subjectName: SUBJECT_NAMES[subjectCode] || subjectCode,
      displayName,
      fileName,
      fileSizeBytes: stat.size,
      documentName: docName,
      state: "ACTIVE",
      indexedAt: new Date().toISOString(),
      isOptional: !Boolean(SUBJECT_NAMES[subjectCode]),
    });
  }

  // 4. Merge any existing catalog entries from other folders/subjects so partial runs never drop existing books
  const mergedByKey = new Map();
  if (fs.existsSync(CATALOG_PATH)) {
    try {
      const prevCatalog = JSON.parse(fs.readFileSync(CATALOG_PATH, "utf8"));
      if (Array.isArray(prevCatalog?.textbooks)) {
        for (const prev of prevCatalog.textbooks) {
          const k = prev.documentName
            ? `doc:${prev.documentName}`
            : `file:${String(prev.subjectCode || "").toUpperCase()}::${toAscii(prev.fileName || "").toLowerCase()}`;
          mergedByKey.set(k, prev);
        }
      }
    } catch {
      // ignore malformed previous catalog
    }
  }
  for (const entry of catalogEntries) {
    const k = entry.documentName
      ? `doc:${entry.documentName}`
      : `file:${String(entry.subjectCode || "").toUpperCase()}::${toAscii(entry.fileName || "").toLowerCase()}`;
    mergedByKey.set(k, entry);
  }
  const finalEntries = Array.from(mergedByKey.values());

  // 5. Write non-secret catalog JSON for the app UI
  const catalog = {
    storeDisplayName: STORE_DISPLAY_NAME,
    updatedAt: new Date().toISOString(),
    totalSubjects: 8,
    indexedSubjects: Array.from(
      new Set(finalEntries.map((c) => c.subjectCode).filter((c) => c && c !== "GENERAL"))
    ).sort(),
    missingSubjects: Object.keys(SUBJECT_NAMES).filter(
      (code) => !finalEntries.some((c) => c.subjectCode === code)
    ),
    textbooks: finalEntries,
  };

  fs.mkdirSync(path.dirname(CATALOG_PATH), { recursive: true });
  fs.writeFileSync(CATALOG_PATH, JSON.stringify(catalog, null, 2) + "\n", "utf8");

  console.log(`\n🎉 Ingestion complete!`);
  console.log(`   • Store Name: ${storeName}`);
  console.log(`   • Newly Uploaded This Run: ${uploadedCount}`);
  console.log(`   • Total Indexed PDFs in Catalog: ${finalEntries.length} (${catalog.indexedSubjects.join(", ")})`);
  console.log(`   • Pending Mandatory Subjects: ${catalog.missingSubjects.join(", ") || "None — all 8 loaded!"}`);
  console.log(`   • Catalog saved to: src/lib/data/textbookCatalog.json`);
  console.log(`   • Tip: Click "Refresh" in Admin → RAG Knowledge Store to pull new cloud sources immediately!\n`);
}

main().catch((err) => {
  console.error("\n❌ Ingestion failed:", err?.message || err);
  process.exit(1);
});
