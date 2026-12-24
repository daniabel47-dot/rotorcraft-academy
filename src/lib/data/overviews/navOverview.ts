import type { SubjectOverviewContent } from "@/lib/data/subjectOverviews";

export const NAV_OVERVIEW: SubjectOverviewContent = {
  sequenceNumber: 8,
  code: "NAV_H",
  displayTitle: "Navigation",
  overviewTitle: "Novice Pilot Foundation Primer: Navigation, Magnetism, & Flight Calculations",
  phaseNumber: 4,
  phaseLabel: "Phase 4 · Cross-Country & Skills Test",
  flightExerciseAlignment: "Aligns with Dual & Solo Cross-Country Navigation and Final PPL(H) Flight Test",
  whyThisOrder:
    "Final capstone subject in the sequence — uniting Air Law, Comms, Meteorology, and Flight Planning as you master Earth geometry, compass magnetism, aviation time, aeronautical charts, E6-B wind triangles, and the ICET airspeed cascade before flying solo cross-country.",
  contentStatus: "READY",
  leadSummary:
    "A foundational aviation navigation primer covering Earth geometry and Great Circle vs. Rhumb Line routing, compass variation/deviation and Southern Hemisphere dip errors, astronomical time and legal day/night rules, Lambert's chart projections and South African map symbols, E6-B Triangle of Velocities calculations, and the ICET airspeed hierarchy.",
  flightExerciseLinks: [
    {
      exercise: "Chart Preparation & Route Plotting",
      connection:
        "Applies Lambert's Conformal Conic scale math, South African airspace & obstruction symbols, terrain clearances (+1,000 / +2,000 ft), and True → Magnetic → Compass conversions.",
    },
    {
      exercise: "E6-B Flight Computer & Nav Log Execution",
      connection:
        "Solves the Triangle of Velocities for Heading, Drift, and Groundspeed, applies the ICET airspeed cascade, and converts UTC / LMT / SAST for flight plans and SAAO legal daylight windows.",
    },
    {
      exercise: "In-Flight Compass & Heading Discipline",
      connection:
        "Anticipates Southern Hemisphere magnetic dip errors (SAND acceleration/deceleration & ONUS turning errors) and verifies the ≤ 5° compass deviation limit.",
    },
  ],
  customSections: [
    {
      id: "NAV_OV_1_1",
      partLabel: "1. Fundamentals of Earth Geometry & Coordinate Systems",
      sectionCode: "1.1",
      title: "Earth Shape, Latitude & Longitude Coordinates",
      summary:
        "The Earth is physically an oblate spheroid (flattened at the poles and bulged at the equator due to centrifugal force), though general aviation navigation treats it as a perfect sphere to simplify spherical trigonometry.",
      subItemsLayout: "grid-2",
      subItems: [
        {
          badge: "EARTH DIMENSIONS",
          title: "Oblate Spheroid vs. Perfect Sphere Assumption",
          description:
            "Centrifugal force from Earth's rotation flattens the poles and bulges the equator. Because spherical trigonometry on an oblate spheroid is exceptionally complex, general aviation navigation assumes a perfect sphere.",
          details: [
            { label: "Polar Diameter", value: "4,860.5 nm", tone: "cyan" },
            { label: "Equatorial Diameter", value: "4,883.7 nm", tone: "cyan" },
            {
              label: "Compression Ratio Difference",
              value: "23.2 nm difference between equatorial and polar diameters.",
              tone: "amber",
            },
          ],
        },
        {
          badge: "COORDINATE GRID",
          title: "Latitude (Parallels) & Longitude (Meridians)",
          description:
            "Every geographic position on Earth is fixed by an intersecting grid of east-west parallels and north-south meridians.",
          details: [
            {
              label: "Latitude (Parallels)",
              value:
                "Lines running east-west, parallel to the Equator. Measure position North or South from 00°00'00\" at the Equator to 90°00'00\" N or S at the geographic poles.",
              tone: "emerald",
            },
            {
              label: "Longitude (Meridians)",
              value:
                "Lines running north-south that converge at the geographic poles. Measure position East or West of the Prime Meridian (Greenwich Meridian) from 000°00'00\" to 180°00'00\" E or W.",
              tone: "cyan",
            },
          ],
        },
      ],
      formulas: [
        {
          label: "Angular Subdivisions",
          expression: "1° = 60 minutes (')   |   1' = 60 seconds (\")",
        },
        {
          label: "Nautical Mile Definition",
          expression: "1 minute of Latitude (1') = 1 Nautical Mile (nm)",
          note: "Because parallels are equally spaced along any meridian, latitude scales on charts can always be used directly to measure nautical miles.",
        },
      ],
      quickCheck: {
        question: "What is the compression difference between Earth's Equatorial Diameter (4,883.7 nm) and Polar Diameter (4,860.5 nm)?",
        options: [
          "15.0 nm",
          "23.2 nm",
          "60.0 nm",
          "0 nm — Earth is physically a perfect sphere",
        ],
        correctIndex: 1,
        explanation:
          "4,883.7 nm − 4,860.5 nm = 23.2 nm. Although Earth is an oblate spheroid, general aviation navigation assumes a perfect sphere to simplify calculations.",
      },
    },
    {
      id: "NAV_OV_1_2",
      partLabel: "1. Fundamentals of Earth Geometry & Coordinate Systems",
      sectionCode: "1.2",
      title: "Great Circles, Rhumb Lines & Convergency",
      summary:
        "Understanding the difference between the shortest route over the globe (Great Circle) and a constant-bearing track (Rhumb Line) — and why meridian convergency forces heading changes.",
      table: {
        caption: "Great Circles vs. Rhumb Lines Comparison",
        variant: "comparison",
        headers: ["Feature", "Great Circles", "Rhumb Lines"],
        rows: [
          [
            "Definition",
            "A line formed by a plane passing through the exact center of the Earth, dividing it into two equal halves.",
            "A curved line on Earth's surface that intersects all meridians at the same angle.",
          ],
          [
            "Track Change Properties",
            "Requires continuous heading adjustments due to meridian convergency along the route.",
            "Maintains a constant bearing; no track change is required along the flight path.",
          ],
          [
            "Route Efficiency",
            "Represents the shortest distance between two points; used by aviation companies to save fuel and operational costs. All radio waves follow a Great Circle path.",
            "Results in a longer route of travel compared to a Great Circle path.",
          ],
          [
            "Real-World Examples",
            "The Equator, all lines of longitude (meridians).",
            "All lines of longitude (meridians), all parallels of latitude (including the Equator).",
          ],
        ],
      },
      paragraphs: [
        "Convergency is defined as the geometric convergence of meridians toward the polar regions. It is zero at the Equator and reaches its maximum value at the poles.",
        "Because meridians converge toward the poles, an aircraft flying a Great Circle track crosses each meridian at a slightly different angle and must continuously alter its heading to maintain the shortest flight path over the ground.",
      ],
      keyTerms: [
        {
          term: "Great Circle",
          definition: "Plane passing through Earth's exact center; shortest surface distance between two points and the path followed by all radio waves.",
        },
        {
          term: "Rhumb Line",
          definition: "Line crossing all meridians at a constant angle; constant bearing but longer distance than a Great Circle.",
        },
        {
          term: "Convergency",
          definition: "Geometric convergence of meridians toward the poles (zero at the Equator, maximum at the poles).",
        },
      ],
      quickCheck: {
        question: "Which path do all radio waves travel along, and where is meridian convergency at its minimum?",
        options: [
          "Rhumb Line path; convergency is zero at the poles",
          "Great Circle path; convergency is zero at the Equator",
          "Rhumb Line path; convergency is constant at all latitudes",
          "Great Circle path; convergency is maximum at the Equator",
        ],
        correctIndex: 1,
        explanation:
          "All radio waves travel along a Great Circle path (shortest distance). Meridian convergency is zero at the Equator and reaches its maximum at the geographic poles.",
      },
    },
    {
      id: "NAV_OV_2_1",
      partLabel: "2. Directional Reference & Compass Magnetism Errors",
      sectionCode: "2.1",
      title: "True, Magnetic & Compass North — Variation, Deviation & Swings",
      summary:
        "Translating between True North (geographic pole), Magnetic North (magnetic pole), and Compass North (cockpit instrument) using variation and deviation rules — plus the 7 mandatory compass swing triggers.",
      formulas: [
        {
          label: "Magnetic Variation (True ↔ Magnetic)",
          expression:
            "Variation West = Magnetic Best (True + Var W = Magnetic)   |   Variation East = Magnetic Least (True − Var E = Magnetic)",
          note: "Isogonal Lines connect points of equal magnetic variation; Agonic Lines connect points of zero magnetic variation.",
        },
        {
          label: "Compass Deviation (Magnetic ↔ Compass)",
          expression:
            "Deviation West = Compass Best (Magnetic + Dev W = Compass)   |   Deviation East = Compass Least (Magnetic − Dev E = Compass)",
          note: "Caused by internal aircraft magnetic fields (engines, radios, electrical systems). Maximum allowable compass deviation is 5°.",
        },
      ],
      interactiveCalculator: "COMPASS_HEADING",
      subItemsLayout: "stack",
      subItems: [
        {
          badge: "MANDATORY MAINTENANCE · 7 TRIGGERS",
          title: "The 7 Mandatory Conditions Requiring a Magnetic Compass Swing",
          description:
            "A magnetic compass must be swung (calibrated) to measure and record deviation under all 7 of the following mandatory conditions:",
          details: [
            { label: "1. Initial Setup", value: "On initial installation.", tone: "cyan" },
            { label: "2. Periodic Schedule", value: "At 12-monthly intervals thereafter.", tone: "cyan" },
            {
              label: "3. Exceeding Limit",
              value: "When compass deviation exceeds 5° (maximum allowable limit).",
              tone: "rose",
            },
            { label: "4. New Registration", value: "Prior to placing a newly registered aircraft into service." },
            {
              label: "5. Equipment Changes",
              value: "Immediately after equipment or material affecting the compass is installed, removed, or replaced.",
              tone: "amber",
            },
            { label: "6. Lightning Strike", value: "After the aircraft has been struck by lightning.", tone: "amber" },
            { label: "7. Engine Change", value: "After each engine change." },
          ],
        },
      ],
      keyTerms: [
        {
          term: "Variation",
          definition: "Angular difference between True North and Magnetic North at a given geographic location.",
        },
        {
          term: "Isogonal Line",
          definition: "Chart line connecting points of equal magnetic variation.",
        },
        {
          term: "Agonic Line",
          definition: "Chart line connecting points of zero (0°) magnetic variation.",
        },
        {
          term: "Deviation",
          definition: "Compass error caused by internal aircraft magnetic fields (engines, radios, electrical systems); max allowable limit is 5°.",
        },
      ],
      quickCheck: {
        question: "Your True Heading is 090°T, Magnetic Variation is 20°W, and Compass Deviation is 2°E. What is your Compass Heading?",
        options: [
          "068°C",
          "072°C",
          "108°C",
          "112°C",
        ],
        correctIndex: 2,
        explanation:
          "Variation West = Magnetic Best → 090° + 20° = 110°M. Deviation East = Compass Least → 110° − 2° = 108°C.",
      },
    },
    {
      id: "NAV_OV_2_2",
      partLabel: "2. Directional Reference & Compass Magnetism Errors",
      sectionCode: "2.2",
      title: "Magnetic Dip, Acceleration & Turning Errors",
      summary:
        "Earth's magnetic field lines dip downward toward the poles. To keep the compass card level, the pivot is offset/weighted toward the equator — directly causing acceleration (SAND) and turning (ONUS) errors in the Southern Hemisphere.",
      paragraphs: [
        "Magnetic Dip Mechanism: Earth's magnetic lines of force run parallel to the surface at the equator but dip downward toward the poles. To keep the compass card level in regions of magnetic dip, the compass pivot point is offset or weighted toward the equator (nearer pole).",
        "This uneven weight distribution across the pivot point is what directly induces acceleration/deceleration errors and turning errors whenever airspeed or heading changes.",
      ],
      table: {
        caption: "Compass Acceleration & Turning Errors — Northern vs. Southern Hemisphere",
        variant: "comparison",
        headers: [
          "Error Type",
          "Northern Hemisphere Mnemonic & Meaning",
          "Southern Hemisphere Mnemonic & Meaning",
          "Maximum Error Orientation",
        ],
        rows: [
          [
            "Acceleration / Deceleration Errors",
            "ANDS: Accelerate North / Decelerate South",
            "SAND: Accelerate South / Decelerate North",
            "Maximum on East/West headings; minimum on North/South headings.",
          ],
          [
            "Turning Errors",
            "UNOS: Undershoot North / Overshoot South",
            "ONUS: Overshoot North / Undershoot South",
            "Maximum on North/South headings; minimum on East/West headings.",
          ],
        ],
      },
      scenarioDrill: {
        title: "Southern Hemisphere Compass Error Drill (SAND & ONUS)",
        prompt: "Select a flight maneuver in South Africa (Southern Hemisphere) to verify how the magnetic compass reacts:",
        scenarios: [
          {
            id: "sh-accel",
            label: "Accelerate on 090° / 270°",
            conditionBadge: "SAND · ACCEL",
            actionTitle: "Apparent Turn Toward SOUTH",
            actionDetail:
              "When accelerating on an East or West heading in the Southern Hemisphere, the weighted compass card swings to indicate an apparent turn toward South (SAND: South Accelerate).",
            directionHint: "Max Error on E / W Headings",
          },
          {
            id: "sh-decel",
            label: "Decelerate on 090° / 270°",
            conditionBadge: "SAND · DECEL",
            actionTitle: "Apparent Turn Toward NORTH",
            actionDetail:
              "When decelerating on an East or West heading in the Southern Hemisphere, the compass indicates an apparent turn toward North (SAND: North Decelerate).",
            directionHint: "Max Error on E / W Headings",
          },
          {
            id: "sh-turn-n",
            label: "Turn onto 360° (North)",
            conditionBadge: "ONUS · NORTH",
            actionTitle: "OVERSHOOT North",
            actionDetail:
              "When turning onto a Northerly heading in the Southern Hemisphere, the compass leads the turn — you must roll out PAST (overshoot) the indicated North heading (ONUS: Overshoot North).",
            directionHint: "Max Error on N / S Headings",
          },
          {
            id: "sh-turn-s",
            label: "Turn onto 180° (South)",
            conditionBadge: "ONUS · SOUTH",
            actionTitle: "UNDERSHOOT South",
            actionDetail:
              "When turning onto a Southerly heading in the Southern Hemisphere, the compass lags the turn — you must roll out EARLY (undershoot) before reaching indicated South (ONUS: Undershoot South).",
            directionHint: "Max Error on N / S Headings",
          },
        ],
      },
      callout: {
        type: "exam-tip",
        title: "SACAA Southern Hemisphere Exam Trap",
        body: "Many international textbooks teach ANDS and UNOS (Northern Hemisphere). In South Africa (Southern Hemisphere), always use SAND (South Accelerate / North Decelerate) and ONUS (Overshoot North / Undershoot South).",
      },
      quickCheck: {
        question: "Flying in South Africa (Southern Hemisphere) on a heading of 270°M, you accelerate for cruise. Which way will the magnetic compass appear to turn?",
        options: [
          "Toward North (ANDS)",
          "Toward South (SAND)",
          "It will remain steady because acceleration error is zero on West headings",
          "It will spin continuously until airspeed stabilizes",
        ],
        correctIndex: 1,
        explanation:
          "In the Southern Hemisphere, use SAND (Accelerate South / Decelerate North). Acceleration error is at its maximum on East and West headings.",
      },
    },
    {
      id: "NAV_OV_3_1",
      partLabel: "3. Astronomical Cycles, Time Conversions & Legal Day/Night",
      sectionCode: "3.1",
      title: "Earth's Orbit, Solar Cycles & UTC / LMT / ST Conversions",
      summary:
        "Earth orbits the Sun along the ecliptic plane with a 23.5° axial tilt. Because Earth rotates 360° in 24 hours (15° = 1 hour), aviation converts between Local Mean Time (LMT) and Standard Time (ST) strictly through UTC.",
      subItemsLayout: "grid-2",
      subItems: [
        {
          badge: "ORBITAL GEOMETRY · 23.5° TILT",
          title: "Ecliptic Plane, Aphelion & Perihelion",
          description:
            "Earth orbits the Sun along the ecliptic plane tilted at 23.5° relative to its orbital plane, producing seasons and varying orbital speeds.",
          details: [
            {
              label: "Aphelion",
              value: "Point in Earth's orbit furthest from the Sun, where orbital velocity is slowest.",
              tone: "cyan",
            },
            {
              label: "Perihelion",
              value: "Point in Earth's orbit closest to the Sun, where orbital velocity is fastest.",
              tone: "amber",
            },
          ],
        },
        {
          badge: "ASTRONOMICAL DAYS",
          title: "Apparent Solar, Sidereal & Mean Solar Days",
          description: "Standard time cycles derived from solar and stellar references:",
          details: [
            {
              label: "Apparent Solar Day",
              value: "Measured directly against the Sun; varies in length throughout the year due to orbital eccentricity.",
            },
            {
              label: "Sidereal Day",
              value: "Measured using the Aries Star as a fixed distant reference; equals exactly 23 hours 56 minutes 4 seconds.",
              tone: "cyan",
            },
            {
              label: "Mean Solar Day",
              value: "Standardized average rounded to 24 hours for practical daily timekeeping.",
              tone: "emerald",
            },
          ],
        },
      ],
      formulas: [
        {
          label: "Earth Rotational Rate (Arc to Time)",
          expression: "360° ÷ 24 hours = 15° longitude per 1 hour   (1° = 4 minutes)",
        },
        {
          label: "Aviation Time Standards",
          expression:
            "UTC (Prime Meridian 000° E/W)  |  LMT (Specific Meridian)  |  ST (Legal Regional Time, e.g. SAST = UTC + 2 hours)",
        },
      ],
      callout: {
        type: "caution",
        title: "Golden Time Conversion Rule",
        body: "Never convert directly between Local Mean Time (LMT) and Standard Time (ST); always convert to UTC first (LMT ↔ UTC ↔ ST).",
      },
      interactiveCalculator: "TIME_CONVERSION",
      quickCheck: {
        question: "What is the exact duration of a Sidereal Day (measured against the Aries Star), and what is the mandatory rule when converting LMT to SAST?",
        options: [
          "24 hours 00 minutes; add longitude directly to SAST",
          "23 hours 56 minutes 4 seconds; always convert to UTC first",
          "23 hours 50 minutes 0 seconds; subtract 2 hours directly from LMT",
          "24 hours 04 minutes; convert via Apparent Solar Time",
        ],
        correctIndex: 1,
        explanation:
          "A Sidereal Day is exactly 23h 56m 04s (using the Aries Star). Never convert directly between LMT and ST — always convert through UTC first.",
      },
    },
    {
      id: "NAV_OV_3_2",
      partLabel: "3. Astronomical Cycles, Time Conversions & Legal Day/Night",
      sectionCode: "3.2",
      title: "Twilight, Legal Day/Night Definitions & SAAO Tables",
      summary:
        "Regulatory boundaries separating Legal Day from Legal Night govern when a valid Night Rating is required, based on official astronomical sunrise and sunset tables.",
      table: {
        caption: "Twilight, Daylight & Legal Operational Definitions",
        headers: ["Term", "Exact Regulatory / Astronomical Definition"],
        rows: [
          ["Sunrise", "The precise moment when the first section of the Sun emerges above the horizon."],
          ["Sunset", "The precise moment when the last section of the Sun disappears below the horizon."],
          [
            "Civil Twilight",
            "The duration of time when the center of the Sun is up to 6° below the horizon (occurring before sunrise and after sunset).",
          ],
          [
            "Day (Legal Definition)",
            "The period spanning from 15 minutes before sunrise to 15 minutes after sunset.",
          ],
          [
            "Night (Legal Definition)",
            "The period spanning from 15 minutes after sunset to 15 minutes before sunrise. Operating an aircraft during night requires a valid Night Rating.",
          ],
        ],
      },
      callout: {
        type: "sacaa-note",
        title: "Official Sunrise & Sunset Reference Source",
        body: "Official sunrise and sunset times must be referenced from published astronomical tables, such as the \"Times of Sunrise, Sunset and Local Apparent Noon of the South African Astronomical Observatory\" (SAAO) or equivalent national authority publications.",
      },
      quickCheck: {
        question: "If official SAAO sunset at your destination is 17:40 SAST, at what time does Legal Night begin?",
        options: [
          "17:25 SAST",
          "17:40 SAST",
          "17:55 SAST",
          "18:10 SAST",
        ],
        correctIndex: 2,
        explanation:
          "Legal Night begins 15 minutes after sunset (17:40 + 15 min = 17:55 SAST) and continues until 15 minutes before sunrise. Flying during Legal Night requires a valid Night Rating.",
      },
    },
    {
      id: "NAV_OV_4_1",
      partLabel: "4. Aeronautical Chart Projections, Scale & Map Symbols",
      sectionCode: "4.1",
      title: "Chart Projections, Scale Calculations & Terrain Clearances",
      summary:
        "Projecting Earth's 3D globe onto a 2D chart requires trade-offs. Lambert's Conformal Conic projection is the aviation standard, paired with scale equations and minimum obstacle clearance rules.",
      subItemsLayout: "stack",
      subItems: [
        {
          badge: "CYLINDRICAL PROJECTION",
          title: "Mercator Projection",
          description:
            "Cylindrical projection wrapped around the Equator. Distorts high-latitude regions significantly as scale expands rapidly away from the Equator.",
        },
        {
          badge: "TANGENT CONICAL PROJECTION",
          title: "Simple Conic Projection",
          description:
            "Conical projection tangent to the Earth at a single parallel (the Parallel of Origin).",
        },
        {
          badge: "STANDARD AVIATION PROJECTION",
          title: "Lambert's Conformal Conic Projection",
          description:
            "Conical projection where the cone cuts through the Earth at two standard parallels, making it the standard map projection for aviation navigation.",
          details: [
            {
              label: "Grid & Track Geometry",
              value:
                "Meridians are straight lines converging at the poles; parallels are concentric arcs; Great Circles display as straight lines; Rhumb lines appear as curves arcing toward the Equator.",
              tone: "cyan",
            },
            {
              label: "Scale Behavior",
              value:
                "Scale is exact at the two standard parallels, contracts between them (near the Parallel of Origin), and expands outside of them.",
              tone: "emerald",
            },
            {
              label: "Conformality",
              value: "Angles intersect at 90° (orthomorphic / conformal), preserving true angular bearings.",
              tone: "cyan",
            },
          ],
        },
      ],
      formulas: [
        {
          label: "Chart Scale Equation",
          expression: "Scale = Chart Length ÷ Earth Distance",
        },
        {
          label: "Standard Aviation Unit Equivalencies",
          expression: "1 nm = 1.852 km = 1,852 m = 185,200 cm = 6,080 ft",
        },
        {
          label: "Minimum Flight Altitude Clearances",
          expression:
            "Terrain/Obstacles ≤ 5,000 ft MSL → +1,000 ft clearance   |   Terrain/Obstacles > 5,000 ft MSL → +2,000 ft clearance",
          note: "Minimum vertical clearance above the highest terrain or obstacle within the area.",
        },
      ],
      workedExamples: [
        {
          title: "1:500,000 Aeronautical Chart Distance Calculation",
          problem: "You measure 10 cm between two checkpoints on a 1:500,000 chart. Find the Earth distance in nautical miles.",
          steps: [
            {
              label: "Step 1 · Apply Scale Equation",
              calculation: "Earth Distance = Chart Length × Scale Denominator = 10 cm × 500,000 = 5,000,000 cm",
            },
            {
              label: "Step 2 · Convert cm to Nautical Miles (1 nm = 185,200 cm)",
              calculation: "5,000,000 cm ÷ 185,200 cm/nm = 26.998 nm ≈ 27.0 nm (or 50.0 km)",
            },
          ],
          result: "27.0 nm (50.0 km)",
        },
      ],
      interactiveCalculator: "CHART_SCALE",
      quickCheck: {
        question: "On a Lambert's Conformal Conic chart, where is chart scale exact, and how do Great Circles appear?",
        options: [
          "Exact at the Equator; Great Circles curve away from the poles",
          "Exact at the two standard parallels; Great Circles display as straight lines",
          "Exact between the standard parallels; Rhumb Lines display as straight lines",
          "Exact only at the Parallel of Origin; meridians are parallel vertical lines",
        ],
        correctIndex: 1,
        explanation:
          "On a Lambert's Conformal Conic chart, scale is exact at the two standard parallels (contracting between them and expanding outside), and Great Circles plot as straight lines.",
      },
    },
    {
      id: "NAV_OV_4_2",
      partLabel: "4. Aeronautical Chart Projections, Scale & Map Symbols",
      sectionCode: "4.2",
      title: "Decoding Standardized Aeronautical Chart Symbols",
      summary:
        "Complete visual key for reading South African airspace boundaries, special use areas (FAD/FAR/FAP), reporting points, radio beacons, aerodromes, and terrain/obstruction altitude markings.",
      subItemsLayout: "grid-2",
      subItems: [
        {
          badge: "AIRSPACE CLASSIFICATIONS",
          title: "Controlled Airspace & Route Designators",
          details: [
            {
              label: "Aerodrome Traffic Zone (ATZ)",
              value: "Dotted boundary line (e.g., Pilanesberg ATZ Ground to 7,000 ft Altitude, Class C).",
              tone: "cyan",
            },
            {
              label: "Control Zone (CTR)",
              value: "Dashed boundary line (e.g., Wonderboom CTR Ground to 7,600 ft Altitude, Class C).",
              tone: "cyan",
            },
            {
              label: "TMA & Control Area (CTA)",
              value: "Solid boundary lines.",
            },
            {
              label: "Airways, Advisory & Information Routes",
              value:
                "Airways use route designators (lower airway G665, upper airway UG655). Advisory Routes add a \"D\" suffix (e.g., G655D). Information Routes add an \"F\" suffix.",
              tone: "emerald",
            },
          ],
        },
        {
          badge: "SPECIAL USE AIRSPACES",
          title: "Danger (FAD), Restricted (FAR) & Prohibited (FAP)",
          details: [
            {
              label: "Danger Area (FAD)",
              value: "Demarcated general training or gliding sector.",
              tone: "amber",
            },
            {
              label: "Restricted Area (FAR)",
              value: "Military-managed airspace; requires explicit permission prior to entry.",
              tone: "amber",
            },
            {
              label: "Prohibited Area (FAP)",
              value: "Flight is strictly forbidden under any circumstances.",
              tone: "rose",
            },
          ],
        },
        {
          badge: "REPORTING POINTS & RADIO BEACONS",
          title: "Triangles, NDB, VOR & Co-located VOR/DME",
          details: [
            {
              label: "Compulsory vs. Non-Compulsory Reporting Points",
              value: "Compulsory Reporting Point: Solid black triangle (▲). Non-Compulsory Reporting Point: Open outline triangle (△).",
              tone: "cyan",
            },
            {
              label: "Non-Directional Beacon (NDB)",
              value: "Blue patterned stippled circle with a central dot.",
            },
            {
              label: "VOR & VOR w/ Compulsory Point",
              value: "VOR: Open hexagon with a central dot. VOR with Compulsory Reporting Point: Compass rose ring enclosing a central solid triangle.",
            },
            {
              label: "Co-located VOR/DME",
              value: "Square enclosing a VOR hexagon and central dot.",
              tone: "emerald",
            },
          ],
        },
        {
          badge: "AERODROMES & OBSTRUCTIONS",
          title: "Aerodrome Icons, Customs & Elevation Markings",
          details: [
            {
              label: "Aerodrome Symbols",
              value:
                "No Facilities: Simple open circle. Civilian: Open circle with 4 external perpendicular cross ticks. Military: Concentric double ring. Joint Military & Civilian: Concentric double ring with 4 external perpendicular cross ticks.",
              tone: "cyan",
            },
            {
              label: "Customs Availability",
              value: "Indicated by a broken box around the aerodrome name.",
            },
            {
              label: "Unlighted vs. Lighted Obstructions",
              value:
                "Unlighted: Tower symbol with top elevation AMSL + height in parentheses, e.g. 5500 (1280). Lighted: Tower symbol with light rays from peak, e.g. 4250 (1625).",
              tone: "amber",
            },
            {
              label: "Spot Elevation vs. Maximum Elevation",
              value:
                "Spot Elevation: Solid dot next to elevation, e.g. • 4262. Maximum Elevation: Boxed numeric display showing highest elevation in a chart sector, e.g. [3250].",
              tone: "rose",
            },
          ],
        },
      ],
      quickCheck: {
        question: "On a South African aeronautical chart, what does a concentric double ring with four external perpendicular cross ticks represent, and what does FAP signify?",
        options: [
          "Civilian aerodrome with customs; FAP = Flight Advisory Point",
          "Joint Military & Civilian aerodrome; FAP = Prohibited Area (flight strictly forbidden)",
          "Military-only aerodrome; FAP = Restricted Area requiring military clearance",
          "Co-located VOR/DME; FAP = Final Approach Point",
        ],
        correctIndex: 1,
        explanation:
          "A concentric double ring with four external perpendicular cross ticks denotes a Joint Military & Civilian aerodrome. FAP designates a Prohibited Area where flight is strictly forbidden under any circumstances.",
      },
    },
    {
      id: "NAV_OV_5_1",
      partLabel: "5. Navigation Computer (E6-B) Principles & Airspeed Hierarchy",
      sectionCode: "5.1",
      title: "Triangle of Velocities & E6-B Wind Solutions",
      summary:
        "Solving wind drift and groundspeed on the E6-B flight computer combines three vectors — Air Vector, Wind Vector, and Ground Vector — in a repeatable 4-step mechanical procedure.",
      subItemsLayout: "grid-2",
      subItems: [
        {
          badge: "TRIANGLE OF VELOCITIES",
          title: "The Three Vectors",
          details: [
            { label: "Air Vector", value: "Defined by Aircraft Heading and True Airspeed (TAS).", tone: "cyan" },
            { label: "Wind Vector", value: "Defined by Wind Direction and Wind Velocity (W/V).", tone: "amber" },
            { label: "Ground Vector", value: "Defined by Actual Track over the ground and Groundspeed (GS).", tone: "emerald" },
          ],
        },
        {
          badge: "WIND EFFECTS",
          title: "Drift, Headwind & Tailwind Equations",
          details: [
            {
              label: "Left Wind Effect",
              value: "A wind blowing from the left causes right drift (Heading + Right Drift = Track).",
              tone: "cyan",
            },
            {
              label: "Headwind Component (HWC)",
              value: "Reduces speed over the ground: TAS − HWC = GS.",
              tone: "amber",
            },
            {
              label: "Tailwind Component (TWC)",
              value: "Increases speed over the ground: TAS + TWC = GS.",
              tone: "emerald",
            },
          ],
        },
      ],
      interactiveCalculator: "WIND_TRIANGLE",
      keyPoints: [
        "E6-B Step 1: Align the true wind direction under the True Index on the rotating azimuth scale, and mark the wind speed upward from the center grommet along the centerline using a pencil.",
        "E6-B Step 2: Rotate the azimuth wheel to place the planned True Track directly under the True Index.",
        "E6-B Step 3: Slide the grid plate up or down until the pencil mark rests directly over the target True Airspeed (TAS) line.",
        "E6-B Step 4: Read Groundspeed (GS) directly under the center grommet. Read the drift angle from the pencil mark relative to the grid centerline: right of centerline = Right Drift (HDG = Track + Right Drift Angle); left of centerline = Left Drift (HDG = Track − Left Drift Angle).",
      ],
      quickCheck: {
        question: "In the Triangle of Velocities, which two parameters define the Air Vector, and how does a wind from the left affect an aircraft flying on a fixed heading?",
        options: [
          "Track and Groundspeed; causes left drift",
          "Heading and True Airspeed (TAS); causes right drift (Heading + Right Drift = Track)",
          "Wind Direction and TAS; increases groundspeed",
          "Heading and Indicated Airspeed (IAS); causes zero drift",
        ],
        correctIndex: 1,
        explanation:
          "The Air Vector is defined by Heading and TAS (Ground Vector = Track & GS; Wind Vector = W/V). Wind blowing from the left pushes the helicopter right, causing Right Drift (Heading + Right Drift = Track).",
      },
    },
    {
      id: "NAV_OV_5_2",
      partLabel: "5. Navigation Computer (E6-B) Principles & Airspeed Hierarchy",
      sectionCode: "5.2",
      title: "The Airspeed Hierarchy (ICET Cascade)",
      summary:
        "Cockpit airspeed readings must pass through a strict four-stage correction sequence — IAS → CAS/RAS → EAS → TAS — to remove instrument, position, compressibility, and air density errors.",
      table: {
        caption: "ICET Airspeed Correction Cascade",
        headers: ["Stage", "Airspeed Type", "Errors Removed / Physical Basis"],
        rows: [
          [
            "1 · I",
            "Indicated Airspeed (IAS)",
            "Direct speed read from the cockpit airspeed indicator. Contains position error (disturbed airflow around the pitot tube) and instrument error (manufacturing tolerances).",
          ],
          [
            "2 · C",
            "Calibrated (CAS) / Rectified (RAS)",
            "IAS corrected for position and instrument errors (values published in the Pilot Operating Handbook).",
          ],
          [
            "3 · E",
            "Equivalent Airspeed (EAS)",
            "CAS corrected for air compressibility effects. Compressibility error is only significant above 300 knots; below 300 knots, CAS = EAS.",
          ],
          [
            "4 · T",
            "True Airspeed (TAS)",
            "EAS corrected for ambient air density variations driven by pressure altitude and Outside Air Temperature (OAT).",
          ],
        ],
      },
      callout: {
        type: "flight-link",
        title: "Helicopter Practical Note (< 300 kt)",
        body: "Because helicopters operate well below 300 knots, compressibility error is negligible (CAS = EAS). In practical PPL(H) E6-B calculations, you convert IAS → CAS using the POH table and then apply Pressure Altitude and OAT on the E6-B to obtain TAS.",
      },
      quickCheck: {
        question: "Above what airspeed does compressibility error become significant when converting CAS to EAS, and what factors convert EAS to TAS?",
        options: [
          "Above 100 knots; magnetic variation and wind velocity",
          "Above 300 knots; ambient air density (pressure altitude and OAT)",
          "Above 150 knots; pitot position error and instrument manufacturing tolerance",
          "Compressibility error applies equally at all airspeeds; humidity only",
        ],
        correctIndex: 1,
        explanation:
          "Compressibility error is only significant above 300 knots (below 300 kt, CAS = EAS). EAS is then corrected for air density variations (pressure altitude and OAT) to find True Airspeed (TAS).",
      },
    },
    {
      id: "NAV_OV_6_1",
      partLabel: "6. Practical Helicopter VFR Navigation (1-in-60, PNR, ETP & Lost Procedures)",
      sectionCode: "6.1",
      title: "1-in-60 Rule, PNR, ETP (Critical Point), Top of Descent & 5 C's",
      summary:
        "In-flight cross-country navigation demands rapid mental math to correct off-track drift (1-in-60 Rule), calculate safe turnaround points (PNR & ETP), plan smooth descents, and execute disciplined lost procedures.",
      formulas: [
        {
          label: "The 1-in-60 Rule (Track Error & Closing Angle)",
          expression: "Track Error Angle (TE) = (Dist Off Track ÷ Dist Gone) × 60   |   Closing Angle (CA) = (Dist Off Track ÷ Dist To Go) × 60",
          note: "Total Heading Correction to reach destination = TE + CA. (To merely parallel your planned track, turn by TE only; to intercept destination directly, turn by TE + CA toward track!)",
        },
        {
          label: "Point of No Return (PNR) & Equi-Time Point (ETP / Critical Point)",
          expression: "PNR Distance = (Safe Endurance × GS_out × GS_home) ÷ (GS_out + GS_home)   |   ETP Distance = (Total Dist × GS_home) ÷ (GS_out + GS_home)",
          note: "PNR = furthest point you can fly and still return to departure with legal reserves (depends on SAFE ENDURANCE). ETP = point of equal TIME to return or continue (independent of fuel/endurance!).",
        },
        {
          label: "Top of Descent (TOD) & 3° Rate of Descent",
          expression: "TOD Distance (NM) ≈ (Altitude to Lose in thousands of ft) × 3   |   3° ROD (fpm) ≈ Groundspeed (kt) × 5",
          note: "Example: Losing 3,000 ft at 90 kt GS → start descent ~9 NM out at ~450 fpm.",
        },
      ],
      workedExamples: [
        {
          title: "1-in-60 In-Flight Track Correction",
          problem: "On a 60 NM helicopter leg, after flying 20 NM you pinpoint your position 2 NM LEFT of track (40 NM remaining). What total heading change puts you directly onto destination?",
          steps: [
            { label: "Step 1 · Track Error Angle (TE)", calculation: "TE = (2 NM ÷ 20 NM) × 60 = 6° Left of track" },
            { label: "Step 2 · Closing Angle (CA)", calculation: "CA = (2 NM ÷ 40 NM) × 60 = 3°" },
            { label: "Step 3 · Total Correction", calculation: "6° + 3° = 9° RIGHT (since you drifted LEFT, turn RIGHT)" },
          ],
          result: "Alter heading 9° RIGHT to fly directly to destination.",
        },
      ],
      callout: {
        type: "caution",
        title: "Lost / Unsure of Position Procedure — The 5 C's",
        body: "1. CLIMB (better visibility, VHF radio & radar reception — stay VMC!) · 2. CIRCLE / CONSERVE fuel (reduce to max endurance speed V_Y) · 3. CONFESS (call ATC / FIS early on 121.5 MHz or area frequency — never hide being lost!) · 4. COMMUNICATE (request VDF steer or radar fix) · 5. COMPLY with ATC instructions.",
      },
      quickCheck: {
        question:
          "After flying 30 NM of a 90 NM leg, you discover you are 3 NM RIGHT of your planned track (60 NM remaining). Using the 1-in-60 rule, what total heading alteration takes you directly to your destination?",
        options: [
          "Turn 6° LEFT.",
          "Turn 9° LEFT.",
          "Turn 9° RIGHT.",
          "Turn 3° LEFT.",
        ],
        correctIndex: 1,
        explanation:
          "Track Error (TE) = (3 ÷ 30) × 60 = 6°. Closing Angle (CA) = (3 ÷ 60) × 60 = 3°. Total correction = 6° + 3° = 9° LEFT (toward track, since you drifted right).",
      },
    },
    {
      id: "NAV_OV_7_1",
      partLabel: "7. Radio Navigation Aids, Radar & Practical Chart Plotting",
      sectionCode: "7.1",
      title: "NDB/ADF, VOR, DME, GNSS/GPS & Radar / Transponder Squawk Codes",
      summary:
        "Radio navigation aids back up visual dead reckoning and are heavily tested in SACAA Navigation exams — especially QDM/QDR bearings, VOR radials, VHF line-of-sight range, and transponder emergency squawks.",
      table: {
        caption: "Radio Navigation Aids & Radar — Principles, Frequencies & Errors",
        headers: ["Nav Aid / System", "Band & Principle", "Key Formula / Operational & Exam Facts"],
        rows: [
          [
            "NDB / ADF",
            "LF / MF (190–1,750 kHz); ground-wave non-directional beacon",
            "QDM (Magnetic bearing TO station) = Magnetic Heading + Relative Bearing (RB); QDR = QDM ± 180°. Errors: Night Effect, Coastal Refraction, Mountain Effect, Thunderstorm Static",
          ],
          [
            "VOR",
            "VHF (108.0–117.95 MHz); phase comparison produces 360 magnetic radials FROM station",
            "Line-of-sight range (NM) ≈ 1.23 × (√h_tx + √h_rx). Always remember: a VOR Radial is a Magnetic Bearing FROM the station (QDR)! Check TO/FROM flag on OBS/CDI",
          ],
          [
            "DME",
            "UHF (962–1,213 MHz); measures pulse round-trip time",
            "Measures SLANT RANGE in NM (directly overhead at 6,000 ft AGL, DME reads ~1.0 NM, NOT zero!)",
          ],
          [
            "GNSS / GPS",
            "UHF satellite timing (L1 1575.42 MHz)",
            "Needs 3 satellites for 2D fix, 4 satellites for 3D fix (lat/lon/alt + clock error), 5+ satellites for RAIM integrity monitoring",
          ],
          [
            "Primary Radar vs. SSR & Transponder",
            "Primary = passive echo off airframe; Secondary (SSR) = interrogates aircraft transponder (1030 MHz up / 1090 MHz down)",
            "Mode A = 4-digit squawk ID · Mode C = ID + Pressure Altitude (100 ft increments, ALWAYS referenced to 1013.25 hPa!) · Mode S = selective data-link. Squawks: 7700 Emergency, 7600 Comms Failure, 7500 Hijack, 2000 Uncontrolled VFR",
          ],
        ],
      },
      quickCheck: {
        question:
          "Your helicopter is flying on a Magnetic Heading of 100° and the ADF Relative Bearing (RB) needle points to 050°. What is your Magnetic Bearing TO the NDB (QDM), and what transponder code signals a Radio Communications Failure?",
        options: [
          "QDM 050°; Squawk 7700",
          "QDM 150°; Squawk 7600",
          "QDM 330°; Squawk 7500",
          "QDM 230°; Squawk 2000",
        ],
        correctIndex: 1,
        explanation:
          "QDM = Magnetic Heading + Relative Bearing = 100° + 050° = 150°M. Transponder emergency codes: 7500 = Hijack, 7600 = Radio Failure, 7700 = Emergency (memory aid: '75 taken alive, 76 radio fix, 77 going to heaven').",
      },
    },
    {
      id: "NAV_OV_7_2",
      partLabel: "7. Radio Navigation Aids, Radar & Practical Chart Plotting",
      sectionCode: "7.2",
      title: "Practical Helicopter Route Plotting, PLOG Workflow & Position Fixes",
      summary:
        "Before every cross-country flight, you translate a drawn chart track into an executable Pilot Navigation Log (PLOG) using a strict sequence from True Track to Compass Heading.",
      subItemsLayout: "stack",
      subItems: [
        {
          badge: "6-STEP PLOG WORKFLOW",
          title: "From Chart Line to Cockpit Compass Heading",
          details: [
            { label: "1. Draw Track & Measure True Track (TT)", value: "Measure angle at the MID-MERIDIAN (halfway along the leg) on a Lambert chart to account for meridian convergency.", tone: "cyan" },
            { label: "2. Measure Distance & Check Safety Altitude", value: "Measure NM along the meridian scale (1° lat = 60 NM) and compute Minimum Safe Altitude (highest terrain/obstacle within 5 NM + 1,000 ft, or + 2,000 ft in mountainous terrain).", tone: "amber" },
            { label: "3. Apply Wind Triangle (E6-B)", value: "Combine True Track, TAS, and Wind Velocity (True) to obtain True Heading (TH) and Groundspeed (GS).", tone: "cyan" },
            { label: "4. Apply Variation & Deviation (CDMVT)", value: "True Heading ± Variation ('Variation West, Magnetic Best') → Magnetic Heading ± Compass Deviation → Compass Heading (CH).", tone: "emerald" },
            { label: "5. Compute Leg Time & Fuel", value: "Time (min) = (Distance ÷ GS) × 60 · Fuel = Time × Burn Rate · Mark 10-minute / 10-NM tick marks along the chart track.", tone: "default" },
            { label: "6. En-Route Cross-Checks (Position Fixes)", value: "Plot visual pinpoints, two-bearing fixes (e.g., two VOR radials — remember to plot FROM the station using TRUE bearings after applying station variation!), or VOR/DME fixes.", tone: "emerald" },
          ],
        },
      ],
      quickCheck: {
        question:
          "When plotting a VOR radial onto a 1:500,000 aeronautical chart to determine your helicopter's position fix, how must you convert and draw the radial?",
        options: [
          "Plot the magnetic radial directly toward the station without applying variation.",
          "Convert the Magnetic VOR radial to a TRUE bearing using the VOR station's magnetic variation, then draw the line FROM the VOR station outward.",
          "Add 90° to the radial and draw it from your departure airfield.",
          "Convert using compass deviation only and draw it from magnetic north.",
        ],
        correctIndex: 1,
        explanation:
          "Aeronautical chart meridians are aligned with TRUE North, whereas VOR radials are Magnetic bearings FROM the station. Always convert the VOR radial to a True bearing (using the station's variation) and plot it outward FROM the VOR symbol.",
      },
    },
  ],
};
