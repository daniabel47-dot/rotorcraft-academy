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
      exercise: "E6-B Flight Computer & Runway Analysis",
      connection:
        "Applies E6-B Heading/Track/Unknown Wind/TAS workflows, TORA/TODA/ASDA/LDA declared distances, runway slope %, and >90° tailwind component inversion.",
    },
    {
      exercise: "POH Hover & Airspeed Envelope Checks",
      connection:
        "Uses Parallel Reference Line interpolation on Figure 1-1, HIGE (Figure 1-4), HOGE (Figure 1-5), and V_NE / V_NO charts to stay strictly inside safe operating limits.",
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
      title: "Operational Speed Limits (V-Speeds Reference)",
      summary:
        "Complete reference of all 12 standardized V-speed designations and ASI color-arc limits required for SACAA Flight Planning & Performance exams.",
      table: {
        caption: "Operational Speed Limits (V-Speeds)",
        headers: ["Designation", "Operational Meaning"],
        rows: [
          ["V_NO", "Normal Operating Speed: Upper limit of the normal operating range (top of the Green Arc). Exceeded into the yellow caution range only in smooth air."],
          ["V_NE", "Never Exceed Speed: Absolute structural speed limit, designated by a Red Line on the ASI."],
          ["Blue Line", "Maximum Autorotation Speed: Airspeed selected for optimal power-off glide range and autorotative descent."],
          ["V_y", "Best Rate of Climb: Airspeed producing the greatest altitude gain in the shortest amount of time."],
          ["V_x", "Best Angle of Climb: Airspeed producing the greatest altitude gain over the shortest horizontal ground distance."],
          ["V_FO", "Flap Operating Speed: Speed range where flap deployment is permitted (White Arc)."],
          ["V_FE", "Flap Extension Speed: Maximum speed with flaps fully extended (top of the White Arc)."],
          ["V_LO", "Landing Gear Operating Speed: Maximum speed for extending or retracting landing gear."],
          ["V_LE", "Landing Gear Extended Speed: Maximum speed permitted while flying with landing gear extended and locked."],
          ["V_A", "Manoeuvring Speed: Maximum speed at which full, abrupt control inputs can be made without overstressing the airframe."],
          ["V_SO", "Stalling Speed (Landing Config): Minimum steady flight speed in landing configuration (bottom of the White Arc)."],
          ["V_S", "Stalling Speed (Clean Config): Minimum steady flight speed in clean configuration (bottom of the Green Arc)."],
        ],
      },
      quickCheck: {
        question: "What does V_y achieve compared to V_x, and what does the Blue Line represent on a helicopter ASI?",
        options: [
          "V_y gives greatest altitude gain per horizontal distance; Blue Line is Never Exceed Speed",
          "V_y gives greatest altitude gain in the shortest time (Best Rate of Climb); Blue Line is Maximum Autorotation Speed for optimal glide range",
          "V_y is Manoeuvring Speed; Blue Line is Normal Operating Speed",
          "V_y is Clean Stalling Speed; Blue Line is Flap Extension Speed",
        ],
        correctIndex: 1,
        explanation:
          "V_y = Best Rate of Climb (maximum altitude gain per unit time), V_x = Best Angle of Climb (maximum altitude gain per horizontal distance), and Blue Line = Maximum Autorotation Speed for optimal power-off glide range.",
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
      partLabel: "5. Aerodrome Physical Characteristics & Wind Component Analysis",
      sectionCode: "5.1",
      title: "Runway Characteristics, Declared Distances & Slope Calculations",
      summary:
        "ICAO Annex 14 declared distances (TORA, TODA, ASDA, LDA), stopways, clearways, displaced thresholds, and imperial/metric runway slope math.",
      subItemsLayout: "grid-2",
      subItems: [
        {
          badge: "PHYSICAL SURFACES",
          title: "Runway Length, Stopway, Clearway & Displaced Threshold",
          details: [
            { label: "Physical Runway Length", value: "Paved surface distance measured from threshold to threshold." },
            { label: "Stopway (→ ASDA)", value: "Extra rectangular surface beyond runway end, equal in width & friction to the runway, for decelerating during an aborted takeoff.", tone: "amber" },
            { label: "Clearway (→ TODA)", value: "Obstacle-free area over land/water under airport control for initial climb out — extends up to 75 m either side of centerline, max length = half the runway length.", tone: "cyan" },
            { label: "Displaced Threshold", value: "Threshold located away from the physical runway start, typically to ensure obstacle clearance on final approach." },
          ],
        },
        {
          badge: "ICAO ANNEXURE 14",
          title: "Four Declared Distances",
          details: [
            { label: "TORA (Take-off Run Available)", value: "Runway length declared available and suitable for the ground roll of a taking-off aircraft.", tone: "cyan" },
            { label: "TODA (Take-off Distance Available)", value: "TORA + Clearway.", tone: "emerald" },
            { label: "ASDA (Accelerate-Stop Distance Available)", value: "TORA + Stopway.", tone: "amber" },
            { label: "LDA (Landing Distance Available)", value: "Runway length declared available and suitable for the landing ground roll." },
          ],
        },
      ],
      formulas: [
        {
          label: "Runway Slope Percentage",
          expression: "Runway Slope (%) = (Difference in Threshold Elevations [ft] ÷ Runway Length [ft]) × 100",
          note: "Metric conversion constant: Length in feet = Length in meters ÷ 0.305 m/ft. Upslope increases takeoff distance; downslope increases landing roll.",
        },
      ],
      workedExamples: [
        {
          title: "Imperial Runway Slope (Runway 10 / 28)",
          problem: "RWY 10 Threshold = 2,050 ft, RWY 28 Threshold = 2,095 ft, Runway Length = 5,800 ft.",
          steps: [
            { label: "Step 1 · Elevation Difference", calculation: "2,095 ft − 2,050 ft = 45 ft (rising toward RWY 28)" },
            { label: "Step 2 · Slope Percentage", calculation: "(45 ft ÷ 5,800 ft) × 100 = 0.78% Upslope for RWY 10" },
          ],
          result: "0.78% Upslope (increases takeoff distance)",
        },
        {
          title: "Metric Runway Slope Conversion (Runway 12 / 30)",
          problem: "RWY 12 Threshold = 3,500 ft, RWY 30 Threshold = 3,420 ft, Runway Length = 800 m.",
          steps: [
            { label: "Step 1 · Elevation Difference", calculation: "3,500 ft − 3,420 ft = 80 ft (falling toward RWY 30)" },
            { label: "Step 2 · Convert Meters to Feet (÷ 0.305)", calculation: "800 m ÷ 0.305 m/ft = 2,622.95 ft" },
            { label: "Step 3 · Slope Percentage", calculation: "(80 ft ÷ 2,622.95 ft) × 100 = 3.05% Downslope for RWY 12" },
          ],
          result: "3.05% Downslope (increases landing ground roll)",
        },
      ],
      quickCheck: {
        question: "Under ICAO Annexure 14, what is the maximum length of a Clearway, and which declared distance equals TORA + Stopway?",
        options: [
          "Equal to full runway length; TODA",
          "Up to half the runway length (extending up to 75 m either side of centerline); ASDA",
          "Up to 100 m maximum; LDA",
          "Up to one-quarter runway length; TORA",
        ],
        correctIndex: 1,
        explanation:
          "A Clearway extends up to 75 m on either side of centerline up to a maximum length of half the runway length (defining TODA = TORA + Clearway). ASDA = TORA + Stopway.",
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
      title: "Operational Airspeed Limits (V_NE / V_NO) & Four Golden Rules",
      summary:
        "Rising pressure altitude and warmer OAT reduce air density, progressively lowering retreating-blade stall thresholds and V_NE / V_NO limits across the POH flight envelope.",
      subItemsLayout: "grid-2",
      subItems: [
        {
          badge: "DENSITY-LIMITED SPEEDS",
          title: "V_NE & V_NO Performance Limit Charts",
          details: [
            {
              label: "Why Speed Limits Drop With Altitude & Heat",
              value: "As pressure altitude increases or OAT rises, air density drops — lowering the threshold where retreating blade stall or airframe stress occurs.",
              tone: "amber",
            },
            {
              label: "V_NE (Never Exceed Speed Graph)",
              value: "V_NE limits decrease progressively at higher pressure altitudes and warmer temperatures.",
              tone: "rose",
            },
            {
              label: "V_NO (Normal Operating Speed Graph)",
              value: "V_NO limits also decrease with rising altitude and temperature. Flying above V_NO is restricted to smooth air inside the yellow caution arc.",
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
            { label: "4. Adhere to Operational Boundaries", value: "Never exceed published envelope limits established by V_NE or HOGE charts.", tone: "rose" },
          ],
        },
      ],
      quickCheck: {
        question: "How do helicopter V_NE and V_NO limits behave as pressure altitude increases or OAT gets warmer, and what must you calculate BEFORE entering any POH performance chart?",
        options: [
          "V_NE increases with altitude; enter charts directly with QFE height",
          "Both V_NE and V_NO decrease as air density drops; always calculate Pressure Altitude using current QNH first",
          "V_NE stays constant at all altitudes; enter charts with Indicated Airspeed",
          "V_NO increases in warm air; enter charts with True Altitude",
        ],
        correctIndex: 1,
        explanation:
          "Lower air density at higher pressure altitudes and warmer temperatures reduces the blade stall / airframe stress margin, progressively lowering both V_NE and V_NO. Always compute Pressure Altitude from current QNH before entering POH charts.",
      },
    },
  ],
};
