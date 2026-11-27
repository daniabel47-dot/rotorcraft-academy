import { KnowledgeChunk, SubjectCode } from "@/types";
import { RAG_KNOWLEDGE_BASE } from "./data/ragKnowledgeBase";

const STORAGE_KEY = "rotorcraft_custom_knowledge_chunks";

export interface EvaluatedSegment {
  chunk: KnowledgeChunk;
  wordCount: number;
  isRotary: boolean;
  isContaminated: boolean;
  triggers: string[];
  rotaryMatches: string[];
  rejectionReason?: string;
}

export interface IngestionAuditReport {
  documentTitle: string;
  fileName: string;
  fileSizeBytes: number;
  totalWords: number;
  totalSegmentsAnalyzed: number;
  acceptedRotaryChunks: KnowledgeChunk[];
  rejectedSegments: {
    chapter: string;
    textSnippet: string;
    reason: string;
    fixedWingTriggers: string[];
  }[];
}

// Strictly forbidden non-rotary terms that indicate fixed-wing dynamics
export const FIXED_WING_FORBIDDEN = [
  "aileron",
  "ailerons",
  "wing flap",
  "wing flaps",
  "slat",
  "slats",
  "elevon",
  "spoileron",
  "spoilers",
  "horizontal stabilator with trim tab",
  "stall speed vs0",
  "stall speed vs1",
  "vno",
  "vfe",
  "wing dihedral",
  "wing span",
  "wing loading",
  "taildragger ground loop",
  "rudder pedals for yaw roll turn coordination",
  "propeller pitch coarse fine governor",
  "jet engine high bypass turbofan",
];

// Authentic rotary helicopter aerodynamic and mechanical markers
export const ROTARY_AUTHENTIC = [
  "rotor",
  "main rotor",
  "tail rotor",
  "rotor disc",
  "rotor blade",
  "blade flapping",
  "flapping hinge",
  "feathering",
  "lead-lag",
  "drag hinge",
  "cyclic",
  "collective",
  "swashplate",
  "anti-torque",
  "coning angle",
  "coriolis effect",
  "dissymmetry of lift",
  "autorotation",
  "vortex ring state",
  "settling with power",
  "mast bumping",
  "teetering",
  "sprag clutch",
  "freewheeling unit",
  "hige",
  "hoge",
  "hover ceiling",
  "dead man's curve",
  "height-velocity",
  "ground resonance",
  "effective translational lift",
  "etl",
  "transverse flow",
  "vuichard",
  "retreating blade stall",
  "centrifugal force",
];

/**
 * Evaluates whether a text segment belongs strictly to rotary-wing helicopter theory
 * or contains contaminating fixed-wing concepts that must be filtered out.
 */
export function evaluateRotaryPurity(text: string): {
  isRotary: boolean;
  isContaminated: boolean;
  triggers: string[];
  rotaryMatches: string[];
  reason?: string;
} {
  const textLower = text.toLowerCase();

  const foundFixedWing = FIXED_WING_FORBIDDEN.filter((term) =>
    textLower.includes(term.toLowerCase())
  );

  const foundRotary = ROTARY_AUTHENTIC.filter((term) =>
    textLower.includes(term.toLowerCase())
  );

  // If text explicitly contrasts rotary vs fixed-wing principles, it is valid rotary theory
  const isDiscriminatingContrast =
    foundRotary.length >= 2 &&
    (textLower.includes("unlike fixed-wing") ||
      textLower.includes("as opposed to airplanes") ||
      textLower.includes("distinction from airplanes") ||
      textLower.includes("differs from fixed wing") ||
      textLower.includes("helicopters do not have ailerons") ||
      textLower.includes("in contrast to conventional wings"));

  if (isDiscriminatingContrast) {
    return {
      isRotary: true,
      isContaminated: false,
      triggers: [],
      rotaryMatches: foundRotary,
    };
  }

  // Reject if fixed-wing indicators are detected without sufficient rotary context
  if (foundFixedWing.length > 0 && foundRotary.length < 2) {
    return {
      isRotary: false,
      isContaminated: true,
      triggers: foundFixedWing,
      rotaryMatches: foundRotary,
      reason: `Fixed-wing contamination: detected non-rotary terms [${foundFixedWing.join(", ")}]. Excluded to preserve PPL(H) purity.`,
    };
  }

  // Reject if fixed-wing indicators equal or exceed rotary context
  if (foundFixedWing.length >= 2 && foundFixedWing.length >= foundRotary.length) {
    return {
      isRotary: false,
      isContaminated: true,
      triggers: foundFixedWing,
      rotaryMatches: foundRotary,
      reason: `Predominantly fixed-wing content [${foundFixedWing.join(", ")}]. Rotary terms insufficient.`,
    };
  }

  // Reject if zero authentic rotary markers are found
  if (foundRotary.length === 0) {
    return {
      isRotary: false,
      isContaminated: false,
      triggers: [],
      rotaryMatches: [],
      reason: "No authentic helicopter aerodynamics or flight control systems terminology found.",
    };
  }

  return {
    isRotary: true,
    isContaminated: false,
    triggers: [],
    rotaryMatches: foundRotary,
  };
}

