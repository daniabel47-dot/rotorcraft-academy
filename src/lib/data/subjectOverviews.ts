import { MandatorySubjectCode, Subject, SubjectCode } from "@/types";
import { SUBJECTS } from "@/lib/data/subjects";
import { POF_OVERVIEW } from "@/lib/data/overviews/pofOverview";
import { ALW_OVERVIEW } from "@/lib/data/overviews/alwOverview";
import { FPP_OVERVIEW } from "@/lib/data/overviews/fppOverview";
import { HP_OVERVIEW } from "@/lib/data/overviews/hpOverview";
import { MET_OVERVIEW } from "@/lib/data/overviews/metOverview";
import { NAV_OVERVIEW } from "@/lib/data/overviews/navOverview";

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

export interface OverviewTable {
  caption?: string;
  headers: string[];
  rows: string[][];
  variant?: "default" | "comparison";
}

export interface OverviewSubItem {
  badge?: string;
  title: string;
  description?: string;
  details?: { label: string; value: string; tone?: "default" | "cyan" | "emerald" | "amber" | "rose" }[];
}

export interface OverviewCycleStep {
  stepNumber: number;
  title: string;
  pistonTravel: string;
  intakeValve: string;
  exhaustValve: string;
  timingHighlight?: string;
  event: string;
  extraNotes?: string[];
}

export interface OverviewScenarioOption {
  id: string;
  label: string;
  conditionBadge: string;
  actionTitle: string;
  actionDetail: string;
  directionHint?: string;
}

export interface OverviewFormula {
  label: string;
  expression: string;
  note?: string;
}

export interface OverviewWorkedExample {
  title: string;
  problem: string;
  steps: { label: string; calculation: string }[];
  result: string;
}

