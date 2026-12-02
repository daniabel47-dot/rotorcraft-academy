import { MandatorySubjectCode } from "@/types";

export const MAX_WEB_UPLOAD_MB = 100;
export const MAX_WEB_UPLOAD_BYTES = MAX_WEB_UPLOAD_MB * 1024 * 1024; // 100 MiB (Gemini File Search per-file limit)
export const MAX_PROXY_CHUNK_BYTES = 3 * 1024 * 1024; // 3 MiB (12 x 256 KiB, safely under Vercel's 4.5 MB limit)
export const DEFAULT_CHUNK_GRANULARITY = 256 * 1024; // 256 KiB (standard Google Scotty granularity)

const MANDATORY_CODE_ALIASES: Array<{ code: MandatorySubjectCode; patterns: RegExp[] }> = [
  {
    code: "POF_H",
    patterns: [
      /\bPOF[\s_-]*\(?\s*H\s*\)?\b/i,
      /^POF(?:\s*[-—–_:]|\b)/i,
    ],
  },
  {
    code: "ATG_H",
    patterns: [
      /\bATG[\s_-]*\(?\s*H\s*\)?\b/i,
      /^ATG(?:\s*[-—–_:]|\b)/i,
    ],
  },
  {
    code: "FPP_H",
    patterns: [
      /\bFPP[\s_-]*\(?\s*H\s*\)?\b/i,
      /^FPP(?:\s*[-—–_:]|\b)/i,
    ],
  },
  {
    code: "ALW_H",
    patterns: [
      /\bALW[\s_-]*\(?\s*H\s*\)?\b/i,
      /^ALW(?:\s*[-—–_:]|\b)/i,
    ],
  },
  {
    code: "MET_H",
    patterns: [
      /\bMET[\s_-]*\(?\s*H\s*\)?\b/i,
      /^MET(?:\s*[-—–_:]|\b)/i,
    ],
  },
  {
    code: "HP_H",
    patterns: [
      /\bHP[\s_-]*\(?\s*H\s*\)?\b/i,
      /\bHPL\b/i,
      /^HP(?:\s*[-—–_:]|\b)/i,
    ],
  },
  {
    code: "NAV_H",
    patterns: [
      /\bNAV[\s_-]*\(?\s*H\s*\)?\b/i,
      /^NAV(?:\s*[-—–_:]|\b)/i,
    ],
  },
  {
    code: "COM_H",
    patterns: [
      /\bCOM[\s_-]*\(?\s*H\s*\)?\b/i,
      /\bRTF\b/i,
      /^COM(?:\s*[-—–_:]|\b)/i,
    ],
  },
];

// Agency/generic prefixes that should NOT be mistaken for custom optional subject codes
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

export function toAsciiSafe(str: string): string {
  return String(str || "")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[^\x20-\x7E]/g, "");
}

export function normalizeMandatoryCodeAlias(raw?: string | null): MandatorySubjectCode | null {
  const cleaned = String(raw || "").trim().toUpperCase();
  if (!cleaned) return null;
  for (const { code, patterns } of MANDATORY_CODE_ALIASES) {
    if (cleaned === code) return code;
    if (patterns.some((p) => p.test(cleaned))) return code;
  }
  return null;
}

function detectMandatoryByKeywords(text: string): MandatorySubjectCode | null {
  const upper = text.toUpperCase();
  if (!upper) return null;

  // Check FPP_H before generic "FLIGHT" so "Flight Planning & Performance" never maps to POF_H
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

/**
 * Classifies a textbook/supplement PDF into one of the 8 mandatory SACAA PPL(H)
 * subject codes, an explicit custom optional subject code, or "GENERAL".
 */
export function detectSubjectCodeFromMetadata(input: {
  explicitCode?: string | null;
  fileName?: string | null;
  displayName?: string | null;
  folderHint?: string | null;
}): string {
  const explicit = String(input.explicitCode || "").trim().toUpperCase();
  if (explicit && explicit !== "GENERAL") {
    const normalizedExplicit = normalizeMandatoryCodeAlias(explicit);
    if (normalizedExplicit) return normalizedExplicit;
    if (!GENERIC_NON_SUBJECT_PREFIXES.has(explicit)) {
      return explicit.replace(/[^A-Z0-9_]+/g, "_");
    }
  }

  const candidates = [
    String(input.fileName || "").trim(),
    String(input.displayName || "").trim(),
    String(input.folderHint || "").trim(),
  ].filter(Boolean);

  // 1. Check mandatory code aliases (POF_H, POF-H, POF -, COM_H, COM-H, COM -, etc.)
  for (const text of candidates) {
    const alias = normalizeMandatoryCodeAlias(text);
    if (alias) return alias;
  }

  // 2. Check subject keywords across filename, displayName, and subfolder name
  for (const text of candidates) {
    const byKeyword = detectMandatoryByKeywords(text);
    if (byKeyword) return byKeyword;
  }

  // 3. Explicit custom optional subject prefix like "R44_POH - Flight Manual.pdf"
  for (const text of candidates) {
    const prefixMatch = text.match(/^([A-Z][A-Z0-9_]{2,19})\s*[-—–:]/);
    if (prefixMatch && prefixMatch[1]) {
      const candidateCode = prefixMatch[1].toUpperCase();
      if (!GENERIC_NON_SUBJECT_PREFIXES.has(candidateCode)) {
        return candidateCode;
      }
    }
  }

  return "GENERAL";
}
