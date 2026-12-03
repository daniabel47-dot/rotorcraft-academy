import type { SubjectOverviewContent } from "@/lib/data/subjectOverviews";

export const POF_OVERVIEW: SubjectOverviewContent = {
  sequenceNumber: 1,
  code: "POF_H",
  displayTitle: "Helicopter Principles of Flight",
  overviewTitle:
    "Groundwork of Helicopter Aerodynamics: A Student Pilot's Guide to Rotary-Wing Flight Dynamics",
  phaseNumber: 1,
  phaseLabel: "Phase 1 · Pre-Solo Foundations",
  flightExerciseAlignment:
    "Aligns with Ex. 4–12: Effects of Controls, Hovering, Transitions & Autorotations",
  whyThisOrder:
    "Start here first. Understanding how the rotor disc generates lift, reacts to cyclic/collective/pedal inputs, manages induced flow and induced drag, and behaves across the power-required curve accelerates every early dual lesson.",
  contentStatus: "READY",
  leadSummary:
    "A student pilot's foundational guide to rotary-wing flight dynamics — covering blade airflow, induced flow and effective AOA, lift and induced drag, swashplate cyclic disc tilt, articulated rotor blade motions (feathering, flapping, dragging), and the helicopter Power Required vs. Power Available curve.",
  flightExerciseLinks: [
    {
      exercise: "Ex. 4–7 · Effects of Controls & Hovering",
      connection:
        "Directly explains rotational relative wind, hover downwash (induced flow), maximum hover induced drag, and swashplate cyclic disc tilt.",
    },
    {
      exercise: "Ex. 8–10 · Transitions, Climbs & Descents",
      connection:
        "Connects forward acceleration (15–20 kt ETL relief), dropping induced power, rising parasite power, and flying V_Y (60–70 kt) for maximum excess power margin.",
    },
    {
      exercise: "Ex. 11–15 · Rotor Head Articulation & Maneuvering",
      connection:
        "Links cyclic feathering, flapping hinges, and lead-lag dragging (Coriolis / conservation of angular momentum) to smooth, safe rotor handling.",
    },
  ],
  customSections: [
    {
      id: "POF_OV_1_1",
      partLabel: "1. Aerodynamic Forces & Blade Airflow Dynamics",
      sectionCode: "1.1",
      title: "Relative Wind, Angle of Attack (AOA), and Induced Flow",
      summary:
        "Unlike fixed-wing aircraft where relative wind comes primarily from forward airframe speed, a helicopter rotor blade operates in a combined airflow created by blade rotation, mechanical pitch, and induced downwash.",
      paragraphs: [
        "Mastering rotary-wing flight dynamics requires understanding how air moves across an individual rotor blade. When a pilot increases collective blade pitch, the rotor disc draws down a stronger downward column of air (induced flow). Because the blades are moving horizontally while air is simultaneously pulled downward, the resultant relative wind inclines downward and rearward.",
        "This downward deflection alters the direction at which incoming air meets the blade chord line, effectively reducing the blade's operational Angle of Attack (AOA) for a given mechanical pitch setting.",
      ],
      keyTerms: [
        {
          term: "Rotational Relative Wind",
          definition:
            "The horizontal airflow produced strictly by the rotation of the rotor blades as they turn around the rotor shaft.",
        },
        {
          term: "Induced Flow (Downwash)",
          definition:
            "A downward column of air drawn through the rotor disc as blade pitch is increased, transforming relatively still air into a descending airstream.",
        },
        {
          term: "Resultant Relative Wind",
          definition:
            "The actual effective airflow acting on the blade airfoil, produced by combining the horizontal vector of rotational relative wind with the downward vector of induced flow.",
        },
        {
          term: "Angle of Attack (AOA)",
          definition:
            "The acute angle measured between the chord line of the rotor blade airfoil and the direction of the resultant relative wind.",
        },
      ],
      table: {
        caption: "Rotor Blade Airflow Components & Effect on Effective AOA",
        headers: ["Airflow Component", "Physical Definition", "Direct Effect on Rotor Blade AOA"],
        rows: [
          [
            "Rotational Relative Wind",
            "Horizontal airflow generated strictly by the rotation of the rotor blades.",
            "Establishes the baseline horizontal vector from which AOA is measured.",
          ],
          [
            "Induced Flow (Downwash)",
            "Downward column of air drawn through the rotor disc due to blade pitch and lift generation.",
            "Tilts the airflow vector downward and rearward, decreasing the effective operational AOA.",
          ],
          [
            "Resultant Relative Wind",
            "The combined vector of rotational relative wind and induced flow.",
            "Forms the actual directional vector against which the blade's AOA is measured.",
          ],
        ],
      },
      callout: {
        type: "flight-link",
        title: "Operational Flight Example — Raising into a Zero-Wind Hover",
        body: "Consider a pilot pulling up on the collective to raise the helicopter into a stationary zero-wind hover. Increasing blade pitch angle draws a heavy column of air downward through the rotor disc (induced flow). This strong downwash tilts the resultant relative wind downward and rearward, which reduces the blade's effective AOA. To maintain the target lift required to hover, the pilot must select a higher mechanical pitch setting than would otherwise be necessary without downwash.",
      },
      quickCheck: {
        question:
          "How does increasing induced flow (downwash) affect the resultant relative wind and a rotor blade's effective Angle of Attack (AOA)?",
        options: [
          "It tilts the resultant relative wind upward and increases effective AOA.",
          "It tilts the resultant relative wind downward and rearward, reducing effective AOA.",
          "It only changes rotational relative wind without affecting AOA.",
          "It eliminates the need for additional collective pitch in a hover.",
        ],
        correctIndex: 1,
        explanation:
          "Stronger downwash pulls the resultant relative wind downward and rearward, which narrows the acute angle between the chord line and resultant relative wind — reducing effective AOA.",
      },
    },
    {
      id: "POF_OV_1_2",
      partLabel: "1. Aerodynamic Forces & Blade Airflow Dynamics",
      sectionCode: "1.2",
      title: "Lift Generation, Induced Drag, and Total Aerodynamic Force",
      summary:
        "Airflow across the rotor blade generates a Total Aerodynamic Force (TAF) resolved into Lift and Drag relative to the resultant relative wind — and downward airflow tilt directly creates induced drag.",
      paragraphs: [
        "As air flows across the rotor blade airfoil, local pressure differentials generate a Total Aerodynamic Force (TAF). This force is resolved into two perpendicular components relative to the resultant relative wind: Lift (perpendicular to the resultant relative wind) and Drag (parallel to the resultant relative wind).",
        "As the blade generates lift, high-pressure air beneath the blade joins low-pressure air above the blade at the trailing edge and rotor blade tips, producing spiral tip vortices. These vortices increase the downward deflection of air (induced flow) around the blade.",
        "Because aerodynamic lift acts strictly perpendicular to the resultant relative wind, tilting the resultant wind downward and rearward causes the lift vector to tilt rearward by the exact same angle. The rearward-acting component of this tilted lift vector is defined as induced drag.",
      ],
      subItemsLayout: "grid-2",
      subItems: [
        {
          badge: "TAF COMPONENT 1",
          title: "Lift",
          description:
            "The aerodynamic force component acting strictly perpendicular to the resultant relative wind.",
        },
        {
          badge: "TAF COMPONENT 2",
          title: "Drag & Induced Drag",
          description:
            "Drag acts parallel to the resultant relative wind; when downwash tilts lift rearward, the rearward component of that tilted lift vector is induced drag.",
        },
      ],
      interactiveCalculator: "POF_AIRFLOW_AOA",
      callout: {
        type: "exam-tip",
        title: "Key Takeaway for Student Pilots — Hover vs. Forward Flight",
        body: "In a stationary zero-wind hover out of ground effect, tip vortices and induced flow reach their maximum magnitude. This severe downwash tilts the resultant relative wind sharply rearward, producing maximum induced drag. Consequently, hovering requires high collective pitch settings and substantial engine power. Accelerating into forward flight introduces clean air across the disc, reducing downwash velocity, tilting the lift vector back toward the vertical, and restoring power margin.",
      },
      quickCheck: {
        question:
          "Why does induced drag reach its maximum in a stationary zero-wind hover out of ground effect?",
        options: [
          "Because parasite drag from the fuselage is highest at 0 kt.",
          "Because tip vortices and induced flow are at their maximum, tilting the resultant relative wind and lift vector sharply rearward.",
          "Because rotor RPM drops to minimum in a hover.",
          "Because rotational relative wind reverses direction at zero airspeed.",
        ],
        correctIndex: 1,
        explanation:
          "Maximum hover downwash and tip vortices tilt the resultant relative wind — and therefore the perpendicular lift vector — sharply rearward, producing peak induced drag.",
      },
    },
    {
      id: "POF_OV_2_1",
      partLabel: "2. Rotor Control Mechanisms: Swashplate & Cyclic Tilt",
      sectionCode: "2.1",
      title: "Cyclic Control and Rotor Disc Tilt",
      summary:
        "Directional flight is achieved by continuously varying each blade's pitch throughout its 360° revolution via the cyclic stick and swashplate, tilting the tip-path plane and vectoring total main rotor thrust.",
      subItemsLayout: "stack",
      subItems: [
        {
          badge: "STEP 1",
          title: "Pilot Cyclic Input",
          description:
            "The pilot moves the cyclic stick in the intended direction of flight (for example, pushing the stick forward).",
        },
        {
          badge: "STEP 2",
          title: "Swashplate Pitch Change",
          description:
            "Mechanical linkages tilt the stationary and rotating swashplate rings, continuously altering the pitch angle (feathering) of each blade at specific rotational positions around the disc.",
        },
        {
          badge: "STEP 3",
          title: "Asymmetric Lift",
          description:
            "Pitch changes create unequal lift across opposing sectors of the rotor disc (for example, increasing pitch and lift on the retreating side while decreasing pitch and lift on the advancing side).",
        },
        {
          badge: "STEP 4",
          title: "Rotor Disc Tilt & Thrust Vectoring",
          description:
            "Asymmetric lift forces cause the flexible rotor blades to flap vertically, tilting the tip-path plane (rotor disc) in the direction of cyclic displacement. Total main rotor thrust tilts away from vertical, creating a horizontal thrust component that accelerates the helicopter.",
        },
      ],
      callout: {
        type: "flight-link",
        title: "Operational Flight Example — Transitioning Forward from a Hover",
        body: "When a pilot pushes the cyclic stick forward to transition from a hover into forward flight, the swashplate tilts forward. This mechanical linkage increases blade pitch on the left side of the disc (retreating side in counter-clockwise systems) and decreases pitch on the right side (advancing side). The resulting lift imbalance causes the blades to flap, tilting the entire rotor disc forward and vectoring main rotor thrust forward to move the airframe horizontally.",
      },
      scenarioDrill: {
        title: "Cyclic Stick -> Swashplate -> Disc Tilt Chain",
        prompt:
          "Select a cyclic input below to trace how swashplate feathering and blade flapping tilt the rotor disc (counter-clockwise main rotor):",
        scenarios: [
          {
            id: "cyclic_fwd",
            label: "Forward Cyclic",
            conditionBadge: "Accelerate",
            actionTitle: "Disc Tilts Forward — Horizontal Forward Thrust",
            actionDetail:
              "Swashplate tilts forward, increasing pitch on the left (retreating) side and decreasing pitch on the right (advancing) side. Blades flap so the tip-path plane tilts nose-down, vectoring main rotor thrust forward.",
            directionHint: "Thrust -> Forward",
          },
          {
            id: "cyclic_aft",
            label: "Aft Cyclic",
            conditionBadge: "Decelerate",
            actionTitle: "Disc Tilts Aft — Flare / Deceleration",
            actionDetail:
              "Swashplate tilts aft, producing an opposite lift imbalance that flaps the disc rearward. Total rotor thrust tilts aft, slowing forward groundspeed.",
            directionHint: "Thrust -> Aft",
          },
          {
            id: "cyclic_left",
            label: "Left Cyclic",
            conditionBadge: "Roll / Sideways Left",
            actionTitle: "Disc Tilts Left — Lateral Left Thrust",
            actionDetail:
              "Swashplate tilts left, creating asymmetric cyclic feathering that flaps the tip-path plane downward to the left, vectoring a horizontal thrust component to the left.",
            directionHint: "Thrust -> Left",
          },
          {
            id: "cyclic_right",
            label: "Right Cyclic",
            conditionBadge: "Roll / Sideways Right",
            actionTitle: "Disc Tilts Right — Lateral Right Thrust",
            actionDetail:
              "Swashplate tilts right, creating asymmetric cyclic feathering that flaps the tip-path plane downward to the right, vectoring a horizontal thrust component to the right.",
            directionHint: "Thrust -> Right",
          },
        ],
      },
      quickCheck: {
        question:
          "How does moving the cyclic stick forward accelerate a helicopter horizontally from a hover?",
        options: [
          "It tilts the rotor shaft physically forward using hydraulic jacks.",
          "It tilts the swashplate to create asymmetric cyclic blade pitch and lift, causing the blades to flap and tilt the rotor disc forward to vector main rotor thrust.",
          "It increases pitch equally on all blades simultaneously.",
          "It increases tail rotor thrust to push the helicopter forward.",
        ],
        correctIndex: 1,
        explanation:
          "Cyclic input tilts the swashplate, changing blade pitch asymmetrically around the 360° cycle; the resulting lift imbalance causes blades to flap and tilt the tip-path plane forward.",
      },
    },
    {
      id: "POF_OV_2_2",
      partLabel: "2. Rotor Control Mechanisms: Swashplate & Cyclic Tilt",
      sectionCode: "2.2",
      title: "Rotor Blade Articulation: Flapping, Feathering, and Dragging",
      summary:
        "Fully articulated rotor systems allow blades to move independently about three axes — feathering, flapping, and dragging (lead-lag) — to balance lift and relieve severe root bending stresses.",
      paragraphs: [
        "Blade dragging (lead-lag) is driven by two physical mechanisms: (1) Periodic Drag Changes — in forward flight, blade AOA changes continuously throughout each 360° revolution to maintain symmetrical thrust, producing cyclic drag variations that make the blade lead or lag; and (2) Conservation of Angular Momentum — when a blade flaps upward, its center of gravity (CG) radius relative to the shaft axis decreases, so to conserve angular momentum the blade speeds up (leads). When the blade flaps downward, its CG radius increases and the blade slows down (lags).",
      ],
      keyTerms: [
        {
          term: "Feathering",
          definition:
            "Rotation of the blade about its spanwise (pitch) axis to change local pitch angle and lift generation.",
        },
        {
          term: "Flapping",
          definition:
            "Vertical movement of the blade up and down about an inboard horizontal flapping hinge to balance lift variations across the disc.",
        },
        {
          term: "Dragging (Lead-Lag)",
          definition:
            "In-plane horizontal movement of the blade forward and aft about a vertical dragging hinge to relieve root bending stresses.",
        },
      ],
      table: {
        caption: "Fully Articulated Rotor Blade Motions",
        headers: [
          "Blade Motion Type",
          "Axis/Hinge of Movement",
          "Primary Aerodynamic/Mechanical Cause",
          "Flight Purpose",
        ],
        rows: [
          [
            "Feathering",
            "Spanwise / Pitch Axis",
            "Pilot control inputs (cyclic/collective) acting through swashplate linkages.",
            "Alters blade angle of attack to control total rotor thrust and disc orientation.",
          ],
          [
            "Flapping",
            "Horizontal Flapping Hinge",
            "Asymmetric airflow velocity and lift distribution across the disc in forward flight.",
            "Balances lift forces between advancing and retreating sides of the rotor disc.",
          ],
          [
            "Dragging (Lead/Lag)",
            "Vertical Dragging Hinge",
            "Periodic drag changes across 360° and blade CG radius shifts relative to the shaft axis during flapping.",
            "Relieves root bending stresses caused by cyclic drag variations and angular acceleration.",
          ],
        ],
      },
      quickCheck: {
        question:
          "According to conservation of angular momentum, what happens to an articulated rotor blade when it flaps upward?",
        options: [
          "Its CG moves farther from the shaft axis, so the blade slows down (lags).",
          "Its CG moves closer to the shaft axis, so the blade speeds up (leads).",
          "Its pitch angle automatically reverses to negative.",
          "It stops rotating until the flapping hinge locks.",
        ],
        correctIndex: 1,
        explanation:
          "Upward flapping reduces the blade's CG radius relative to the shaft axis; to conserve angular momentum, the blade accelerates forward (leads) about its vertical dragging hinge.",
      },
    },
    {
      id: "POF_OV_3_1",
      partLabel: "3. Power Dynamics: Power Required vs. Power Available",
      sectionCode: "3.1",
      title: "The Three Components of Total Power Required",
      summary:
        "Total engine power required for straight-and-level flight at any True Airspeed (TAS) is the sum of Induced Power, Rotor Profile Power, and Parasite Power.",
      subItemsLayout: "stack",
      subItems: [
        {
          badge: "COMPONENT 1",
          title: "Induced Power",
          description:
            "The power required to overcome induced drag and push air downward through the rotor disc. Highest in a stationary hover and drops rapidly as forward airspeed increases because a higher mass flow of clean air passes through the disc, improving rotor efficiency and reducing downwash velocity.",
        },
        {
          badge: "COMPONENT 2",
          title: "Rotor Profile Power",
          description:
            "The power required to turn the rotor blades through the air against profile drag (combined skin friction and form drag of the blade airfoils). Remains relatively flat at lower airspeeds with only a slight, gradual rise at high speeds.",
        },
        {
          badge: "COMPONENT 3",
          title: "Parasite Power",
          description:
            "The power required to drag non-lifting airframe components (fuselage, skids/landing gear, rotor hub) through the air. Zero in a stationary hover, but rises exponentially with increasing forward airspeed.",
        },
      ],
      table: {
        caption: "Total Power Required Components Across Airspeed",
        headers: ["Power Component", "Trend as Airspeed Increases", "Primary Aerodynamic Cause"],
        rows: [
          [
            "Induced Power",
            "Drops rapidly from hover to moderate airspeeds.",
            "Increased mass flow of clean air through the disc reduces downwash velocity and induced drag.",
          ],
          [
            "Rotor Profile Power",
            "Relatively flat, with a light rise at high speeds.",
            "Rotational drag of the blade airfoils remains relatively constant across normal speed ranges.",
          ],
          [
            "Parasite Power",
            "Starts at zero, rises exponentially with speed.",
            "Airframe resistance (form drag and skin friction) increases with the square of forward velocity.",
          ],
        ],
      },
      callout: {
        type: "flight-link",
        title: "Operational Flight Example — Hover Transition to Cruise",
        body: "As a helicopter transitions from a hover into forward flight and accelerates through 15 to 20 knots, the pilot notices a reduction in the power required to stay airborne because higher mass flow of clean air passes through the rotor disc, causing induced power to drop rapidly. However, as airspeed increases toward cruise speed (e.g., 90+ knots), airframe resistance builds up rapidly, causing parasite power to dominate overall power consumption.",
      },
      quickCheck: {
        question:
          "Which power component is zero in a stationary hover and rises exponentially to dominate power consumption at high forward cruise speeds?",
        options: [
          "Induced Power",
          "Rotor Profile Power",
          "Parasite Power",
          "Tail Rotor Anti-Torque Power",
        ],
        correctIndex: 2,
        explanation:
          "Parasite power (dragging non-lifting components like the fuselage, skids, and rotor hub through the air) starts at zero in a hover and increases exponentially with airspeed.",
      },
    },
    {
      id: "POF_OV_3_2",
      partLabel: "3. Power Dynamics: Power Required vs. Power Available",
      sectionCode: "3.2",
      title: "Power Required Curve, Power Available, and Critical Performance Speeds",
      summary:
        "Summing induced, rotor profile, and parasite power creates the classic bucket-shaped Total Power Required curve — whose vertical gap below the Power Available line defines your excess power margin.",
      paragraphs: [
        "At a given altitude and temperature, engine power transmitted to the main rotor transmission is represented on performance charts as a straight, horizontal Power Available line. The vertical distance between the Power Available line and the Total Power Required curve defines the power margin — providing excess power for climbing, accelerating, and maneuvering.",
      ],
      subItemsLayout: "stack",
      subItems: [
        {
          badge: "POINT 1 · V_Y (60–70 KT)",
          title: "Maximum Power Margin / Best Rate of Climb Speed (V_Y)",
          details: [
            {
              label: "Operational Location",
              value:
                "The absolute lowest point on the Total Power Required curve (typically 60 kt to 70 kt in standard training helicopters).",
              tone: "emerald",
            },
            {
              label: "Flight Implication",
              value:
                "Minimum power required for level flight. Maximizes excess power margin, providing the steepest rate of climb, minimum fuel burn per unit of time (maximum endurance speed), and optimum maneuverability margins.",
              tone: "cyan",
            },
          ],
        },
        {
          badge: "POINT 2 · V_max",
          title: "Maximum Level-Flight Speed (V_max)",
          details: [
            {
              label: "Operational Location",
              value:
                "The high-speed intersection point where the Total Power Required curve meets the horizontal Power Available line.",
              tone: "rose",
            },
            {
              label: "Flight Implication",
              value:
                "Physical limit of level-flight speed. At V_max, zero excess power margin remains; any further acceleration or climb requires trading altitude or lowering power requirements.",
              tone: "amber",
            },
          ],
        },
        {
          badge: "POINT 3 · BEST RANGE",
          title: "Best Range Speed",
          details: [
            {
              label: "Operational Location",
              value:
                "The point on the Total Power Required curve corresponding to a line drawn tangent from the origin (0,0).",
              tone: "cyan",
            },
            {
              label: "Flight Implication",
              value:
                "Establishes the optimum ratio of forward airspeed to power required, yielding the greatest distance covered per pound of fuel consumed.",
              tone: "emerald",
            },
          ],
        },
      ],
      interactiveCalculator: "POF_POWER_CURVE",
      quickCheck: {
        question:
          "Where is Best Rate of Climb Speed (V_Y) located on the helicopter Total Power Required curve, and what does it provide?",
        options: [
          "At the high-speed intersection with Power Available; provides maximum level airspeed.",
          "At the lowest point of the Total Power Required curve (typically 60–70 kt); provides maximum excess power margin, best rate of climb, and maximum endurance.",
          "At 0 kt hover; provides maximum ground clearance.",
          "At the tangent line from the origin; provides maximum level speed.",
        ],
        correctIndex: 1,
        explanation:
          "V_Y sits at the bottom of the Total Power Required bucket (minimum power required), giving the largest vertical power margin below Power Available for best rate of climb and maximum endurance.",
      },
    },
    {
      id: "POF_OV_4_1",
      partLabel: "4. Summary & Core Takeaways for Student Pilots",
      sectionCode: "4.1",
      title: "5 Core Aerodynamic Takeaways for Every Flight",
      summary:
        "Review these five operational principles before every pre-solo briefing and flight exercise.",
      subItemsLayout: "stack",
      subItems: [
        {
          badge: "TAKEAWAY 1",
          title: "Anticipate High Power Demand in a Hover",
          description:
            "Maximum downwash and tip vortices in zero-wind hover create high induced flow and induced drag. Expect heavy collective pitch demands in a hover, and recognize that accelerating into forward flight increases mass airflow through the disc to lower induced power requirements.",
        },
        {
          badge: "TAKEAWAY 2",
          title: "Downwash Directly Controls Effective AOA",
          description:
            "Higher pitch settings increase induced flow, which tilts the resultant relative wind downward and rearward. This airflow tilt reduces effective AOA and tilts the lift vector backward, generating induced drag.",
        },
        {
          badge: "TAKEAWAY 3",
          title: "Cyclic Inputs Vector Main Rotor Thrust",
          description:
            "Pushing the cyclic stick alters blade pitch continuously across the 360° rotational cycle via the swashplate. Asymmetric lift induces blade flapping, tilting the rotor disc and directing total main rotor thrust in the desired direction of travel.",
        },
        {
          badge: "TAKEAWAY 4",
          title: "Blade Dragging Relieves Root Bending Stresses",
          description:
            "Articulated rotor heads allow blades to lead and lag about a vertical dragging hinge. This movement absorbs cyclic aerodynamic drag variations across 360° and accounts for angular acceleration caused by blade CG radius shifts during flapping.",
        },
        {
          badge: "TAKEAWAY 5",
          title: "Fly V_Y to Maintain Maximum Operational Safety Margin",
          description:
            "Operating at V_Y (60–70 kt) minimizes total power required, giving student pilots maximum excess power margin for rate of climb, endurance, and maneuvering clearance.",
        },
      ],
      quickCheck: {
        question:
          "How is Best Range Speed identified graphically on a helicopter Power Required chart?",
        options: [
          "The lowest point on the Total Power Required curve.",
          "The point where a line drawn tangent from the origin (0,0) touches the Total Power Required curve.",
          "The point where Induced Power equals zero.",
          "The intersection of Rotor Profile Power and Power Available.",
        ],
        correctIndex: 1,
        explanation:
          "A tangent line from the origin (0,0) to the Total Power Required curve identifies the optimum airspeed-to-power ratio — yielding the greatest distance covered per unit of fuel.",
      },
    },
  ],
};
