/**
 * Strict Rotary-Wing (Helicopter PPL(H)) Isolation Guardrail
 *
 * Shared by both the RAG Ground Tutor and the RAG Question Generator to guarantee:
 * 1. All answers and generated questions refer exclusively to helicopters / rotorcraft.
 * 2. Any content stated in shared SACAA textbooks to apply ONLY to fixed-wing aeroplanes
 *    (PPL(A), aeroplane-only rules/minima/reserves, fixed-wing controls, propellers, wing
 *    stalls, runway declared distances, etc.) is strictly excluded and never referenced.
 */

export const HELICOPTER_ONLY_SYSTEM_DIRECTIVE = `MANDATORY HELICOPTER-ONLY (ROTARY-WING) ISOLATION RULES — ZERO EXCEPTIONS:
1. ALWAYS REFER TO HELICOPTERS:
   - Every explanation, scenario, question stem, option, and rationale MUST refer strictly to HELICOPTERS (rotorcraft) and SACAA PPL(H) operations.
   - NEVER refer to the aircraft as an "aeroplane", "airplane", or "fixed-wing aircraft". Always say "helicopter" or "rotorcraft".
2. STRICTLY EXCLUDE FIXED-WING / AEROPLANE-ONLY TEXTBOOK CONTENT:
   - Some uploaded SACAA textbooks cover both PPL(A) aeroplanes and PPL(H) helicopters in the same volume.
   - You MUST COMPLETELY IGNORE and NEVER reference, cite, quote, compare, or test ANY information, rule, table, limit, weather minimum, fuel reserve, procedure, or note that the textbook states is applicable ONLY to fixed-wing aeroplanes / PPL(A).
   - Specifically EXCLUDE all aeroplane-only content including:
     * Fixed-wing flight controls and wing aerodynamics (ailerons, wing flaps, leading-edge slats, spoilers, elevators, rudder pedals/trim for fixed wings, wing dihedral, washout, sweepback, wingtip stall, spin entry/recovery).
     * Aeroplane propulsion (propellers, propeller slipstream, P-factor, constant-speed propellers, jet bypass ratio).
     * Fixed-wing V-speeds and runway performance (Vs0, Vs1, Vfe, Vle, Vlo, Vno, V1/Vr/V2, takeoff/landing ground rolls, TORA/TODA/ASDA/LDA declared distances, taildragger ground loops).
     * Aeroplane-only SACAA Air Law rules, aeroplane-only VFR weather minima, aeroplane-only fuel reserves, or PPL(A)-only licensing requirements whenever helicopter/PPL(H) rules exist or when a clause is explicitly marked for aeroplanes only.
   - When a textbook passage contains BOTH aeroplane rules and helicopter rules, extract ONLY the helicopter rule (and general principles applicable to helicopters) and silently omit the aeroplane-only rule — do NOT mention what fixed-wing aeroplanes do.`;

// Patterns indicating a student query is specifically asking about fixed-wing-only topics
const FIXED_WING_QUERY_PATTERNS: RegExp[] = [
  /\bfixed[\s-]?wing\b/i,
  /\baeroplanes?\b/i,
  /\bairplanes?\b/i,
  /\bppl\s*\(\s*a\s*\)/i,
  /\bppla\b/i,
  /\bailerons?\b/i,
  /\bwing\s+flaps?\b/i,
  /\bflaps?\s+(?:extension|retraction|setting|deployment|drag|lift)\b/i,
  /\bleading[\s-]?edge\s+slats?\b/i,
  /\bslats?\b/i,
  /\belevator\s+trim\b/i,
  /\brudder\s+trim\s+tab\b/i,
  /\bpropellers?\b/i,
  /\bp[\s-]?factor\b/i,
  /\bspiral\s+slipstream\b/i,
  /\bwing\s+dihedral\b/i,
  /\bwing\s+washout\b/i,
  /\bspin\s+(?:entry|recovery)\b/i,
  /\btaildragger\b/i,
  /\bground\s+loop\b/i,
  /\bvs0\b/i,
  /\bvs1\b/i,
  /\bvfe\b/i,
  /\bvlo\b/i,
  /\bvle\b/i,
  /\bvno\b/i,
  /\bv1\b.*\bvr\b.*\bv2\b/i,
  /\b(?:tora|toda|asda|lda)\b/i,
  /\b(?:take[\s-]?off\s+run\s+available|accelerate[\s-]?stop\s+distance)\b/i,
  /\bjet\s+turbine\s+bypass\b/i,
  /\b(?:boeing\s*7\d7|airbus\s*a3\d0|cessna\s*1\d2|piper\s*(?:cherokee|pa-?28))\b/i,
];

