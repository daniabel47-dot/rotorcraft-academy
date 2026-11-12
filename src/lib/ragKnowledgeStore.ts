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
export const VERIFIED_MANUAL_TEMPLATES = [
  {
    id: "BELL_206",
    title: "Bell 206B JetRanger Rotorcraft Flight Manual (RFM)",
    fileName: "Bell_206B_RFM_Rev12.pdf",
    fileSize: 4200000,
    subjectCode: "FPP_H" as SubjectCode,
    description: "Official flight manual covering Allison 250-C20B turbine limits, teetering rotor coning limits, and HIGE/HOGE performance charts.",
    sampleContent: `SECTION 1: ROTOR SYSTEM & AERODYNAMIC OPERATING LIMITS
The Bell 206B incorporates a two-bladed, semi-rigid, teetering main rotor system. Blade coning is counterbalanced by centrifugal force generated at 395 main rotor RPM (100% N2). During high gross weight maneuvers or high density altitude operations, coning angle increases, necessitating smooth cyclic inputs to prevent mast bumping. The tail rotor provides anti-torque thrust via a delta-hinge (pitch-flap coupling) design to automatically minimize flapping excursions.

SECTION 4: NORMAL PROCEDURES & HOVER PERFORMANCE
Before takeoff, verify maximum allowable gross weight against the Hover In-Ground-Effect (HIGE) and Hover Out-of-Ground-Effect (HOGE) charts. At 5,000 feet pressure altitude and 30°C outside air temperature, density altitude reduces rotor thrust significantly, increasing collective pitch requirements and transmission mast torque. Minimum autorotation RPM is 90% (red line), and maximum transient is 107%.

SECTION 5: EMERGENCY PROCEDURES & HYDRAULIC SYSTEM
In the event of hydraulic boost failure, maintain airspeed between 60 and 70 knots where control forces are lowest. Do not attempt hover or low-speed tactical maneuvers without hydraulic assist due to feedback forces from the rotating swashplate.`
  },
  {
    id: "R44_POH",
    title: "Robinson R44 Raven II Pilot's Operating Handbook (POH)",
    fileName: "R44_Raven_II_POH_2026.docx",
    fileSize: 3100000,
    subjectCode: "ATG_H" as SubjectCode,
    description: "POH sections covering the Lycoming IO-540, sprag clutch freewheeling unit, rotor brake limits, and low-RPM warning horn.",
    sampleContent: `SECTION 7: POWERTRAIN & DRIVE SYSTEM
The Robinson R44 is powered by a six-cylinder Lycoming IO-540-AE1A5 engine. Power is transmitted through four double-strand V-belts tensioned by an electric actuator. A sprag clutch freewheeling unit is located inside the upper pulley hub. In the event of engine power loss or throttle reduction, the sprag clutch disengages automatically, allowing the main and tail rotors to continue spinning freely in autorotation without engine drag.

SECTION 3: LOW RPM WARNING & MAST BUMPING HAZARDS
A low-RPM warning horn and caution light activate if rotor RPM drops below 97%. The pilot must immediately lower collective and roll throttle on to restore RPM. On teetering semi-rigid heads, low-G pushover conditions cause the tail rotor to roll the helicopter right without cyclic roll control authority; pilot must gently apply aft cyclic first to reload the rotor disc before lateral corrections to prevent mast bumping.`
  },
  {
    id: "SACAA_SYLLABUS",
    title: "SACAA PPL(H) Ground Training Syllabus & CAR Matrix",
    fileName: "SACAA_PPL_H_Theory_Manual_2026.pdf",
    fileSize: 2800000,
    subjectCode: "ALW_H" as SubjectCode,
    description: "Official South African Civil Aviation Authority helicopter ground examination regulations and operational rules of the air.",
    sampleContent: `CAR PART 61.02: HELICOPTER THEORETICAL EXAMINATION STANDARDS
Candidates for the Private Pilot License (Helicopter) must pass 8 independent theoretical examinations administered by the SACAA: Principles of Flight (Rotary), Aircraft Technical & General (Helicopter), Flight Planning & Performance (Rotary), Air Law & Flight Procedures, Meteorology, Human Performance, Navigation, and Radiotelephony. The pass mark for each subject is strictly 75.0%. All exams must be completed within an 18-month rolling window.

CAR PART 91.06.32: MINIMUM SAFE ALTITUDES FOR HELICOPTERS
Except when necessary for takeoff or landing, helicopters operating Day VFR shall not be flown over congested areas below 1,000 feet above the highest obstacle within a 600m radius, except when authorized, provided an autorotative landing can be executed without danger to persons or property on the ground in the event of power failure. Day VFR flights require a minimum final fuel reserve of 20 minutes at normal cruising speed.`
  },
  {
    id: "MIXED_GA_BENCHMARK",
    title: "Mixed Aviation Flight Manual (Guardrail Benchmark)",
    fileName: "General_Aviation_Composite_Manual.pdf",
    fileSize: 1800000,
    subjectCode: "POF_H" as SubjectCode,
    description: "Benchmark test document containing 2 authentic helicopter sections AND 2 fixed-wing sections (ailerons & wing flaps) to verify Guardrail rejection.",
    sampleContent: `CHAPTER 1: ROTARY WING LIFT EQUALIZATION
In forward flight, the advancing rotor blade experiences higher relative wind velocity than the retreating blade, creating dissymmetry of lift across the rotor disc. Semi-rigid and articulated helicopter heads utilize blade flapping hinges and teetering bearings so the advancing blade flaps upward (decreasing its angle of attack) and retreating blade flaps down (increasing angle of attack), maintaining balance across the disc automatically.

CHAPTER 2: CONVENTIONAL AIRPLANE LATERAL CONTROL (FIXED WING)
On fixed-wing aircraft, lateral control around the longitudinal axis is achieved by ailerons located on the trailing edge of each wing. Moving the control yoke to the left deflects the left aileron upward (decreasing lift) and the right aileron downward (increasing lift), creating a rolling moment. Adverse yaw occurs due to induced drag on the downward-deflected aileron, requiring coordinated rudder pedal inputs.

CHAPTER 3: ROTARY HOVER IN GROUND EFFECT (HIGE)
When a helicopter hovers within one rotor diameter of the ground surface, the ground interferes with the formation of large tip vortices and reduces induced downwash velocity. This reduction in induced flow increases the effective angle of attack for a given blade pitch angle, allowing the helicopter to hover with substantially less engine power in HIGE than in Hover Out-of-Ground-Effect (HOGE).

CHAPTER 4: AIRPLANE FLAP SYSTEMS & STALL SPEED VS0 (FIXED WING)
Trailing edge wing flaps increase both lift coefficient and drag on airplanes. Extending slotted flaps lowers the stalling speed from Vs1 (clean configuration) to Vs0 (landing flap configuration), allowing steeper approach glide angles and shorter ground landing rolls on runway asphalt.`
  }
];
