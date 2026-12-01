import { Question } from "@/types";

/**
 * Shared prompt directive instructing the Question Generator to ground every fact
 * strictly in the retrieved excerpts while NEVER mentioning those source documents
 * inside student-facing question stems, answer options, or explanations.
 */
export const NO_SOURCE_SELF_REFERENCE_DIRECTIVE = `ZERO SOURCE / TEXTBOOK / HANDBOOK SELF-REFERENCES IN QUESTION, OPTIONS & EXPLANATIONS:
   - Write every "question_text", every option "text", and every option "explanation" as standalone, authoritative SACAA PPL(H) aviation knowledge and examination prose — NEVER mention or allude to the study source.
   - STRICTLY FORBIDDEN phrases in "question_text", "options[].text", and "options[].explanation":
     * "the textbook", "the handbook" (ONLY "Pilot Operating Handbook" / "POH" is allowed when referring to the helicopter's actual POH), "the manual" (ONLY actual aircraft documents like "Aircraft Flight Manual (AFM)" or "Rotorcraft Flight Manual (RFM)" are allowed), "the book", "the study guide", "the course material", "the provided text", "the provided material".
     * "according to the textbook", "according to the text", "per the textbook", "in the textbook", "in the text", "as stated/defined/described/listed/shown in the textbook/text".
     * "The textbook states/notes/explains/specifies/defines/lists/mandates/warns/highlights that...", "The text states/notes/specifies...".
     * "Excerpt [1]", "(Excerpt [2])", "per Excerpt [N]", "in the excerpt", "Chapter 3", "Chapter 10", "page 62", "Example 1 on page...", "the supplemental graph handbook".
   - State aviation facts, aerodynamic principles, and SACAA regulations directly (e.g., write "The maximum permissible compass deviation is 5°." instead of "The textbook states that the maximum deviation allowed is 5°." and write "How is 'Night' legally defined under SACAA Part 1?" instead of "According to the textbook, how is 'Night' defined?").
   - Put document/chapter/page proof ONLY in the hidden admin audit fields ("syllabus_reference", "source_quote", "source_page") — NEVER inside "question_text", "options[].text", or "options[].explanation".`;

/**
 * Shared prompt directive ensuring mnemonics and memory aids NEVER appear in question
 * stems to assist the student, and are strictly banned from EXAM_STANDARD, ADVANCED,
 * and Timed SACAA Mock questions/options altogether (allowed ONLY in answer explanations).
 */
export const NO_MNEMONIC_IN_QUESTION_DIRECTIVE = `ZERO MNEMONICS OR MEMORY AIDS IN QUESTION STEMS (AND STRICTLY BANNED IN EXAM_STANDARD, ADVANCED & MOCK QUESTIONS/OPTIONS):
   - NEVER include mnemonics, memory aids, rules of thumb, or memory rhymes in "question_text" to hint at or assist the student. The student must know the underlying aviation principle or recall any mnemonic on their own.
   - In EXAM_STANDARD, ADVANCED, and TIMED SACAA MOCK questions, NEVER mention or test mnemonics ANYWHERE in "question_text" OR "options[].text" — DO NOT ask "What mnemonic is used...", DO NOT ask "Which memory aid...", and DO NOT use mnemonic acronyms (SAND, ANDS, ONUS, UNOS, CDMVT, TVMDC, CADET, IMSAFE, FREDA, HASELL, PAVE, DECIDE, etc.) or rhymes ("Deviation East = Compass Least", "Variation West = Magnetic Best", "East is Least / West is Best", "High to Low, Look Out Below", "Hot to Cold, Don't Be Bold", "True Virgins Make Dull Company", "Can Dead Men Vote Twice", "Suck, Squeeze, Bang, Blow") in the question or answer choices. Test the real operational/technical/regulatory helicopter knowledge directly instead.
   - RATIONALE / EXPLANATIONS ONLY: You MAY (and are encouraged to) include helpful aviation mnemonics (e.g., SAND, ONUS, "Deviation East = Compass Least", "High to Low, Look Out Below") inside "options[].explanation" so students can learn and remember them for their next attempt.`;