// Patterns that must NEVER appear in generated PPL(H) exam questions or Ground Tutor answers
const FIXED_WING_OUTPUT_PATTERNS: { label: string; regex: RegExp }[] = [
  { label: "aeroplane/airplane reference", regex: /\b(?:aeroplanes?|airplanes?)\b/i },
  { label: "fixed-wing reference", regex: /\bfixed[\s-]?wing(?:s)?\b/i },
  { label: "PPL(A) reference", regex: /\bppl\s*\(\s*a\s*\)|\bppla\b/i },
  { label: "aileron", regex: /\bailerons?\b/i },
  { label: "wing flaps", regex: /\bwing\s+flaps?\b|\bfowler\s+flaps?\b|\bslotted\s+flaps?\b/i },
  { label: "slats", regex: /\bleading[\s-]?edge\s+slats?\b|\bwing\s+slats?\b/i },
  { label: "propeller", regex: /\bpropellers?\b|\bp[\s-]?factor\b/i },
  { label: "taildragger/ground loop", regex: /\btaildragger\b|\bground\s+loop\b/i },
  { label: "fixed-wing V-speed", regex: /\b(?:vs0|vs1|vfe|vlo|vle|vno)\b/i },
  { label: "runway declared distance", regex: /\b(?:tora|toda|asda|lda)\b/i },
  { label: "aeroplane runway roll", regex: /\b(?:take[\s-]?off\s+run\s+available|accelerate[\s-]?stop\s+distance)\b/i },
  { label: "wing dihedral/washout", regex: /\bwing\s+(?:dihedral|washout|sweepback)\b/i },
  { label: "fixed-wing spin recovery", regex: /\bspin\s+(?:entry|recovery)\b/i },
  { label: "fixed-wing aircraft model", regex: /\b(?:boeing\s*7\d7|airbus\s*a3\d0|cessna\s*1\d2|piper\s*pa-?28)\b/i },
];

// Explicit textbook markers stating a passage applies ONLY to fixed-wing aeroplanes
const EXPLICIT_AEROPLANE_ONLY_MARKER =
  /\b(?:for\s+aeroplanes?\s+only|aeroplanes?\s+only|applies?\s+only\s+to\s+aeroplanes?|applicable\s+only\s+to\s+(?:aeroplanes?|fixed[\s-]?wing)|fixed[\s-]?wing\s+(?:aircraft\s+)?only|ppl\s*\(\s*a\s*\)\s+only|not\s+applicable\s+to\s+helicopters?)\b/i;

const HELICOPTER_MENTION = /\b(?:helicopters?|rotorcraft|rotary[\s-]?wing|main\s+rotor|tail\s+rotor|collective|cyclic|ppl\s*\(\s*h\s*\))\b/i;

export function isFixedWingOnlyQuery(query: string): boolean {
  const clean = (query || "").trim();
  if (!clean) return false;
  // If the student explicitly asks about helicopters (e.g. comparing or asking a helicopter rule),
  // only hard-block if they ask strictly for a fixed-wing-only mechanism/aircraft.
  if (HELICOPTER_MENTION.test(clean)) {
    const hardAeroplaneMechanism =
      /\b(?:ailerons?|wing\s+flaps?|leading[\s-]?edge\s+slats?|taildragger|ground\s+loop|vs0|vs1|vfe|tora|toda|asda|lda|boeing\s*7\d7|airbus\s*a3\d0|cessna\s*1\d2)\b/i;
    return hardAeroplaneMechanism.test(clean);
  }
  return FIXED_WING_QUERY_PATTERNS.some((rx) => rx.test(clean));
}

/**
 * Returns a list of fixed-wing contamination matches found in generated output.
 * Empty array means the content is strictly helicopter-clean.
 */
export function detectFixedWingContamination(text: string): string[] {
  const clean = (text || "").trim();
  if (!clean) return [];
  const hits: string[] = [];
  for (const { label, regex } of FIXED_WING_OUTPUT_PATTERNS) {
    if (regex.test(clean)) {
      hits.push(label);
    }
  }
  if (EXPLICIT_AEROPLANE_ONLY_MARKER.test(clean) && !hits.includes("aeroplane-only rule")) {
    hits.push("aeroplane-only rule");
  }
  return hits;
}

/**
 * Identifies retrieved textbook excerpts that are EXCLUSIVELY about fixed-wing aeroplanes
 * (and contain no helicopter applicability) so Stage 2 never builds questions from them.
 */
export function isExclusivelyFixedWingExcerpt(excerpt: string): boolean {
  const clean = (excerpt || "").trim();
  if (!clean) return false;
  const hasHelicopter = HELICOPTER_MENTION.test(clean);
  if (EXPLICIT_AEROPLANE_ONLY_MARKER.test(clean) && !hasHelicopter) {
    return true;
  }
  // If excerpt heavily discusses fixed-wing-only surfaces/distances/aeroplanes with zero helicopter mention
  if (!hasHelicopter) {
    const fixedWingOnlyMechanisms = [
      /\bailerons?\b/i,
      /\bwing\s+flaps?\b/i,
      /\bleading[\s-]?edge\s+slats?\b/i,
      /\btaildragger\b/i,
      /\b(?:tora|toda|asda|lda)\b/i,
      /\b(?:vs0|vs1|vfe|vlo|vle)\b/i,
      /\bp[\s-]?factor\b/i,
      /\bspin\s+recovery\b/i,
    ];
    if (fixedWingOnlyMechanisms.some((rx) => rx.test(clean))) {
      return true;
    }
  }
  return false;
}
