import type { SubjectOverviewContent } from "@/lib/data/subjectOverviews";

export const FPP_OVERVIEW: SubjectOverviewContent = {
  sequenceNumber: 7,
  code: "FPP_H",
  displayTitle: "Flight Planning & Performance",
  overviewTitle: "Helicopter Flight Planning & Aerodynamic Foundations: A Conceptual Learning Primer",
  phaseNumber: 4,
  phaseLabel: "Phase 4 · Cross-Country Planning",
  flightExerciseAlignment: "Aligns with Mass & Balance Sheets, Hover Ceiling Checks & Fuel Logs",
  whyThisOrder:
    "Positioned seventh because it builds directly on Principles of Flight and Meteorology — turning Newton's laws, V-speeds, density altitude, E6-B wind triangles, runway slope/wind components, and POH HIGE/HOGE charts into safe real-world flight plans.",
  contentStatus: "READY",
  leadSummary:
    "Thorough pre-flight planning and aerodynamic analysis form the bedrock of safe rotorcraft operations — covering foundational physics and Newton's laws, ICET airspeed conversions and V-speeds, ISA density altitude and circuit performance, E6-B Heading/Track/Unknown Wind/TAS procedures, ICAO declared distances, runway slope and >90° tailwind component inversion, and POH HIGE/HOGE/V_NE graph navigation.",
  flightExerciseLinks: [
    {
      exercise: "Highveld Density Altitude & Circuit Planning",
      connection:
        "Calculates Pressure Altitude, Ground DA, and +800 ft Circuit DA (Rand Airport FAGM case) so climb and obstacle margins are verified before lift-off.",
    },
    {
      exercise: "E6-B Flight Computer, Heliports & Mass & Balance",
      connection:
        "Applies E6-B Heading/Track/Unknown Wind/TAS workflows, heliport FATO/TLOF & slope limits, longitudinal/lateral Mass & Balance, and SACAA VFR fuel reserves.",
    },
    {
      exercise: "POH Hover, H/V Diagram & Airspeed Envelopes",
      connection:
        "Uses Parallel Reference Line interpolation on HIGE/HOGE charts, Height-Velocity (H/V) diagrams, and Power-On/Power-Off V_NE placards to stay strictly inside safe operating limits.",
    },
  ],
  customSections: [
    {
      id: "FPP_OV_1_1",
      partLabel: "1. Fundamental Physics & Helicopter Aerodynamics",
      sectionCode: "1.1",
      title: "Core Physical Definitions & Units",
      summary:
        "Mastering core physical quantities and SI/aviation units on the ground reduces cockpit workload, sharpens situational awareness, and underpins every helicopter performance calculation.",
      table: {
        caption: "Core Physical Definitions & Units",
        headers: ["Quantity & Units", "Physical Definition"],
        rows: [
          ["Mass (kg or lbs)", "The total quantity of matter (atoms) contained within a body."],
          ["Weight (N)", "The downward force exerted on an object's mass by gravity."],
          ["Velocity (m/s, kts, or km/hr)", "The rate of movement of an object in a specified direction."],
          ["Acceleration (m/s²)", "The rate of change of velocity, occurring through changes in speed, direction, or both."],
          ["Inertia", "The physical resistance of a body to any change in its state of rest or motion (governed by Newton's First Law)."],
          ["Momentum", "The measure of an object's motion based on its mass and velocity, representing the force required to alter its path or stop it (governed by Newton's Second Law)."],
          ["Force (N)", "An action applied to a body that causes it to accelerate or change velocity (Force = Mass × Acceleration)."],
          ["Equilibrium", "A flight state in which all opposing forces acting upon the aircraft are balanced."],
        ],
      },
      formulas: [
        {
          label: "Fundamental Force Equation",
          expression: "Force (N) = Mass × Acceleration",
        },
      ],
      quickCheck: {
        question: "What is the key physical distinction between Mass and Weight?",
        options: [
          "Mass is measured in Newtons (N); Weight is measured in kilograms (kg)",
          "Mass is the total quantity of matter (kg/lbs); Weight is the downward gravitational force exerted on that mass (N)",
          "Mass changes with altitude; Weight remains constant anywhere in the universe",
          "Mass and Weight are identical physical quantities in aviation physics",
        ],
        correctIndex: 1,
        explanation:
          "Mass (kg or lbs) is the total quantity of matter contained in a body, whereas Weight (N) is the downward force exerted on that mass by gravity.",
      },
    },
    {
      id: "FPP_OV_1_2",
      partLabel: "1. Fundamental Physics & Helicopter Aerodynamics",
      sectionCode: "1.2",
      title: "Newton's Three Laws of Motion in Helicopter Flight",
      summary:
        "Every phase of helicopter flight — steady cruise equilibrium, acceleration/deceleration to hover, downward rotor wash, and tail-rotor anti-torque — is directly governed by Newton's three laws.",
      subItemsLayout: "stack",
      subItems: [
        {
          badge: "NEWTON'S FIRST LAW · INERTIA",
          title: "Law of Inertia",
          description:
            "\"Every object persists in its state of rest or uniform motion in a straight line unless it is compelled to change that state by forces impressed on it.\"",
          details: [
            {
              label: "Helicopter Flight Application",
              value:
                "A helicopter maintains constant velocity and flight path unless acted upon by an unbalanced force. In unaccelerated level cruise, four primary forces act on the airframe: lift, weight, thrust, and drag. When thrust balances drag and lift balances weight, net resultant force is zero, maintaining stable, constant-velocity flight.",
              tone: "cyan",
            },
          ],
        },
        {
          badge: "NEWTON'S SECOND LAW · ACCELERATION",
          title: "Law of Acceleration (F = m × a)",
          description:
            "\"Force is equal to the change in momentum per change in time. For a constant mass, force equals mass times acceleration.\"",
          details: [
            {
              label: "Helicopter Flight Application",
              value:
                "Acceleration produced is directly proportional to applied force and inversely proportional to aircraft mass. Governs all speed changes in flight — both positive acceleration (climbing or speeding up) and negative acceleration (decelerating or bringing the helicopter to a hover).",
              tone: "emerald",
            },
          ],
        },
        {
          badge: "NEWTON'S THIRD LAW · ACTION & REACTION",
          title: "Law of Action & Reaction",
          description: "\"For every action, there is an equal and opposite reaction.\"",
          details: [
            {
              label: "Helicopter Flight Application",
              value:
                "Upward rotor thrust is generated by accelerating a mass of air downward through the rotor disc. Simultaneously, driving the main rotor blades in one direction creates an equal and opposite torque reaction trying to rotate the fuselage the opposite way — countered by the tail rotor system.",
              tone: "amber",
            },
          ],
        },
      ],
      quickCheck: {
        question: "Which of Newton's Laws directly explains why driving the main rotor creates an opposite fuselage torque reaction countered by the tail rotor?",
        options: [
          "Newton's First Law (Law of Inertia)",
          "Newton's Second Law (Law of Acceleration)",
          "Newton's Third Law (Action and Reaction)",
          "The Law of Equilibrium only",
        ],
        correctIndex: 2,
        explanation:
          "Newton's Third Law (equal and opposite reaction) explains both downward air acceleration producing upward thrust and main rotor drive creating an opposite fuselage torque reaction countered by the tail rotor.",
      },
    },
    {
      id: "FPP_OV_2_1",
      partLabel: "2. Airspeed Classifications & Operational Speed Limits",
      sectionCode: "2.1",
      title: "The ICET Airspeed Conversion Sequence",
      summary:
        "Airspeed Indicators (ASI) rely on dynamic and static pressure inputs subject to pitot, instrument, compressibility, and density errors — resolved via IAS → CAS → EAS → TAS.",
      formulas: [
        {
          label: "Standard ICET Conversion Sequence",
          expression: "IAS  →  CAS (RAS)  →  EAS  →  TAS",
          note: "Compressibility effects only become significant above 300 knots. In PPL helicopter operations (< 300 knots), CAS = EAS.",
        },
      ],
      table: {
        caption: "Airspeed Classifications Summary",
        headers: ["Airspeed Type", "Primary Correction Factor", "Practical Significance"],
        rows: [
          [
            "Indicated (IAS)",
            "Direct Pitot-Static Sensing",
            "Raw cockpit instrument reading; uncorrected for position and instrument errors.",
          ],
          [
            "Calibrated / Rectified (CAS / RAS)",
            "Pitot Airflow & Instrument Errors",
            "Corrects IAS for manufacturing tolerances and airflow distortion around pitot tube across angles of attack using POH charts. Equals EAS at speeds < 300 kts.",
          ],
          [
            "Equivalent (EAS)",
            "Air Compressibility",
            "Corrects CAS for air compression at high speed (> 300 kts).",
          ],
          [
            "True (TAS)",
            "Atmospheric Density",
            "EAS corrected for pressure altitude and OAT. Actual speed of the aircraft relative to the surrounding airmass — essential for flight planning and E6-B navigation.",
          ],
        ],
      },
      quickCheck: {
        question: "Why is Calibrated Airspeed (CAS) treated as equal to Equivalent Airspeed (EAS) during standard PPL helicopter operations?",
        options: [
          "Helicopters do not experience pitot position error",
          "Compressibility effects only become significant above 300 knots, and PPL helicopter ops occur well below 300 knots",
          "Air density does not affect helicopters below 10,000 ft",
          "EAS is already shown directly on the cockpit ASI",
        ],
        correctIndex: 1,
        explanation:
          "EAS corrects CAS for air compressibility, which only becomes significant above 300 knots. Below 300 knots, CAS = EAS.",
      },
    },
    {
      id: "FPP_OV_2_2",
      partLabel: "2. Airspeed Classifications & Operational Speed Limits",
      sectionCode: "2.2",
      title: "Helicopter Operational Speed Limits (V-Speeds Reference)",
      summary:
        "Complete reference of the essential helicopter V-speed designations and ASI markings required for SACAA PPL(H) Flight Planning & Performance exams.",
      table: {
        caption: "Helicopter Operational Speed Limits (V-Speeds)",
        headers: ["Designation", "Helicopter Operational Meaning"],
        rows: [
          ["V_NE (Power-On)", "Never Exceed Speed (Red Radial Line): Absolute maximum forward airspeed under power; decreases with altitude, heat, and gross weight to prevent retreating blade stall."],
          ["V_NE (Power-Off)", "Autorotation Never Exceed Speed (Red/White Cross-Hatched Line): Lower V_NE limit strictly observed during power-off autorotation."],
          ["V_Y", "Best Rate of Climb / Minimum Power Speed: Airspeed yielding maximum excess power, maximum climb rate, and maximum endurance (typically ~55–65 kt in light trainers)."],
          ["V_BR (Best Range)", "Maximum Range Speed: Higher than V_Y — identified by drawing a tangent from the origin (0,0) to the Power Required curve for maximum distance per unit fuel."],
          ["V_TOSS", "Take-Off Safety Speed: Minimum speed to achieve safe climb performance on multi-engine / Category A helicopter departures."],
          ["Autorotation Min-Descent Speed", "Airspeed producing the lowest rate of descent in autorotation (maximizing time aloft to plan landing)."],
          ["Autorotation Max-Glide Speed", "Higher autorotation airspeed (often marked or published in POH) yielding maximum horizontal glide distance over the ground."],
          ["V_LO / V_LE", "Landing Gear Operating / Extended Speeds (applicable to helicopters equipped with retractable wheeled undercarriage)."],
        ],
      },
      quickCheck: {
        question: "Why does a helicopter have a LOWER Never Exceed Speed (V_NE) during power-off autorotation than in normal powered flight?",
        options: [
          "Because the engine is off and cannot power the airspeed indicator.",
          "To prevent retreating blade stall, excessive upward flapping, and uncontrollable rotor RPM overspeed during high-speed power-off descent.",
          "Because ground effect disappears above 40 knots.",
          "Because V_Y is always higher than V_NE.",
        ],
        correctIndex: 1,
        explanation:
          "During autorotation, high upward inflow combined with high forward speed accelerates retreating blade stall and rotor overspeed risk — requiring a lower power-off V_NE (marked with a cross-hatched red/white line on many helicopter ASIs).",
      },
    },
    {
      id: "FPP_OV_3_1",
      partLabel: "3. Atmospheric Physics, Altimetry & Density Altitude",
      sectionCode: "3.1",
      title: "ISA Benchmark, Air Density Factors & Altimetry Q-Codes",
      summary:
        "The atmosphere extends ~350 miles (78% N₂, 21% O₂, 1% Ar) with pressure halving by 18,000 ft. ISA standards, air density variables, and QFE/QNH/QNE settings establish every altimetry and performance calculation.",
      subItemsLayout: "grid-2",
      subItems: [
        {
          badge: "ISA SEA-LEVEL BENCHMARK",
          title: "International Standard Atmosphere (ISA)",
          description: "Atmosphere composition: 78% Nitrogen, 21% Oxygen, 1% Argon (~350 miles thick; pressure halves by 18,000 ft).",
          details: [
            { label: "Standard Pressure", value: "1013.25 hPa (1013.25 mb) or 29.29 \"Hg", tone: "cyan" },
            { label: "Standard Temperature & Lapse", value: "+15°C at MSL; decreases 1.98°C/1,000 ft (rounded to 2°C/1,000 ft operationally) up to 36,090 ft.", tone: "cyan" },
            { label: "Density & Gravity", value: "Air Density: 1.225 kg/m³ (1225 g/m³)  |  Gravity: 9.81 m/s².", tone: "emerald" },
          ],
        },
        {
          badge: "FOUR AIR DENSITY FACTORS",
          title: "Pressure, Temperature, Humidity & Altitude",
          details: [
            { label: "1. Pressure", value: "Directly proportional to density. Pressure drops ~1 hPa per 27 feet of altitude gain.", tone: "cyan" },
            { label: "2. Temperature", value: "Inversely proportional to density — warmer air expands and becomes less dense.", tone: "amber" },
            { label: "3. Humidity", value: "Water vapor is lighter than dry air — higher humidity decreases air density, degrading engine power and rotor lift.", tone: "amber" },
            { label: "4. Altitude", value: "Rising altitude drops ambient pressure rapidly, reducing air density." },
          ],
        },
      ],
      table: {
        caption: "Altimetry Barometric Pressure Settings (Q-Codes)",
        headers: ["Q-Code", "Pressure Datum", "Altimeter Reading (Ground & In-Flight)"],
        rows: [
          [
            "QFE",
            "Ambient barometric pressure measured directly at the airfield threshold.",
            "Reads 0 feet on the ground; indicates height Above Ground Level (AGL) relative to that aerodrome.",
          ],
          [
            "QNH",
            "Airfield pressure corrected to Mean Sea Level (MSL) using ISA lapse rates.",
            "Reads actual airfield elevation on the ground; indicates altitude Above Mean Sea Level (AMSL) in flight.",
          ],
          [
            "QNE",
            "Standard barometric datum setting of 1013.25 hPa.",
            "Used above the transition level to display Pressure Altitude or Flight Level (FL).",
          ],
        ],
      },
      quickCheck: {
        question: "How does increased atmospheric humidity affect air density and helicopter rotor performance?",
        options: [
          "Increases air density because water vapor is heavier than dry air",
          "Decreases air density because water vapor is lighter than dry air gases, degrading engine power and rotor lift",
          "Has zero effect on air density",
          "Increases air pressure by 1 hPa per 27 ft",
        ],
        correctIndex: 1,
        explanation:
          "Water vapor is lighter than dry air (N₂/O₂), so higher humidity decreases overall air density and degrades both engine power and rotor lift output.",
      },
    },
    {
      id: "FPP_OV_3_2",
      partLabel: "3. Atmospheric Physics, Altimetry & Density Altitude",
      sectionCode: "3.2",
      title: "Pressure & Density Altitude — Rand Airport (FAGM) Circuit Case",
      summary:
        "Converting airfield elevation, QNH, and OAT into Pressure Altitude, Ground Density Altitude, and +800 ft Circuit Density Altitude — exposing why high density altitude is called a \"silent killer.\"",
      formulas: [
        {
          label: "1. ISA Temperature & 2. ISA Deviation",
          expression: "ISA Temp (°C) = ((Altitude ÷ 1000) × −2°C) + 15°C   |   ISA Deviation = OAT − ISA Temp",
        },
        {
          label: "3. Pressure Altitude Rule (30 ft/hPa)",
          expression: "QNH > QNE → PA = Elev − (ΔhPa × 30 ft)   |   QNE > QNH → PA = Elev + (ΔhPa × 30 ft)",
        },
        {
          label: "4. Density Altitude Formula (120 ft/°C)",
          expression: "Density Altitude = Pressure Altitude + (ISA Deviation × 120 ft)",
        },
      ],
      workedExamples: [
        {
          title: "Rand Airport (FAGM) Ground & 800 ft Circuit Density Altitude",
          problem: "Aerodrome Elevation = 5,480 ft, QNH = 1018 hPa, OAT = +38°C. Find Ground DA and 800 ft AGL Circuit DA.",
          steps: [
            {
              label: "Step 1 · Calculate Pressure Altitude",
              calculation: "QNH (1018) > QNE (1013) → Δ = 5 hPa × 30 ft/hPa = 150 ft → PA = 5,480 − 150 = 5,330 ft",
            },
            {
              label: "Step 2 · Standard ISA Temp at PA",
              calculation: "ISA Temp = ((5,330 ÷ 1,000) × −2°C) + 15°C = −10.66 + 15 = 4.34°C (≈ 4.5°C)",
            },
            {
              label: "Step 3 · Calculate ISA Deviation",
              calculation: "ISA Deviation = +38°C − 4.5°C = +33.5°C (ISA +33.5°C)",
            },
            {
              label: "Step 4 · Calculate Density Altitude Adjustment",
              calculation: "Temperature Correction = 33.5°C × 120 ft/°C = +4,020 ft",
            },
            {
              label: "Step 5 · Ground DA & 800 ft Circuit DA",
              calculation: "Ground DA = 5,330 + 4,020 = 9,350 ft  |  800 ft AGL Circuit (6,280 ft AMSL) → 9,350 + 800 = 10,150 ft DA",
            },
          ],
          result: "Ground DA = 9,350 ft  |  800 ft Circuit DA = 10,150 ft",
        },
      ],
      interactiveCalculator: "FPP_DENSITY_ALT",
      callout: {
        type: "caution",
        title: "Operational Takeaway — The \"Silent Killer\"",
        body: "At Rand Airport (FAGM) on a +38°C day, the altimeter reads 5,330 ft at 1013 hPa on the ground, yet engine power and rotor lift perform as if at 9,350 ft — and 10,150 ft in a standard 800 ft AGL circuit (6,280 ft AMSL). Climb performance deteriorates dramatically, making obstacle clearance extremely hazardous unless planned in advance.",
      },
      quickCheck: {
        question: "In the Rand Airport (FAGM) hot-day scenario (Ground DA = 9,350 ft), what Density Altitude does the helicopter perform at during a standard 800 ft AGL circuit?",
        options: [
          "6,280 ft",
          "8,550 ft",
          "9,350 ft",
          "10,150 ft",
        ],
        correctIndex: 3,
        explanation:
          "Adding the 800 ft AGL circuit height to the 9,350 ft ground Density Altitude gives an effective operating Density Altitude of 10,150 ft (even though indicated altitude is only 6,280 ft AMSL).",
      },
    },
    {
      id: "FPP_OV_4_1",
      partLabel: "4. Navigation Calculations & The E6-B Flight Computer",
      sectionCode: "4.1",
      title: "Triangle of Velocities & E6-B Heading vs. Track Procedures",
      summary:
        "Resolving Air, Ground, and Wind vectors on the wind side of the E6-B uses two mirrored 7-step procedures — marking wind UP from the grommet when solving for Heading, and DOWN when solving for Track.",
      formulas: [
        {
          label: "Triangle of Velocities Vectors",
          expression: "Air Vector (HDG & TAS)  |  Ground Vector (TRK & GS)  |  Wind Vector (Wind Dir FROM & W/V)",
        },
        {
          label: "Drift & Groundspeed Relationships",
          expression:
            "HDG + Right Drift = Track  |  HDG − Left Drift = Track  |  GS = TAS − HWC  (or TAS + TWC)",
        },
      ],
      table: {
        caption: "E6-B Wind Side Comparison: Solving for Heading & GS vs. Track & GS",
        variant: "comparison",
        headers: [
          "Step",
          "Calculating Heading & GS (Given: Track, W/V, TAS)",
          "Calculating Track & GS (Given: Heading, W/V, TAS)",
        ],
        rows: [
          ["Step 1", "Set Wind Direction under True Index.", "Set Wind Direction under True Index."],
          ["Step 2", "Align sliding scale Grommet (center dot) on 100.", "Align sliding scale Grommet (center dot) on 100."],
          ["Step 3", "Mark wind speed UP from center dot along centerline.", "Mark wind speed DOWN from center dot along centerline."],
          ["Step 4", "Rotate scale to align Track under True Index.", "Rotate scale to align Heading under True Index."],
          ["Step 5", "Slide grid scale until Pencil Mark sits on TAS.", "Slide grid scale until Center Dot (Grommet) sits on TAS."],
          ["Step 6", "Read Groundspeed directly under the Center Dot.", "Read Groundspeed directly under the Pencil Mark."],
          [
            "Step 7",
            "Read drift angle between centerline and pencil mark. Apply right drift (+) or left drift (−) to Track to determine Heading.",
            "Read drift angle between centerline and pencil mark. Apply right drift (+) or left drift (−) to Heading to determine Track.",
          ],
        ],
      },
      interactiveCalculator: "WIND_TRIANGLE",
      quickCheck: {
        question: "On the E6-B wind side, which direction do you mark wind speed from the center dot (grommet) when solving for Heading & GS versus Track & GS?",
        options: [
          "DOWN for Heading & GS; UP for Track & GS",
          "UP from center dot for Heading & GS; DOWN from center dot for Track & GS",
          "Always UP for both procedures",
          "Left for Headwind and Right for Tailwind",
        ],
        correctIndex: 1,
        explanation:
          "Mark wind speed UP from the center dot when solving for Heading & GS (given Track, W/V, TAS), and DOWN from the center dot when solving for Track & GS (given Heading, W/V, TAS).",
      },
    },
    {
      id: "FPP_OV_4_2",
      partLabel: "4. Navigation Calculations & The E6-B Flight Computer",
      sectionCode: "4.2",
      title: "Finding Unknown Wind Vector (W/V) & Calculating TAS on E6-B",
      summary:
        "Step-by-step E6-B workflows for resolving an unknown in-flight wind vector from observed Heading, Track, TAS, and GS — plus converting CAS to TAS on the front calculator face.",
      subItemsLayout: "grid-2",
      subItems: [
        {
          badge: "BACK WIND SIDE · 7 STEPS",
          title: "Determining Unknown Wind Vector (W/V)",
          description: "Used when in-flight tracking yields known Heading, Track, TAS, and actual Groundspeed:",
          details: [
            { label: "Steps 1–3 · Set Air Vector", value: "1) Find drift angle between True Heading and True Track. 2) Align Heading under True Index. 3) Align Center Dot (Grommet) to TAS on the sliding scale.", tone: "cyan" },
            { label: "Step 4 · Mark Ground Vector", value: "Place a pencil mark at the intersection of the drift angle line and actual Groundspeed.", tone: "amber" },
            { label: "Steps 5–7 · Read Wind Dir & Speed", value: "5) Rotate inner wheel until pencil mark falls on the centerline below the center dot. 6) Read Wind Direction under True Index. 7) Subtract pencil mark scale value from center dot value (e.g., 110 kts − 88 kts = 22 knots).", tone: "emerald" },
          ],
        },
        {
          badge: "FRONT CALCULATOR FACE · 4 STEPS",
          title: "Calculating True Airspeed (TAS) on E6-B",
          description: "Converts Calibrated Airspeed (CAS/RAS) to TAS using ambient atmospheric density:",
          details: [
            { label: "Steps 1–2 · Set Density Window", value: "1) Locate the atmospheric calculation window on the upper right of the computer face. 2) Align Outside Air Temperature (OAT) against Pressure Altitude inside the window.", tone: "cyan" },
            { label: "Steps 3–4 · Read TAS", value: "3) Locate Calibrated Airspeed (CAS/RAS) on the inner rotating scale. 4) Read True Airspeed (TAS) directly opposite on the outer stationary scale.", tone: "emerald" },
          ],
        },
      ],
      quickCheck: {
        question: "When solving for an unknown Wind Vector on the E6-B, the center dot sits at 110 kts and the rotated pencil mark rests below it on the centerline at 88 kts. What is the Wind Velocity?",
        options: [
          "198 knots",
          "88 knots",
          "22 knots",
          "11 knots",
        ],
        correctIndex: 2,
        explanation:
          "Subtract the pencil mark value from the center dot value along the centerline scale: 110 kts − 88 kts = 22 knots, with wind direction read directly under the True Index.",
      },
    },
    {
      id: "FPP_OV_5_1",
      partLabel: "5. Heliport Physical Characteristics & Wind Component Analysis",
      sectionCode: "5.1",
      title: "Heliport Surfaces (FATO / TLOF), Obstacles & Ground Slope",
      summary:
        "ICAO Annex 14 Vol. II & SACAA Part 139 define dedicated helicopter operating areas — FATO, TLOF, Safety Area, and Obstacle-Free Approach/Departure Paths — alongside surface type and slope limits that directly govern hover and touchdown safety.",
      subItemsLayout: "grid-2",
      subItems: [
        {
          badge: "ICAO ANNEX 14 VOL. II",
          title: "Core Heliport Operating Areas",
          details: [
            { label: "FATO (Final Approach & Take-Off Area)", value: "Defined area over which the final phase of approach to a hover/landing is completed and from which takeoff is commenced.", tone: "cyan" },
            { label: "TLOF (Touchdown & Lift-Off Area)", value: "Load-bearing surface (typically marked with an 'H' inside a circle or triangle) on which a helicopter may actually touch down or lift off.", tone: "emerald" },
            { label: "Safety Area", value: "Obstacle-free area surrounding the FATO designed to reduce risk of damage if a helicopter accidentally diverges from the FATO.", tone: "amber" },
            { label: "Clearway (Helicopter)", value: "Defined area on ground/water over which a helicopter may accelerate safely and achieve a specific height above obstacles.", tone: "default" },
          ],
        },
        {
          badge: "SURFACE & SLOPE LIMITS",
          title: "Landing Surface Effects & Sloped Ground Operations",
          details: [
            { label: "Firm Flat Paved Pad", value: "Produces strongest Ground Effect (HIGE) cushion and lowest hover power demand.", tone: "emerald" },
            { label: "Tall Grass / Water / Soft Snow", value: "Absorbs and dissipates rotor downwash — significantly degrades Ground Effect (approaches HOGE power demand) and risks whiteout/brownout.", tone: "amber" },
            { label: "Sloped Landing Sites", value: "Never exceed the POH slope limit; always touch down upslope skid first, keep cyclic into the slope, and beware Dynamic Rollover!", tone: "rose" },
          ],
        },
      ],
      formulas: [
        {
          label: "Surface Slope Percentage",
          expression: "Slope (%) = (Difference in Elevations [ft] ÷ Horizontal Distance [ft]) × 100",
          note: "Metric conversion: Feet = Metres ÷ 0.305. Even a 5°–8° lateral slope can exceed cyclic travel limits or trigger dynamic rollover if mishandled.",
        },
      ],
      quickCheck: {
        question: "At a licensed helicopter landing site, what is the specific function of the TLOF (Touchdown and Lift-Off Area) compared to the FATO?",
        options: [
          "The TLOF is the distant approach corridor 5 NM from the heliport.",
          "The TLOF is the load-bearing pad where the helicopter physically touches down or lifts off, located within or co-located with the FATO.",
          "The TLOF is an obstacle-filled parking hangar.",
          "The TLOF is only used by fixed-wing aircraft.",
        ],
        correctIndex: 1,
        explanation:
          "The FATO is the overall final approach and take-off area, while the TLOF is the strengthened load-bearing surface within it designed for actual helicopter touchdown and lift-off.",
      },
    },
    {
      id: "FPP_OV_5_2",
      partLabel: "5. Aerodrome Physical Characteristics & Wind Component Analysis",
      sectionCode: "5.2",
      title: "Runway Wind Components & Tailwind (> 90°) Inversion Procedure",
      summary:
        "Runway numbers represent magnetic headings rounded to the nearest 10° (e.g. RWY 35 = 350°, RWY 04 = 040°). Resolving HWC, TWC, and XWC includes a special inversion trick whenever relative wind angle exceeds 90°.",
      keyPoints: [
        "Standard Resolution Step 1: Calculate the angular difference between reported wind direction and runway magnetic heading.",
        "Standard Resolution Step 2: Align runway heading under the E6-B True Index.",
        "Standard Resolution Step 3: Locate the wind speed line on the angular grid or wind component table.",
        "Standard Resolution Step 4: Read Headwind Component (HWC) or Tailwind Component (TWC) on the vertical axis and Crosswind Component (XWC) on the horizontal axis.",
      ],
      callout: {
        type: "exam-tip",
        title: "Special Tailwind Conversion Procedure (Relative Wind Angle > 90°)",
        body: "When the angle between wind and runway exceeds 90° (e.g. 120°): 1) Subtract 90° (120° − 90° = 30°). 2) Enter the 30° column on the wind component grid. 3) INVERT outputs: read the Headwind line as actual Crosswind (XWC), and read the Crosswind line as actual Tailwind (TWC)!",
      },
      interactiveCalculator: "FPP_RUNWAY_WIND",
      quickCheck: {
        question: "You have a 120° relative wind angle to your runway. Using the Special Tailwind Conversion Procedure, which column do you enter and how do you read the outputs?",
        options: [
          "Enter 60° and read Headwind as Tailwind directly",
          "Subtract 90° to enter the 30° column, then invert outputs: read Headwind line as XWC and Crosswind line as TWC",
          "Subtract 180° and halve the wind speed",
          "Wind component tables cannot be used above 90°",
        ],
        correctIndex: 1,
        explanation:
          "For relative wind angles > 90°, subtract 90° (120° − 90° = 30°), locate that column, and invert outputs: standard Headwind line = actual XWC, standard Crosswind line = actual TWC.",
      },
    },
    {
      id: "FPP_OV_6_1",
      partLabel: "6. POH Performance Graphs & Flight Envelope Navigation",
      sectionCode: "6.1",
      title: "Graph Interpolation & HIGE vs. HOGE Hover Performance",
      summary:
        "Pilot Operating Handbook (POH) performance charts rely on parallel interpolation to compare Hover In Ground Effect (HIGE) against Hover Out of Ground Effect (HOGE) — revealing massive temperature and weight margins.",
      subItemsLayout: "grid-2",
      subItems: [
        {
          badge: "INTERPOLATION & CALIBRATION",
          title: "Parallel Reference Line & Figure 1-1",
          details: [
            {
              label: "Parallel Reference Line Method",
              value: "When interpolating between slanted reference lines or curves, draw guide lines strictly parallel to adjacent chart curves to maintain uniform spatial proportioning.",
              tone: "cyan",
            },
            {
              label: "Airspeed System Calibration (Figure 1-1)",
              value: "Converts IAS into CAS/RAS to eliminate position errors caused by pitot airflow changes at varying airspeeds.",
              tone: "emerald",
            },
          ],
        },
        {
          badge: "HOVER PERFORMANCE CHARTS",
          title: "HIGE (Figure 1-4) vs. HOGE (Figure 1-5)",
          details: [
            {
              label: "HIGE — Hover In Ground Effect (Figure 1-4)",
              value: "Maximum gross mass or operating temperature when hovering within one rotor diameter of the surface. A cushion of air compressed against the ground reduces induced drag and power demands.",
              tone: "emerald",
            },
            {
              label: "HOGE — Hover Out of Ground Effect (Figure 1-5)",
              value: "Hover limits outside the ground cushion. Without ground interference, induced drag increases, requiring significantly higher engine power.",
              tone: "amber",
            },
          ],
        },
      ],
      table: {
        caption: "HIGE vs. HOGE Performance Comparison Case (3,000 ft PA · 998 kg Gross Weight)",
        variant: "comparison",
        headers: ["Hover Regime", "Conditions", "Maximum Operating Temperature", "Operational Margin"],
        rows: [
          ["HIGE (Figure 1-4)", "3,000 ft PA · 998 kg", "+30°C", "Ground air cushion cuts induced drag & power required."],
          ["HOGE (Figure 1-5)", "3,000 ft PA · 998 kg", "−13°C", "43°C LOWER temperature tolerance — warm HOGE demands major weight reduction."],
        ],
      },
      quickCheck: {
        question: "In the POH comparison at 3,000 ft PA and 998 kg gross mass (HIGE max +30°C vs. HOGE max −13°C), what is the temperature tolerance difference and why does it occur?",
        options: [
          "17°C difference due to pitot position error",
          "43°C difference because HIGE benefits from the ground air cushion reducing induced drag, whereas HOGE requires significantly higher power",
          "30°C difference because HOGE uses less power than HIGE",
          "No difference once above 1,000 ft PA",
        ],
        correctIndex: 1,
        explanation:
          "+30°C minus (−13°C) = 43°C temperature tolerance difference! Ground effect (within 1 rotor diameter) compresses an air cushion that lowers induced drag; operating HOGE in warm air demands substantial weight reductions.",
      },
    },
    {
      id: "FPP_OV_6_2",
      partLabel: "6. POH Performance Graphs & Flight Envelope Navigation",
      sectionCode: "6.2",
      title: "Operational Airspeed Limits (V_NE Power-On / Power-Off) & Four Golden Rules",
      summary:
        "Rising pressure altitude and warmer OAT reduce air density, progressively lowering retreating-blade stall margins and reducing both Power-On and Power-Off V_NE limits across the POH flight envelope.",
      subItemsLayout: "grid-2",
      subItems: [
        {
          badge: "DENSITY-LIMITED SPEEDS",
          title: "Helicopter V_NE Performance Limit Charts",
          details: [
            {
              label: "Why V_NE Drops With Altitude & Heat",
              value: "As pressure altitude increases or OAT rises, air density drops — forcing the retreating blade to operate at a higher Angle of Attack and lowering the retreating-blade stall speed.",
              tone: "amber",
            },
            {
              label: "Power-On V_NE (Solid Red Line / Placard)",
              value: "Absolute maximum forward speed under power; decreases progressively with rising pressure altitude, temperature, and gross weight (always check the cabin V_NE placard!).",
              tone: "rose",
            },
            {
              label: "Power-Off / Autorotation V_NE (Red/White Cross-Hatched)",
              value: "Lower than Power-On V_NE (e.g., 10–20 kt lower) to prevent excessive retreating-blade stall or rotor overspeed during power-off descent.",
              tone: "cyan",
            },
          ],
        },
        {
          badge: "FOUR GOLDEN RULES",
          title: "Golden Rules for Performance Graph Navigation",
          details: [
            { label: "1. Verify Chart Units", value: "Always check axis labels for lbs vs. kg and feet (ft) vs. meters (m).", tone: "cyan" },
            { label: "2. Calculate Pressure Altitude First", value: "Convert airfield elevation to Pressure Altitude using current QNH before entering any performance chart.", tone: "cyan" },
            { label: "3. Maintain Parallel Guide Lines", value: "Keep interpolation lines strictly parallel to charted reference curves across the entire graph face.", tone: "emerald" },
            { label: "4. Adhere to Operational Boundaries", value: "Never exceed published envelope limits established by V_NE, HIGE/HOGE, or CG charts.", tone: "rose" },
          ],
        },
      ],
      quickCheck: {
        question: "How does a helicopter's V_NE limit behave as pressure altitude increases or OAT gets warmer, and what must you calculate BEFORE entering any POH performance chart?",
        options: [
          "V_NE increases with altitude; enter charts directly with QFE height",
          "V_NE decreases as air density drops (retreating blade stall margin narrows); always calculate Pressure Altitude using current QNH first",
          "V_NE stays constant at all altitudes; enter charts with Indicated Airspeed",
          "V_NE increases in warm air; enter charts with True Altitude",
        ],
        correctIndex: 1,
        explanation:
          "Lower air density at higher pressure altitudes and warmer temperatures reduces the retreating-blade stall margin, progressively lowering V_NE. Always compute Pressure Altitude from current QNH before entering POH charts.",
      },
    },
    {
      id: "FPP_OV_6_3",
      partLabel: "6. POH Performance Graphs & Flight Envelope Navigation",
      sectionCode: "6.3",
      title: "Height-Velocity (H/V) Diagram ('Dead Man's Curve')",
      summary:
        "The POH Height-Velocity diagram defines the combinations of height above ground (AGL) and forward airspeed from which a safe autorotative landing after an engine failure is unlikely.",
      table: {
        caption: "The Two Shaded 'Avoid' Regions on a Helicopter H/V Diagram",
        headers: ["Shaded Avoid Region", "Envelope Coordinates", "Aerodynamic Reason & Risk"],
        rows: [
          [
            "Low-Speed / Medium-Height Region ('The Knee')",
            "Zero to low forward airspeed (~0–40 kt) between ~10 ft and ~300–500 ft AGL",
            "Too high to cushion touchdown with rotor inertia alone, yet too low/slow to establish steady-state autorotation and flare before ground impact",
          ],
          [
            "High-Speed / Very-Low-Height Region",
            "High forward airspeed (> ~50–60 kt) very close to the ground (< ~30–50 ft AGL)",
            "Insufficient height to flare without striking the tail rotor/boom on the ground, resulting in a high-speed ground impact",
          ],
          [
            "Safe Takeoff Corridor",
            "Low hover (3–5 ft) → accelerate smoothly through ETL → climb out cleanly around the 'knee'",
            "Ensures an engine failure at any point permits either a safe hover autorotation or a normal forward-flight autorotation",
          ],
        ],
      },
      callout: {
        type: "caution",
        title: "Density Altitude & Gross Weight Shift the H/V Curve",
        body: "POH H/V diagrams are typically charted at Sea Level ISA and maximum gross weight. High density altitude (such as Johannesburg/Pretoria in summer) expands the shaded avoid zone — requiring even tighter discipline during takeoff and approach.",
      },
      quickCheck: {
        question:
          "Why is hovering out of ground effect at 150 ft AGL with zero airspeed placed inside the shaded 'Avoid' region of the Height-Velocity (H/V) diagram?",
        options: [
          "Because the engine cannot produce enough power to hover at 150 ft.",
          "If the engine fails, the helicopter is too high to cushion the landing with rotor inertia alone, yet too low and slow to establish a full autorotation and flare.",
          "Because retreating blade stall occurs immediately at zero airspeed.",
          "Because tail rotor effectiveness is always zero above 100 ft AGL.",
        ],
        correctIndex: 1,
        explanation:
          "Inside the low-speed/medium-height shaded zone, an engine failure leaves insufficient altitude and airspeed to build steady autorotative airflow and execute a protective flare before touching down.",
      },
    },
    {
      id: "FPP_OV_7_1",
      partLabel: "7. Fuel Weight, Specific Gravity & SACAA VFR Fuel Reserves",
      sectionCode: "7.1",
      title: "Aviation Fuel Mass Calculations, Endurance & Legal Helicopter Reserves",
      summary:
        "Fuel is loaded by volume (litres or US gallons) but affects helicopter performance and CG by MASS (kg or lbs) — linked through Specific Gravity (SG).",
      formulas: [
        {
          label: "Fuel Mass from Volume & Specific Gravity",
          expression: "Mass (kg) = Volume (Litres) × Specific Gravity (SG)",
          note: "AVGAS 100LL: SG ≈ 0.72 (0.72 kg/L or ~6.0 lb/US gal) · Jet A-1: SG ≈ 0.80 (0.80 kg/L or ~6.7 lb/US gal) · 1 US gal = 3.785 L · 1 kg = 2.205 lbs.",
        },
        {
          label: "Endurance & Fuel Required",
          expression: "Endurance (hrs) = Usable Fuel ÷ Fuel Burn Rate   |   Total Fuel = Trip + Alternate + SACAA Reserve + Contingency",
          note: "SACAA CAR Part 91 Helicopter VFR Reserves: 20 minutes at normal cruise speed (Day VFR) · 30 minutes at normal cruise speed (Night VFR).",
        },
      ],
      workedExamples: [
        {
          title: "Helicopter VFR Day Fuel & Mass Calculation",
          problem: "A Robinson R44 burns 55 L/hr of AVGAS 100LL (SG 0.72). Trip time is 1 hr 30 min (Day VFR, no alternate). Calculate minimum legal fuel in litres and kg.",
          steps: [
            { label: "Step 1 · Trip Fuel", calculation: "1.5 hrs × 55 L/hr = 82.5 L" },
            { label: "Step 2 · SACAA Day VFR Helicopter Reserve (20 min)", calculation: "(20 ÷ 60) × 55 L/hr = 18.33 L" },
            { label: "Step 3 · Total Minimum Fuel Volume", calculation: "82.5 L + 18.33 L = 100.83 L (round UP to 101 L)" },
            { label: "Step 4 · Convert Volume to Mass", calculation: "101 L × 0.72 kg/L = 72.7 kg (~160.3 lbs)" },
          ],
          result: "101 Litres (72.7 kg) minimum legal fuel (always add taxi/start/contingency margin!).",
        },
      ],
      quickCheck: {
        question:
          "Under SACAA CAR Part 91, what is the minimum mandatory final fuel reserve for a helicopter conducting a Day VFR flight versus a Night VFR flight (at normal cruise consumption)?",
        options: [
          "45 minutes Day VFR; 60 minutes Night VFR.",
          "20 minutes Day VFR; 30 minutes Night VFR.",
          "10 minutes Day VFR; 20 minutes Night VFR.",
          "30 minutes Day VFR; 45 minutes Night VFR.",
        ],
        correctIndex: 1,
        explanation:
          "SACAA Part 91 specifies a minimum final fuel reserve of 20 minutes at normal cruise for helicopters under Day VFR and 30 minutes under Night VFR (in addition to trip, taxi, and any required alternate fuel).",
      },
    },
    {
      id: "FPP_OV_8_1",
      partLabel: "8. Helicopter Mass & Balance (Longitudinal & Lateral CG) & Performance Hazards",
      sectionCode: "8.1",
      title: "Longitudinal & Lateral Centre of Gravity (CG) & Weight-Shift Math",
      summary:
        "Unlike other aircraft, helicopters hang from a single central rotor mast and MUST stay within BOTH Longitudinal (fore/aft) AND Lateral (left/right) CG envelopes throughout the entire flight — including as fuel burns off!",
      formulas: [
        {
          label: "Core Mass & Balance Equations",
          expression: "Moment = Mass × Arm    |    CG Position = Total Moment ÷ Total Mass",
          note: "Calculate separately for Longitudinal Arm (Station / Inches aft of Datum) and Lateral Arm (Left = Negative −, Right = Positive + from Buttline 0).",
        },
        {
          label: "Weight-Shift Formula (Moving Cargo / Passenger)",
          expression: "ΔCG = (Mass Moved × Distance Moved) ÷ Total Aircraft Mass",
          note: "The CG shifts in the SAME direction that the weight is moved. Remember to check BOTH Takeoff CG and Zero-Fuel / Landing CG!",
        },
      ],
      table: {
        caption: "Consequences of Exceeding Helicopter CG Limits",
        headers: ["Out-of-Limit Condition", "Control & Stability Hazard", "Typical Cause"],
        rows: [
          [
            "CG Too Far FORWARD",
            "Nose-low attitude; pilot runs out of AFT cyclic travel when flaring for landing or hovering in a tailwind",
            "Heavy front-seat occupants with empty aft seats/baggage and low fuel (depending on tank station)",
          ],
          [
            "CG Too Far AFT",
            "Nose-high attitude; pilot runs out of FORWARD cyclic travel in high-speed cruise or steep climb",
            "Heavy rear passengers/baggage with a lightweight solo/front pilot",
          ],
          [
            "CG Out of LATERAL Limit",
            "Excessive fuselage tilt in hover; pilot runs out of opposite lateral cyclic (especially in crosswinds) and risks dynamic rollover",
            "Solo pilot flying without ballast or asymmetric heavy cargo/doors-off configuration",
          ],
        ],
      },
      workedExamples: [
        {
          title: "Helicopter Weight-Shift Calculation",
          problem: "Total helicopter mass = 1,000 kg, CG = 102.0 in. You shift a 25 kg baggage bag 40 inches AFT. Find the new CG.",
          steps: [
            { label: "Step 1 · Apply Weight-Shift Formula", calculation: "ΔCG = (25 kg × 40 in) ÷ 1,000 kg = 1,000 ÷ 1,000 = 1.0 in" },
            { label: "Step 2 · Apply Direction (Aft = +)", calculation: "New CG = 102.0 in + 1.0 in = 103.0 in" },
          ],
          result: "New Longitudinal CG = 103.0 inches aft of datum.",
        },
      ],
      quickCheck: {
        question:
          "What is the primary flight-control hazard if a helicopter is loaded with its Centre of Gravity (CG) forward of the forward POH limit?",
        options: [
          "The pilot may run out of aft cyclic authority during a hover, tailwind approach, or autorotative flare.",
          "The helicopter will automatically enter retreating blade stall at 20 knots.",
          "The pilot will run out of forward cyclic in high-speed cruise.",
          "The main rotor RPM will overspeed continuously.",
        ],
        correctIndex: 0,
        explanation:
          "A forward CG pitches the nose down, requiring continuous aft cyclic to hold level flight or decelerate. In a landing flare or tailwind hover, the pilot can hit the aft cyclic stop with no remaining control authority.",
      },
    },
    {
      id: "FPP_OV_8_2",
      partLabel: "8. Helicopter Mass & Balance (Longitudinal & Lateral CG) & Performance Hazards",
      sectionCode: "8.2",
      title: "Environmental & Operational Performance Hazards",
      summary:
        "Even with perfect POH calculations, real-world hazards — rotor icing, heavy aircraft wake turbulence, wind shear/microbursts, and confined-area recirculation — can instantly erode performance margins.",
      subItemsLayout: "grid-2",
      subItems: [
        {
          badge: "WAKE TURBULENCE",
          title: "Heavy Aircraft Wingtip & Rotor Vortices",
          details: [
            { label: "Worst Generators", value: "Heavy, clean, slow aircraft (and heavy helicopters hovering/air-taxiing)", tone: "rose" },
            { label: "Behaviour", value: "Vortices sink below flight path (~300–500 fpm) and drift downwind near the ground", tone: "amber" },
            { label: "Helicopter Avoidance", value: "Stay ABOVE and UPWIND of a heavy aircraft's flight path; avoid crossing directly behind rotating rotors or departing jets", tone: "emerald" },
          ],
        },
        {
          badge: "WIND SHEAR & CONFINED AREAS",
          title: "Low-Level Wind Shear & Recirculation",
          details: [
            { label: "Wind Shear", value: "Sudden loss of headwind (or tailwind increase) causes immediate airspeed & lift drop → monitor power & airspeed margins closely", tone: "amber" },
            { label: "Confined Area / Pinnacle", value: "Always perform a high & low reconnaissance (wind, obstacles, escape route, power check — HIGE vs HOGE margin before committing!)", tone: "cyan" },
          ],
        },
      ],
      quickCheck: {
        question:
          "When operating a light helicopter near a runway used by heavy jet aircraft, where should you fly to avoid wake turbulence vortices?",
        options: [
          "Directly below and downwind of the heavy aircraft's flight path.",
          "At or above the heavy aircraft's flight path and on the upwind side.",
          "100 ft below the heavy aircraft's rotation point.",
          "Wake turbulence does not affect helicopters.",
        ],
        correctIndex: 1,
        explanation:
          "Wake vortices sink below the generating aircraft's flight path and drift downwind near the surface. Staying at or above the flight path and upwind keeps the helicopter clear of violent vortex roll and downwash.",
      },
    },
  ],
};
