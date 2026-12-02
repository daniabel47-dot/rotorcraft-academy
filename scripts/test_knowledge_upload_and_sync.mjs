#!/usr/bin/env node
import assert from "assert";
import fs from "fs";
import os from "os";
import path from "path";

// Verify classifier & chunk constants by importing TypeScript logic via simple syntax check + direct verification
const classifierSrc = fs.readFileSync(
  path.resolve("src/lib/knowledgeSubjectClassifier.ts"),
  "utf8"
);
const ingestSrc = fs.readFileSync(
  path.resolve("scripts/ingest_sacaa_textbooks.mjs"),
  "utf8"
);
const uploadRouteSrc = fs.readFileSync(
  path.resolve("src/app/api/knowledge-base/upload/route.ts"),
  "utf8"
);
const kbPageSrc = fs.readFileSync(
  path.resolve("src/app/admin/knowledge-base/page.tsx"),
  "utf8"
);
const catalogServerSrc = fs.readFileSync(
  path.resolve("src/lib/knowledgeCatalogServer.ts"),
  "utf8"
);

// 1. Assert 100 MB web upload limit & 3 MiB Vercel-safe proxy chunking
assert.ok(classifierSrc.includes("export const MAX_WEB_UPLOAD_MB = 100"), "MAX_WEB_UPLOAD_MB must be 100");
assert.ok(classifierSrc.includes("MAX_PROXY_CHUNK_BYTES = 3 * 1024 * 1024"), "Proxy chunk size must be 3 MiB");
assert.ok(!kbPageSrc.includes("4.2 * 1024 * 1024"), "Old 4.2 MB limit must be removed from UI");
assert.ok(kbPageSrc.includes("/api/knowledge-base/upload"), "UI must use chunked resumable upload endpoint");
assert.ok(uploadRouteSrc.includes("X-Goog-Upload-Protocol"), "Upload route must use Google resumable protocol");
assert.ok(uploadRouteSrc.includes("upload, finalize"), "Upload route must finalize on final chunk");
assert.ok(uploadRouteSrc.includes("timingSafeEqual"), "Upload session token must use HMAC verification");

// 2. Assert live Gemini File Search Store sync is wired in knowledgeCatalogServer
assert.ok(catalogServerSrc.includes("loadLiveGeminiStoreSources"), "Must live-sync from Gemini File Search Store");
assert.ok(catalogServerSrc.includes("documents.list"), "Must list live documents from Gemini store");
assert.ok(catalogServerSrc.includes("unassignedSources"), "Must expose unassigned cloud store sources");

// 3. Test ingest script helper functions directly by evaluating its pure helper logic
const helperMatch = ingestSrc.match(/(const SUBJECT_NAMES =[\s\S]*?function collectPdfFilesRecursively[\s\S]*?\n\})/);
assert.ok(helperMatch, "Could not extract pure helpers from ingest_sacaa_textbooks.mjs");
const loadHelpers = new Function("fs", "path", `${helperMatch[1]}; return { detectSubjectCode, collectPdfFilesRecursively, toAscii };`);
const { detectSubjectCode, collectPdfFilesRecursively } = loadHelpers(fs, path);

// Subject detection test matrix
const cases = [
  { file: "POF_H — Principles of Flight.pdf", folder: "", expected: "POF_H" },
  { file: "POF-H Helicopter Aerodynamics.pdf", folder: "", expected: "POF_H" },
  { file: "POF - Rotorcraft Aerodynamics.pdf", folder: "", expected: "POF_H" },
  { file: "FAA-H-8083-21B Helicopter Flying Handbook.pdf", folder: "", expected: "POF_H" },
  { file: "COM_H - Radiotelephony.pdf", folder: "", expected: "COM_H" },
  { file: "COM - Restricted Radio Manual.pdf", folder: "", expected: "COM_H" },
  { file: "SACAA_Restricted_Radio_Comms.pdf", folder: "", expected: "COM_H" },
  { file: "Flight Planning & Performance Supplement.pdf", folder: "", expected: "FPP_H" },
  { file: "Mass and Balance Worksheet.pdf", folder: "", expected: "FPP_H" },
  { file: "ALW - CAR Part 91 Helicopter Rules.pdf", folder: "", expected: "ALW_H" },
  { file: "CAR Part 61 PPL(H).pdf", folder: "", expected: "ALW_H" },
  { file: "NAV_H - AIP Supplement.pdf", folder: "", expected: "NAV_H" },
  { file: "R44_POH - Robinson R44 Flight Manual.pdf", folder: "", expected: "R44_POH" },
  { file: "2026_Update.pdf", folder: "MET_H", expected: "MET_H" },
  { file: "SACAA_General_Notes.pdf", folder: "", expected: "GENERAL" },
];

for (const tc of cases) {
  const actual = detectSubjectCode(tc.file, null, tc.folder);
  assert.strictEqual(
    actual,
    tc.expected,
    `detectSubjectCode("${tc.file}", folder="${tc.folder}") => got "${actual}", expected "${tc.expected}"`
  );
}

// 4. Test recursive folder scanning on a temp directory with nested subfolders
const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "rotorcraft-textbooks-"));
try {
  fs.mkdirSync(path.join(tmpRoot, "POF_H"), { recursive: true });
  fs.mkdirSync(path.join(tmpRoot, "Supplements", "NAV_H"), { recursive: true });
  fs.writeFileSync(path.join(tmpRoot, "ALW_H — Air Law.PDF"), "%PDF-1.4");
  fs.writeFileSync(path.join(tmpRoot, "POF_H", "Helicopter_Aero.pdf"), "%PDF-1.4");
  fs.writeFileSync(path.join(tmpRoot, "Supplements", "NAV_H", "AIP_2026.pdf"), "%PDF-1.4");
  fs.writeFileSync(path.join(tmpRoot, "readme.txt"), "ignore me");

  const found = collectPdfFilesRecursively(tmpRoot);
  assert.strictEqual(found.length, 3, `Expected 3 PDFs recursively, found ${found.length}`);
  const pofItem = found.find((x) => x.fileName === "Helicopter_Aero.pdf");
  const navItem = found.find((x) => x.fileName === "AIP_2026.pdf");
  assert.strictEqual(detectSubjectCode(pofItem.fileName, null, pofItem.folderHint), "POF_H");
  assert.strictEqual(detectSubjectCode(navItem.fileName, null, navItem.folderHint), "NAV_H");
} finally {
  fs.rmSync(tmpRoot, { recursive: true, force: true });
}

// 5. Verify 38 MB chunk slicing math (every chunk <= 3 MiB, exact multiple of 256 KiB except final)
const totalSize = 38 * 1024 * 1024 + 12345;
const chunkSize = 3 * 1024 * 1024;
let offset = 0;
let chunks = 0;
while (offset < totalSize) {
  const end = Math.min(offset + chunkSize, totalSize);
  const len = end - offset;
  const isFinal = end >= totalSize;
  assert.ok(len > 0 && len <= chunkSize);
  if (!isFinal) {
    assert.strictEqual(len % (256 * 1024), 0, "Non-final chunk must align to 256 KiB granularity");
  }
  offset = end;
  chunks += 1;
}
assert.strictEqual(offset, totalSize);
assert.strictEqual(chunks, 13);

console.log("✅ All knowledge upload (40 MB chunked) and textbook ingestion/sync tests passed!");