export interface SubjectOverviewSection {
  id: string;
  partLabel?: string;
  sectionCode?: string;
  title: string;
  subtitle?: string;
  summary: string;
  paragraphs?: string[];
  keyPoints?: string[];
  formulas?: OverviewFormula[];
  workedExamples?: OverviewWorkedExample[];
  interactiveCalculator?:
    | "ISA_TEMP"
    | "ALTIMETRY"
    | "COMPASS_HEADING"
    | "TIME_CONVERSION"
    | "CHART_SCALE"
    | "WIND_TRIANGLE"
    | "HP_ILLUSIONS"
    | "HP_HYPOXIA"
    | "FPP_DENSITY_ALT"
    | "FPP_RUNWAY_WIND"
    | "ALW_LICENSING"
    | "ALW_MEDICAL"
    | "POF_AIRFLOW_AOA"
    | "POF_POWER_CURVE";
  subItems?: OverviewSubItem[];
  subItemsLayout?: "stack" | "grid-2";
  table?: OverviewTable;
  cycleSteps?: OverviewCycleStep[];
  scenarioDrill?: {
    title: string;
    prompt: string;
    scenarios: OverviewScenarioOption[];
  };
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
  overviewTitle?: string;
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
  POF_H: POF_OVERVIEW,
  ALW_H: ALW_OVERVIEW,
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
    overviewTitle: "Helicopter Systems & Flight Controls: A Novice Pilot's Primer",
    phaseNumber: 2,
    phaseLabel: "Phase 2 · Aircraft Systems Mastery",
    flightExerciseAlignment: "Aligns with Pre-Flight Inspections, Engine Handling & Abnormal Procedures",
    whyThisOrder:
      "Studied fourth once you have hands-on cockpit familiarity — making swashplates, collective/cyclic/throttle coordination, fuel injection, 4-stroke piston engines, and dual magneto ignition click immediately during pre-flights and engine run-ups.",
    contentStatus: "READY",
    leadSummary:
      "A practical novice pilot's primer covering helicopter swashplate operation and flight control integration, fuel injection systems vs. carburettors, reciprocating 4-stroke engine cycles, and dual magneto ignition redundancy checks.",
    flightExerciseLinks: [
      {
        exercise: "Daily Pre-Flight & Rotor Head Checks",
        connection: "Maps directly to stationary/rotating swashplates, pitch links, rotor hinges, transmission oil checks, and belt/clutch inspection.",
      },
      {
        exercise: "Start-Up, Warm-Up & Magneto Run-Up Checks",
        connection: "Explains dual magneto redundancy, efficiency and dead-cut checks, correlator/governor coordination, and twist-grip throttle corrections.",
      },
      {
        exercise: "Fuel Management & Icing Prevention",
        connection: "Connects fuel injection components (FCU, distributor, auxiliary pump) with vapour lock, hot starts, and alternate air for impact icing.",
      },
    ],
    customSections: [
      {
        id: "ATG_OV_1_1",
        partLabel: "1. Swashplate Operation & Flight Control Integration",
        sectionCode: "1.1",
        title: "Mechanical Function of the Swashplate",
        summary:
          "The swashplate assembly serves as the central mechanical translator in a helicopter's flight control system, converting stationary cabin inputs (cyclic stick and collective lever) into dynamic rotational pitch changes on the spinning main rotor blades.",
        paragraphs: [
          "The assembly consists of two concentric rings — a stationary swashplate and a rotating swashplate — joined by a central bearing.",
        ],
        table: {
          caption: "Swashplate Assembly Components & Mechanical Roles",
          headers: ["Swashplate Component", "Mechanical Connection", "Role in Rotor Blade Pitch Change"],
          rows: [
            [
              "Stationary Swashplate",
              "Mounted on the rotor mast housing; connected directly to cabin control linkages (cyclic and collective rods).",
              "Remains non-rotating. Slides vertically along the mast or tilts in any direction to establish control angles.",
            ],
            [
              "Rotating Swashplate",
              "Mounted to the stationary swashplate via a bearing; driven by the main rotor mast to spin at main rotor RPM.",
              "Rotates synchronously with the blades. Transmits the vertical and tilting movements of the stationary plate to blade pitch horns via vertical pitch links.",
            ],
          ],
        },
        keyTerms: [
          {
            term: "Stationary Swashplate",
            definition: "Non-rotating lower ring connected to cabin cyclic and collective linkages; slides vertically or tilts to set control angles.",
          },
          {
            term: "Rotating Swashplate",
            definition: "Upper ring spinning at main rotor RPM via a central bearing, transferring swashplate motion to blade pitch horns through vertical pitch links.",
          },
        ],
        callout: {
          type: "flight-link",
          title: "Pre-Flight Walkaround Tip",
          body: "During your daily rotor head inspection, trace the stationary push-pull rods up to the lower ring, confirm the central bearing and drive scissors are secure, and follow the rotating pitch links to each blade pitch horn.",
        },
      },
      {
        id: "ATG_OV_1_2",
        partLabel: "1. Swashplate Operation & Flight Control Integration",
        sectionCode: "1.2",
        title: "Collective Pitch vs. Cyclic Pitch Control",
        summary:
          "Pilots manipulate the swashplate to adjust main rotor blade pitch using two primary flight controls — collective pitch for vertical thrust magnitude and cyclic pitch for rotor disc tilt and horizontal direction.",
        subItemsLayout: "grid-2",
        subItems: [
          {
            badge: "COLLECTIVE INPUT",
            title: "Simultaneous, Equal Blade Pitch Change",
            details: [
              {
                label: "Swashplate Movement",
                value: "Raising or lowering the collective lever moves the entire swashplate assembly vertically up or down the rotor mast as a unified unit.",
                tone: "cyan",
              },
              {
                label: "Pitch Action",
                value: "Changes the pitch angle of all main rotor blades simultaneously and equally, regardless of their position in the rotation cycle.",
              },
              {
                label: "Aerodynamic Effect",
                value: "Directly alters total main rotor thrust (increasing or decreasing overall lift and rotor drag).",
                tone: "emerald",
              },
            ],
          },
          {
            badge: "CYCLIC INPUT",
            title: "Variable Pitch Around the Rotor Path",
            details: [
              {
                label: "Swashplate Movement",
                value: "Moving the cyclic stick tilts the swashplate assembly toward the intended direction of flight (forward, aft, left, or right).",
                tone: "cyan",
              },
              {
                label: "Pitch Action",
                value: "Variably changes each blade's pitch angle as it travels through its rotational path (cyclically altering pitch).",
              },
              {
                label: "Aerodynamic Effect",
                value: "Tilts the main rotor disk to direct the total thrust vector horizontally without changing total thrust magnitude.",
                tone: "emerald",
              },
            ],
          },
        ],
      },
      {
        id: "ATG_OV_1_3",
        partLabel: "1. Swashplate Operation & Flight Control Integration",
        sectionCode: "1.3",
        title: "Engine Power & Control Co-ordination",
        summary:
          "In piston-powered helicopters, raising the collective increases blade pitch and drag, causing engine and rotor RPM to drop unless engine power is coordinated simultaneously via a correlator, governor, or manual twist-grip throttle.",
        paragraphs: [
          "Helicopters utilize a correlator (a mechanical linkage connecting the collective lever directly to the engine throttle to automatically add power when raised) and/or a governor (an electronic or mechanical sensing device that monitors RPM and adjusts the throttle automatically).",
          "When manual throttle corrections are required, the pilot operates the twist-grip throttle located on the collective lever:",
        ],
        keyPoints: [
          "Increase Power / RPM: Twist the grip counter-clockwise (away from the pilot).",
          "Decrease Power / RPM: Twist the grip clockwise (towards the pilot).",
        ],
        scenarioDrill: {
          title: "Interactive Cockpit Drill: RPM & Manifold Pressure Corrections",
          prompt: "Select any cockpit gauge condition below to practice the exact immediate pilot control input:",
          scenarios: [
            {
              id: "low-rpm-low-map",
              label: "Low RPM / Low MAP",
              conditionBadge: "UNDER-POWERED",
              actionTitle: "Increase Throttle",
              actionDetail:
                "Rotate the twist-grip counter-clockwise (away from pilot) to increase power, raising both Manifold Pressure and RPM.",
              directionHint: "Twist grip counter-clockwise (away)",
            },
            {
              id: "low-rpm-high-map",
              label: "Low RPM / High MAP",
              conditionBadge: "OVER-PITCHED",
              actionTitle: "Lower Collective Pitch",
              actionDetail:
                "Reduces blade pitch and drag, which lowers Manifold Pressure and allows engine/rotor RPM to recover upward.",
              directionHint: "Lower collective lever",
            },
            {
              id: "high-rpm-low-map",
              label: "High RPM / Low MAP",
              conditionBadge: "UNDER-LOADED",
              actionTitle: "Raise Collective Pitch",
              actionDetail:
                "Increases blade pitch and rotor load, raising Manifold Pressure while pulling high RPM down into normal operating limits.",
              directionHint: "Raise collective lever",
            },
            {
              id: "high-rpm-high-map",
              label: "High RPM / High MAP",
              conditionBadge: "OVER-POWERED",
              actionTitle: "Reduce Throttle",
              actionDetail:
                "Rotate the twist-grip clockwise (towards pilot) to directly decrease both Manifold Pressure and excess RPM.",
              directionHint: "Twist grip clockwise (towards you)",
            },
          ],
        },
        table: {
          caption: "RPM & Manifold Pressure Co-ordination Reference Table",
          headers: ["Engine Condition (RPM & Manifold Pressure)", "Required Pilot Input / Action"],
          rows: [
            [
              "Low RPM / Low Manifold Pressure",
              "Increase Throttle: Rotate twist-grip counter-clockwise (away from pilot) to increase power, raising both Manifold Pressure and RPM.",
            ],
            [
              "Low RPM / High Manifold Pressure",
              "Lower Collective Pitch: Reduces blade pitch and drag, which lowers Manifold Pressure and allows engine/rotor RPM to recover upward.",
            ],
            [
              "High RPM / Low Manifold Pressure",
              "Raise Collective Pitch: Increases blade pitch and rotor load, raising Manifold Pressure while pulling high RPM down into normal operating limits.",
            ],
            [
              "High RPM / High Manifold Pressure",
              "Reduce Throttle: Rotate twist-grip clockwise (towards pilot) to directly decrease both Manifold Pressure and excess RPM.",
            ],
          ],
        },
        keyTerms: [
          {
            term: "Correlator",
            definition: "Mechanical linkage connecting the collective lever directly to the engine throttle to automatically add power as collective is raised.",
          },
          {
            term: "Governor",
            definition: "Electronic or mechanical sensing device that continuously monitors RPM and adjusts throttle automatically to hold constant rotor RPM.",
          },
        ],
        quickCheck: {
          question: "In flight, you notice Low RPM accompanied by High Manifold Pressure. What is the correct immediate pilot input?",
          options: [
            "Twist the throttle clockwise (towards you) to reduce power",
            "Lower the collective pitch to reduce blade drag and let RPM recover",
            "Raise the collective pitch to pull RPM back into limits",
            "Pull aft cyclic without adjusting collective or throttle",
          ],
          correctIndex: 1,
          explanation:
            "Low RPM with High Manifold Pressure means the rotor is over-pitched/over-loaded. Lowering collective reduces blade pitch and drag, bringing MAP down and allowing RPM to recover upward.",
        },
      },
      {
        id: "ATG_OV_2_1",
        partLabel: "2. Fuel Injection Systems & Components",
        sectionCode: "2.1",
        title: "The 6 Core Components of Fuel Injection",
        summary:
          "Fuel injection systems atomize fuel under high pressure and deliver it directly to the engine cylinder intake ports or intake valves — providing even distribution and eliminating carburettor venturi icing.",
        subItemsLayout: "grid-2",
        subItems: [
          {
            badge: "01",
            title: "Engine-Driven Fuel Pump",
            description: "Delivers fuel under continuous pressure from the aircraft fuel tank to the metering unit.",
            details: [
              {
                label: "Operational Benefit",
                value: "Ensures a steady, pressurized fuel supply during all normal engine operating conditions.",
                tone: "emerald",
              },
            ],
          },
          {
            badge: "02",
            title: "Fuel-Air Control Unit (FCU)",
            description: "Meters the fuel flow based on throttle position and intake air pressure settings.",
            details: [
              {
                label: "Operational Benefit",
                value: "Accurately matches fuel delivery directly to engine airflow demand without relying on venturi suction.",
                tone: "emerald",
              },
            ],
          },
          {
            badge: "03",
            title: "Fuel Manifold / Distributor",
            description: "Divides the metered fuel flow evenly into separate delivery lines leading to each cylinder.",
            details: [
              {
                label: "Operational Benefit",
                value: "Guarantees that every cylinder receives an identical quantity of fuel for balanced power output.",
                tone: "emerald",
              },
            ],
          },
          {
            badge: "04",
            title: "Discharge Nozzles / Injectors",
            description: "Atomizes fuel into a fine mist right at the cylinder intake port or valve.",
            details: [
              {
                label: "Operational Benefit",
                value: "Promotes complete fuel-air mixing and combustion efficiency while eliminating carburettor throat-evaporative icing.",
                tone: "emerald",
              },
            ],
          },
          {
            badge: "05",
            title: "Auxiliary Fuel Pump",
            description: "An electrically powered backup pump providing pressurized fuel to the system.",
            details: [
              {
                label: "Operational Benefit",
                value: "Supplies vital pressure for engine priming/starting and serves as a safety backup if the engine-driven pump fails.",
                tone: "emerald",
              },
            ],
          },
          {
            badge: "06",
            title: "Fuel Pressure / Flow Indicators",
            description: "Cockpit gauges measuring system operating pressure and consumption rates.",
            details: [
              {
                label: "Operational Benefit",
                value: "Gives the pilot immediate visual feedback on fuel delivery performance and system health.",
                tone: "emerald",
              },
            ],
          },
        ],
      },
      {
        id: "ATG_OV_2_2",
        partLabel: "2. Fuel Injection Systems & Components",
        sectionCode: "2.2",
        title: "Fuel Injection vs. Carburettor Systems (Advantages & Limitations)",
        summary:
          "While fuel injection removes carburettor throat evaporative icing and improves mixture precision, pilots must manage hot-start vapour lock, fuel starvation restarts, and external air intake impact icing.",
        table: {
          caption: "Fuel Injection Advantages vs. Operating Challenges",
          variant: "comparison",
          headers: ["System Advantages", "System Disadvantages / Operating Challenges"],
          rows: [
            [
              "Reduced Evaporative Icing: Eliminates internal icing caused by fuel evaporation inside a carburettor throat.",
              "Hot Engine Starting Difficulties: Fuel lines can heat up when the engine is stopped, causing fuel to vaporize inside the lines.",
            ],
            [
              "Precise Mixture Control: Provides optimal air-to-fuel ratios across all cylinders.",
              "Vapour Lock Potential: Susceptible to fuel line vaporization during ground operations on hot days.",
            ],
            [
              "Better Fuel Distribution: Equal fuel delivery directly to each cylinder ensures smoother engine operation.",
              "Fuel Starvation Restart Challenges: Restarting an engine that has quit due to fuel starvation can be difficult due to line clearing requirements.",
            ],
            [
              "Faster Throttle Response: Immediate fuel delivery at the cylinder head eliminates acceleration lag.",
              "Impact Icing Vulnerability: Air intake remains susceptible to external impact icing. System Solution: Fuel injection intakes use an alternate air source that operates automatically, backed by a manual lever in the cockpit.",
            ],
            [
              "Easier Cold Weather Starts: Direct injection allows efficient cold fuel atomization.",
              "—",
            ],
          ],
        },
        callout: {
          type: "exam-tip",
          title: "SACAA Exam Distinction: Evaporative vs. Impact Icing",
          body: "Fuel injection eliminates carburettor throat evaporative icing, NOT all icing. The external air intake remains vulnerable to impact icing — protected by an automatic alternate air source backed by a manual cockpit lever.",
        },
        quickCheck: {
          question: "How is a fuel-injected helicopter engine protected against external impact icing blocking the air intake?",
          options: [
            "It is completely immune to impact icing because there is no carburettor venturi",
            "An alternate air source that operates automatically, backed by a manual lever in the cockpit",
            "Running the auxiliary fuel pump continuously to warm the intake air",
            "Applying carburettor heat at all times below 10°C",
          ],
          correctIndex: 1,
          explanation:
            "Fuel injection eliminates evaporative throat icing, but the air intake remains vulnerable to impact icing — solved by an automatic alternate air source backed up by a manual cockpit lever.",
        },
      },
      {
        id: "ATG_OV_3_1",
        partLabel: "3. Reciprocating Engine Principles & The 4-Stroke Cycle",
        sectionCode: "3.1",
        title: "The Four Piston Strokes & Valve Timing",
        summary:
          "Light piston helicopters use internal combustion engines operating on a 4-stroke cycle (Intake, Compression, Power, Exhaust), converting linear piston motion into rotational crankshaft force that drives the main rotor.",
        cycleSteps: [
          {
            stepNumber: 1,
            title: "Intake Stroke",
            pistonTravel: "Downward — TDC to BDC",
            intakeValve: "OPEN (10°–55° before TDC; closes 50°–75° past BDC)",
            exhaustValve: "CLOSED",
            timingHighlight: "Opens 10°–55° BTDC • Closes 50°–75° ABDC",
            event:
              "Downward piston travel reduces cylinder pressure, drawing the fresh fuel/air mixture into the cylinder. The intake valve remains open throughout the stroke and closes 50° to 75° past BDC on the compression stroke to maximize incoming air charge.",
          },
          {
            stepNumber: 2,
            title: "Compression Stroke",
            pistonTravel: "Upward — BDC to TDC",
            intakeValve: "CLOSED",
            exhaustValve: "CLOSED",
            timingHighlight: "Spark fires ~20°–25° before TDC",
            event:
              "Upward piston travel compresses the trapped fuel/air mixture into a small volume. An electric spark is discharged approximately 20° to 25° before TDC to ignite the mixture so complete combustion is achieved just as the piston passes top position.",
          },
          {
            stepNumber: 3,
            title: "Power Stroke",
            pistonTravel: "Downward — TDC to BDC",
            intakeValve: "CLOSED",
            exhaustValve: "Starts CLOSED; opens prior to BDC",
            timingHighlight: "Exhaust valve opens before BDC to relieve pressure & heat",
            event:
              "Expanding combustion pressure forces the piston down with high force. The connecting rod converts this motion into mechanical rotation at the crankshaft. Early opening of the exhaust valve releases excess heat to protect the cylinder and piston from overheating.",
          },
          {
            stepNumber: 4,
            title: "Exhaust Stroke",
            pistonTravel: "Upward — BDC to TDC",
            intakeValve: "Opens 10°–55° before TDC (Valve Overlap)",
            exhaustValve: "OPEN",
            timingHighlight: "Valve Overlap: both valves open simultaneously near TDC",
            event:
              "The upward-moving piston pushes burned exhaust gases out through the exhaust port. Opening the intake valve shortly before TDC creates a period of valve overlap where both intake and exhaust valves are open simultaneously.",
            extraNotes: [
              "Circulates cool incoming fuel/air mixture to cool the cylinder internally.",
              "Increases the total volume of fuel/air mixture charge introduced into the cylinder.",
              "Aids in scavenging remaining combustion by-products.",
            ],
          },
        ],
        keyTerms: [
          {
            term: "Valve Overlap",
            definition:
              "Period near the end of the exhaust stroke (10°–55° before TDC) where both intake and exhaust valves are open simultaneously to cool the cylinder, increase charge volume, and scavenge exhaust gases.",
          },
          {
            term: "Ignition Lead (20°–25° BTDC)",
            definition:
              "Firing the spark plug 20°–25° before Top Dead Centre on the compression stroke so peak combustion pressure develops just after the piston passes TDC.",
          },
        ],
      },
      {
        id: "ATG_OV_3_2",
        partLabel: "3. Reciprocating Engine Principles & The 4-Stroke Cycle",
        sectionCode: "3.2",
        title: "Ignition Systems & Dual Magneto Redundancy",
        summary:
          "Piston helicopter engines use self-contained high-tension magneto ignition systems (completely independent of the aircraft battery/electrical system), with dual magnetos feeding two spark plugs per cylinder.",
        paragraphs: [
          "A magneto is an engine-driven alternating current (AC) generator that uses permanent rotating magnets to generate high-voltage electrical sparks completely independent of the aircraft's primary battery or electrical system.",
          "To maximize flight safety, engines feature dual ignition systems — two completely separate magnetos supplying spark to two separate spark plugs per cylinder. Pilots evaluate system serviceability during pre-flight engine run-up and pre-shutdown checks:",
        ],
        subItemsLayout: "stack",
        subItems: [
          {
            badge: "CHECK 1 · REDUNDANCY",
            title: "Redundancy Checks (Single Magneto Operation)",
            details: [
              {
                label: "Procedure",
                value: "Switch the ignition switch from BOTH to LEFT or RIGHT.",
                tone: "cyan",
              },
              {
                label: "Purpose",
                value:
                  "Verifies that if one magneto fails in flight, the remaining single magneto can safely fire all cylinders. A small, acceptable drop in engine RPM and/or manifold pressure should occur. An excessive RPM drop or complete engine cut indicates fouled spark plugs, improperly timed firing, or shorted/broken wiring.",
              },
              {
                label: "Abnormal Condition ('No Drop')",
                value:
                  "Observing NO drop in RPM during a single magneto check is abnormal. It indicates that the unselected magneto is not properly earthed (grounded) and remains 'live'.",
                tone: "amber",
              },
            ],
          },
          {
            badge: "CHECK 2 · EFFICIENCY",
            title: "Efficiency Checks (LEFT vs. RIGHT Comparison)",
            details: [
              {
                label: "Procedure",
                value: "Compare the exact RPM drop between the LEFT magneto selection and the RIGHT magneto selection.",
                tone: "cyan",
              },
              {
                label: "Purpose",
                value:
                  "Verifies that both spark plugs within each cylinder are burning fuel with equal efficiency. A significant difference in RPM drop between magnetos indicates uneven combustion, carbon fouling on the weaker plug, or potential detonation risk.",
              },
            ],
          },
          {
            badge: "CHECK 3 · DEAD CUT",
            title: "Dead Cut Checks (Grounding Wire Verification)",
            details: [
              {
                label: "Procedure",
                value:
                  "Conducted at idle speed prior to engine shutdown by momentarily switching the ignition switch from BOTH to OFF and immediately back to BOTH.",
                tone: "cyan",
              },
              {
                label: "Purpose",
                value: "Confirms that the safety grounding (earthing) wires are intact.",
              },
              {
                label: "Action on Failure",
                value:
                  "If the engine fails to shut down in the OFF position (broken or disconnected ground wire leaving magnetos live), move the mixture lever to IDLE CUT-OFF to stop the engine, then have the aircraft inspected by a qualified Aircraft Maintenance Engineer (AME).",
                tone: "rose",
              },
            ],
          },
        ],
        callout: {
          type: "caution",
          title: "Safety Alert: Live Magneto Hazard",
          body: "Never leave an engine unattended or rotate blades near an engine that failed its dead-cut check or showed 'no drop' — an ungrounded magneto can fire a cylinder whenever the crankshaft turns, even with the key OFF.",
        },
        quickCheck: {
          question: "During a pre-shutdown Dead Cut check at idle, switching the ignition to OFF does not stop the engine. What must you do?",
          options: [
            "Turn the master battery switch OFF immediately to cut magneto power",
            "Move the mixture lever to idle cut-off to stop the engine, and have an AME inspect the aircraft",
            "Raise the collective slightly to stall the engine, then continue flying once restarted",
            "Ignore it as normal on dual-magneto piston helicopters",
          ],
          correctIndex: 1,
          explanation:
            "Magnetos are independent of the aircraft battery/master switch. If the grounding wire is broken (failed dead-cut check), shut the engine down with the mixture lever to idle cut-off and have a qualified AME inspect it before further flight.",
        },
      },
    ],
  },
  HP_H: HP_OVERVIEW,
  MET_H: MET_OVERVIEW,
  FPP_H: FPP_OVERVIEW,
  NAV_H: NAV_OVERVIEW,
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

