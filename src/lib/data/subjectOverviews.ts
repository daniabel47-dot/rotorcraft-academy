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
        quickCheck: {
          question:
            "Which swashplate component connects the spinning upper swashplate ring directly to the pitch horn of each main rotor blade?",
          options: [
            "The stationary anti-rotation scissor.",
            "The rotating pitch links (pitch control rods).",
            "The tail rotor drive shaft.",
            "The freewheel sprag clutch.",
          ],
          correctIndex: 1,
          explanation:
            "Rotating pitch links connect the rotating swashplate ring directly to each main rotor blade's pitch horn, translating swashplate height and tilt into blade pitch-angle changes.",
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
        quickCheck: {
          question:
            "How does raising the collective pitch lever move the swashplate assembly compared to moving the cyclic stick?",
          options: [
            "Collective tilts the swashplate; cyclic moves it vertically up and down.",
            "Collective raises the entire swashplate vertically (changing all blades equally and simultaneously); cyclic tilts the swashplate (varying pitch unequally around 360°).",
            "Collective only adjusts the tail rotor blades; cyclic adjusts the main rotor.",
            "Both controls rotate the stationary swashplate at main rotor RPM.",
          ],
          correctIndex: 1,
          explanation:
            "Collective inputs slide the swashplate vertically along the mast so every blade changes pitch equally and simultaneously; cyclic inputs tilt the swashplate so each blade changes pitch cyclically throughout its 360° rotation.",
        },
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
        quickCheck: {
          question:
            "In a continuous-flow helicopter fuel injection system, which component splits metered fuel equally and routes it to each individual cylinder's intake port?",
          options: [
            "The auxiliary electric boost pump.",
            "The fuel manifold valve (flow distributor).",
            "The magneto impulse coupling.",
            "The carburettor venturi throat.",
          ],
          correctIndex: 1,
          explanation:
            "After the Fuel Control Unit meters the correct fuel flow for current airflow, the fuel manifold valve (flow distributor) divides that fuel evenly among the discharge nozzles at each cylinder.",
        },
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
        quickCheck: {
          question:
            "In a 4-stroke helicopter piston engine, how many complete revolutions of the crankshaft are required to complete all four strokes (Intake, Compression, Power, Exhaust)?",
          options: [
            "1 full revolution (360°).",
            "2 full revolutions (720°).",
            "4 full revolutions (1,440°).",
            "Half a revolution (180°).",
          ],
          correctIndex: 1,
          explanation:
            "Each stroke equals 180° of crankshaft travel. Four strokes × 180° = 720° = 2 complete revolutions of the crankshaft (and 1 revolution of the camshaft, which turns at half crankshaft speed).",
        },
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
      {
        id: "ATG_OV_4_1",
        partLabel: "4. Airframe Structures, Undercarriage & Engine Cooling",
        sectionCode: "4.1",
        title: "Helicopter Airframe Structures, Structural Stresses & Undercarriage",
        summary:
          "Helicopter airframes must resist five distinct structural stresses while remaining lightweight, and their skid or wheeled undercarriage absorbs landing energy and prevents ground resonance.",
        table: {
          caption: "Airframe Construction Types & Five Structural Stresses",
          headers: ["Category", "Type / Stress", "Helicopter Application & Key Exam Fact"],
          rows: [
            [
              "Structural Stress",
              "Tension · Compression · Torsion · Bending · Shear",
              "Main rotor blades experience huge centrifugal tension; tail boom resists tail rotor torsion & bending; rivets/bolts resist shear",
            ],
            [
              "Fuselage Type",
              "Tubular Truss (Welded Steel/Alloy)",
              "Open framework carrying all loads (e.g., R22/R44 centre frame); skin is non-structural fairing",
            ],
            [
              "Fuselage Type",
              "Monocoque vs. Semi-Monocoque",
              "Monocoque: stressed skin carries all loads; Semi-Monocoque: skin reinforced by stringers, formers & bulkheads (most modern helicopter tail booms)",
            ],
            [
              "Undercarriage",
              "Skids vs. Wheeled (Oleo-Pneumatic)",
              "Skids: simple, light, sacrificial cross-tubes yield on hard landing; Wheeled: oleo struts absorb energy and permit ground taxiing on larger helicopters",
            ],
          ],
        },
        quickCheck: {
          question:
            "Which type of fuselage or tail-boom construction uses a stressed outer skin reinforced internally by longitudinal stringers, formers, and bulkheads?",
          options: [
            "Pure welded tubular truss construction.",
            "Semi-monocoque construction.",
            "Unstressed fabric-covered framework.",
            "Pure monocoque with zero internal stiffening.",
          ],
          correctIndex: 1,
          explanation:
            "Semi-monocoque construction shares structural loads between the outer stressed skin and internal stiffening members (stringers, formers, and bulkheads), offering high strength-to-weight ratio and damage tolerance.",
        },
      },
      {
        id: "ATG_OV_4_2",
        partLabel: "4. Airframe Structures, Undercarriage & Engine Cooling",
        sectionCode: "4.2",
        title: "Carburettor Icing, Engine Cooling, Detonation & Pre-Ignition",
        summary:
          "Carburetted piston helicopters are highly susceptible to carburettor icing even on warm humid days, and because helicopters hover with zero forward airflow, they rely on engine-driven cooling fans.",
        subItemsLayout: "grid-2",
        subItems: [
          {
            badge: "INDUCTION HAZARD",
            title: "Carburettor Icing (Venturi & Fuel Vaporisation)",
            description:
              "Pressure drop in the venturi plus latent heat of fuel vaporisation can cool the carburettor throat by 20°C–30°C — forming ice even at +25°C OAT in humid air.",
            details: [
              { label: "Helicopter Cue", value: "Uncommanded drop in Manifold Pressure (MAP) and/or RPM with rough running", tone: "rose" },
              { label: "Action", value: "Apply Carburettor Heat (hot air reduces air density → brief initial MAP drop, then recovery as ice melts)", tone: "emerald" },
              { label: "Governor Note", value: "RPM governor may mask early RPM drop by opening throttle — watch MAP and CAT gauge closely!", tone: "amber" },
            ],
          },
          {
            badge: "THERMAL & COMBUSTION",
            title: "Forced-Air Cooling, Detonation & Pre-Ignition",
            description:
              "Piston helicopters use a crankshaft-driven squirrel-cage fan and shrouds to force air over cylinder fins during hover.",
            details: [
              { label: "Detonation", value: "Explosive, uncontrolled combustion of end-gas AFTER spark (caused by too-low octane, overly lean mixture, high CHT/MAP)", tone: "rose" },
              { label: "Pre-Ignition", value: "Fuel-air charge ignites BEFORE normal spark due to a glowing hot spot (carbon deposit / overheated plug)", tone: "amber" },
              { label: "Prevention", value: "Use correct fuel grade (100LL), keep CHT/oil temp within limits, and enrich mixture under high power", tone: "emerald" },
            ],
          },
        ],
        quickCheck: {
          question:
            "In a carburetted piston helicopter equipped with an RPM governor, what is often the earliest cockpit indication of carburettor icing in cruise?",
          options: [
            "A sudden rise in Cylinder Head Temperature (CHT).",
            "A gradual, uncommanded drop in Manifold Pressure (MAP) as the governor opens the throttle to hold RPM.",
            "An immediate overspeed of the main rotor above 110%.",
            "A drop in alternator voltage to zero.",
          ],
          correctIndex: 1,
          explanation:
            "As ice restricts airflow in the carburettor throat, manifold pressure drops. Because the governor automatically opens the throttle to maintain constant RPM, a falling MAP (or CAT needle entering the yellow arc) is often the earliest warning.",
        },
      },
      {
        id: "ATG_OV_5_1",
        partLabel: "5. Fluid-Based Systems: Fuel, Oil & Hydraulic Flight Controls",
        sectionCode: "5.1",
        title: "Aviation Fuels, Lubrication Systems & Hydraulic Flight Control Servos",
        summary:
          "Clean fuel, pressurized lubrication oil, and hydraulic flight-control servos are lifeblood systems that keep helicopter engines cool and flight control forces manageable.",
        table: {
          caption: "Helicopter Fluid Systems — Core Facts for SACAA ATG(H)",
          headers: ["System", "Key Components / Grades", "Critical Operational & Exam Facts"],
          rows: [
            [
              "Fuel Systems",
              "AVGAS 100LL (Blue, SG ~0.72) · Jet A-1 (Clear/Straw, SG ~0.80)",
              "Gravity-fed or pump-fed; tank vents prevent vacuum lock; drain sumps daily to check for water (sinks to bottom) and correct fuel colour",
            ],
            [
              "Oil / Lubrication",
              "Wet Sump (oil in engine sump) vs. Dry Sump (separate oil tank)",
              "4 functions: Lubricate, Cool, Clean (carry debris to filter), and Seal piston rings; monitor Oil Pressure (first check after start) & Oil Temp",
            ],
            [
              "Hydraulic Flight Controls",
              "Engine/Gearbox-driven pump, reservoir, pressure relief valve, accumulators, servo actuators",
              "Reduces heavy cyclic/collective feedback forces; if hydraulics fail, pilot retains manual mechanical control with heavier stick forces — reduce airspeed & land smoothly",
            ],
          ],
        },
        quickCheck: {
          question:
            "What colour is AVGAS 100LL, and where does water contamination settle when draining a helicopter fuel tank sump?",
          options: [
            "Green; water floats on top of AVGAS.",
            "Blue; water is denser than fuel and settles at the lowest point (bottom) of the tank.",
            "Clear/straw; water dissolves completely into AVGAS.",
            "Red; water evaporates before reaching the sump.",
          ],
          correctIndex: 1,
          explanation:
            "AVGAS 100LL is dyed blue (Jet A-1 is clear/straw-coloured). Because water (SG 1.00) is heavier than aviation fuel (SG ~0.72–0.80), it sinks to the lowest sump drain.",
        },
      },
      {
        id: "ATG_OV_6_1",
        partLabel: "6. Main Rotor Heads, Transmissions, Freewheel Clutch & Anti-Torque",
        sectionCode: "6.1",
        title: "Rotor Head Classifications, Gearboxes, Freewheel Unit & Anti-Torque Systems",
        summary:
          "Helicopter rotor heads are classified by how they accommodate flapping, feathering, and lead/lag motion, while the drivetrain steps down high engine RPM to low rotor RPM and automatically decouples the engine during autorotation.",
        table: {
          caption: "Main Rotor Head Systems — Hinges, Examples & Flight Characteristics",
          headers: ["Rotor Head Type", "Hinges Present", "Characteristics & Operational Notes"],
          rows: [
            [
              "Fully Articulated (3+ blades)",
              "Flapping, Drag (Lead-Lag), and Feathering hinges on each blade",
              "High control authority & smooth ride; requires drag dampers; susceptible to Ground Resonance if dampers/oleos fail",
            ],
            [
              "Semi-Rigid / Teetering (2 blades)",
              "Single central teetering (flapping) hinge + individual feathering bearings (no drag hinges)",
              "Simple & light (e.g., R22, R44, Bell 206); relies on underslung hub to reduce Coriolis; susceptible to Low-G Mast Bumping",
            ],
            [
              "Rigid / Hingeless (e.g., Bo 105, EC135)",
              "Feathering bearings only — flexible composite root flexes for flapping & lead-lag",
              "Crisp, immediate cyclic response even at low G; higher bending moments transmitted to mast",
            ],
          ],
        },
        subItemsLayout: "grid-2",
        subItems: [
          {
            badge: "DRIVETRAIN SAFETY",
            title: "Main Gearbox, Chip Detectors & Freewheel Clutch",
            details: [
              { label: "Main Rotor Gearbox (MRGB)", value: "Reduces high engine RPM (~2,600–6,000+) to ~300–530 rotor RPM; drives tail rotor shaft & oil pump", tone: "cyan" },
              { label: "Freewheel Unit (Sprag/Roller)", value: "Automatically disconnects engine from rotor if engine RPM drops below rotor RPM — essential for autorotation!", tone: "emerald" },
              { label: "Magnetic Chip Detector", value: "Attracts ferrous metal shavings in gearbox oil, illuminating cockpit CHIP warning light → land as soon as practicable", tone: "rose" },
            ],
          },
          {
            badge: "ANTI-TORQUE",
            title: "Tail Rotor, Fenestron & NOTAR",
            details: [
              { label: "Conventional Tail Rotor", value: "Variable-pitch vertical rotor on tail boom; pedals change tail rotor blade pitch collectively", tone: "cyan" },
              { label: "Fenestron (Fan-in-Fin)", value: "Shrouded multi-blade fan inside vertical fin; safer for ground crew and protected from strikes", tone: "emerald" },
              { label: "NOTAR", value: "Uses Coandă-effect airflow along tail boom + direct jet thruster — eliminates exposed tail rotor entirely", tone: "amber" },
            ],
          },
        ],
        quickCheck: {
          question:
            "What is the primary mechanical function of the freewheel unit (sprag or roller clutch) in a helicopter drivetrain?",
          options: [
            "To lock the main rotor blades in place while parked in high winds.",
            "To automatically disengage the engine from the main rotor transmission if engine RPM drops below rotor RPM, allowing unrestricted autorotation.",
            "To increase engine RPM automatically when collective pitch is raised.",
            "To transmit cyclic stick inputs to the rotating swashplate.",
          ],
          correctIndex: 1,
          explanation:
            "The freewheel unit drives the rotor whenever the engine turns faster than the transmission, but automatically overruns (disengages) if the engine slows or fails — preventing a seized engine from braking the rotor during autorotation.",
        },
      },
      {
        id: "ATG_OV_7_1",
        partLabel: "7. Flight Instruments, Gyroscopes & Engine/Rotor Monitoring",
        sectionCode: "7.1",
        title: "Pitot-Static Instruments, Gyroscopes, Magnetic Compass & Dual Tachometer",
        summary:
          "Understanding how pitot-static blockages, gyroscopic rigidity/precession, compass errors, and the helicopter dual rotor/engine tachometer work is vital for both daily flying and SACAA ATG exams.",
        table: {
          caption: "Pitot-Static System — Inputs & Blockage Failure Behaviour",
          headers: ["Instrument", "Pressure Source(s)", "Effect of Pitot Blockage (Drain Clear vs. Blocked)", "Effect of Static Port Blockage"],
          rows: [
            [
              "Airspeed Indicator (ASI)",
              "Pitot (Total) − Static = Dynamic Pressure",
              "Drain clear: drops to 0. Drain blocked too: acts like an altimeter (reads HIGH in climb, LOW in descent)",
              "Reads LOW in a climb, HIGH in a descent",
            ],
            [
              "Altimeter",
              "Static Pressure ONLY",
              "Unaffected by pitot blockage",
              "Freezes at the altitude where the blockage occurred",
            ],
            [
              "Vertical Speed Indicator (VSI)",
              "Static Pressure + Calibrated Leak",
              "Unaffected by pitot blockage",
              "Reads ZERO continuously",
            ],
          ],
        },
        subItemsLayout: "grid-2",
        subItems: [
          {
            badge: "GYROSCOPES",
            title: "Rigidity in Space & Precession",
            details: [
              { label: "Attitude Indicator (AI)", value: "Earth gyro (vertical spin axis) — displays pitch & bank via rigidity in space", tone: "cyan" },
              { label: "Heading Indicator (DI/HI)", value: "Tied gyro (horizontal axis) — free of compass dip/turning errors, but suffers apparent drift (re-align with magnetic compass every ~15 min)", tone: "amber" },
              { label: "Turn Coordinator", value: "Rate gyro using precession — indicates rate of roll & rate of turn (Rate 1 = 3°/sec = 2 min for 360°)", tone: "emerald" },
            ],
          },
          {
            badge: "HELICOPTER ESSENTIAL",
            title: "Dual Rotor / Engine Tachometer",
            details: [
              { label: "Normal Powered Flight", value: "Engine (E) and Rotor (R) needles are SUPERIMPOSED ('married') within the green arc (e.g., 97–104%)", tone: "emerald" },
              { label: "Engine Failure / Autorotation", value: "Needles SPLIT — Engine needle drops while Rotor needle stays in green arc (freewheel disengaged)", tone: "rose" },
              { label: "Low Rotor RPM Horn", value: "Sounds if rotor RPM drops below minimum safe limit (~97% in R22/R44) → immediately lower collective & roll on throttle!", tone: "amber" },
            ],
          },
        ],
        quickCheck: {
          question:
            "If the static port becomes completely blocked during level cruise and the helicopter subsequently climbs, how do the Altimeter, VSI, and ASI behave?",
          options: [
            "Altimeter climbs normally, VSI shows climb, and ASI reads zero.",
            "Altimeter freezes at the blockage altitude, VSI reads zero, and ASI reads LOWER than actual airspeed.",
            "Altimeter drops to zero, VSI pegs full up, and ASI reads higher than actual.",
            "All three instruments continue reading accurately because the pitot tube is clear.",
          ],
          correctIndex: 1,
          explanation:
            "With a blocked static port, trapped static pressure freezes the altimeter and keeps VSI at zero. As the helicopter climbs, pitot pressure falls with lower ambient air density while trapped static stays high — causing the ASI to under-read.",
        },
      },
      {
        id: "ATG_OV_8_1",
        partLabel: "8. Electrical Systems, Emergencies & Airworthiness",
        sectionCode: "8.1",
        title: "Helicopter Electrical System, Fire Protection & Airworthiness Limitations",
        summary:
          "Modern helicopters rely on a 12V/14V or 24V/28V DC electrical bus powered by an alternator and battery, onboard Halon fire suppression, and strict SACAA maintenance schedules.",
        table: {
          caption: "Electrical, Emergency & Airworthiness Core Exam Reference",
          headers: ["Domain", "Key Concept / Component", "SACAA Exam & Operational Rule"],
          rows: [
            [
              "Electrical System",
              "Battery (12V/24V) & Alternator (14V/28V)",
              "Alternator produces AC internally and converts to DC via rectifier diodes; output voltage is ~2V higher than battery nominal voltage to keep battery charged",
            ],
            [
              "Circuit Protection",
              "Busbars, Circuit Breakers (CBs) & Fuses",
              "Protect wiring from overload/short-circuit fire. Never repeatedly reset a popped CB in flight (allow cool-down, reset once ONLY if essential for flight safety)",
            ],
            [
              "Ammeter / Loadmeter",
              "Centre-zero Ammeter vs. Loadmeter",
              "Centre-zero shows net charge (+) or discharge (−) of battery; Loadmeter shows total alternator current output in amps",
            ],
            [
              "Fire Protection",
              "Halon (BCF) Portable Extinguisher",
              "Preferred for cabin/electrical fires (leaves no conductive residue, interrupts combustion chain); ventilate cabin after use due to toxic fumes",
            ],
            [
              "Airworthiness",
              "MPI, Release to Service & Component Lives",
              "Mandatory Periodic Inspection (MPI) every 100 flight hours or 12 months (whichever comes first); helicopters have strict life-limited components (blades, spindles, gearboxes) tracked in logbooks",
            ],
          ],
        },
        quickCheck: {
          question:
            "Why does a 24-volt helicopter electrical system's alternator regulate its output voltage to approximately 28 volts?",
          options: [
            "To compensate for high altitude air density.",
            "To maintain a voltage higher than the 24V battery's nominal voltage so charging current flows into the battery while powering avionics.",
            "To power the engine magnetos during start-up.",
            "Because circuit breakers only trip above 28 volts.",
          ],
          correctIndex: 1,
          explanation:
            "Current only flows into a battery to recharge it when the alternator's regulated bus voltage (~14V for a 12V system, ~28V for a 24V system) exceeds the battery's nominal voltage.",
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
      if (userId && userId !== "guest") {
        const code = String(subjectCode).toUpperCase();
        fetch("/api/telemetry", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          keepalive: true,
          body: JSON.stringify({
            userId,
            overviewCompletedSections: { [code]: next },
          }),
        }).catch(() => {});
      }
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
      if (userId && userId !== "guest") {
        const code = String(subjectCode).toUpperCase();
        fetch("/api/telemetry", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          keepalive: true,
          body: JSON.stringify({
            userId,
            overviewCompletedSections: { [code]: itemIds },
          }),
        }).catch(() => {});
      }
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
      window.dispatchEvent(new Event("rotorcraft_study_notes_updated"));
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
