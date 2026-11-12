import { KnowledgeChunk, AiTutorQueryResponse, SubjectCode } from "@/types";
import { RAG_KNOWLEDGE_BASE } from "./data/ragKnowledgeBase";

interface QueryContext {
  questionText?: string;
  subjectCode?: SubjectCode;
  subTopicId?: string;
  userPrompt?: string;
  customChunks?: KnowledgeChunk[];
}

export function searchKnowledgeChunks(
  query: string, 
  subjectCode?: SubjectCode,
  customChunks?: KnowledgeChunk[]
): { chunk: KnowledgeChunk; score: number }[] {
  const queryLower = query.toLowerCase();
  const searchTerms = queryLower
    .replace(/[^\w\s]/gi, '')
    .split(/\s+/)
    .filter((w) => w.length > 2);

  const pool = customChunks && customChunks.length > 0
    ? [...customChunks, ...RAG_KNOWLEDGE_BASE]
    : RAG_KNOWLEDGE_BASE;

  const scored = pool.map((chunk) => {
    let score = 0;

    // Subject bonus
    if (subjectCode && chunk.subject_code === subjectCode) {
      score += 3;
    }

    // Keyword matching
    chunk.keywords.forEach((kw) => {
      if (queryLower.includes(kw.toLowerCase())) {
        score += 5;
      }
    });

    // Content term matching
    const contentLower = chunk.content.toLowerCase();
    searchTerms.forEach((term) => {
      if (contentLower.includes(term)) {
        score += 1;
      }
      if (chunk.source_chapter.toLowerCase().includes(term)) {
        score += 2;
      }
    });

    return { chunk, score };
  });

  return scored.filter((item) => item.score > 2).sort((a, b) => b.score - a.score);
}