const OVERVIEW_OVERRIDES_STORAGE_KEY = "rotorcraft_subject_overviews_overrides_v1";

let cachedOverviewOverrides: Partial<Record<MandatorySubjectCode, SubjectOverviewContent>> | null = null;

function readLocalOverrides(): Partial<Record<MandatorySubjectCode, SubjectOverviewContent>> {
  if (typeof window === "undefined") return {};
  if (cachedOverviewOverrides) return cachedOverviewOverrides;
  try {
    const raw = localStorage.getItem(OVERVIEW_OVERRIDES_STORAGE_KEY);
    if (!raw) {
      cachedOverviewOverrides = {};
      return cachedOverviewOverrides;
    }
    const parsed = JSON.parse(raw);
    cachedOverviewOverrides = parsed && typeof parsed === "object" ? parsed : {};
    return cachedOverviewOverrides!;
  } catch {
    cachedOverviewOverrides = {};
    return cachedOverviewOverrides;
  }
}

function writeLocalOverrides(overrides: Partial<Record<MandatorySubjectCode, SubjectOverviewContent>>): void {
  cachedOverviewOverrides = overrides;
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(OVERVIEW_OVERRIDES_STORAGE_KEY, JSON.stringify(overrides));
    window.dispatchEvent(new Event("rotorcraft_overviews_updated"));
  } catch {
    // ignore storage errors
  }
}