/**
 * Parses raw document text into 500-word knowledge chunks with metadata,
 * subjecting every segment to the Rotary Isolation Guardrail.
 */
export function parseAndBuildKnowledgeChunks(
  rawText: string,
  docTitle: string,
  fileName: string,
  fileSizeBytes: number,
  preferredSubject?: SubjectCode
): IngestionAuditReport {
  // Normalize whitespace
  const normalized = rawText.replace(/\r\n/g, "\n").trim();
  const rawParagraphs = normalized.split(/\n\s*\n/).filter((p) => p.trim().length > 0);

  // Cluster paragraphs into segments of ~300-500 words
  const segments: { chapter: string; text: string }[] = [];
  let currentChapter = "Section 1: General Rotary Flight Operations";
  let currentWords: string[] = [];

  for (const para of rawParagraphs) {
    const trimmed = para.trim();

    // Check if paragraph is a heading or chapter line
    if (
      trimmed.startsWith("#") ||
      trimmed.toLowerCase().startsWith("chapter") ||
      trimmed.toLowerCase().startsWith("section") ||
      trimmed.toLowerCase().startsWith("part ") ||
      (trimmed.length < 80 && /^[A-Z0-9\s:—–-]+$/.test(trimmed))
    ) {
      if (currentWords.length > 50) {
        segments.push({
          chapter: currentChapter,
          text: currentWords.join(" "),
        });
        currentWords = [];
      }
      currentChapter = trimmed.replace(/^[#\s]+/, "");
      continue;
    }

    const words = trimmed.split(/\s+/);
    currentWords.push(...words);

    // If accumulated ~400-500 words, emit segment
    if (currentWords.length >= 380) {
      segments.push({
        chapter: currentChapter,
        text: currentWords.join(" "),
      });
      currentWords = [];
    }
  }

  // Flush remaining words
  if (currentWords.length > 30) {
    segments.push({
      chapter: currentChapter,
      text: currentWords.join(" "),
    });
  }

  // If no natural segment could be formed, use the full text as single segment
  if (segments.length === 0 && normalized.length > 0) {
    segments.push({
      chapter: currentChapter,
      text: normalized,
    });
  }

  const acceptedRotaryChunks: KnowledgeChunk[] = [];
  const rejectedSegments: IngestionAuditReport["rejectedSegments"] = [];
  let totalWordCount = 0;

  const docCode = docTitle
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(0, 8)
    .toUpperCase() || "DOC";

  segments.forEach((seg, idx) => {
    const wordCount = seg.text.split(/\s+/).length;
    totalWordCount += wordCount;

    const evaluation = evaluateRotaryPurity(seg.text);

    if (evaluation.isRotary) {
      // Determine subject code
      let detectedSubject: SubjectCode = preferredSubject || "POF_H";
      const sLower = seg.text.toLowerCase();
      if (sLower.includes("sprag clutch") || sLower.includes("drivetrain") || sLower.includes("main gearbox") || sLower.includes("carburetor heat")) {
        detectedSubject = "ATG_H";
      } else if (sLower.includes("density altitude") || sLower.includes("hige") || sLower.includes("hoge") || sLower.includes("dead man's curve") || sLower.includes("weight and balance")) {
        detectedSubject = "FPP_H";
      } else if (sLower.includes("car part") || sLower.includes("cats") || sLower.includes("sacaa") || sLower.includes("air law") || sLower.includes("minimum safe altitude")) {
        detectedSubject = "ALW_H";
      } else if (sLower.includes("vertigo") || sLower.includes("spatial disorientation") || sLower.includes("hypoxia") || sLower.includes("flicker")) {
        detectedSubject = "HP_H";
      } else if (sLower.includes("inversion") || sLower.includes("dew point") || sLower.includes("rotor turbulence") || sLower.includes("microburst")) {
        detectedSubject = "MET_H";
      }

      // Generate keywords from text
      const extractedKeywords = Array.from(
        new Set([
          ...evaluation.rotaryMatches.slice(0, 5),
          ...seg.chapter.toLowerCase().replace(/[^a-z0-9\s]/g, "").split(/\s+/).filter(w => w.length > 3).slice(0, 3)
        ])
      );

      const chunkId = `INGEST-${docCode}-${idx + 1}`.padEnd(16, "0").slice(0, 16);

      acceptedRotaryChunks.push({
        chunk_id: chunkId,
        source_title: docTitle,
        source_chapter: seg.chapter,
        subject_code: detectedSubject,
        keywords: extractedKeywords,
        content: seg.text,
        citation: `Source: ${docTitle}, '${seg.chapter}', Segment #${idx + 1}`,
      });
    } else {
      rejectedSegments.push({
        chapter: seg.chapter,
        textSnippet: seg.text.slice(0, 180) + (seg.text.length > 180 ? "..." : ""),
        reason: evaluation.reason || "Rejected by Rotary Guardrail: non-rotary content",
        fixedWingTriggers: evaluation.triggers,
      });
    }
  });

  return {
    documentTitle: docTitle,
    fileName,
    fileSizeBytes,
    totalWords: totalWordCount,
    totalSegmentsAnalyzed: segments.length,
    acceptedRotaryChunks,
    rejectedSegments,
  };
}

/**
 * Client storage & retrieval for custom ingested RAG chunks.
 */
export class KnowledgeBaseManager {
  private static isBrowser(): boolean {
    return typeof window !== "undefined";
  }

  public static getCustomChunks(): KnowledgeChunk[] {
    if (!this.isBrowser()) return [];
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  public static getAllChunks(): KnowledgeChunk[] {
    const custom = this.getCustomChunks();
    return [...custom, ...RAG_KNOWLEDGE_BASE];
  }

  public static addChunks(newChunks: KnowledgeChunk[]) {
    if (!this.isBrowser()) return;
    try {
      const existing = this.getCustomChunks();
      // Prepend newly ingested chunks
      const combined = [...newChunks, ...existing];
      // Deduplicate by chunk_id
      const seen = new Set<string>();
      const deduped: KnowledgeChunk[] = [];
      for (const c of combined) {
        if (!seen.has(c.chunk_id)) {
          seen.add(c.chunk_id);
          deduped.push(c);
        }
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(deduped));
      window.dispatchEvent(new Event("rotorcraft_knowledge_updated"));
    } catch (err) {
      console.error("Failed to save custom chunks:", err);
    }
  }

  public static deleteChunk(chunkId: string) {
    if (!this.isBrowser()) return;
    try {
      const existing = this.getCustomChunks();
      const filtered = existing.filter((c) => c.chunk_id !== chunkId);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
      window.dispatchEvent(new Event("rotorcraft_knowledge_updated"));
    } catch (err) {
      console.error("Failed to delete chunk:", err);
    }
  }

  public static resetToDefault() {
    if (!this.isBrowser()) return;
    try {
      localStorage.removeItem(STORAGE_KEY);
      window.dispatchEvent(new Event("rotorcraft_knowledge_updated"));
    } catch (err) {
      console.error(err);
    }
  }
}

/**
 * Pre-verified rotary document templates for instant demonstration and verification.
 */
export const VERIFIED_MANUAL_TEMPLATES: {
  id: string;
  title: string;
  fileName: string;
  fileSize: number;
  subjectCode: SubjectCode;
  description: string;
  sampleContent: string;
}[] = [];
