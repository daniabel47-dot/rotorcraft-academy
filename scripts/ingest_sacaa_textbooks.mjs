#!/usr/bin/env node
/**
 * Rotorcraft Academy — SACAA PPL(H) Textbook Ingestion Script
 *
 * Uploads SACAA-approved helicopter textbooks (PDFs) from a local directory
 * into a persistent Google Gemini File Search Store (Managed RAG).
 *
 * Usage:
 *   node scripts/ingest_sacaa_textbooks.mjs
 *   node scripts/ingest_sacaa_textbooks.mjs "C:\path\to\SAACA_Textbooks"
 *
 * Safe to re-run anytime! Already-uploaded textbooks (matched by displayName)
 * are skipped automatically, so dropping the remaining 2 books (POF_H, COM_H)
 * into the folder and re-running will only index the new files.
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

function toAscii(str) {
  return String(str)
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

function detectSubjectCode(fileName, forcedSubjectCode) {
  if (forcedSubjectCode) {
    return forcedSubjectCode.toUpperCase().replace(/[^A-Z0-9_]+/g, "_");
  }
  const upper = fileName.toUpperCase();
  const codes = Object.keys(SUBJECT_NAMES);
  for (const code of codes) {
    if (upper.includes(code)) return code;
  }
  // Support optional subject prefixes like "R44_POH - Robinson R44 Flight Manual.pdf" or "MOUNTAIN_OPS — Notes.pdf"
  const prefixMatch = fileName.match(/^([A-Z0-9_]{3,20})\s*[-—–_]/);
  if (prefixMatch && prefixMatch[1]) {
    return prefixMatch[1].toUpperCase();
  }
  if (upper.includes("PRINCIPLES") || upper.includes("FLIGHT")) return "POF_H";
  if (upper.includes("TECHNICAL") || upper.includes("GENERAL")) return "ATG_H";
  if (upper.includes("PERFORMANCE") && upper.includes("PLANNING")) return "FPP_H";
  if (upper.includes("AIR LAW") || upper.includes("AIRLAW")) return "ALW_H";
  if (upper.includes("METEOROLOGY") || upper.includes("MET ")) return "MET_H";
  if (upper.includes("HUMAN")) return "HP_H";
  if (upper.includes("NAVIGATION") || upper.includes("NAV")) return "NAV_H";
  if (upper.includes("COMM") || upper.includes("RADIO")) return "COM_H";
  return "GENERAL";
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

  const pdfFiles = fs
    .readdirSync(textbooksDir)
    .filter((f) => f.toLowerCase().endsWith(".pdf"))
    .sort();

  if (pdfFiles.length === 0) {
    console.error(`❌ No PDF files found in ${textbooksDir}`);
    process.exit(1);
  }

  console.log(`\n🚁 Rotorcraft Academy — Gemini File Search Textbook Ingestion`);
  console.log(`📂 Source folder: ${textbooksDir}`);
  console.log(`📚 Found ${pdfFiles.length} PDF textbook(s):\n`);
  for (const f of pdfFiles) {
    const stat = fs.statSync(path.join(textbooksDir, f));
    const mb = (stat.size / (1024 * 1024)).toFixed(1);
    const code = detectSubjectCode(f, forcedSubjectCode);
    console.log(`   • [${code}] ${f} (${mb} MB)`);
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
      if (srcMeta) {
        existingDocsBySourceFile.set(`${(subjMeta || "").toUpperCase()}::${srcMeta.toLowerCase()}`, doc);
      }
    }
  } catch (err) {
    console.warn(`⚠️  Could not list existing documents (continuing): ${err.message}`);
  }

  console.log(`\n📄 Documents currently in store: ${existingDocs.length}`);

  // 3. Upload each missing PDF (supports MULTIPLE PDFs per subject!)
  const catalogEntries = [];
  const usedLegacySubjectTitles = new Set();
  for (const fileName of pdfFiles) {
    const fullPath = path.join(textbooksDir, fileName);
    const stat = fs.statSync(fullPath);
    const subjectCode = detectSubjectCode(fileName, forcedSubjectCode);
    const asciiFile = toAscii(fileName);
    const displayName = buildDisplayTitle(fileName, subjectCode);
    const legacyTitle = buildLegacyDisplayTitle(subjectCode);
    const sourceKey = `${subjectCode.toUpperCase()}::${asciiFile.toLowerCase()}`;

    const matchedExisting =
      existingDocsBySourceFile.get(sourceKey) ||
      existingDocsByTitle.get(displayName) ||
      (legacyTitle && !usedLegacySubjectTitles.has(legacyTitle) && existingDocsByTitle.get(legacyTitle));

    if (matchedExisting) {
      if (legacyTitle && matchedExisting.displayName === legacyTitle) {
        usedLegacySubjectTitles.add(legacyTitle);
      }
      console.log(`\n⏭️  Skipping already-indexed PDF: [${subjectCode}] ${fileName}`);
      catalogEntries.push({
        subjectCode,
        subjectName: SUBJECT_NAMES[subjectCode] || subjectCode,
        displayName: matchedExisting.displayName || displayName,
        fileName,
        fileSizeBytes: stat.size,
        documentName: matchedExisting.name || null,
        state: matchedExisting.state || "ACTIVE",
        indexedAt: matchedExisting.createTime || new Date().toISOString(),
        isOptional: !Boolean(SUBJECT_NAMES[subjectCode]),
      });
      continue;
    }

    const mb = (stat.size / (1024 * 1024)).toFixed(1);
    console.log(`\n📤 Uploading [${subjectCode}] ${fileName} (${mb} MB)...`);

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

    catalogEntries.push({
      subjectCode,
      subjectName: SUBJECT_NAMES[subjectCode] || subjectCode,
      displayName,
      fileName,
      fileSizeBytes: stat.size,
      documentName: docName,
      state: "ACTIVE",
      indexedAt: new Date().toISOString(),
    });
  }

  // 4. Write non-secret catalog JSON for the app UI
  const catalog = {
    storeDisplayName: STORE_DISPLAY_NAME,
    updatedAt: new Date().toISOString(),
    totalSubjects: 8,
    indexedSubjects: Array.from(new Set(catalogEntries.map((c) => c.subjectCode).filter((c) => c !== "GENERAL"))),
    missingSubjects: Object.keys(SUBJECT_NAMES).filter(
      (code) => !catalogEntries.some((c) => c.subjectCode === code)
    ),
    textbooks: catalogEntries,
  };

  fs.mkdirSync(path.dirname(CATALOG_PATH), { recursive: true });
  fs.writeFileSync(CATALOG_PATH, JSON.stringify(catalog, null, 2) + "\n", "utf8");

  console.log(`\n🎉 Ingestion complete!`);
  console.log(`   • Store Name: ${storeName}`);
  console.log(`   • Indexed Textbooks: ${catalogEntries.length} (${catalog.indexedSubjects.join(", ")})`);
  console.log(`   • Pending Textbooks: ${catalog.missingSubjects.join(", ") || "None — all 8 loaded!"}`);
  console.log(`   • Catalog saved to: src/lib/data/textbookCatalog.json\n`);
}

main().catch((err) => {
  console.error("\n❌ Ingestion failed:", err?.message || err);
  process.exit(1);
});