export const SubjectOverviewStore = {
  getOverrides(): Partial<Record<MandatorySubjectCode, SubjectOverviewContent>> {
    return readLocalOverrides();
  },

  hasOverride(code: SubjectCode): boolean {
    const normalized = String(code || "").toUpperCase() as MandatorySubjectCode;
    return Boolean(readLocalOverrides()[normalized]);
  },

  getDefaultOverview(code: SubjectCode): SubjectOverviewContent | null {
    const normalized = String(code || "").toUpperCase() as MandatorySubjectCode;
    return SUBJECT_OVERVIEWS[normalized] || null;
  },

  async fetchOverridesFromServer(): Promise<Partial<Record<MandatorySubjectCode, SubjectOverviewContent>>> {
    if (typeof window === "undefined") return {};
    try {
      const res = await fetch("/api/subject-overviews", { cache: "no-store" });
      if (!res.ok) return readLocalOverrides();
      const data = await res.json();
      const overrides =
        data && data.overrides && typeof data.overrides === "object"
          ? (data.overrides as Partial<Record<MandatorySubjectCode, SubjectOverviewContent>>)
          : {};
      writeLocalOverrides(overrides);
      return overrides;
    } catch {
      return readLocalOverrides();
    }
  },

  async saveOverview(
    code: MandatorySubjectCode,
    overview: SubjectOverviewContent
  ): Promise<{ success: boolean; error?: string }> {
    const normalized = String(code || "").toUpperCase() as MandatorySubjectCode;
    const payload: SubjectOverviewContent = { ...overview, code: normalized };
    const next = { ...readLocalOverrides(), [normalized]: payload };
    writeLocalOverrides(next);

    if (typeof window === "undefined") return { success: true };
    try {
      const res = await fetch("/api/subject-overviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ code: normalized, overview: payload }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        return { success: false, error: err.error || "Failed to save overview to server." };
      }
      return { success: true };
    } catch {
      return { success: false, error: "Network error while saving overview." };
    }
  },

  async resetOverview(code: MandatorySubjectCode): Promise<{ success: boolean; error?: string }> {
    const normalized = String(code || "").toUpperCase() as MandatorySubjectCode;
    const next = { ...readLocalOverrides() };
    delete next[normalized];
    writeLocalOverrides(next);

    if (typeof window === "undefined") return { success: true };
    try {
      const res = await fetch(`/api/subject-overviews?code=${encodeURIComponent(normalized)}`, {
        method: "DELETE",
        cache: "no-store",
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        return { success: false, error: err.error || "Failed to reset overview on server." };
      }
      return { success: true };
    } catch {
      return { success: false, error: "Network error while resetting overview." };
    }
  },
};

export function getSubjectOverviewMeta(code: SubjectCode): SubjectOverviewContent | null {
  const normalized = String(code || "").toUpperCase() as MandatorySubjectCode;
  const overrides = readLocalOverrides();
  if (overrides[normalized]) {
    return overrides[normalized]!;
  }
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

  /**
   * Computes overall Study Guide / Study Overview completion percentage across all active
   * (non-coming-soon) assigned subjects for the navigation panel indicator.
   */
  getOverallCompletionStats(
    userId: string | undefined,
    assignedSubjects?: SubjectCode[]
  ): { reviewedUnits: number; totalUnits: number; percentage: number; isComplete: boolean } {
    const assignedSet =
      assignedSubjects && assignedSubjects.length > 0 ? new Set(assignedSubjects) : null;

    const activeSubjects = getRecommendedSubjects(SUBJECTS).filter(
      (s) => !s.isComingSoon && (!assignedSet || assignedSet.has(s.code))
    );

    let totalUnits = 0;
    let reviewedUnits = 0;

    for (const s of activeSubjects) {
      const meta = getSubjectOverviewMeta(s.code);
      const validIds =
        meta?.customSections && meta.customSections.length > 0
          ? meta.customSections.map((sec) => sec.id)
          : s.subTopics.map((sub) => sub.id);

      totalUnits += validIds.length;
      if (validIds.length > 0) {
        const validSet = new Set(validIds);
        const reviewed = this.getReviewedIds(userId, s.code).filter((id) => validSet.has(id));
        reviewedUnits += reviewed.length;
      }
    }

    const percentage = totalUnits > 0 ? Math.min(100, Math.round((reviewedUnits / totalUnits) * 100)) : 0;
    return {
      reviewedUnits,
      totalUnits,
      percentage,
      isComplete: totalUnits > 0 && reviewedUnits >= totalUnits,
    };
  },
};