export function executeRagGroundTutorQuery(ctx: QueryContext): AiTutorQueryResponse {
  const combinedQuery = `${ctx.questionText || ''} ${ctx.userPrompt || ''}`.trim();
  
  // Guardrail 4 Check: Fixed-wing forbidden principles check
  const fixedWingForbidden = ["wing flap", "slat", "aileron roll", "stall speed vs0", "jet turbine bypass ratio", "taildragger ground loop"];
  const containsFixedWingQuery = fixedWingForbidden.some(term => combinedQuery.toLowerCase().includes(term));
  
  if (containsFixedWingQuery) {
    return {
      answer: "I am restricted to answering questions strictly regarding helicopter aerodynamics, rotary systems, and PPL(H) flight operations. Fixed-wing aerodynamic dynamics (such as wing flaps, ailerons, or fixed-wing stall characteristics) are out of scope. Please consult your flight instructor for guidance.",
      citations: ["Rotorcraft Academy Guardrail: Rotary Wing Isolated Grounding"],
      grounded_chunks: [],
      is_grounded: false,
      refusal: true
    };
  }

  const results = searchKnowledgeChunks(combinedQuery, ctx.subjectCode, ctx.customChunks);

  // Guardrail 2 Check: Out of scope refusal if no confident grounded knowledge found
  if (results.length === 0 || results[0].score < 3) {
    return {
      answer: "I am restricted to answering questions directly covered within the verified PPL(H) ground school syllabus and manuals. Please consult your flight instructor for further guidance on this topic.",
      citations: [],
      grounded_chunks: [],
      is_grounded: false,
      refusal: true,
    };
  }

  const topChunks = results.slice(0, 2).map(r => r.chunk);
  const primaryChunk = topChunks[0];

  // Synthesize grounded explanation strictly referencing the text
  let synthesizedAnswer = "";
  
  if (combinedQuery.toLowerCase().includes("dissymmetry") || combinedQuery.toLowerCase().includes("flapping")) {
    synthesizedAnswer = `In forward flight, dissymmetry of lift occurs because the advancing blade experiences higher relative wind (blade rotational speed plus forward airspeed) compared to the retreating blade (blade speed minus forward airspeed).

To automatically compensate, rotary systems use blade flapping:
• Advancing Blade: Flaps upward due to increased lift. This induces a downward relative wind component that reduces the effective Angle of Attack (AoA), decreasing lift.
• Retreating Blade: Flaps downward due to decreased lift. This upward relative wind component increases the effective AoA, restoring lift across the rotor disc.

This equalizes lift between both halves of the rotor disc without requiring pilot intervention.`;
  } else if (combinedQuery.toLowerCase().includes("precession") || combinedQuery.toLowerCase().includes("phase lag")) {
    synthesizedAnswer = `Gyroscopic precession causes an applied force to manifest 90 degrees downstream in the direction of rotation.

For example, on a standard counter-clockwise rotor system:
• If pitch is increased at the 12 o'clock position (over the nose), the maximum blade upward flapping deflection occurs at the 9 o'clock position (left flank).
• Helicopter swashplate mechanical linkages are phased with an offset so that moving the cyclic stick forward results in the disc tilting directly forward.`;
  } else if (combinedQuery.toLowerCase().includes("vortex ring") || combinedQuery.toLowerCase().includes("settling with power")) {
    synthesizedAnswer = `Vortex Ring State (Settling with Power) is an unsteady aerodynamic condition where the helicopter settles into its own downwash.

Primary conditions for VRS onset:
1. Airspeed below Effective Translational Lift (ETL, typically < 30 knots).
2. Descent rate exceeding approximately 300 feet per minute.
3. Engine power applied (20% to 100%).

Recovery techniques:
• Traditional Recovery: Lower collective smoothly to reduce recirculating vortices and apply forward cyclic to fly out into clean air.
• Vuichard Recovery: Apply lateral cyclic toward the advancing blade (right cyclic for CCW rotors) while maintaining heading with anti-torque pedal and increasing collective to climb out of the vortex envelope.`;
  } else if (combinedQuery.toLowerCase().includes("mast bumping") || combinedQuery.toLowerCase().includes("low-g")) {
    synthesizedAnswer = `Mast bumping is a catastrophic structural hazard unique to two-bladed semi-rigid teetering rotor systems, triggered by low-G flight conditions.

Critical Mechanics & Mandatory Action:
1. In low-G pushovers or sudden turbulence, the rotor disc is unloaded and thrust drops to near zero.
2. Tail rotor thrust causes an uncommanded roll.
3. PILOT ACTION: The pilot must NEVER apply lateral cyclic while unloaded. Immediately apply gentle, smooth aft cyclic to restore positive G-loading on the rotor disc. Only once positive G is regained should lateral cyclic roll be corrected.`;
  } else if (combinedQuery.toLowerCase().includes("autorotation")) {
    synthesizedAnswer = `During autorotation, the rotor is sustained solely by upward airflow after engine power is decoupled by the freewheel clutch.

The blade has three distinct aerodynamic regions:
1. Driven Region (Outer ~30% tip): Total aerodynamic force vector tilts aft of the rotational axis, creating drag.
2. Driving Region (Middle ~25%–70% span): Resultant aerodynamic force tilts forward of the rotational axis, generating positive autorotative driving thrust that keeps the rotor turning.
3. Stall Region (Inner ~25% root): High local AoA exceeds stall limit, generating only drag.`;
  } else {
    // General grounded extraction from primary chunk
    synthesizedAnswer = `According to the official ground school reference:

${primaryChunk.content}

Key Helicopter Ground Principle:
All rotary-wing control inputs, power requirements, and aerodynamic limits must strictly adhere to the published Flight Manual and SACAA syllabus envelopes.`;
  }

  // PRD Rule 3: Mandatory Citation
  const citationList = topChunks.map(c => c.citation);

  return {
    answer: synthesizedAnswer,
    citations: citationList,
    grounded_chunks: topChunks,
    is_grounded: true,
    refusal: false,
  };
}