// Legitimate aviation document names that must NEVER be altered or flagged
const PROTECTED_AVIATION_TERMS: RegExp[] = [
  /\bPilot's\s+Operating\s+Handbook\b/gi,
  /\bPilot\s+Operating\s+Handbook\b/gi,
  /\bRotorcraft\s+Flight\s+Manual\b/gi,
  /\bAircraft\s+Flight\s+Manual\b/gi,
  /\bFlight\s+Manual\b/gi,
  /\bMaintenance\s+Manual\b/gi,
  /\bOperations\s+Manual\b/gi,
  /\b(?:pilot's\s+|manufacturer\s+flight\s+)?training\s+manual\b/gi,
  /\blegal\s+air\s+law\s+textbooks\b/gi,
];

const BOOK_ADJ =
  "(?:(?:the|this|that|our|your)\\s+)?(?:(?:official|provided|uploaded|referenced|verified|assigned|recommended|supplemental|SACAA|PPL\\s*\\(\\s*H\\s*\\)|PPL-?H|helicopter|rotorcraft|ground\\s+school|aviation|navigation|meteorology|air\\s+law|principles\\s+of\\s+flight|human\\s+performance|flight\\s+planning(?:\\s+and\\s+performance)?|aircraft\\s+technical(?:\\s+and\\s+general)?|restricted\\s+radio|graph)\\s+)*";

const SOURCE_NOUN =
  "(?:textbook(?:'s)?|study\\s+handbook|supplemental\\s+graph\\s+handbook|graph\\s+handbook|handbook(?:'s)?|study\\s+guide|course\\s+material|study\\s+material|provided\\s+(?:text|material|excerpt|source|document|passage)|reference\\s+text|source\\s+text|text\\b|excerpts?\\s*(?:\\[\\d+\\](?:\\s*(?:and|&|,|to|-)\\s*(?:excerpt\\s*)?\\[?\\d+\\]?)*)?|chapter\\s+\\d+(?:\\s+of\\s+(?:the\\s+)?(?:[a-z]+\\s+){0,3}(?:textbook|handbook|text))?)";

const ADVERBS =
  "(?:(?:explicitly|specifically|clearly|directly|expressly|strictly|precisely|formally|also|further|consistently|accurately|primarily|correctly|categorically|repeatedly)\\s+)*";

const REPORTING_VERBS =
  `${ADVERBS}(?:states?|notes?|explains?|specifies?|defines?|mandates?|requires?|warns?|lists?|highlights?|emphasizes?|emphasises?|describes?|indicates?|outlines?|identifies?|stipulates?|establishes?|confirms?|shows?|demonstrates?|presents?|details?|mentions?|cites?|quotes?|instructs?|advises?|recommends?|provides?|asserts?|maintains?|teaches?|attributes?|classifies?|categorizes?|categorises?|distinguishes?|differentiates?|rules?|prohibits?|forbids?|dictates?|prescribes?|treats?|refers?\\s+to|gives?|uses?|contains?|includes?|covers?|addresses?|discusses?|focuses?\\s+on|points?\\s+out|makes?\\s+clear)`;

const PASSIVE_PARTICIPLES =
  `${ADVERBS}(?:stated|noted|explained|specified|defined|mandated|required|listed|highlighted|emphasized|emphasised|described|indicated|outlined|identified|stipulated|established|confirmed|shown|demonstrated|presented|detailed|mentioned|cited|quoted|given|provided|discussed|covered|addressed|referenced|documented|contained|included|taught|set\\s+out|laid\\s+out|found|reported)`;

function protectAviationTerms(input: string): {
  masked: string;
  restores: { placeholder: string; original: string }[];
} {
  let masked = input;
  const restores: { placeholder: string; original: string }[] = [];
  let idx = 0;

  for (const regex of PROTECTED_AVIATION_TERMS) {
    masked = masked.replace(regex, (match) => {
      const placeholder = `__AVDOC_${idx++}__`;
      restores.push({ placeholder, original: match });
      return placeholder;
    });
  }
  return { masked, restores };
}

function restoreAviationTerms(
  input: string,
  restores: { placeholder: string; original: string }[]
): string {
  let out = input;
  for (const { placeholder, original } of restores) {
    out = out.split(placeholder).join(original);
  }
  return out;
}

function isLikelyPluralSubject(subj: string): boolean {
  const s = subj.trim().toLowerCase();
  if (/\b(?:and|both|properties|characteristics|rules|factors|conditions|requirements|items|documents|components|limits|minima|criteria|values|stages|phases|types|methods|procedures|controls|errors|effects|forces|principles|regulations|provisions)\b/.test(s)) {
    return true;
  }
  const head = s.split(/\s+of\s+/)[0].trim();
  const lastWord = head.split(/\s+/).pop() || "";
  return lastWord.endsWith("s") && !/(?:ss|us|is|as|os)$/.test(lastWord);
}

function capitalizeSentenceStarts(text: string): string {
  let out = text.trim();
  out = out.replace(/^(['"(\[]*)([a-z])/, (_, pre, ch) => `${pre}${ch.toUpperCase()}`);
  out = out.replace(/([.!?]\s+)(['"(\[]*)([a-z])/g, (_, sep, pre, ch) => `${sep}${pre}${ch.toUpperCase()}`);
  return out;
}

/**
 * Detects dynamic source self-references in student-facing question text,
 * options, or explanations (ignoring legitimate aviation documents like POH/AFM/RFM).
 */
export function detectSourceSelfReference(raw: string): string[] {
  if (!raw || typeof raw !== "string") return [];
  const { masked } = protectAviationTerms(raw);

  const checks: { label: string; regex: RegExp }[] = [
    { label: "textbook reference", regex: /\btextbook(?:'s)?\b/i },
    { label: "handbook reference", regex: /\bhandbooks?\b/i },
    { label: "excerpt reference", regex: /\bexcerpts?\b|\[\d+\]/i },
    {
      label: "provided text/material reference",
      regex: /\bprovided\s+(?:text|material|source|document|passage)\b/i,
    },
    { label: "the text reference", regex: /\b(?:the|this|that)\s+text\b/i },
    { label: "chapter number reference", regex: /\bchapter\s+\d+\b/i },
    {
      label: "study guide/manual reference",
      regex: /\b(?:study\s+(?:guide|manual|material)|course\s+material|the\s+book\b)\b/i,
    },
    { label: "page number citation", regex: /\bon\s+page\s+\d+\b|\(\s*p\.\s*\d+\s*\)/i },
  ];

  const hits: string[] = [];
  for (const { label, regex } of checks) {
    if (regex.test(masked)) {
      hits.push(label);
    }
  }
  return hits;
}

/**
 * Cleanly removes or rewrites dynamic references to "the textbook", "the handbook",
 * "Excerpt [N]", "the text", "Chapter N", etc., leaving natural aviation prose.
 * Preserves legitimate aviation documents (POH, AFM, RFM, Maintenance/Operations Manual).
 * Untouched strings that contain no source self-references are returned verbatim.
 */
export function sanitizeSourceReferenceText(raw: string): string {
  if (!raw || typeof raw !== "string") return raw || "";
  if (detectSourceSelfReference(raw).length === 0) return raw;

  const { masked, restores } = protectAviationTerms(raw);
  let text = masked;

  // 1. Remove parenthetical excerpt / textbook / page / example citations
  text = text.replace(
    /\s*\(\s*(?:(?:per|see|from|in|as\s+(?:shown|stated|noted|detailed|outlined)\s+in)\s+)?(?:the\s+)?(?:excerpts?\s*\[\d+\](?:\s*(?:and|&|,|to|-)\s*(?:excerpt\s*)?\[?\d+\]?)*|textbook(?:\s+examples?)?|handbook|provided\s+text|chapter\s+\d+(?:\s+of\s+the\s+textbook)?|such\s+as\s+example\s+\d+\s+on\s+page\s+\d+(?:\s+and\s+example\s+\d+\s+on\s+page\s+\d+)?)\s*\)/gi,
    ""
  );
  text = text.replace(
    /\s*\(([^()]*?)\s+as\s+(?:shown|stated|detailed|outlined|presented)\s+in\s+(?:the\s+)?(?:[a-z]+\s+){0,2}(?:textbook|handbook|text)(?:\s+examples?)?\)/gi,
    " ($1)"
  );

  // 2. Remove prepositional excerpt citations like "per Excerpt [1]", "in Excerpt [1] and [2]"
  text = text.replace(
    /,?\s*\b(?:per|in|from|under|by)\s+(?:the\s+)?excerpts?\s*(?:\[\d+\](?:\s*(?:and|&|,|to|-)\s*(?:excerpt\\s*)?\[?\d+\]?)*)?/gi,
    ""
  );

  // 3. Rewrite "The textbook / The text / Excerpt [1] <verb> that <clause>" -> "<clause>"
  text = text.replace(
    new RegExp(
      `\\b(?:(?:the|this|that)\\s+)?(?:${BOOK_ADJ}(?:textbook|study\\s+handbook|handbook|text|provided\\s+text|source\\s+text|excerpt(?:\\s*\\[\\d+\\])?)|excerpts?\\s*\\[\\d+\\](?:\\s*(?:and|&)\\s*\\[?\\d+\\]?)?|the\\s+textbook\\s+rule)\\s+${REPORTING_VERBS}\\s+that\\s+`,
      "gi"
    ),
    ""
  );

  // 3b. "The textbook explicitly states to <verb>" -> "the correct procedure is to <verb>"
  text = text.replace(
    new RegExp(
      `\\b(?:(?:the|this)\\s+)?(?:${BOOK_ADJ}(?:textbook|handbook|text)|excerpts?\\s*\\[\\d+\\])\\s+${REPORTING_VERBS}\\s+to\\s+`,
      "gi"
    ),
    "the correct procedure is to "
  );

  // 4. Question stem rewrites before generic stripping
  text = text.replace(
    /\bwhat\s+term\s+is\s+used\s+in\s+(?:the\s+)?(?:[a-z]+\s+){0,2}(?:textbook|handbook|text)\s+to\s+describe\b/gi,
    "What term describes"
  );
  text = text.replace(
    /\bhow\s+does\s+(?:the\s+)?(?:[a-z]+\s+){0,3}(?:textbook|handbook|text)\s+define\s+([^?]+)\?/gi,
    "how is $1 defined?"
  );
  text = text.replace(
    /\bhow\s+does\s+(?:the\s+)?(?:[a-z]+\s+){0,3}(?:textbook|handbook|text)\s+(?:describe|explain|classify|categorize|categorise|state)\s+([^?]+)\?/gi,
    "how is $1 classified?"
  );
  text = text.replace(
    new RegExp(
      `\\bwhat\\s+does\\s+${BOOK_ADJ}(?:textbook|handbook|text)\\s+${ADVERBS}(?:state|specify|define|identify|list|recommend|require|describe|note|explain)\\s+(?:as|about|regarding|for|is|are)\\s+`,
      "gi"
    ),
    "What is "
  );
  text = text.replace(
    new RegExp(
      `\\bwhat\\s+does\\s+${BOOK_ADJ}(?:textbook|handbook|text)\\s+${ADVERBS}(?:state|specify|warn|note|explain|indicate|mandate|require)\\s+`,
      "gi"
    ),
    "What applies "
  );
  text = text.replace(
    /\bA\s+PPL\(H\)\s+student\s+is\s+studying\s+[^.]+\.\s*(?=(?:According|What|Which|How|When|Where|Why))/gi,
    ""
  );

  // 5. Chapter N specific rewrites (preserve clean aviation context)
  text = text.replace(
    /\b(?:according\s+to|based\s+on)\s+the\s+([^,?.!]+?)\s+(?:provided|given|listed|outlined|detailed)\s+(?:at\s+the\s+(?:conclusion|end|beginning|start)\s+of\s+)?chapter\s+\d+(?:\s+of\s+(?:the\s+)?(?:[a-z]+\s+){0,3}(?:textbook|handbook))?(?:\s+for\s+([^,?.!]+))?,?\s*/gi,
    (_, item, forWhat) =>
      forWhat ? `For ${forWhat}, using standard ${item}, ` : `Using standard ${item}, `
  );
  // Strip "According to Chapter N of the textbook," BEFORE generic chapter-topic matching
  text = text.replace(
    /\b(?:according\s+to|in\s+accordance\s+with|per|based\s+on)\s+chapter\s+\d+(?:\s+of\s+(?:the\s+)?(?:[a-z]+\s+){0,3}(?:textbook|handbook|text))?\s*,?\s*/gi,
    ""
  );
  text = text.replace(
    /\b(?:according\s+to|in\s+accordance\s+with|under|per)\s+chapter\s+\d+\s+(?!of\b)([a-z\s]+?)(?=,|\.)/gi,
    (_, rest) => `under standard ${rest.trim()}`
  );
  text = text.replace(/\bunder\s+chapter\s+\d+\s+requirements\b/gi, "under SACAA airworthiness requirements");
  text = text.replace(
    /\b(?:are|is)\s+(?:covered|addressed|discussed|calculated)\s+in\s+chapter\s+\d+(?:\s+for\s+([^,.]+))?/gi,
    (_, topic) => (topic ? `belong to ${topic.trim()}` : "belong to separate flight planning calculations")
  );
  text = text.replace(
    /\b(?:discussed|outlined|detailed|described|listed|defined|shown|presented|specified)\s+in\s+chapter\s+\d+(?:\s+of\s+(?:the\s+)?(?:[a-z]+\s+){0,2}(?:textbook|handbook))?(?:\s+navigation\s+planning)?/gi,
    ""
  );
  text = text.replace(
    /,?\s*\b(?:as\s+(?:detailed|outlined|described|discussed|covered|stated|listed|defined|shown|presented)\s+in|in)\s+chapter\s+\d+(?:\s+of\s+(?:the\s+)?(?:[a-z]+\s+){0,2}(?:textbook|handbook))?,?/gi,
    (m) => (m.trim().startsWith(",") && m.trim().endsWith(",") ? "," : "")
  );
  text = text.replace(/\bchapter\s+\d+\s+of\s+(?:the\s+)?(?:[a-z]+\s+){0,2}(?:textbook|handbook)\b/gi, "SACAA PPL(H) standards");
  text = text.replace(/\bchapter\s+\d+\b/gi, "SACAA PPL(H) standards");

  // 6. Preserve passive predicate verb when preceded by "is/are/was/were" and followed by "as" or "to":
  //    e.g., "is defined in the textbook as ..." -> "is defined as ..."
  //    e.g., "are noted in the textbook as being used ..." -> "are noted as being used ..."
  text = text.replace(
    new RegExp(
      `\\b(is|are|was|were|be|been)\\s+(${PASSIVE_PARTICIPLES})\\s+(?:in|by|from)\\s+${BOOK_ADJ}${SOURCE_NOUN}\\b`,
      "gi"
    ),
    "$1 $2"
  );

  // 6b. Strip standalone participial modifiers like ", as cited in the textbook," or "provided in the textbook"
  text = text.replace(
    new RegExp(
      `,?\\s*(?:as\\s+)?${PASSIVE_PARTICIPLES}\\s+(?:in|by|from)\\s+${BOOK_ADJ}${SOURCE_NOUN}(?=\\s*(?:[,.;:?!]|for\\b|to\\b|is\\b|are\\b|was\\b|were\\b|as\\b|and\\b|or\\b|but\\b|not\\b|when\\b|where\\b|which\\b|that\\b|$))`,
      "gi"
    ),
    ""
  );

  // 7a. Rewrite "According to [SACAA] textbook [standards/rules/definitions] regarding/for/on <topic>," -> "Regarding <topic>,"
  text = text.replace(
    new RegExp(
      `\\b(?:according\\s+to|based\\s+on|per|in\\s+accordance\\s+with)\\s+${BOOK_ADJ}(?:textbook|handbook|text)(?:'s)?\\s+(?:standards?|rules?|definitions?|guidelines?|principles?|specifications?|provisions?|requirements?)\\s+(?:regarding|concerning|governing|for|on)\\s+([^,?.!]+),\\s*`,
      "gi"
    ),
    "Regarding $1, "
  );

  // 7b. Rewrite "According to the textbook <specific topic phrase>," -> "Regarding <specific topic phrase>,"
  //     (only when NOT a generic word like rules/definitions/standards/specifications)
  text = text.replace(
    new RegExp(
      `\\b(?:according\\s+to|based\\s+on|per)\\s+${BOOK_ADJ}(?:textbook|handbook|text)(?:'s)?\\s+(?!(?:definitions?|rules?|standards?|principles?|guidelines?|examples?|requirements?|provisions?|specifications?|tables?|calculations?|procedures?)\\b)([^,?.!]{4,60}),\\s*`,
      "gi"
    ),
    "Regarding $1, "
  );

  // 7c. Strip "According to / Based on / Per / Utilizing / Using [the] [... textbook/handbook/text/excerpt ...],"
  text = text.replace(
    new RegExp(
      `\\b(?:according\\s+to|based\\s+on|per|in\\s+accordance\\s+with|as\\s+per|following|utilizing|utilising|using)\\s+${BOOK_ADJ}(?:supplemental\\s+graph\\s+handbook(?:\\s+(?:wind\\s+component\\s+principles|standards|examples|for\\s+wind\\s+components))?(?:\\s+(?:from|provided\\s+in)\\s+${BOOK_ADJ}textbook)?|(?:the\\s+)?(?:textbook|handbook|text|excerpt(?:\\s*\\[\\d+\\])?)(?:'s)?(?:\\s+(?:definitions?|rules?|standards?|principles?|guidelines?|examples?|requirements?|provisions?|specifications?|tables?|calculations?|procedures?))?)(?:\\s+(?:regarding|for|on)\\s+(?:the\\s+)?(?:distance\\s+calculation|earth's\\s+distance\\s+from\\s+the\\s+sun))?(?:\\s*,\\s*|\\s+(?=(?:what|which|how|why|when|where|who|a\\s|an\\s|the\\s|in\\s|if\\s|whenever\\s|all\\s|any\\s|every\\s|each\\s|under\\s|during\\s|for\\s|pilots?|helicopters?|rotorcraft)))`,
      "gi"
    ),
    ""
  );

  // 8. Rewrite "The textbook / The text / Excerpt [N] defines/lists/identifies X as Y" (NOT "such as")
  text = text.replace(
    new RegExp(
      `\\b(?:(?:the|this)\\s+)?(?:${BOOK_ADJ}(?:textbook|handbook|text)|excerpts?\\s*\\[\\d+\\](?:\\s*(?:and|&)\\s*\\[?\\d+\\]?)?)\\s+${ADVERBS}(defines?|lists?|identifies)\\s+([^.,;!?]+?)\\s+as\\b`,
      "gi"
    ),
    (fullMatch, verb, subj) => {
      // Do not rewrite "... such as ..."
      if (/\bsuch$/i.test(subj.trim())) return fullMatch;
      const cleanSubj = subj.trim();
      const be = isLikelyPluralSubject(cleanSubj) ? "are" : "is";
      const v = verb.toLowerCase();
      const pp = v.startsWith("defin") ? "defined" : v.startsWith("list") ? "listed" : "identified";
      return `${cleanSubj} ${be} ${pp} as`;
    }
  );

  // 9. Rewrite "The textbook / The text / Excerpt [N] <verb> <object>" cleanly
  //    First handle "; the textbook notes <clause>" or "the textbook notes <subject> <verb>" where stripping works cleanly
  text = text.replace(
    new RegExp(
      `\\b(?:(?:the|this)\\s+)?(?:${BOOK_ADJ}(?:textbook|handbook|text)|excerpts?\\s*\\[\\d+\\](?:\\s*(?:and|&)\\s*\\[?\\d+\\]?)?)\\s+${ADVERBS}(?:states?|notes?|explains?|confirms?|shows?|demonstrates?|indicates?|mentions?|highlights?|emphasizes?|emphasises?|points?\\s+out)\\s+(?=(?:the|a|an|this|that|these|those|when|while|if|in|for|all|every|each|both|helicopters?|pilots?|rotorcraft|maximum|minimum|magnetic|true|compass|wind|altitude|airspeed|density|weight|fuel|lift|drag|torque|tail|main)\\b)`,
      "gi"
    ),
    (match, offset, fullStr) => {
      // Check if followed by a bare noun phrase without a finite verb vs a full clause
      const after = fullStr.slice(offset + match.length, offset + match.length + 120);
      const looksLikeClause =
        /\b(?:is|are|was|were|be|been|has|have|had|must|should|shall|may|can|will|would|could|causes?|makes?|occurs?|increases?|decreases?|requires?|depends?|applies?|remains?|produces?|results?|exceeds?|equals?|divides?|runs?|converges?|represents?|indicates?|determines?|reduces?|prevents?|ensures?|provides?|allows?|affects?|moves?|acts?|operates?|needs?|takes?|uses?)\b/i.test(
          after
        );
      if (looksLikeClause) return "";
      return "SACAA PPL(H) standards specify ";
    }
  );

  //    Remaining "The textbook / The text / Excerpt [N] <verb>"
  text = text.replace(
    new RegExp(
      `\\b(?:(?:the|this)\\s+)?(?:${BOOK_ADJ}(?:textbook|handbook|text)|excerpts?\\s*\\[\\d+\\](?:\\s*(?:and|&)\\s*\\[?\\d+\\]?)?)\\s+(${REPORTING_VERBS})\\b`,
      "gi"
    ),
    (_, verb, offset, fullStr) => {
      const before = fullStr.slice(Math.max(0, offset - 3), offset);
      const isMidSentence = /[,;]\s*$/.test(before) || /[a-z]\s+$/.test(before);
      const cleanBase = verb
        .trim()
        .replace(new RegExp(`^${ADVERBS}`, "i"), "")
        .toLowerCase();
      const pluralVerb = cleanBase
        .replace(/ies$/, "y")
        .replace(/(?:ss|sh|ch|x|z)es$/, (m: string) => m.slice(0, -2))
        .replace(/s$/, "");
      const prefix = isMidSentence ? "SACAA PPL(H) standards" : "SACAA PPL(H) standards";
      return `${prefix} ${pluralVerb}`;
    }
  );

  // 10. Clean remaining prepositional source mentions ("in the textbook", "from the text", "of the textbook", "according to the text")
  text = text.replace(
    new RegExp(
      `,?\\s*\\b(?:according\\s+to|per|from|in|of|by|within|throughout)\\s+${BOOK_ADJ}(?:textbook(?:'s)?|study\\s+handbook|supplemental\\s+graph\\s+handbook|graph\\s+handbook|handbook(?:'s)?|provided\\s+(?:text|material|excerpt|source|document|passage)|source\\s+(?:text|material)|study\\s+(?:guide|material)|course\\s+material|text\\b|excerpts?\\s*(?:\\[\\d+\\](?:\\s*(?:and|&|,|to|-)\\s*(?:excerpt\\s*)?\\[?\\d+\\]?)*)?)`,
      "gi"
    ),
    ""
  );

  // 11. Replace remaining adjectival / standalone source nouns
  text = text.replace(
    /\b(?:the\s+)?(?:[a-z]+\s+)?textbook(?:'s)?\s+(examples?|definitions?|rules?|standards?|principles?|guidelines?|requirements?|values?|limits?|figures?|tables?|diagrams?|charts?|procedures?|methods?|formulas?|calculations?|criteria|sections?|chapters?|notes?|materials?|content)\b/gi,
    "standard $1"
  );
  text = text.replace(
    /\b(?:the\s+)?(?:SACAA\s+)?(?:PPL\s*\(\s*H\s*\)\s+)?(?:navigation|meteorology|air\s+law|flight\s+planning|principles\s+of\s+flight|human\s+performance|aircraft\s+technical|radio|helicopter)?\s*textbook(?:'s)?\b/gi,
    "SACAA PPL(H) standards"
  );
  text = text.replace(
    /\b(?:the\s+)?(?:supplemental\s+)?(?:graph\s+)?handbook(?:'s)?\b/gi,
    "standard performance charts"
  );
  text = text.replace(
    /\b(?:the\s+|this\s+|that\s+)?(?:provided\s+)?(?:source\s+)?text\b/gi,
    "SACAA PPL(H) standards"
  );
  text = text.replace(
    /\b(?:the\s+|this\s+|that\s+)?excerpts?\s*(?:\[\d+\](?:\s*(?:and|&|,|to|-)\s*(?:excerpt\s*)?\[?\d+\]?)*)?/gi,
    "SACAA PPL(H) standards"
  );
  text = text.replace(/\s*\[\d+\]/g, "");

  // Clean minor artifacts created by replacements
  text = text.replace(/\bstandard\s+standard\b/gi, "standard");
  text = text.replace(/\bthe\s+SACAA\s+PPL\(H\)\s+standards\b/gi, "SACAA PPL(H) standards");
  text = text.replace(/\bSACAA\s+PPL\(H\)\s+standards\s+does\b/g, "SACAA PPL(H) standards do");
  text = text.replace(/\bSACAA\s+PPL\(H\)\s+standards\s+is\b/g, "SACAA PPL(H) standards are");
  text = text.replace(/\bSACAA\s+PPL\(H\)\s+standards\s+has\b/g, "SACAA PPL(H) standards have");
  text = text.replace(/\bis\s+listed\s+as\s+an\s+accredited,\s+reliable\s+source\?/gi, "is an accredited, reliable source?");
  text = text.replace(/\bare\s+listed\s+as\s+reliable\s+sources\?/gi, "are recognized as reliable sources?");
  text = text.replace(/\bis\s+explicitly\s+listed\s+as\s+acceptable\?/gi, "is acceptable?");
  text = text.replace(/\bfor\s+PPL\(H\)\s+calculations,\s*/gi, "");

  // Restore legitimate aviation documents (POH, AFM, RFM, etc.)
  text = restoreAviationTerms(text, restores);

  // 12. Final punctuation & whitespace polish (preserve "e.g.," and "i.e.,")
  text = text
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([,.;:?!])/g, "$1")
    .replace(/(?<!\b(?:e\.g|i\.e))([.!?])\s*,+\s*/gi, "$1 ")
    .replace(/([;:])\s*,+\s*/g, "$1 ")
    .replace(/^\s*[,;:]+\s*/g, "")
    .replace(/,\s*,+/g, ",")
    .replace(/,\s*\./g, ".")
    .replace(/,\s*\?/g, "?")
    .replace(/\(\s*\)/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();

  text = capitalizeSentenceStarts(text);
  return text;
}

/**
 * Detects embedded mnemonics or memory-aid assists inside a question stem (`question_text`).
 * Applied to ALL questions (including Practice) so stems never give away mnemonics as hints.
 * Note: Mnemonics ARE allowed in answer explanations (`options[].explanation`) to help students
 * learn for their next attempt — this check never runs on `options[].explanation`.
 */
export function detectQuestionStemMnemonicAssist(rawQuestionText: string): string[] {
  if (!rawQuestionText || typeof rawQuestionText !== "string") return [];

  const checks: { label: string; regex: RegExp }[] = [
    {
      label: "deviation/variation rhyme mnemonic in stem",
      regex:
        /\b(?:deviation|variation)\s+(?:east|west)\s*(?:=|,|:|-|is)\s*(?:compass|magnetic)\s+(?:least|best)\b|\b(?:compass|magnetic)\s+(?:least|best)\s*(?:=|,|:|-)\s*(?:deviation|variation)\s+(?:east|west)\b|\beast\s+is\s+least\b|\bwest\s+is\s+best\b/i,
    },
    {
      label: "altimetry/navigation rhyme mnemonic in stem",
      regex:
        /\bhigh\s+to\s+low[,\s]+look\s+out\s+below\b|\blow\s+to\s+high[,\s]+clear\s+the\s+sky\b|\bhot\s+to\s+cold[,\s]+don'?t\s+be\s+bold\b|\btrue\s+virgins\s+make\s+dull\b|\bcan\s+dead\s+men\s+vote\b|\bsuck[,\s]+squeeze[,\s]+bang[,\s]+blow\b/i,
    },
    {
      // Unambiguous aviation mnemonics (case-insensitive)
      label: "named aviation mnemonic in stem",
      regex: /\b(?:ANDS|UNOS|ONUS|CDMVT|TVMDC|IMSAFE|I'M\s+SAFE|FREDA|HASELL|TOMATOFLAMES|DECIDE\s+model)\b/i,
    },
    {
      // Case-sensitive ALL-CAPS mnemonics that collide with ordinary English words in lowercase (sand, pave, cadet, craft, arrow, wasp, gumps)
      label: "uppercase aviation mnemonic acronym in stem",
      regex: /\b(?:SAND|CADET|PAVE|GUMPS|ARROW|MARTHA|WASP)\b/,
    },
    {
      label: "parenthetical or cue mnemonic assist in stem",
      regex:
        /\(\s*(?:mnemonic|memory\s+aid)[^)]*\)|\b(?:according\s+to|using|utilizing|utilising|with|applying)\s+(?:the\s+)?(?:applicable\s+|turning\s+error\s+|deviation\s+|variation\s+|compass\s+)?(?:mnemonics?|memory\s+(?:aids?|devices?|tricks?|rhymes?))\b/i,
    },
    {
      label: "memory aid mention in stem",
      regex: /\band\s+memory\s+aids?\b/i,
    },
  ];

  const hits: string[] = [];
  for (const { label, regex } of checks) {
    if (regex.test(rawQuestionText)) {
      hits.push(label);
    }
  }
  return hits;
}

/**
 * Strict mnemonic prohibition detector for EXAM_STANDARD, ADVANCED, and TIMED SACAA MOCK
 * questions (checked across BOTH `question_text` AND `options[].text`).
 * In these tiers, mnemonics/memory aids are NEVER allowed in the question stem or options
 * (not as hints AND not as "What mnemonic is used..." questions) — ONLY inside `options[].explanation`.
 */
export function detectStrictMnemonicViolation(rawText: string): string[] {
  if (!rawText || typeof rawText !== "string") return [];

  const hits = detectQuestionStemMnemonicAssist(rawText);

  const strictChecks: { label: string; regex: RegExp }[] = [
    { label: "mnemonic word/question", regex: /\bmnemonics?\b/i },
    { label: "memory aid/device/rhyme reference", regex: /\bmemory\s+(?:aids?|devices?|tricks?|rhymes?|phrases?)\b/i },
    { label: "rule of thumb wording", regex: /\brule\s+of\s+thumb\b/i },
    {
      label: "DECIDE/3P/5P/CRAFT/ANC mnemonic",
      regex: /\b(?:DECIDE|CRAFT|3P\s+model|5P\s+check|Aviate[,\s]+Navigate[,\s]+Communicate)\b/,
    },
    {
      label: "compass/variation mnemonic phrase",
      regex: /\b(?:compass\s+(?:least|best)|magnetic\s+(?:least|best)|add\s+whiskey|dead\s+men\s+vote|virgins\s+make\s+dull)\b/i,
    },
  ];

  for (const { label, regex } of strictChecks) {
    if (regex.test(rawText) && !hits.includes(label)) {
      hits.push(label);
    }
  }
  return hits;
}

/**
 * Strips embedded mnemonics and memory-aid hints from `question_text` so the question
 * tests actual recall without giving away the answer, while preserving clean aviation grammar.
 * Never touches `options[].explanation` (where mnemonics remain helpful for review).
 */
export function sanitizeQuestionStemMnemonics(rawQuestionText: string): string {
  if (!rawQuestionText || typeof rawQuestionText !== "string") return rawQuestionText || "";
  if (detectQuestionStemMnemonicAssist(rawQuestionText).length === 0) return rawQuestionText;

  let text = rawQuestionText;

  // 1. Rewrite direct rhyme-based deviation/variation stems into genuine operational stems
  text = text.replace(
    /\bwhen\s+(?:utilizing|utilising|using)\s+the\s+mnemonic\s+rule\s+for\s+deviation,\s*what\s+does\s+['"]DEVIATION\s+WEST\s*=\s*COMPASS\s+BEST['"]\s+direct\s+the\s+pilot\s+to\s+do\?/gi,
    "When converting a Magnetic direction to a Compass direction with Westerly deviation, what mathematical operation must the pilot perform?"
  );
  text = text.replace(
    /\bwhen\s+(?:utilizing|utilising|using)\s+the\s+mnemonic\s+rule\s+for\s+deviation,\s*what\s+does\s+['"]DEVIATION\s+EAST\s*=\s*COMPASS\s+LEAST['"]\s+direct\s+the\s+pilot\s+to\s+do\?/gi,
    "When converting a Magnetic direction to a Compass direction with Easterly deviation, what mathematical operation must the pilot perform?"
  );
  text = text.replace(
    /\busing\s+the\s+mnemonic\s+['"]DEVIATION\s+EAST\s*=\s*COMPASS\s+LEAST['"]/gi,
    "with Easterly deviation"
  );
  text = text.replace(
    /\busing\s+the\s+mnemonic\s+['"]DEVIATION\s+WEST\s*=\s*COMPASS\s+BEST['"]/gi,
    "with Westerly deviation"
  );
  text = text.replace(
    /\busing\s+the\s+mnemonic\s+['"]VARIATION\s+EAST\s*=\s*MAGNETIC\s+LEAST['"]/gi,
    "with Easterly variation"
  );
  text = text.replace(
    /\busing\s+the\s+mnemonic\s+['"]VARIATION\s+WEST\s*=\s*MAGNETIC\s+BEST['"]/gi,
    "with Westerly variation"
  );

  // 2. Remove parenthetical mnemonic cues like "(mnemonic ONUS)" or "(SAND)"
  text = text.replace(
    /\s*\(\s*(?:mnemonic\s+|memory\s+aid\s+)?(?:SAND|ANDS|UNOS|ONUS|CDMVT|TVMDC|CADET|IMSAFE|FREDA|HASELL|PAVE|DECIDE|[A-Z]{4,8}|[^)]*mnemonic[^)]*)\s*\)/gi,
    ""
  );

  // 3. Remove trailing/inline "according to the mnemonic SAND" / "according to the Southern hemisphere ONUS procedure"
  text = text.replace(
    /,?\s*\b(?:according\s+to|using|utilizing|utilising|applying|with|per)\s+(?:the\s+)?(?:(?:Northern|Southern)\s+hemisphere\s+)?(?:applicable\s+|turning\s+error\s+|compass\s+|acceleration\s+|deviation\s+|variation\s+)?(?:(?:SAND|ANDS|UNOS|ONUS|CDMVT|TVMDC|CADET|IMSAFE|FREDA|HASELL|PAVE|DECIDE)\s+(?:mnemonic|procedure|rule|memory\s+aid)|mnemonics?(?:\s+and\s+principles)?(?:\s+(?:SAND|ANDS|UNOS|ONUS|CDMVT|TVMDC|CADET|IMSAFE|FREDA|HASELL|PAVE|DECIDE|['"][^'"]+['"]))?)/gi,
    ""
  );

  // 4. Remove "and memory aids" from conversion-factor stems
  text = text.replace(/\s+and\s+memory\s+aids\b/gi, "");

  // 5. Remove any remaining standalone altimetry / variation rhymes in stems
  text = text.replace(
    /,?\s*\b(?:using|remembering|applying)\s+(?:the\s+(?:phrase|rhyme|rule|saying)\s+)?['"]?(?:high\s+to\s+low,?\s+look\s+out\s+below|hot\s+to\s+cold,?\s+don'?t\s+be\s+bold|east\s+is\s+least,?\s+west\s+is\s+best)['"]?/gi,
    ""
  );

  // 6. Remove remaining uppercase mnemonic acronyms when attached to a procedure/rule phrase
  text = text.replace(
    /\b(?:SAND|ANDS|UNOS|ONUS|CDMVT|TVMDC|CADET)\s+(?:procedure|rule|method|technique|principle)\b/g,
    "compass error compensation procedure"
  );

  // Final whitespace, punctuation & sentence-case polish
  text = text
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([,.;:?!])/g, "$1")
    .replace(/(?<!\b(?:e\.g|i\.e))([.!?])\s*,+\s*/gi, "$1 ")
    .replace(/^\s*[,;:]+\s*/g, "")
    .replace(/,\s*\?/g, "?")
    .replace(/,\s*\./g, ".")
    .replace(/\(\s*\)/g, "")
    .trim();

  return capitalizeSentenceStarts(text);
}

/**
 * Sanitizes student-facing text fields of a Question (question_text, options[].text,
 * options[].explanation) while preserving admin QA metadata (syllabus_reference,
 * source_quote, source_page) untouched.
 * Also removes embedded mnemonics from `question_text` (while keeping mnemonics
 * inside `options[].explanation` to assist students during post-submission review).
 */
export function sanitizeQuestionSourceReferences(q: Question): Question {
  if (!q) return q;
  return {
    ...q,
    question_text: sanitizeQuestionStemMnemonics(sanitizeSourceReferenceText(q.question_text)),
    options: Array.isArray(q.options)
      ? q.options.map((opt) => ({
          ...opt,
          text: sanitizeSourceReferenceText(opt.text),
          explanation: sanitizeSourceReferenceText(opt.explanation),
        }))
      : q.options,
  };
}
