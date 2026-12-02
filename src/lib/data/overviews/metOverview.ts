import type { SubjectOverviewContent } from "@/lib/data/subjectOverviews";

export const MET_OVERVIEW: SubjectOverviewContent = {
  sequenceNumber: 6,
  code: "MET_H",
  displayTitle: "Meteorology",
  overviewTitle: "Novice Pilot Conceptual Primer: Aviation Meteorology & Atmospheric Physics",
  phaseNumber: 3,
  phaseLabel: "Phase 3 · Cross-Country Weather Prep",
  flightExerciseAlignment: "Aligns with Pre-Flight Weather Briefings, Density Altitude & Mountain Flying",
  whyThisOrder:
    "Studied sixth right before Flight Planning & Navigation so you can master atmospheric physics, ISA deviations, density altitude, altimetry errors, stability, and South African wind systems before flying cross-country.",
  contentStatus: "READY",
  leadSummary:
    "A comprehensive aviation meteorology primer covering atmospheric layers, ISA baselines, temperature and diurnal variations, barometric pressure systems and altimetry calculations, moisture and stability states, and Southern Hemisphere wind mechanics.",
  flightExerciseLinks: [
    {
      exercise: "Daily Weather Briefings & Diurnal Planning",
      connection: "Interprets Stevenson Screen readings, diurnal highs/lows, cloud damping, and synoptic isobar patterns before every flight.",
    },
    {
      exercise: "Highveld Density Altitude & Altimetry Checks",
      connection: "Applies QNH/QFE/QNE settings, Pressure/Density/True Altitude calculations (like Rand Airport FAGM), and Hot-to-Cold / High-to-Low error rules.",
    },
    {
      exercise: "Mountain & Coastal Wind Awareness",
      connection: "Prepares pilots for Southern Hemisphere backing winds, sea/land breezes, anabatic/katabatic flows, Föhn winds, and South African Berg winds.",
    },
  ],
  customSections: [
    {
      id: "MET_OV_1_1",
      partLabel: "1. Fundamentals of the Atmosphere & Standard Conditions",
      sectionCode: "1.1",
      title: "Atmospheric Structure & Heat Transfer Dynamics",
      summary:
        "The atmosphere is a dynamic layer of mixed gases extending beyond 260,000 ft AMSL. Most civil aviation operations take place within its two lowest layers — the troposphere and stratosphere.",
      subItemsLayout: "grid-2",
      subItems: [
        {
          badge: "LAYER 1 · MSL TO TROPOPAUSE",
          title: "Troposphere",
          description:
            "Extends from mean sea level (MSL) to the tropopause (~8 km / 26,000 ft AMSL over the poles; up to 21 km / 70,000 ft AMSL over the equator due to intense solar heating and Earth's rotational centrifugal forces).",
          details: [
            {
              label: "Aviation Profile",
              value:
                "Contains over half of the total atmospheric mass and virtually all weather phenomena. Characterized by a steady decrease in temperature and pressure with altitude plus active vertical and horizontal air movement.",
              tone: "cyan",
            },
          ],
        },
        {
          badge: "LAYER 2 · TROPOPAUSE TO ~160,000 FT",
          title: "Stratosphere",
          description:
            "Extends from the tropopause to approximately 160,000 ft (50 km) AMSL and houses the ozone layer, which shields life by absorbing harmful UV radiation.",
          details: [
            {
              label: "Aviation Profile",
              value:
                "Temperatures increase with altitude due to ozone UV absorption. Air movement is predominantly horizontal with little to no weather formation.",
              tone: "emerald",
            },
          ],
        },
        {
          badge: "LAYER 3 · 50 KM TO 80 KM AMSL",
          title: "Mesosphere",
          description:
            "Located above the stratopause from 50 km to 80 km AMSL. Temperature decreases with altitude due to increasing distance from the Earth's surface.",
          details: [
            {
              label: "Notable Feature",
              value:
                "Weather phenomena are absent except for noctilucent clouds — ice crystal formations visible only at dusk or dawn.",
            },
          ],
        },
        {
          badge: "LAYER 4 · 80 KM TO 700 KM",
          title: "Thermosphere",
          description:
            "Extends from 80 km to 700 km above the surface and contains no water vapor or cloud formations.",
          details: [
            {
              label: "Notable Feature",
              value:
                "Temperatures increase with height due to solar radiation and free-radical electron activity. Home to the aurora borealis and aurora australis.",
            },
          ],
        },
      ],
      paragraphs: [
        "Solar radiation entering the atmosphere is known as insolation (short-wave radiation). Approximately 45% of incoming solar heat reaches and is absorbed by the Earth's surface, which then re-radiates this thermal energy back into the atmosphere as long-wave terrestrial radiation.",
        "Atmospheric circulation is driven by uneven surface heating, forming three primary circulation cells in each hemisphere: equatorial heating causes surface air to rise, diverge aloft toward the poles, cool, sink (subsidence), and flow back along the surface.",
      ],
      table: {
        caption: "Atmospheric Heat Transfer Mechanisms",
        headers: ["Heat Transfer Method", "Physical Mechanism", "Practical Significance for Flying Conditions"],
        rows: [
          [
            "Conduction",
            "Transfer of heat energy via direct contact between molecules.",
            "Direct contact warms surface air particles. Dense surfaces (land) transfer heat rapidly due to close particle proximity, whereas less dense substances (water) heat slowly due to larger intermolecular spacing.",
          ],
          [
            "Convection",
            "Thermal energy transfer via vertical air movement.",
            "Warm surface air expands, becomes less dense, and rises in convective currents up to the tropopause, driving vertical cloud development and thermal turbulence.",
          ],
          [
            "Advection",
            "Thermal energy transfer via horizontal air movement.",
            "Transfers warm or cold air masses laterally across regions, changing local temperatures, airmass characteristics, and surface stability.",
          ],
        ],
      },
      callout: {
        type: "flight-link",
        title: "Intertropical Convergence Zone (ITCZ)",
        body: "A central belt of low pressure and troughs circling the Earth between the Tropics of Cancer and Capricorn where easterly trade winds converge — triggering intense convective activity, heavy cloud formation, and severe weather. Due to Earth's axial tilt, the ITCZ shifts seasonally north and south following the point of highest thermal activity.",
      },
      keyTerms: [
        {
          term: "Insolation",
          definition: "Incoming short-wave solar radiation entering the atmosphere; ~45% reaches and warms the Earth's surface.",
        },
        {
          term: "Terrestrial Radiation",
          definition: "Long-wave thermal energy re-radiated back into the atmosphere from the Earth's heated surface.",
        },
      ],
    },
    {
      id: "MET_OV_1_2",
      partLabel: "1. Fundamentals of the Atmosphere & Standard Conditions",
      sectionCode: "1.2",
      title: "International Standard Atmosphere (ISA) Baseline",
      summary:
        "Because atmospheric conditions fluctuate continuously, ICAO established the International Standard Atmosphere (ISA) as a fixed baseline for calibrating flight instruments, altimetry, and predicting aircraft performance.",
      table: {
        caption: "Official ICAO International Standard Atmosphere (ISA) Parameters",
        headers: ["Parameter", "Standard ISA Value", "Practical Meaning for Pilots"],
        rows: [
          [
            "Sea Level Temperature",
            "+15°C",
            "Baseline surface temperature used to calculate temperature deviations (ISA±).",
          ],
          [
            "Temperature Lapse Rate",
            "-1.98°C per 1,000 ft (up to 36,090 ft / 11 km)",
            "Standard rate at which air cools with height; remains constant at -56.5°C above 36,090 ft.",
          ],
          [
            "Sea Level Pressure",
            "1013.25 hPa (29.92 \"Hg)",
            "Standard altimeter setting for instrument reference and Flight Levels.",
          ],
          [
            "Sea Level Density",
            "1225 g/m³ (1.225 kg/m³)",
            "Reference air density; lower density reduces lift, engine thrust, and rotor/propeller efficiency.",
          ],
          [
            "Gravity",
            "9.8066 m/s²",
            "Constant gravitational acceleration factor used in performance physics.",
          ],
          [
            "Air Composition",
            "Dry and uniform baseline",
            "Standard dry air baseline: 78% Nitrogen, 21% Oxygen, 0.25% Water Vapor, and 0.75% Argon/CO₂/other gases. In the actual atmosphere, water vapor is variable (0%–5% by volume) and drives major weather changes.",
          ],
        ],
      },
    },
    {
      id: "MET_OV_2_1",
      partLabel: "2. Temperature Science & Flight Planning Calculations",
      sectionCode: "2.1",
      title: "Measuring Temperature & Diurnal Variations",
      summary:
        "Accurate temperature measurement is vital for flight planning, density altitude calculations, and performance estimation. Standard weather stations house temperature instruments inside a Stevenson Screen — a white, wooden slatted box positioned 1.2 m to 2.0 m above the ground.",
      paragraphs: [
        "The slatted walls of a Stevenson Screen permit free airflow across the thermometers while shielding them from direct solar insolation and precipitation.",
      ],
      subItemsLayout: "grid-2",
      subItems: [
        {
          badge: "INSTRUMENT 01",
          title: "Dry Bulb Thermometer",
          description:
            "Completely exposed to air inside the screen; uses mercury or dyed alcohol to measure the true Outside Air Temperature (OAT) / ambient temperature. It does not measure moisture content.",
        },
        {
          badge: "INSTRUMENT 02",
          title: "Wet Bulb Thermometer",
          description:
            "Sensitive element covered with a muslin cloth kept moist by a distilled water wick. Evaporative cooling lowers its reading, allowing meteorologists to determine the dew point temperature.",
        },
        {
          badge: "INSTRUMENT 03",
          title: "Minimum Thermometer",
          description:
            "Uses alcohol instead of mercury because alcohol will not freeze at extreme low temperatures. Records the minimum temperature over a 24-hour period.",
        },
        {
          badge: "INSTRUMENT 04",
          title: "Thermograph",
          description:
            "A mechanical recording thermometer that continuously plots ambient temperature variations onto a graph layout.",
        },
      ],
      keyPoints: [
        "Diurnal Minimum Temperature: Occurs ~30 minutes to 1.5 hours after sunrise, when incoming insolation finally equals and begins to exceed outgoing terrestrial radiation.",
        "Diurnal Maximum Temperature: Occurs between 14:00 and 15:00 — even though insolation peaks at solar noon, terrestrial radiation keeps accumulating until the two curves intersect in the early afternoon.",
        "Cloud Cover Damping: Clouds block daytime insolation (lowering max temp) and trap nighttime terrestrial radiation like a blanket (raising min temp), reducing diurnal spread.",
        "Wind Damping: Wind mixes warm surface air with cooler air aloft, also reducing diurnal temperature spread.",
      ],
    },
    {
      id: "MET_OV_2_2",
      partLabel: "2. Temperature Science & Flight Planning Calculations",
      sectionCode: "2.2",
      title: "ISA Temperature & Deviation Calculations",
      summary:
        "For practical PPL flight planning, the standard ISA lapse rate of 1.98°C/1,000 ft is rounded to 2°C/1,000 ft. Use the formulas and live calculator below to compute ISA temperature and deviation.",
      formulas: [
        {
          label: "ISA Temperature at Altitude",
          expression: "ISA Temp = (Altitude / 1,000 × -2°C) + 15°C",
          note: "Valid up to the tropopause (36,090 ft); constant -56.5°C above.",
        },
        {
          label: "ISA Deviation",
          expression: "ISA Deviation = OAT − ISA Temp",
          note: "ISA+ means warmer than standard; ISA− means colder than standard.",
        },
      ],
      interactiveCalculator: "ISA_TEMP",
      workedExamples: [
        {
          title: "Example 1: Finding OAT from an ISA Deviation",
          problem: "Calculate the OAT at 7,500 ft if conditions are ISA +3°C.",
          steps: [
            { label: "Step 1 — Find ISA Temp", calculation: "(7,500 / 1,000) × (-2°C) + 15°C = -15°C + 15°C = 0°C" },
            { label: "Step 2 — Apply Deviation", calculation: "OAT = 0°C + 3°C = +3°C" },
          ],
          result: "OAT = +3°C",
        },
        {
          title: "Example 2: Determining ISA Deviation from Known OAT",
          problem: "Calculate the ISA deviation at 11,500 ft if the actual OAT is -15°C.",
          steps: [
            { label: "Step 1 — Find ISA Temp", calculation: "(11,500 / 1,000) × (-2°C) + 15°C = -23°C + 15°C = -8°C" },
            { label: "Step 2 — Calculate Deviation", calculation: "ISA Deviation = -15°C − (-8°C) = -7°C" },
          ],
          result: "ISA −7°C (7°C colder than standard)",
        },
      ],
      quickCheck: {
        question: "At 6,000 ft AMSL, the Outside Air Temperature (OAT) is +13°C. What is the ISA deviation?",
        options: ["ISA −10°C", "ISA +3°C", "ISA +10°C", "ISA +13°C"],
        correctIndex: 2,
        explanation:
          "ISA Temp at 6,000 ft = (6 × -2°C) + 15°C = +3°C. ISA Deviation = OAT (+13°C) − ISA Temp (+3°C) = ISA +10°C.",
      },
    },
    {
      id: "MET_OV_3_1",
      partLabel: "3. Pressure Systems, Altimetry & Aircraft Performance",
      sectionCode: "3.1",
      title: "Units of Pressure & Barometric Instrumentation",
      summary:
        "Atmospheric pressure is the force exerted on the Earth's surface by a column of air under gravity. Pilots convert seamlessly between hectopascals (hPa), inches of mercury (\"Hg), and pounds per square inch (psi).",
      keyPoints: [
        "Standard Sea Level Pressure Equivalents: 1013.25 hPa = 29.92 \"Hg = 14.7 psi",
        "Quick Conversion Factor: 1 \"Hg ≈ 34 hPa",
      ],
      table: {
        caption: "Mercury vs. Aneroid Barometer Comparison",
        headers: ["Barometer Type", "Mechanism", "Primary Use", "Advantages & Disadvantages"],
        rows: [
          [
            "Mercury Barometer",
            "Measures the height of a liquid mercury column inside a glass tube. Atmospheric pressure acting on an open mercury reservoir forces mercury up or down the tube.",
            "Fixed weather stations for baseline observations.",
            "Advantage: Extremely accurate. Disadvantage: Bulky, difficult to transport, and complex to read accurately.",
          ],
          [
            "Aneroid Barometer",
            "Uses a sealed, partially evacuated metallic capsule (aneroid cell) that expands under low pressure and contracts under high pressure. Mechanical linkages convert expansion to dial movement.",
            "Flight deck altimeters and portable weather units.",
            "Advantage: Highly portable, compact, and easy to read. Disadvantage: Less accurate than a mercury barometer.",
          ],
        ],
      },
    },
    {
      id: "MET_OV_3_2",
      partLabel: "3. Pressure Systems, Altimetry & Aircraft Performance",
      sectionCode: "3.2",
      title: "Pressure Systems & Isobaric Patterns",
      summary:
        "Lines connecting points of equal atmospheric pressure on a weather map are called isobars (typically depicted in QNH). Lines showing pressure change over time are called isallobars.",
      table: {
        caption: "High Pressure vs. Low Pressure Systems (Southern Hemisphere)",
        variant: "comparison",
        headers: ["System Feature", "High Pressure (Anti-Cyclone)", "Low Pressure (Cyclone / Depression)"],
        rows: [
          ["Southern Hemisphere Rotation", "Anti-clockwise", "Clockwise"],
          ["Vertical Air Movement", "Subsiding / Sinking air", "Rising air / Convective currents"],
          ["Surface Circulation", "Divergence (flowing outward)", "Convergence (flowing inward)"],
          ["Associated Weather", "Stable, fine, dry weather", "Unstable, bad weather, rain, storm activity"],
          [
            "Clouds & Visibility",
            "Little to no cloud (subsidence warms air); hazy in dry air, fog risk in humid air.",
            "Extensive cloud cover (surface to tropopause); good visibility except inside precipitation.",
          ],
          ["Isobar Spacing & Winds", "Isobars spaced far apart; light winds.", "Isobars tightly packed; strong winds."],
        ],
      },
      subItemsLayout: "grid-2",
      subItems: [
        {
          badge: "ISOBARIC STRUCTURE",
          title: "Ridge of High Pressure",
          description:
            "A 'V'-shaped wedge of high pressure (sinking air) extending outward into an area of lower pressure.",
        },
        {
          badge: "ISOBARIC STRUCTURE",
          title: "Trough of Low Pressure",
          description:
            "A sharp 'V'-shaped wedge of low pressure (rising air) extending outward into an area of higher pressure.",
        },
        {
          badge: "ISOBARIC STRUCTURE",
          title: "Col Area (Saddleback)",
          description:
            "A neutral region between two opposing highs and two opposing lows with light, variable winds. Brings fine weather with afternoon thunderstorm risk in summer, and fog / low stratus in winter. (Distinct from a Cut-Off Low).",
        },
        {
          badge: "WIND DRIVER",
          title: "Pressure Gradient",
          description:
            "The horizontal rate of pressure change per unit distance. Steep gradient = tightly packed isobars = strong winds. Shallow gradient = widely spaced isobars = light winds.",
        },
      ],
    },
    {
      id: "MET_OV_3_3",
      partLabel: "3. Pressure Systems, Altimetry & Aircraft Performance",
      sectionCode: "3.3",
      title: "Altimeter Q-Codes & Altitude Definitions",
      summary:
        "Setting the correct barometric subscale (QFE, QNH, Regional QNH, or QNE) determines what vertical reference your altimeter displays on the ground and in flight.",
      table: {
        caption: "Barometric Q-Code Reference Table",
        headers: ["Code", "Reference Baseline & Setting", "Altimeter Indication (Ground & Flight)"],
        rows: [
          [
            "QFE",
            "Barometric pressure measured directly at aerodrome level.",
            "Ground: Reads zero feet. Flight: Indicates height above aerodrome level (AGL), referencing the airfield rather than surrounding terrain.",
          ],
          [
            "QNH",
            "Barometric pressure measured at aerodrome level, reduced to MSL using the ISA formula.",
            "Ground: Reads official aerodrome elevation. Flight: Indicates altitude above Mean Sea Level (AMSL). Standard setting below transition altitude.",
          ],
          [
            "Regional QNH",
            "Lowest forecast QNH setting within a designated geographic region.",
            "Ground & Flight: Reads lower than actual AMSL altitude, intentionally creating a safety margin over terrain when station QNH is unavailable.",
          ],
          [
            "QNE",
            "Standard baseline pressure setting of 1013.25 hPa (29.92 \"Hg).",
            "Ground & Flight: Indicates Pressure Altitude / Flight Levels. Used when operating above transition altitude/level.",
          ],
        ],
      },
      subItemsLayout: "stack",
      subItems: [
        {
          badge: "STANDARD ALTITUDES",
          title: "The 5 Core Aviation Altitude Definitions",
          details: [
            { label: "Indicated Altitude", value: "The altitude reading displayed on the altimeter dial when set to local QNH." },
            { label: "Absolute Altitude (AGL)", value: "The exact physical height of the aircraft above the terrain directly beneath it." },
            { label: "True Altitude (AMSL)", value: "The exact physical position of the aircraft above Mean Sea Level (indicated altitude corrected for non-standard temperature and pressure errors)." },
            { label: "Pressure Altitude", value: "The height of the aircraft above the standard datum plane (1013.25 hPa).", tone: "cyan" },
            {
              label: "Density Altitude ('The Silent Killer')",
              value:
                "Pressure altitude corrected for non-standard temperature — the altitude at which aircraft performance 'feels' like it is operating. Because density decreases as temperature rises, high density altitude severely reduces engine power, rotor/propeller efficiency, and lift.",
              tone: "amber",
            },
          ],
        },
      ],
    },
    {
      id: "MET_OV_3_4",
      partLabel: "3. Pressure Systems, Altimetry & Aircraft Performance",
      sectionCode: "3.4",
      title: "Operational Altimetry & Altimeter Error Rules",
      summary:
        "Master Pressure Altitude, Density Altitude, and True Altitude calculations — and internalize the 'Hot to Cold' and 'High to Low' error rules to maintain safe terrain clearance.",
      formulas: [
        {
          label: "Pressure Altitude (30 ft/hPa rule; exact 27 ft/hPa)",
          expression: "Pressure Altitude = Elevation ± (|1013 − QNH| × 30)",
          note: "If QNH > 1013 hPa, SUBTRACT; if QNH < 1013 hPa, ADD.",
        },
        {
          label: "Density Altitude (120 ft per 1°C ISA Deviation)",
          expression: "Density Altitude = Pressure Altitude + (ISA Deviation × 120 ft)",
        },
        {
          label: "True Altitude Correction (4% per 1°C per 1,000 ft)",
          expression: "True Altitude = Indicated Altitude ± [4 × (Indicated Alt / 1,000) × ISA Deviation]",
        },
      ],
      interactiveCalculator: "ALTIMETRY",
      workedExamples: [
        {
          title: "Worked Example 1: Density Altitude at Rand Airport (FAGM)",
          problem: "Elevation = 5,480 ft, local QNH = 1018 hPa, OAT = +38°C.",
          steps: [
            { label: "Step 1 — Pressure Altitude", calculation: "ΔhPa = |1018 − 1013| = 5 hPa. Since QNH > 1013, subtract: 5,480 − (5 × 30) = 5,330 ft" },
            { label: "Step 2 — ISA Temp at PA", calculation: "(5,330 / 1,000) × (-2°C) + 15°C = -10.66°C + 15°C ≈ +4.5°C" },
            { label: "Step 3 — ISA Deviation", calculation: "+38°C − (+4.5°C) = +33.5°C (warmer than standard)" },
            { label: "Step 4 — Apply 120 ft/°C Rule", calculation: "Correction = 33.5 × 120 ft = +4,020 ft → DA = 5,330 + 4,020 = 9,350 ft" },
          ],
          result: "Density Altitude = 9,350 ft (helicopter performs as if airfield were at 9,350 ft!)",
        },
        {
          title: "Worked Example 2: True Altitude Correction",
          problem: "Indicated Altitude = 8,000 ft with OAT = -16°C.",
          steps: [
            { label: "Step 1 — ISA Temp at 8,000 ft", calculation: "(8 × -2°C) + 15°C = -1°C" },
            { label: "Step 2 — ISA Deviation", calculation: "-16°C − (-1°C) = -15°C" },
            { label: "Step 3 — Calculate Correction", calculation: "4 × 8 × (-15) = -480 ft" },
            { label: "Step 4 — Find True Altitude", calculation: "8,000 ft − 480 ft = 7,520 ft" },
          ],
          result: "True Altitude = 7,520 ft (480 ft LOWER than indicated!)",
        },
      ],
      callout: {
        type: "caution",
        title: "Critical Altimeter Error Rules (Terrain Clearance)",
        body: "'Hot to Cold, don't be bold': Cold air contracts, compressing pressure levels so your altimeter OVERREADS (you are lower than indicated). 'High to Low, careful go': Flying from high pressure into lower pressure without resetting QNH also causes the altimeter to OVERREAD — putting you physically closer to terrain.",
      },
      quickCheck: {
        question: "You fly from a High-pressure region (1024 hPa) into a Low-pressure region (1008 hPa) without resetting your altimeter subscale. How does your actual True Altitude compare to your Indicated Altitude?",
        options: [
          "True Altitude is HIGHER than Indicated Altitude",
          "True Altitude is LOWER than Indicated Altitude (the altimeter overreads)",
          "They remain identical as long as OAT stays at +15°C",
          "The altimeter freezes at the transition altitude",
        ],
        correctIndex: 1,
        explanation:
          "'High to Low, careful go': without resetting to the lower local QNH, your altimeter overreads — meaning your aircraft's actual physical altitude is lower than indicated.",
      },
    },
    {
      id: "MET_OV_4_1",
      partLabel: "4. Moisture, Humidity, Airmasses & Stability",
      sectionCode: "4.1",
      title: "Phase Changes of Water & Saturation Processes",
      summary:
        "Water changes between solid, liquid, and gas by absorbing or releasing latent heat — directly governing cloud formation, fog, frost, and hazardous airframe icing.",
      table: {
        caption: "Water Phase Changes & Latent Heat Action",
        headers: ["Phase Change", "Process Description", "Latent Heat Action", "Aviation Significance"],
        rows: [
          ["Evaporation", "Liquid → Gas", "Absorbed (Cooling effect)", "Occurs above absolute zero; rate increases at higher temperatures."],
          ["Melting", "Solid → Liquid", "Absorbed (Cooling effect)", "Thermal absorption during ice dissipation."],
          ["Sublimation", "Solid → Gas (direct)", "Absorbed (Cooling effect)", "Direct phase transition without entering liquid state."],
          ["Deposition", "Gas → Solid (direct)", "Released (Warming effect)", "Primary process in the formation of frost, hail, and structural airframe icing."],
          ["Condensation", "Gas → Liquid", "Released (Warming effect)", "Requires hygroscopic condensation nuclei (dust, salt). Forms cloud droplets and fog when air cools below dew point."],
          ["Freezing", "Liquid → Solid", "Released (Warming effect)", "Requires freezing nuclei. Supercooled water droplets freeze rapidly upon impacting an airframe structure."],
        ],
      },
      callout: {
        type: "caution",
        title: "Supercooled Water Droplets & Structural Icing",
        body: "Water droplets can remain liquid below 0°C as supercooled water droplets. An aircraft flying through supercooled clouds acts as a freezing nucleus — triggering instant freezing upon impact and severe structural/rotor icing.",
      },
      keyPoints: [
        "1. Advection: Warm, moist air moves horizontally over a cold surface.",
        "2. Mixing: Warm air blends with cooler air masses.",
        "3. Radiation: Air in direct contact with the ground cools overnight via terrestrial radiation loss.",
        "4. Adiabatic Uplift: Rising air expands under lower pressure at altitude, cooling adiabatically.",
      ],
    },
    {
      id: "MET_OV_4_2",
      partLabel: "4. Moisture, Humidity, Airmasses & Stability",
      sectionCode: "4.2",
      title: "Relative Humidity & Dew Point Relationships",
      summary:
        "Relative humidity expresses how close air is to saturation as a percentage, while the dew point temperature directly reflects absolute moisture content and signals when cloud, fog, or frost will form.",
      formulas: [
        {
          label: "Relative Humidity (%)",
          expression: "RH (%) = (Actual Water Vapour in Air / Maximum Possible Water Vapour) × 100",
        },
      ],
      keyPoints: [
        "Dew Point Temperature: The temperature to which air must be cooled at constant pressure and moisture content to reach 100% saturation.",
        "Moisture Link: The higher the absolute moisture content of an airmass, the higher its dew point temperature.",
        "Condensation Trigger: When Ambient Temperature = Dew Point Temperature, relative humidity reaches 100% and condensation occurs.",
        "Frost Trigger: If the dew point is below 0°C when saturation occurs, deposition forms frost instead of liquid dew.",
      ],
    },
    {
      id: "MET_OV_4_3",
      partLabel: "4. Moisture, Humidity, Airmasses & Stability",
      sectionCode: "4.3",
      title: "Airmass Classification & Surface Modification",
      summary:
        "An airmass is a large body of air with relatively uniform temperature and moisture acquired over a stagnant source region (polar ice caps, tropical oceans, or dry deserts) that modifies as it moves over new terrain.",
      subItemsLayout: "grid-2",
      subItems: [
        {
          badge: "Pc · POLAR CONTINENTAL",
          title: "Cold Land Origin",
          description: "Very cold, stable, and dry.",
        },
        {
          badge: "Pm · POLAR MARITIME",
          title: "Cold Ocean Origin",
          description: "Cold and stable at source; low absolute humidity but high relative humidity.",
        },
        {
          badge: "Tm · TROPICAL MARITIME",
          title: "Warm Ocean Origin",
          description: "Warm and stable, with high absolute humidity and moderate relative humidity.",
        },
        {
          badge: "Tc · TROPICAL CONTINENTAL",
          title: "Warm Land Origin",
          description: "Warm with low relative humidity, bringing clear, dry weather and generally good visibility.",
        },
      ],
      table: {
        caption: "Surface Modification as an Airmass Migrates",
        variant: "comparison",
        headers: ["Passing Over a Warmer Surface", "Passing Over a Colder Surface"],
        rows: [
          [
            "Heated from below → air expands and rises in convective currents.",
            "Cooled from below → suppresses vertical air movement.",
          ],
          [
            "Becomes UNSTABLE; relative humidity drops and surface visibility improves.",
            "Becomes STABLE; relative humidity increases and subsiding tendencies prevail.",
          ],
          [
            "Develops cumuliform clouds, showers, and turbulence if moisture is present.",
            "Increases risks of fog, haze, and low stratiform clouds.",
          ],
        ],
      },
      paragraphs: [
        "Modification speed depends on transit speed (slower airmasses modify more completely), mechanical lifting/sinking over terrain, and diurnal temperature cycles over land.",
      ],
    },
    {
      id: "MET_OV_4_4",
      partLabel: "4. Moisture, Humidity, Airmasses & Stability",
      sectionCode: "4.4",
      title: "Lapse Rates & Atmospheric Stability States",
      summary:
        "Comparing the actual Environmental Lapse Rate (ELR) against the Dry (DALR) and Saturated (SALR) adiabatic lapse rates reveals whether displaced air will continue rising (unstable) or sink back (stable).",
      keyPoints: [
        "Dry Adiabatic Lapse Rate (DALR): 3.0°C / 1,000 ft — cooling rate of rising unsaturated air.",
        "Saturated Adiabatic Lapse Rate (SALR): 1.5°C / 1,000 ft — lower than DALR because condensation releases latent heat, warming the air parcel and offsetting expansion cooling.",
        "Environmental Lapse Rate (ELR): Actual measured rate of temperature change with height in a stationary atmosphere (ISA baseline is 1.98°C / 1,000 ft).",
        "Isotherm: Stable layer where temperature stays constant with height (0°C change).",
        "Inversion: Extremely stable thermal layer where temperature increases with height.",
      ],
      scenarioDrill: {
        title: "Interactive Stability Classifier",
        prompt: "Select an Environmental Lapse Rate (ELR) regime to see how the atmosphere behaves in flight:",
        scenarios: [
          {
            id: "abs-instability",
            label: "ELR > 3.0°C / 1,000 ft",
            conditionBadge: "ELR > DALR",
            actionTitle: "Absolute Instability",
            actionDetail:
              "Lifted air stays warmer and less dense than surrounding air and keeps rising automatically. Expect upward convection, turbulent flight, cumuliform clouds, surface mirages, and good visibility.",
            directionHint: "Cumuliform • Turbulent • Good Vis",
          },
          {
            id: "cond-stability",
            label: "1.5°C – 3.0°C / 1,000 ft",
            conditionBadge: "SALR < ELR < DALR",
            actionTitle: "Conditional Stability",
            actionDetail:
              "Atmosphere remains stable while air is dry (unsaturated), but flips to UNSTABLE once the air becomes saturated and cools at the slower SALR.",
            directionHint: "Stable if Dry • Unstable if Saturated",
          },
          {
            id: "abs-stability",
            label: "ELR < 1.5°C / 1,000 ft",
            conditionBadge: "ELR < SALR",
            actionTitle: "Absolute Stability",
            actionDetail:
              "Lifted air cools faster than surrounding air and sinks back to its origin. Expect smooth flight, stratiform clouds, fog, drizzle, and poor visibility.",
            directionHint: "Stratiform • Smooth • Poor Vis",
          },
          {
            id: "inversion",
            label: "Temp Increases w/ Height",
            conditionBadge: "INVERSION LAYER",
            actionTitle: "Extreme Stability (Inversion)",
            actionDetail:
              "A thermal lid trapping smoke, haze, moisture, and pollutants below the inversion layer — producing very smooth air but reduced visibility and fog/stratus risks.",
            directionHint: "Thermal Lid • Trapped Haze/Fog",
          },
        ],
      },
      table: {
        caption: "Atmospheric Stability Reference Table",
        headers: ["Stability State", "Lapse Rate Criteria", "Air Tendency & In-Flight Conditions"],
        rows: [
          [
            "Absolute Instability",
            "ELR > DALR (> 3.0°C / 1,000 ft)",
            "Lifted air remains warmer and less dense than surrounding air, continuing to rise automatically. Features upward convection, turbulent flight, cumuliform clouds, surface mirages, and good visibility.",
          ],
          [
            "Absolute Stability",
            "ELR < SALR (< 1.5°C / 1,000 ft)",
            "Lifted air cools faster than surrounding air and sinks back toward its origin. Suppresses convection; features smooth flight, stratiform clouds, fog, drizzle, and poor visibility.",
          ],
          [
            "Conditional Stability",
            "SALR < ELR < DALR (1.5°C to 3.0°C / 1,000 ft)",
            "Atmosphere remains stable if air is dry (unsaturated), but becomes unstable if air becomes fully saturated.",
          ],
        ],
      },
      quickCheck: {
        question: "Why is the Saturated Adiabatic Lapse Rate (1.5°C/1,000 ft) lower than the Dry Adiabatic Lapse Rate (3.0°C/1,000 ft)?",
        options: [
          "Saturated air is heavier and cannot expand as quickly",
          "Condensation releases latent heat into the rising air parcel, partially offsetting adiabatic expansion cooling",
          "Water vapour absorbs incoming solar insolation during ascent",
          "Coriolis force slows the vertical ascent of saturated air",
        ],
        correctIndex: 1,
        explanation:
          "As saturated air rises and water vapour condenses into cloud droplets, latent heat is released — warming the parcel and reducing its net cooling rate from 3.0°C to ~1.5°C per 1,000 ft.",
      },
    },
    {
      id: "MET_OV_5_1",
      partLabel: "5. Wind Mechanics & Local Wind Systems",
      sectionCode: "5.1",
      title: "Primary Wind Forces & Southern Hemisphere Rules",
      summary:
        "Wind is horizontal air movement driven by pressure gradients striving for equilibrium — shaped by Earth's Coriolis deflection and surface friction below 2,000 ft AGL.",
      subItemsLayout: "grid-2",
      subItems: [
        {
          badge: "FORCE 01",
          title: "Pressure Gradient Force (PGF)",
          description:
            "The initiating force accelerating air directly from High pressure toward Low pressure, acting perpendicular to isobars.",
        },
        {
          badge: "FORCE 02",
          title: "Coriolis Force",
          description:
            "Apparent deflecting force caused by Earth's rotation. Deflects moving air to the LEFT in the Southern Hemisphere and to the RIGHT in the Northern Hemisphere. Zero at the equator; maximum at the poles.",
        },
        {
          badge: "ALOFT",
          title: "Geostrophic Wind",
          description:
            "Theoretical wind resulting from an exact balance between PGF and Coriolis force, blowing parallel to straight isobars at altitude.",
        },
        {
          badge: "BELOW 2,000 FT AGL",
          title: "Surface Friction",
          description:
            "Trees, structures, and terrain slow surface wind speed, weakening Coriolis force and causing surface winds to turn across isobars toward low pressure.",
        },
      ],
      keyPoints: [
        "Ferrell's Law: Standing with your back to high pressure, wind is deflected to the LEFT in the Southern Hemisphere (and RIGHT in the Northern Hemisphere).",
        "Buys Ballot's Law: Standing with your back to the wind, LOW pressure lies to your RIGHT in the Southern Hemisphere (and to your LEFT in the Northern Hemisphere).",
        "Altitude Wind Behaviour (Southern Hemisphere): Wind speed increases with altitude as friction decreases, and wind BACKS (turns anti-clockwise) with an increase in altitude.",
        "Veering vs. Backing: Veering = clockwise change in wind direction; Backing = anti-clockwise change in wind direction.",
      ],
      quickCheck: {
        question: "In the Southern Hemisphere (South Africa), if you stand with your back to the wind (Buys Ballot's Law), where is the Low-pressure centre located, and how does wind direction change as you climb above the friction layer?",
        options: [
          "Low pressure is to your LEFT; wind veers (turns clockwise) with altitude",
          "Low pressure is to your RIGHT; wind backs (turns anti-clockwise) with altitude",
          "Low pressure is directly ahead; wind direction does not change with altitude",
          "Low pressure is to your RIGHT; wind veers (turns clockwise) with altitude",
        ],
        correctIndex: 1,
        explanation:
          "In the Southern Hemisphere, Buys Ballot's Law places Low pressure to your RIGHT when your back is to the wind, and as friction decreases with altitude, wind speed increases and direction backs (turns anti-clockwise).",
      },
    },
    {
      id: "MET_OV_5_2",
      partLabel: "5. Wind Mechanics & Local Wind Systems",
      sectionCode: "5.2",
      title: "Local Wind Phenomena Comparison",
      summary:
        "Differential heating of land, water, and mountainous terrain creates localized wind systems — including South Africa's Berg winds and severe katabatic downdraughts.",
      table: {
        caption: "Local & Regional Wind Systems Reference Table",
        headers: ["Local Wind Type", "Timing & Conditions", "Physical Mechanism & Direction", "Relative Intensity & Hazards"],
        rows: [
          [
            "Sea Breeze (Onshore)",
            "Daytime; clear sunny conditions.",
            "Land heats faster than sea. Low pressure forms over land; dense sea air flows onshore (Sea → Land).",
            "Gentle to moderate; provides coastal cooling.",
          ],
          [
            "Land Breeze (Offshore)",
            "Nighttime; post-sunset cooling.",
            "Land loses heat faster than sea. High pressure forms over land; air flows offshore (Land → Sea).",
            "Typically lighter than daytime sea breezes.",
          ],
          [
            "Anabatic Wind",
            "Daytime / Summer; sunny valley slopes.",
            "Sunlight warms valley slopes via conduction. Air expands, decreases in density, and flows up the slope (Up-slope flow).",
            "Mild (10–30 knots). Can trigger cumulus clouds and orographic thunderstorms at mountain peaks.",
          ],
          [
            "Katabatic Wind",
            "Night / Post-sunset; clear cold nights over snow/ice.",
            "Air over high terrain cools rapidly, becomes dense and heavy, and slides down slopes under gravity (Down-slope flow).",
            "High Intensity (speeds up to 100 knots). Much stronger than anabatic winds; severe down-draft hazards.",
          ],
          [
            "Föhn Wind",
            "Moist air flowing over a mountain barrier.",
            "Moist air ascends windward side (cooling at DALR then SALR, raining out moisture). Dry air descends leeward side, warming rapidly at dry DALR.",
            "Warm, dry, down-slope wind on the leeward side of mountain ranges.",
          ],
          [
            "Berg Wind",
            "Seasonal regional weather pattern.",
            "Hot, dry air flows off the Highveld Plateau, descending over the Great Escarpment in South Africa.",
            "Hot, dry katabatic down-slope wind; increases fire hazards and low-level turbulence.",
          ],
        ],
      },
      callout: {
        type: "flight-link",
        title: "South African Helicopter Operations: Berg Winds & Katabatic Flows",
        body: "When flying near the Great Escarpment or Drakensberg/Cape mountains during Berg wind conditions, expect sudden density-altitude spikes (hot, dry air), mechanical leeward turbulence, and strong down-slope flows.",
      },
    },
  ],
};
