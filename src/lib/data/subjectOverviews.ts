import { MandatorySubjectCode, Subject, SubjectCode } from "@/types";
import { SUBJECTS } from "@/lib/data/subjects";

/**
 * Official recommended SACAA PPL(H) study sequence designed to optimize
 * knowledge intake in alignment with progressive helicopter flight exercises.
 */
export const RECOMMENDED_STUDY_SEQUENCE: MandatorySubjectCode[] = [
  "POF_H", // 1. Helicopter Principles of Flight
  "ALW_H", // 2. Air Law
  "COM_H", // 3. Radio & Communication
  "ATG_H", // 4. Helicopter Technical & General
  "HP_H",  // 5. Human Performance
  "MET_H", // 6. Meteorology
  "FPP_H", // 7. Flight Planning & Performance
  "NAV_H", // 8. Navigation
];

export interface OverviewCallout {
  type: "flight-link" | "exam-tip" | "caution" | "sacaa-note";
  title: string;
  body: string;
}

export interface OverviewQuickCheck {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface OverviewKeyTerm {
  term: string;
  definition: string;
}

export interface SubjectOverviewSection {
  id: string;
  title: string;
  subtitle?: string;
  summary: string;
  paragraphs?: string[];
  keyPoints?: string[];
  callout?: OverviewCallout;
  keyTerms?: OverviewKeyTerm[];
  quickCheck?: OverviewQuickCheck;
}

export interface FlightExerciseLink {
  exercise: string;
  connection: string;
}

export interface SubjectOverviewContent {
  sequenceNumber: number;
  code: MandatorySubjectCode;
  displayTitle: string;
  phaseNumber: 1 | 2 | 3 | 4;
  phaseLabel: string;
  flightExerciseAlignment: string;
  whyThisOrder: string;
  contentStatus: "READY" | "CONTENT_PENDING";
  leadSummary: string;
  flightExerciseLinks: FlightExerciseLink[];
  /** Custom rich sections populated once subject overview text documents are provided */
  customSections?: SubjectOverviewSection[];
}

export const STUDY_PHASES = [
  {
    phase: 1 as const,
    title: "Phase 1 · Aerodynamics & Rules",
    steps: "Steps 1–2",
    description: "Build core rotorcraft control understanding and airspace rules ahead of circuit and first solo training.",
  },
  {
    phase: 2 as const,
    title: "Phase 2 · Comms & Aircraft Systems",
    steps: "Steps 3–4",
    description: "Master ATC phraseology, solo clearances, helicopter mechanical systems, and pre-flight inspections.",
  },
  {
    phase: 3 as const,
    title: "Phase 3 · Human Factors & Weather",
    steps: "Steps 5–6",
    description: "Strengthen cockpit decision-making, physiology awareness, and weather interpretation before leaving the circuit.",
  },
  {
    phase: 4 as const,
    title: "Phase 4 · Performance & Navigation",
    steps: "Steps 7–8",
    description: "Apply mass & balance, density altitude, and VFR chart navigation directly to dual and solo cross-country flights.",
  },
];

export const SUBJECT_OVERVIEWS: Record<MandatorySubjectCode, SubjectOverviewContent> = {
  POF_H: {
    sequenceNumber: 1,
    code: "POF_H",
    displayTitle: "Helicopter Principles of Flight",
    phaseNumber: 1,
    phaseLabel: "Phase 1 · Pre-Solo Foundations",
    flightExerciseAlignment: "Aligns with Ex. 4–12: Effects of Controls, Hovering, Transitions & Autorotations",
    whyThisOrder:
      "Start here first. Understanding how the rotor disc generates lift, reacts to cyclic/collective/pedal inputs, and behaves in hover and forward flight accelerates every early dual lesson.",
    contentStatus: "CONTENT_PENDING",
    leadSummary:
      "Builds your aerodynamic foundation for rotary-wing flight — from total rotor thrust, gyroscopic precession, and dissymmetry of lift through to translational lift, vortex ring state, LTE, and autorotation.",
    flightExerciseLinks: [
      {
        exercise: "Ex. 4–7 · Effects of Controls & Hovering",
        connection: "Directly explains torque reaction, translating tendency, ground effect (HIGE vs HOGE), and control coupling.",
      },
      {
        exercise: "Ex. 8–10 · Transitions, Climbs & Descents",
        connection: "Connects transverse flow effect, effective translational lift (ETL), flapback, and the power-required curve.",
      },
      {
        exercise: "Ex. 13–15 · Autorotations & Emergencies",
        connection: "Underpins driven/driving rotor regions, RPM control, vortex ring state avoidance, and dynamic rollover limits.",
      },
    ],
  },
  ALW_H: {
    sequenceNumber: 2,
    code: "ALW_H",
    displayTitle: "Air Law",
    phaseNumber: 1,
    phaseLabel: "Phase 1 · Airspace & Solo Rules",
    flightExerciseAlignment: "Aligns with Circuit Joining, Airspace Entry & First Solo Requirements",
    whyThisOrder:
      "Studied second so you know South African Civil Aviation Regulations, right-of-way rules, VFR minima, and SPL privileges before entering busy circuits or flying solo.",
    contentStatus: "CONTENT_PENDING",
    leadSummary:
      "Covers SACAA Civil Aviation Regulations (CAR Parts 1, 12, 43, 47, 61, 67, 91 & 139), South African airspace classifications, rules of the air, and the specialized PPL(H) helicopter supplement.",
    flightExerciseLinks: [
      {
        exercise: "Pre-Solo & SPL Privileges (CAR Part 61 & 67)",
        connection: "Defines medical requirements, student pilot authorization, logbook entries, and solo supervision rules.",
      },
      {
        exercise: "Circuit Patterns & Airspace Classes (CAR Part 91)",
        connection: "Establishes right-of-way priorities, minimum safe helicopter heights, and VFR weather minima.",
      },
      {
        exercise: "Heliport & Off-Field Operations (Part 139 & Supplement)",
        connection: "Clarifies FATO/TLOF rules, off-airfield landing permissions, and rotor-running safety rules.",
      },
    ],
  },
  COM_H: {
    sequenceNumber: 3,
    code: "COM_H",
    displayTitle: "Radio & Communication",
    phaseNumber: 2,
    phaseLabel: "Phase 2 · Solo Comms Readiness",
    flightExerciseAlignment: "Aligns with ATC Clearances, Circuit Broadcasts & Restricted Radio Licence",
    whyThisOrder:
      "Positioned third right alongside Air Law so you build confident, crisp ICAO radiotelephony habits in time for your Restricted Radio Licence and first solo circuit calls.",
    contentStatus: "CONTENT_PENDING",
    leadSummary:
      "Develops operational helicopter radiotelephony — VHF propagation, standard ICAO phraseology, mandatory readbacks, hover/air-taxi calls, uncontrolled TIBA broadcasts, Special Rules Areas, and emergency calls.",
    flightExerciseLinks: [
      {
        exercise: "Start-Up, Hover Taxi & Circuit Calls",
        connection: "Standardizes radio checks, ATIS acknowledgements, lift-off requests, and downwind/final reporting.",
      },
      {
        exercise: "General Flying Area & Special Rules Areas",
        connection: "Prepares clear position reports, frequency changes, and TIBA traffic deconfliction broadcasts.",
      },
      {
        exercise: "MAYDAY, PAN PAN & Comms Failure",
        connection: "Drills emergency call structure, transponder squawk codes (7500/7600/7700), and aerodrome light signals.",
      },
    ],
  },
  ATG_H: {
    sequenceNumber: 4,
    code: "ATG_H",
    displayTitle: "Helicopter Technical & General",
    phaseNumber: 2,
    phaseLabel: "Phase 2 · Aircraft Systems Mastery",
    flightExerciseAlignment: "Aligns with Pre-Flight Inspections, Engine Handling & Abnormal Procedures",
    whyThisOrder:
      "Studied fourth once you have hands-on cockpit familiarity — making engines, rotor heads, gearboxes, clutches, instruments, and electrical systems click immediately during pre-flights.",
    contentStatus: "CONTENT_PENDING",
    leadSummary:
      "Explores helicopter airframes, skids, flight controls, piston engines and fuel/ignition systems, hydraulics, main & tail rotor assemblies, pitot-static/gyro instruments, electrics, and airworthiness limits.",
    flightExerciseLinks: [
      {
        exercise: "Daily Pre-Flight & Rotor Head Checks",
        connection: "Maps directly to swashplates, pitch links, rotor hinges, transmission oil checks, and belt/clutch inspection.",
      },
      {
        exercise: "Start-Up, Warm-Up & Carburettor Heat Management",
        connection: "Explains magneto checks, oil pressure/temperature limits, governor operation, and carburettor icing prevention.",
      },
      {
        exercise: "System Malfunctions & Warning Annunciators",
        connection: "Connects freewheel units, clutch light indications, alternator failures, and fire-extinguishing procedures.",
      },
    ],
  },
  HP_H: {
    sequenceNumber: 5,
    code: "HP_H",
    displayTitle: "Human Performance",
    phaseNumber: 3,
    phaseLabel: "Phase 3 · Pilot Decision-Making",
    flightExerciseAlignment: "Aligns with Solo Consolidation, Workload Management & Threat/Error Management",
    whyThisOrder:
      "Placed fifth as you transition to solo consolidation and higher cockpit workload, helping you recognize physiological limits, illusions, fatigue, and hazardous attitudes early.",
    contentStatus: "CONTENT_PENDING",
    leadSummary:
      "Examines aviation physiology and psychology — atmosphere and barotrauma, hypoxia, vision and flicker vertigo, vestibular spatial disorientation, information processing, ADM, and flying fitness.",
    flightExerciseLinks: [
      {
        exercise: "High-Workload Manoeuvres & Confined Areas",
        connection: "Applies attention management, situational awareness, and Threat & Error Management (TEM) in the cockpit.",
      },
      {
        exercise: "Visual Scanning & Orientation",
        connection: "Highlights rotor-blade flicker vertigo, somatogravic/vestibular illusions, and empty-field myopia.",
      },
      {
        exercise: "Personal Minimums & Pre-Flight IMSAFE",
        connection: "Guides go/no-go decision-making regarding fatigue, stress, dehydration, medication, and hazardous attitudes.",
      },
    ],
  },
  MET_H: {
    sequenceNumber: 6,
    code: "MET_H",
    displayTitle: "Meteorology",
    phaseNumber: 3,
    phaseLabel: "Phase 3 · Cross-Country Weather Prep",
    flightExerciseAlignment: "Aligns with Pre-Flight Weather Briefings, Density Altitude & Mountain Flying",
    whyThisOrder:
      "Studied sixth right before Flight Planning & Navigation so you can decode METARs, TAFs, synoptic charts, mountain waves, and South African weather systems before flying cross-country.",
    contentStatus: "CONTENT_PENDING",
    leadSummary:
      "Covers atmospheric stability, pressure and altimetry, density, local and Berg winds, cloud formation, thunderstorms, fog and visibility, rotor/carb icing, mountain weather, fronts, and SA climatology.",
    flightExerciseLinks: [
      {
        exercise: "Daily Weather Briefings (METAR / TAF / SIGMET)",
        connection: "Enables accurate interpretation of ceilings, visibility, wind shear, and frontal passage before departure.",
      },
      {
        exercise: "Highveld & Mountain Area Training",
        connection: "Explains density altitude effects, leeward downdraughts, anabatic/katabatic flows, and altimetry errors.",
      },
      {
        exercise: "In-Flight Weather Deterioration & Diversions",
        connection: "Builds early recognition of developing convective cells, advection/radiation fog, and carburettor icing regimes.",
      },
    ],
  },
  FPP_H: {
    sequenceNumber: 7,
    code: "FPP_H",
    displayTitle: "Flight Planning & Performance",
    phaseNumber: 4,
    phaseLabel: "Phase 4 · Cross-Country Planning",
    flightExerciseAlignment: "Aligns with Mass & Balance Sheets, Hover Ceiling Checks & Fuel Logs",
    whyThisOrder:
      "Positioned seventh because it builds directly on Principles of Flight and Meteorology — turning density altitude, wind, mass & balance, and H/V diagrams into safe real-world flight plans.",
    contentStatus: "CONTENT_PENDING",
    leadSummary:
      "Integrates helicopter performance definitions, ISA and density altitude calculations, heliport FATO/TLOF assessment, HIGE/HOGE charts, Height-Velocity diagrams, VFR fuel reserves, and longitudinal/lateral CG.",
    flightExerciseLinks: [
      {
        exercise: "Pre-Flight Mass & Balance Calculations",
        connection: "Applies longitudinal and lateral CG limits, arm/moment calculations, and fuel burn shift checks.",
      },
      {
        exercise: "Confined Area & High-Altitude Approaches",
        connection: "Uses HIGE/HOGE performance charts, wind component assessment, and Height-Velocity (H/V) avoidance curves.",
      },
      {
        exercise: "Cross-Country Fuel & Endurance Planning",
        connection: "Ensures compliant SACAA VFR helicopter fuel reserves, burn-rate planning, and diversion margins.",
      },
    ],
  },
  NAV_H: {
    sequenceNumber: 8,
    code: "NAV_H",
    displayTitle: "Navigation",
    phaseNumber: 4,
    phaseLabel: "Phase 4 · Cross-Country & Skills Test",
    flightExerciseAlignment: "Aligns with Dual & Solo Cross-Country Navigation and Final PPL(H) Flight Test",
    whyThisOrder:
      "Final capstone subject in the sequence — uniting Air Law, Comms, Meteorology, and Flight Planning as you plot routes, compute wind triangles on the E6-B, and fly solo cross-country legs.",
    contentStatus: "CONTENT_PENDING",
    leadSummary:
      "Masters Earth geometry, magnetic compass errors, UTC/SAST time, 1:500,000 / 1:250,000 aeronautical charts, E6-B triangle of velocities, dead reckoning, 1-in-60 corrections, radio nav aids, and plotting.",
    flightExerciseLinks: [
      {
        exercise: "Chart Preparation & Route Plotting",
        connection: "Translates true/magnetic tracks, variation/deviation, airspace boundaries, and low-level helicopter checkpoints.",
      },
      {
        exercise: "E6-B Flight Computer & Nav Log Execution",
        connection: "Computes headings, groundspeed, ETAs, fuel burn per leg, and PNR/ETP figures for cross-country flights.",
      },
      {
        exercise: "In-Flight Diversions & Lost Procedures",
        connection: "Applies 1-in-60 track error corrections, mental dead reckoning, and radio/GNSS position fixing.",
      },
    ],
  },
};

/**
 * Returns subjects ordered strictly by the recommended 1 → 8 SACAA study sequence.
 * Any additional/optional subjects outside the 8 mandatory codes appear cleanly afterward.
 */
export function getRecommendedSubjects(subjects: Subject[] = SUBJECTS): Subject[] {
  const rankMap = new Map<string, number>(
    RECOMMENDED_STUDY_SEQUENCE.map((code, idx) => [code, idx])
  );
  return [...subjects].sort((a, b) => {
    const rankA = rankMap.has(a.code) ? rankMap.get(a.code)! : 999;
    const rankB = rankMap.has(b.code) ? rankMap.get(b.code)! : 999;
    return rankA - rankB;
  });
}

export function getSubjectOverviewMeta(code: SubjectCode): SubjectOverviewContent | null {
  const normalized = String(code || "").toUpperCase() as MandatorySubjectCode;
  return SUBJECT_OVERVIEWS[normalized] || null;
}

export function getSequenceNumber(code: SubjectCode): number | null {
  const idx = RECOMMENDED_STUDY_SEQUENCE.indexOf(String(code || "").toUpperCase() as MandatorySubjectCode);
  return idx === -1 ? null : idx + 1;
}

/**
 * Local storage persistence for each student's interactive Subject Overview progress
 * (checked/reviewed chapters and personal study notes).
 */
const REVIEWED_STORAGE_PREFIX = "rotorcraft_overview_reviewed_v1";
const NOTES_STORAGE_PREFIX = "rotorcraft_overview_notes_v1";

function safeKey(prefix: string, userId: string | undefined, subjectCode: SubjectCode): string {
  const uid = (userId || "guest").replace(/[^a-zA-Z0-9_-]/g, "_");
  const code = String(subjectCode).toUpperCase().replace(/[^a-zA-Z0-9_-]/g, "_");
  return `${prefix}:${uid}:${code}`;
}

export const SubjectOverviewProgress = {
  getReviewedIds(userId: string | undefined, subjectCode: SubjectCode): string[] {
    if (typeof window === "undefined") return [];
    try {
      const raw = localStorage.getItem(safeKey(REVIEWED_STORAGE_PREFIX, userId, subjectCode));
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
    } catch {
      return [];
    }
  },

  toggleReviewedId(userId: string | undefined, subjectCode: SubjectCode, itemId: string): string[] {
    if (typeof window === "undefined") return [];
    const current = new Set(this.getReviewedIds(userId, subjectCode));
    if (current.has(itemId)) {
      current.delete(itemId);
    } else {
      current.add(itemId);
    }
    const next = Array.from(current);
    try {
      localStorage.setItem(safeKey(REVIEWED_STORAGE_PREFIX, userId, subjectCode), JSON.stringify(next));
      window.dispatchEvent(new Event("rotorcraft_overview_progress_updated"));
    } catch {
      // ignore storage errors
    }
    return next;
  },

  setAllReviewed(userId: string | undefined, subjectCode: SubjectCode, itemIds: string[]): string[] {
    if (typeof window === "undefined") return [];
    try {
      localStorage.setItem(safeKey(REVIEWED_STORAGE_PREFIX, userId, subjectCode), JSON.stringify(itemIds));
      window.dispatchEvent(new Event("rotorcraft_overview_progress_updated"));
    } catch {
      // ignore storage errors
    }
    return itemIds;
  },

  getNotes(userId: string | undefined, subjectCode: SubjectCode): string {
    if (typeof window === "undefined") return "";
    try {
      return localStorage.getItem(safeKey(NOTES_STORAGE_PREFIX, userId, subjectCode)) || "";
    } catch {
      return "";
    }
  },

  saveNotes(userId: string | undefined, subjectCode: SubjectCode, notes: string): void {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(safeKey(NOTES_STORAGE_PREFIX, userId, subjectCode), notes);
    } catch {
      // ignore storage errors
    }
  },
};
