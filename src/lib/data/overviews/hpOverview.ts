import type { SubjectOverviewContent } from "@/lib/data/subjectOverviews";

export const HP_OVERVIEW: SubjectOverviewContent = {
  sequenceNumber: 5,
  code: "HP_H",
  displayTitle: "Human Performance",
  overviewTitle: "Novice Pilot's Primer: Aviation Physiology & Flight Illusions",
  phaseNumber: 3,
  phaseLabel: "Phase 3 · Airmanship & Physiology",
  flightExerciseAlignment: "Aligns with Solo Consolidation, Instrument Appreciation & High-Workload Ops",
  whyThisOrder:
    "Studied fifth as your flying transitions to solo consolidation, higher altitudes, and low-visibility awareness — equipping you to recognize visual/vestibular illusions, hypoxia, hyperventilation, barotraumas, CO poisoning, and G-force limits before they compromise safety.",
  contentStatus: "READY",
  leadSummary:
    "A comprehensive aviation physiology primer covering the three spatial orientation systems, eye anatomy and night vision scanning, the 14 optical and landing illusions, vestibular fluid lag and disorientation illusions, ISA atmosphere and trapped-gas barotraumas, the four types of hypoxia, TUC, hyperventilation, toxic gas hazards (CO & O₃), and G-force physiology.",
  flightExerciseLinks: [
    {
      exercise: "Lookout Scanning & Approach Judgments",
      connection:
        "Applies Day segmented vs. Night 5°–10° off-center scanning, combats Blossom Effect & Empty Field Myopia, and mitigates runway width/slope and featureless-terrain illusions.",
    },
    {
      exercise: "Instrument Appreciation & Inadvertent IMC",
      connection:
        "Explains inner-ear endolymph lag, The Leans, Coriolis, Graveyard Spiral, and Somatogravic/Elevator illusions — reinforcing the Golden Rule: ALWAYS TRUST YOUR INSTRUMENTS.",
    },
    {
      exercise: "Highveld Altitude Ops & Medical Fitness",
      connection:
        "Enforces Valsalva equalization, 24h dental/scuba and 72h blood donation rules, hypoxia vs. hyperventilation recognition, and immediate CO emergency memory items.",
    },
  ],
  customSections: [
    {
      id: "HP_OV_1_1",
      partLabel: "1. Core Principles of Spatial Orientation",
      sectionCode: "1.1",
      title: "Spatial Orientation Mechanics & Spatial Disorientation",
      summary:
        "Spatial orientation is a pilot's ability to accurately perceive position and motion relative to the Earth's surface by integrating three physiological systems — and disorientation strikes rapidly when visual references disappear.",
      formulas: [
        {
          label: "Spatial Orientation Equation",
          expression: "Visual Input + Vestibular Input + Proprioception = Spatial Orientation",
          note: "When external visual cues degrade (IMC, clouds, featureless terrain, pitch-black night), vestibular and proprioceptive signals become false, misleading, or delayed.",
        },
      ],
      subItemsLayout: "stack",
      subItems: [
        {
          badge: "SYSTEM 1 · PRIMARY SENSE",
          title: "Visual Input",
          description:
            "Visual cues gathered through the eyes. Serves as the primary and most reliable orientation sense during flight whenever external visual references are available.",
        },
        {
          badge: "SYSTEM 2 · INNER EAR BALANCE",
          title: "Vestibular Input",
          description:
            "Motion, tilt, and acceleration cues detected by the fluid-filled balance apparatus located within the inner ear.",
        },
        {
          badge: "SYSTEM 3 · SEAT-OF-THE-PANTS",
          title: "Proprioception (Kinanesthesia)",
          description:
            "The body's internal sense of movement, action, and physical position — sensed via receptors in muscles, tendons, and joints during bodily movement and postural shifts (colloquially called the \"seat-of-the-pants\" sense).",
        },
      ],
      paragraphs: [
        "Spatial disorientation occurs when a pilot is unable to correctly interpret or reconcile body sensory signals with actual aircraft attitude, visual references, or flight instrument indications.",
        "In low-visibility conditions — such as flying through cloud cover, Instrument Meteorological Conditions (IMC), featureless terrain, or pitch-black night operations — external visual cues are degraded or lost. Under these conditions, vestibular and proprioceptive systems continue generating false, misleading, or delayed signals. Attempting to fly by bodily sensation rather than strictly trusting verified flight instruments rapidly leads to loss of control.",
      ],
      quickCheck: {
        question: "Which sensory system is the primary and most reliable orientation sense during flight when external references are available?",
        options: [
          "Vestibular Input (inner ear)",
          "Visual Input (eyes)",
          "Proprioception (seat-of-the-pants)",
          "All three systems are equally reliable in IMC",
        ],
        correctIndex: 1,
        explanation:
          "Visual Input is the primary and most reliable orientation sense. When visual cues are degraded in IMC, night, or featureless terrain, vestibular and proprioceptive signals become misleading and pilots must rely strictly on verified flight instruments.",
      },
    },
    {
      id: "HP_OV_2_1",
      partLabel: "2. Eyes, Vision Dynamics & Visual Illusions",
      sectionCode: "2.1",
      title: "Eye Anatomy, Photoreceptors (Cones vs. Rods) & Viewing Mechanics",
      summary:
        "Light passes through the sclera, cornea, pupil, and lens onto the retina — where photopic Cone cells and scotopic Rod cells govern daylight sharpness, night adaptation, blind spots, and stereoscopic depth perception.",
      table: {
        caption: "Cone Cells vs. Rod Cells Synthesis",
        variant: "comparison",
        headers: ["Characteristic / Function", "Cone Cells", "Rod Cells"],
        rows: [
          ["Primary Flight Environment", "Day (Photopic Vision)", "Night / Dim Light (Scotopic Vision)"],
          ["Retinal Location", "Concentrated heavily at the fovea (central area of retina)", "Located on the periphery of the retinal disc"],
          ["Color Perception", "High (responds to light wavelengths)", "None / Very low color efficiency"],
          ["Detail & Motion Detection", "High detail resolution; rapid stimulus detection", "Low detail resolution; specialized for light/dark detection"],
          ["Adaptation Time", "Immediate", "Requires up to 30 minutes for full darkness adaptation"],
          ["Blind Spot Association", "Ineffective in low light (creates the Night Blind Spot)", "Absent at the optic disk (creates the True Blind Spot)"],
        ],
      },
      subItemsLayout: "grid-2",
      subItems: [
        {
          badge: "BLIND SPOTS",
          title: "True Blind Spot vs. Night Blind Spot",
          details: [
            {
              label: "True Blind Spot",
              value:
                "Caused by the complete absence of photoreceptor cells (neither rods nor cones) at the exact point on the retina where the optic nerve exits the eye.",
              tone: "amber",
            },
            {
              label: "Night Blind Spot",
              value:
                "At night, the central fovea becomes ineffective because it contains only cone cells, which require moderate to high light levels — creating a functional central blind spot in low light.",
              tone: "cyan",
            },
          ],
        },
        {
          badge: "DEPTH PERCEPTION",
          title: "Monocular vs. Binocular Vision",
          details: [
            {
              label: "Monocular Vision",
              value: "Sight using a single eye (limited three-dimensional depth perception).",
            },
            {
              label: "Binocular Vision, Convergence & Stereopsis",
              value:
                "Uses both eyes simultaneously so the brain coordinates two slightly different viewing angles via convergence — producing stereopsis (3D detail and precise depth perception).",
              tone: "emerald",
            },
          ],
        },
      ],
      quickCheck: {
        question: "How long do retinal rod cells require for full darkness adaptation, and what causes the Night Blind Spot?",
        options: [
          "5 minutes; absence of the optic nerve at the fovea",
          "Up to 30 minutes; the central fovea contains only cone cells which are ineffective in low light",
          "Immediate adaptation; rods are concentrated at the central fovea",
          "60 minutes; excessive white cockpit lighting",
        ],
        correctIndex: 1,
        explanation:
          "Rod cells (located on the retinal periphery) require up to 30 minutes for full darkness adaptation. Because the central fovea contains only cone cells, looking directly at a dim target at night places it in the Night Blind Spot.",
      },
    },
    {
      id: "HP_OV_2_2",
      partLabel: "2. Eyes, Vision Dynamics & Visual Illusions",
      sectionCode: "2.2",
      title: "Night Lighting Protocols, Scanning Patterns & Visual Hazards",
      summary:
        "Preserving scotopic dark adaptation, switching from segmented day scans to 5°–10° off-center night viewing, and defending against the Blossom Effect and Empty Field Myopia.",
      subItemsLayout: "grid-2",
      subItems: [
        {
          badge: "NIGHT COCKPIT LIGHTING",
          title: "Flight Deck Night Lighting Protocols",
          details: [
            {
              label: "Use Dim White Lighting",
              value: "Use dim white light when reading aeronautical charts and flight deck instruments to minimize disruption to dark adaptation.",
              tone: "cyan",
            },
            {
              label: "Preserve Dark Adaptation",
              value: "Keep one eye closed if a bright light must be turned on in the cockpit to preserve darkness adaptation in that eye.",
              tone: "emerald",
            },
            {
              label: "Flash Flood Prevention",
              value: "Turn up flight deck lighting during lightning storms to prevent sudden, severe night vision impairment caused by bright external flashes.",
              tone: "amber",
            },
          ],
        },
        {
          badge: "TRAFFIC LOOKOUT",
          title: "Day vs. Night Scanning Techniques",
          details: [
            {
              label: "Day Scanning Pattern",
              value: "Execute a series of short, segmented visual scans across the horizon, pausing briefly at each sector so central cone cells detect conflicting airborne traffic.",
              tone: "cyan",
            },
            {
              label: "Night Scanning Pattern",
              value: "Perform a slow, sweeping visual scan. View targets by looking 5° to 10° off-center of the object so the image falls onto peripheral rod cells rather than the central Night Blind Spot.",
              tone: "amber",
            },
          ],
        },
      ],
      keyPoints: [
        "Blossom Effect: Aircraft on a direct collision course display NO relative motion across the windshield — appearing as a tiny stationary speck until suddenly \"blossoming\" into a large object too close to evade.",
        "Empty Field Myopia: When scanning a featureless horizon, blue sky, or total darkness with no distinct focal points, the eye muscles relax after 60 to 80 seconds of inactivity — defaulting focal distance to ~2 meters (5 feet) ahead of the aircraft and leaving distant traffic unperceived.",
      ],
      quickCheck: {
        question: "At night, how should you view a dim target to overcome the Night Blind Spot, and how far ahead do eye muscles relax during Empty Field Myopia?",
        options: [
          "Stare directly at the target; focus relaxes to 500 meters",
          "Look 5° to 10° off-center onto peripheral rods; focus relaxes after 60–80 seconds to ~2 meters (5 feet)",
          "Look 30° off-center; focus relaxes after 5 seconds to 50 meters",
          "Close both eyes briefly; focus relaxes to infinity",
        ],
        correctIndex: 1,
        explanation:
          "Viewing 5°–10° off-center places dim night targets onto sensitive peripheral rod cells. During Empty Field Myopia, eye muscles relax after 60–80 seconds without focal cues, defaulting focal distance to ~2 meters (5 feet).",
      },
    },
    {
      id: "HP_OV_2_3",
      partLabel: "2. Eyes, Vision Dynamics & Visual Illusions",
      sectionCode: "2.3",
      title: "Optical & Landing Illusions Matrix & Practical Mitigation",
      summary:
        "Complete 14-scenario reference of runway geometry, terrain, weather, and lighting illusions — paired with the 5 practical pilot mitigation strategies.",
      table: {
        caption: "Optical & Landing Illusions Matrix (14 Scenarios)",
        headers: ["Illusion / Scenario", "Perceived Visual Impression", "Dangerous Pilot Control Action / Result"],
        rows: [
          [
            "Narrow Runway",
            "Runway appears farther away; aircraft feels higher than actual altitude.",
            "Pilot pitches down and flies a lower approach; risks striking terrain/obstacles or landing short.",
          ],
          [
            "Wide Runway",
            "Runway appears closer; aircraft feels lower than actual altitude.",
            "Pilot pitches up and flies a higher approach; risks leveling out too high, landing hard, or overshooting.",
          ],
          [
            "Upslope Runway / Terrain",
            "Aircraft appears higher than actual altitude on approach.",
            "Pilot pitches down; flies a dangerously low approach.",
          ],
          [
            "Downslope Runway / Terrain",
            "Aircraft appears lower than actual altitude on approach.",
            "Pilot pitches up; flies an excessively high approach.",
          ],
          [
            "Featureless Terrain (Water, snow, dark ground)",
            "Aircraft appears higher than actual altitude due to lack of size and distance references.",
            "Pilot flies lower than safe altitude during approach.",
          ],
          [
            "Water Refraction (Rain on windscreen)",
            "Horizon appears lower than it is; aircraft feels higher than actual altitude.",
            "Pilot flies a lower approach path than necessary.",
          ],
          [
            "Haze",
            "Runway appears farther away and higher than actual distance and height.",
            "Pilot flies a dangerously low approach.",
          ],
          [
            "Abnormally Clear Air",
            "Runway appears closer and lower than actual distance.",
            "Pilot flies a high approach; risks an overshoot or forced go-around.",
          ],
          [
            "Fog",
            "Abrupt entry into fog creates an optical sensation of pitching up.",
            "Pilot abruptly steepens the approach path into a nose-low dive.",
          ],
          [
            "Dim Ground Lights",
            "Approach appears lower than actual altitude.",
            "Pilot flies approach too high.",
          ],
          [
            "Bright Ground Lights",
            "Approach appears higher than actual altitude; runway feels closer.",
            "Pilot flies approach too low.",
          ],
          [
            "Straight Road Lights",
            "Linear road lights or moving train lights are mistaken for runway or approach lighting systems.",
            "Pilot aligns aircraft attitude with non-runway light structures.",
          ],
          [
            "Autokinesis",
            "Fixing gaze on a single bright light source in pitch darkness causes the light to appear to move.",
            "Pilot maneuvers aircraft to align with the illusory moving light, losing spatial control.",
          ],
          [
            "False Horizon",
            "Sloping cloud tops, obscured horizons, aurora borealis, or ground light patterns misalign with true horizon.",
            "Pilot levels wings to the false visual reference, placing aircraft in a dangerous banked or pitched attitude.",
          ],
        ],
      },
      keyPoints: [
        "Mitigation 1 · Anticipate Illusions: Prepare for potential optical tricks when approaching unfamiliar airfields, especially at night or in marginal visibility.",
        "Mitigation 2 · Cross-Check Instruments: Frequently reference the altimeter, vertical speed indicator (VSI), and attitude indicators throughout all approach phases.",
        "Mitigation 3 · Use Visual Glidepath Indicators: Maintain alignment using Precision Approach Path Indicators (PAPI), Visual Approach Slope Indicators (VASI), or electronic glideslopes when available.",
        "Mitigation 4 · Pre-Landing Planning: Conduct an aerial visual inspection of unfamiliar airports before descending into the pattern when operational conditions permit.",
        "Mitigation 5 · Maintain Operational Proficiency: Keep landing mechanics and instrument scanning skills current through regular flight training.",
      ],
      quickCheck: {
        question: "On approach to an upsloping or narrower-than-usual runway, what visual impression occurs and what dangerous control error can result?",
        options: [
          "Aircraft appears lower than actual altitude → pilot pitches up and overshoots",
          "Aircraft appears higher than actual altitude → pilot pitches down and flies a dangerously low approach",
          "Aircraft appears to bank left → pilot applies right cyclic",
          "Runway lights appear to move continuously (Autokinesis)",
        ],
        correctIndex: 1,
        explanation:
          "Both a narrow runway and an upsloping runway/terrain create the illusion of being higher than actual altitude, tempting the pilot to pitch down into a dangerously low approach.",
      },
    },
    {
      id: "HP_OV_3_1",
      partLabel: "3. Vestibular Mechanics & Spatial Disorientation Illusions",
      sectionCode: "3.1",
      title: "Inner Ear Balance Organs & Semicircular Canal Fluid Lag",
      summary:
        "The fluid-filled vestibular system (endolymph) detects angular acceleration in the semicircular canals and linear acceleration/gravity in the otolith organs — but fluid inertia stops registering sustained turns after 15–20 seconds.",
      subItemsLayout: "grid-2",
      subItems: [
        {
          badge: "ANGULAR ACCELERATION",
          title: "Semicircular Canals",
          description: "Fluid-filled balance apparatus containing endolymph and sensory hair cells embedded in the jelly-like cupula.",
          details: [
            {
              label: "3-Axis Geometry",
              value: "Three perpendicular, fluid-filled tubular ducts positioned at 90° angles to one another.",
              tone: "cyan",
            },
            {
              label: "Sensed Motion",
              value: "Detects angular acceleration across all three flight axes: roll, pitch, and yaw.",
              tone: "emerald",
            },
          ],
        },
        {
          badge: "GRAVITY & LINEAR ACCELERATION",
          title: "Otolith Organs (Saccule & Utricle)",
          description:
            "Static balance organs with sensory hairs covered by a gelatinous membrane embedded with chalk-like calcium carbonate crystals.",
          details: [
            {
              label: "Saccule",
              value: "Detects linear acceleration in the vertical plane (e.g., updrafts / downdrafts).",
              tone: "cyan",
            },
            {
              label: "Utricle",
              value: "Detects linear acceleration in the horizontal plane (e.g., takeoff acceleration).",
              tone: "amber",
            },
          ],
        },
      ],
      keyPoints: [
        "Fluid Lag Stage 1 · Turn Entry: Physical inertia causes endolymph fluid to lag behind canal wall rotation, deflecting the cupula and bending hair cells — correctly signaling a turn.",
        "Fluid Lag Stage 2 · Prolonged Turn (15 to 20 Seconds): Friction causes the endolymph to catch up to canal wall rotational speed. The cupula returns to its neutral resting position, falsely signaling that the turn has stopped even though the aircraft is still turning.",
        "Fluid Lag Stage 3 · Turn Exit / Level-Off: Rolling out to level wings causes the fluid to slosh forward due to momentum, deflecting the cupula the opposite way and generating a strong false sensation of turning in the opposite direction.",
      ],
      quickCheck: {
        question: "After how many seconds in a prolonged constant-rate turn does endolymph fluid catch up to the semicircular canal walls, causing the cupula to return to neutral?",
        options: [
          "2 to 3 seconds",
          "15 to 20 seconds",
          "60 to 80 seconds",
          "3 to 5 minutes",
        ],
        correctIndex: 1,
        explanation:
          "After 15 to 20 seconds in a sustained constant-rate turn, friction equalizes endolymph speed with the canal walls so the cupula returns to neutral — falsely indicating straight-and-level flight.",
      },
    },
    {
      id: "HP_OV_3_2",
      partLabel: "3. Vestibular Mechanics & Spatial Disorientation Illusions",
      sectionCode: "3.2",
      title: "Vestibular Flight Illusions & The Golden Rule",
      summary:
        "How semicircular canal thresholds and otolith crystal inertia produce six major vestibular illusions — and why instruments must always override bodily sensations.",
      interactiveCalculator: "HP_ILLUSIONS",
      subItemsLayout: "grid-2",
      subItems: [
        {
          badge: "SEMICIRCULAR CANAL",
          title: "The Leans",
          details: [
            {
              label: "Physical Trigger",
              value: "Unperceived bank develops slowly at ≤ 2°/second (below semicircular canal detection threshold); abrupt wing-leveling deflects hair cells.",
              tone: "amber",
            },
            {
              label: "Flight Danger & Control Action",
              value: "Powerful false sensation of banking in the opposite direction — pilot tends to lean or roll controls back toward the undetected original bank.",
              tone: "rose",
            },
          ],
        },
        {
          badge: "MULTI-CANAL CONFLICT",
          title: "Coriolis Illusion",
          details: [
            {
              label: "Physical Trigger",
              value: "Abrupt head movement in a different axis (e.g., looking down for a chart) during a prolonged constant-rate turn after fluid has equalized.",
              tone: "amber",
            },
            {
              label: "Flight Danger & Control Action",
              value: "Sets fluid in motion across multiple canals simultaneously — creating an overwhelming illusion of rolling, pitching, and yawing on a completely different axis.",
              tone: "rose",
            },
          ],
        },
        {
          badge: "PROLONGED TURN",
          title: "Graveyard Spiral",
          details: [
            {
              label: "Physical Trigger",
              value: "Prolonged coordinated turn until fluid lag ceases; leveling wings triggers a false sensation of turning the opposite way.",
              tone: "amber",
            },
            {
              label: "Flight Danger & Control Action",
              value: "Pilot rolls back into the original turn, sees altitude dropping on instruments, and pulls back on pitch — tightening the banked spiral and accelerating airspeed and altitude loss.",
              tone: "rose",
            },
          ],
        },
        {
          badge: "OTOLITH · HORIZONTAL",
          title: "Somatogravic / Occulargraphic Illusion",
          details: [
            {
              label: "Physical Trigger",
              value: "Rapid takeoff acceleration shifts heavy otolith crystals backward due to inertia, mimicking tilting the head backward (rapid deceleration mimics nose-down).",
              tone: "amber",
            },
            {
              label: "Flight Danger & Control Action",
              value: "Sensing an extreme nose-up/tumbling-backward attitude, pilot pushes stick forward into a nose-low dive (or pulls back into a stall on rapid throttle reduction).",
              tone: "rose",
            },
          ],
        },
        {
          badge: "OTOLITH · CLIMB LEVEL-OFF",
          title: "Inversion Illusion",
          details: [
            {
              label: "Physical Trigger",
              value: "Abrupt transition from a steep climb to straight-and-level flight shifts otolith membrane crystals.",
              tone: "amber",
            },
            {
              label: "Flight Danger & Control Action",
              value: "Creates a physical sensation of tumbling backward; disoriented pilot abruptly pushes controls forward into a steep nose-low attitude.",
              tone: "rose",
            },
          ],
        },
        {
          badge: "OTOLITH · VERTICAL",
          title: "Elevator Illusion",
          details: [
            {
              label: "Physical Trigger",
              value: "Sudden upward vertical acceleration from an updraft shifts otolith organs downward (downdraft creates opposite effect).",
              tone: "amber",
            },
            {
              label: "Flight Danger & Control Action",
              value: "Simulates an abrupt climb, prompting pilot to push forward into a nose-down dive (or pull into an excessive nose-up attitude during a severe downdraft).",
              tone: "rose",
            },
          ],
        },
      ],
      callout: {
        type: "caution",
        title: "GOLDEN RULE OF SPATIAL ORIENTATION: ALWAYS TRUST YOUR INSTRUMENTS!",
        body: "Disregard all bodily sensations completely when visual references are lost or compromised. Human physiological sensing systems were not designed for 3D flight and will reliably generate false cues in reduced visibility.",
      },
      quickCheck: {
        question: "What causes the Graveyard Spiral to worsen when a disoriented pilot notices altitude dropping on the altimeter?",
        options: [
          "The pilot reduces collective/throttle while wings are level",
          "Without sensing the bank, the pilot pulls back on pitch — tightening the banked spiral and accelerating airspeed and altitude loss",
          "The pilot opens the cockpit vents during a climb",
          "The otolith utricle freezes at 10,000 ft",
        ],
        correctIndex: 1,
        explanation:
          "Because the pilot rolled back into the undetected turn and does not sense the bank, pulling back on pitch tightens the spiral, increasing bank, airspeed, and rate of descent.",
      },
    },
    {
      id: "HP_OV_4_1",
      partLabel: "4. Atmospheric Conditions, Respiration & Acceleration Limits",
      sectionCode: "4.1",
      title: "ISA Atmospheric Baseline, Barotraumas & Decompression Sickness",
      summary:
        "Falling ambient pressure with altitude causes trapped body gases to expand and dissolved nitrogen to bubble — creating painful barotraumas, decompression sickness, and strict pre-flight medical grounding intervals.",
      table: {
        caption: "ISA Sea-Level Atmospheric Baseline Parameters",
        headers: ["Parameter", "Standard ISA Value"],
        rows: [
          ["Standard Atmospheric Pressure", "1013.25 hPa (millibars) / 29.29 inHg"],
          ["Standard Sea-Level Temperature", "+15°C"],
          ["Standard Air Density", "1.225 kg/m³ (1225 g/m³)"],
          ["Standard Gravity Acceleration", "9.81 m/s² (1 G baseline; standard maneuvering acceleration noted up to 9.88 m/s²)"],
          ["Temperature Lapse Rate", "−1.98°C per 1,000 ft up to 36,090 ft (Tropopause), then constant at −56.5°C"],
        ],
      },
      subItemsLayout: "grid-2",
      subItems: [
        {
          badge: "MIDDLE EAR · VALSALVA RULE",
          title: "Otic Barotrauma",
          description:
            "Trapped air in the middle ear (tympanic cavity) cannot equalize with ambient pressure via the Eustachian tube.",
          details: [
            {
              label: "Descent Pain Mechanics",
              value: "Inward pressure differentials during descent are substantially more painful because they force the middle ear ossicle bones (incus, malleus, stapes) against sensitive cochlear structures.",
              tone: "amber",
            },
            {
              label: "Equalization & Grounding Rule",
              value: "Perform Valsalva's Manoeuvre (hold nose closed and blow gently). If you cannot equalize via Valsalva's Manoeuvre, DO NOT FLY!",
              tone: "rose",
            },
          ],
        },
        {
          badge: "FACIAL SINUSES & TEETH",
          title: "Sinus Barotrauma & Barodontalgia",
          details: [
            {
              label: "Sinus Barotrauma (Barosinusitis)",
              value: "Expanding trapped air in facial sinuses causes intense facial skull pain and, in severe cases, capillary rupture leading to bloodshot eyes.",
              tone: "amber",
            },
            {
              label: "Barodontalgia (Tooth Squeeze) · 24h Rule",
              value: "Severe pain from expanding gas under fillings, root canals, or cavities. Mandatory Restriction: Do not fly within 24 hours of dental treatment or local anaesthetic.",
              tone: "rose",
            },
          ],
        },
        {
          badge: "RESPIRATORY & THERMAL",
          title: "Head Colds / Flu & Hypothermia",
          details: [
            {
              label: "Head Colds & Flu",
              value: "Upper respiratory congestion blocks the Eustachian tube, causing severe barotrauma, vertigo, and spatial disorientation. Most cold/flu medications are contra-indicated for flight.",
              tone: "amber",
            },
            {
              label: "Hypothermia",
              value: "Decreasing ambient temperatures at high altitude cause severe body heat loss if cabin heating or thermal protection is inadequate.",
              tone: "cyan",
            },
          ],
        },
        {
          badge: "NITROGEN BUBBLES · 24h SCUBA RULE",
          title: "Decompression Sickness (DCS)",
          description:
            "Dissolved nitrogen forms active tissue bubbles during rapid pressure drops (ascent after diving, rapid decompression, or prolonged flight above 18,000 ft).",
          details: [
            {
              label: "Four Classic DCS Symptoms",
              value: "The Bends (muscles, joints, ligaments) • The Chokes (chest cavity & pleural space) • The Creeps (peripheral nervous system) • The Staggers (central nervous system).",
              tone: "amber",
            },
            {
              label: "Mandatory Scuba Restriction",
              value: "Pilots and passengers must NOT fly within 24 hours of scuba diving, regardless of the depth reached.",
              tone: "rose",
            },
          ],
        },
      ],
      quickCheck: {
        question: "What is the mandatory waiting period before flying after scuba diving (regardless of depth) or after receiving dental treatment with local anaesthetic?",
        options: [
          "12 hours for both",
          "24 hours for both",
          "24 hours after dental; 72 hours after scuba",
          "No restriction if flying below 10,000 ft",
        ],
        correctIndex: 1,
        explanation:
          "Both scuba diving (regardless of depth) and dental treatment/local anaesthetic carry a mandatory 24-hour no-fly restriction (blood donation requires 72 hours).",
      },
    },
    {
      id: "HP_OV_4_2",
      partLabel: "4. Atmospheric Conditions, Respiration & Acceleration Limits",
      sectionCode: "4.2",
      title: "The Four Types of Hypoxia & Time of Useful Consciousness (TUC)",
      summary:
        "Hypoxia is oxygen deficiency in blood, tissues, or cells — with cerebral oxygen deprivation rapidly reducing Time of Useful Consciousness as altitude rises.",
      subItemsLayout: "grid-2",
      subItems: [
        {
          badge: "TYPE 1 · ALTITUDE PPO₂",
          title: "Hypoxic Hypoxia",
          description:
            "Caused by low atmospheric pressure and reduced partial pressure of oxygen (PPO₂) at high altitudes.",
          details: [
            {
              label: "PPO₂ Drop & Risk Altitudes",
              value: "Sea level PPO₂ ≈ 103 mmHg; at 10,000 ft PPO₂ drops to ≈ 55 mmHg. Highest risk above 10,000 ft AGL by day and above 5,000 ft AGL at night.",
              tone: "cyan",
            },
          ],
        },
        {
          badge: "TYPE 2 · HAEMOGLOBIN · 72h RULE",
          title: "Anaemic Hypoxia",
          description:
            "Inability of red blood cells to transport oxygen due to insufficient or impaired haemoglobin (iron deficiency, blood loss, or Carbon Monoxide binding).",
          details: [
            {
              label: "Mandatory Blood Donation Rule",
              value: "Pilots must NOT fly within 72 hours of donating blood.",
              tone: "rose",
            },
          ],
        },
        {
          badge: "TYPE 3 · CIRCULATION",
          title: "Stagnant Hypoxia",
          description:
            "Reduced or blocked blood circulation preventing oxygen from reaching target tissues.",
          details: [
            {
              label: "Primary Triggers",
              value: "Excessive positive G-forces pulling blood into the lower extremities, or extreme cold constricting blood vessels.",
              tone: "amber",
            },
          ],
        },
        {
          badge: "TYPE 4 · CELLULAR POISONING",
          title: "Histotoxic Hypoxia",
          description:
            "Cellular poisoning rendering cells unable to absorb oxygen delivered by the blood (alcohol, narcotics, prescription drugs).",
          details: [
            {
              label: "Alcohol Physiological Penalty",
              value: "Consuming as little as 30 ml of alcohol adds approximately 2,000 ft of physiological altitude.",
              tone: "rose",
            },
          ],
        },
      ],
      interactiveCalculator: "HP_HYPOXIA",
      table: {
        caption: "Time of Useful Consciousness (TUC) by Altitude",
        headers: ["Altitude (MSL)", "Time of Useful Consciousness"],
        rows: [
          ["45,000 feet MSL", "9 to 15 seconds"],
          ["40,000 feet MSL", "15 to 20 seconds"],
          ["35,000 feet MSL", "30 to 60 seconds"],
          ["30,000 feet MSL", "1 to 2 minutes"],
          ["28,000 feet MSL", "2½ to 3 minutes"],
          ["25,000 feet MSL", "3 to 5 minutes"],
          ["22,000 feet MSL", "5 to 10 minutes"],
          ["20,000 feet MSL", "30 minutes or more"],
        ],
      },
      quickCheck: {
        question: "How long must a pilot wait before flying after donating blood, and how much physiological altitude does 30 ml of alcohol add?",
        options: [
          "24 hours; adds 500 ft",
          "48 hours; adds 1,000 ft",
          "72 hours; adds approximately 2,000 ft",
          "72 hours; adds 5,000 ft",
        ],
        correctIndex: 2,
        explanation:
          "Pilots must not fly within 72 hours of donating blood (Anaemic Hypoxia risk). Consuming 30 ml of alcohol causes Histotoxic Hypoxia, adding ~2,000 ft of physiological altitude.",
      },
    },
    {
      id: "HP_OV_4_3",
      partLabel: "4. Atmospheric Conditions, Respiration & Acceleration Limits",
      sectionCode: "4.3",
      title: "Hypoxia vs. Hyperventilation Differential Matrix",
      summary:
        "Hypoxia and hyperventilation share overlapping early symptoms (dizziness, tingling, visual impairment, poor judgment) — making rapid differentiation and oxygen-first action critical.",
      callout: {
        type: "caution",
        title: "CRITICAL DIRECTIVE: IF IN DOUBT, TREAT FOR HYPOXIA!",
        body: "Because early symptoms overlap and untreated hypoxia leads insidiously to euphoria and total incapacitation, always assume hypoxia first: administer 100% oxygen and descend below 10,000 ft or MSA.",
      },
      table: {
        caption: "Differential Diagnostic Matrix: Hypoxia vs. Hyperventilation",
        variant: "comparison",
        headers: ["Parameter / Symptom", "Hypoxia", "Hyperventilation"],
        rows: [
          [
            "Primary Cause",
            "Lack of available oxygen or tissue oxygen absorption deficiency",
            "Excessive rate/depth of breathing causing abnormal exhalation loss of CO₂ and blood alkalinity",
          ],
          [
            "Respiratory Drive Mechanism",
            "Reduced ambient PPO₂ impairs capillary gaseous exchange",
            "Disrupted blood pH level; brain chemoreceptors fail to regulate normal breathing drive",
          ],
          [
            "Altitude Risk",
            "Typically occurs above 10,000 ft (5,000 ft at night)",
            "Occurs at any altitude (triggered by stress, panic, high altitude)",
          ],
          [
            "Unique Visual Sign",
            "Cyanosis (blue tint under fingernails and on lips)",
            "Absence of cyanosis; feeling hot or cold sensations",
          ],
          [
            "Nervous System & Muscle Effect",
            "Drowsiness, numbness, slurred speech, slow reaction times",
            "Muscle spasms, severe hand/body twitching",
          ],
          [
            "Shared Symptoms",
            "Visual impairment, lightheadedness, dizziness, tingling in fingers/toes, impaired judgment",
            "Visual impairment, lightheadedness, dizziness, tingling in fingers/toes",
          ],
          [
            "Extreme Outcome",
            "Insidious onset; false sense of euphoria followed by total incapacitation",
            "Unconsciousness (body's natural override to reset automatic breathing balance)",
          ],
          [
            "Standard Treatment",
            "Administer 100% supplemental oxygen; descend below 10,000 ft or Minimum Safe Altitude (MSA)",
            "Consciously slow breathing rate; speak aloud or breathe into a paper bag to restore CO₂ levels",
          ],
        ],
      },
      quickCheck: {
        question: "Which sign uniquely distinguishes Hypoxia from Hyperventilation, and what is the critical directive if you are unsure which one is occurring?",
        options: [
          "Muscle spasms; breathe into a paper bag first",
          "Cyanosis (blue tint under fingernails and on lips); IF IN DOUBT, TREAT FOR HYPOXIA",
          "Hot/cold flashes; climb to cooler air",
          "Cherry pink skin; open cabin heater",
        ],
        correctIndex: 1,
        explanation:
          "Cyanosis (blue tint on lips/fingernails) is unique to Hypoxia, whereas hyperventilation causes muscle spasms/twitching without cyanosis. Whenever in doubt, ALWAYS treat for Hypoxia first.",
      },
    },
    {
      id: "HP_OV_4_4",
      partLabel: "4. Atmospheric Conditions, Respiration & Acceleration Limits",
      sectionCode: "4.4",
      title: "Toxic Gas Hazards (CO & Ozone) & G-Force Acceleration Effects",
      summary:
        "Carbon Monoxide binds aggressively to haemoglobin to cause anaemic hypoxia, stratospheric Ozone is toxic until degraded by turbine compressors, and Positive/Negative G-forces directly redirect blood flow to or from the brain.",
      subItemsLayout: "grid-2",
      subItems: [
        {
          badge: "EXHAUST HAZARD · ANAEMIC HYPOXIA",
          title: "Carbon Monoxide (CO) Poisoning",
          description:
            "Odourless, colourless, tasteless toxic gas present in engine exhaust gases. Binds to haemoglobin 300 times faster (3× faster affinity) than oxygen, forming carboxyhaemoglobin and blocking oxygen transport.",
          details: [
            {
              label: "Key Symptoms",
              value: "Cherry pink skin tint, severe headache, nausea, tunnel vision, blurred vision, dizziness, and extreme drowsiness.",
              tone: "amber",
            },
            {
              label: "4 Immediate Emergency Memory Steps",
              value: "1) Turn cabin heater OFF immediately.  2) Open fresh air vents and windows fully.  3) Don supplemental oxygen masks if available.  4) Land as soon as safety permits.",
              tone: "rose",
            },
          ],
        },
        {
          badge: "STRATOSPHERIC GAS",
          title: "Ozone (O₃) Gas Hazard",
          description:
            "Tri-atomic oxygen molecule (O₃) found primarily in the stratosphere — a bright blue gas with a pungent smell that is highly toxic to humans.",
          details: [
            {
              label: "Aviation Impact",
              value: "Ozone poisoning is unlikely in jet aircraft operations because O₃ degrades back into normal oxygen (O₂) during the high-temperature compressor stage of turbine engines.",
              tone: "cyan",
            },
          ],
        },
      ],
      table: {
        caption: "Acceleration Forces (G-Force) Physiological Progression",
        headers: ["G-Force Axis", "Blood Flow Mechanics", "Physiological Symptoms & Progression"],
        rows: [
          [
            "Positive G (+G)",
            "Inertial forces act downward toward feet, driving pilot into seat and drawing blood away from head/carotid artery into lower extremities.",
            "Grey Out (dimmed, colorless vision from reduced retinal blood flow) → Black Out (total vision loss while still conscious) → G-LOC (G-Induced Loss of Consciousness from cerebral hypoxia).",
          ],
          [
            "Negative G (−G)",
            "Inertial forces act upward toward head, lifting pilot out of seat and forcing blood into head, cerebral vessels, and ocular capillaries.",
            "Red Out — intense ocular blood pressure engorges eye capillaries, tinting the visual field bright red.",
          ],
          [
            "Zero G (0 G)",
            "Complete absence of perceived gravitational force.",
            "Physical sensation of total weightlessness.",
          ],
        ],
      },
      quickCheck: {
        question: "What is the very first emergency memory action if you suspect Carbon Monoxide (CO) poisoning in flight, and what symptom progression occurs under increasing Positive G (+G)?",
        options: [
          "Increase cabin heat; Red Out → Grey Out → G-LOC",
          "Turn cabin heater OFF immediately (then open fresh air vents/windows, don O₂, land ASAP); Grey Out → Black Out → G-LOC",
          "Close all fresh air vents; Black Out → Red Out → Weightlessness",
          "Descend immediately without changing heater; Instant G-LOC without visual warning",
        ],
        correctIndex: 1,
        explanation:
          "CO emergency steps: 1) Cabin heater OFF, 2) Open fresh air vents/windows fully, 3) Don supplemental O₂ if available, 4) Land as soon as safety permits. Increasing +G progresses from Grey Out → Black Out → G-LOC.",
      },
    },
    {
      id: "HP_OV_5_1",
      partLabel: "5. Cardiovascular Physiology & The Nervous System",
      sectionCode: "5.1",
      title: "Heart, Blood Circulation & Autonomic Nervous System Responses",
      summary:
        "Oxygen delivery to the brain depends on healthy cardiovascular circulation, while the Central, Peripheral, and Autonomic Nervous Systems govern pilot reflexes, stress arousal, and flight control coordination.",
      table: {
        caption: "Circulatory & Nervous System Essentials for SACAA HP(H)",
        headers: ["System / Component", "Physiological Function", "Aviation & Exam Significance"],
        rows: [
          [
            "Heart & Blood Pressure",
            "Normal resting BP ≈ 120/80 mmHg (Systolic / Diastolic); Left ventricle pumps oxygenated blood to body (systemic), Right ventricle pumps to lungs (pulmonary)",
            "Hypertension (> 140/90) increases stroke/coronary risk (medical disqualifier if uncontrolled); Hypotension lowers +G tolerance",
          ],
          [
            "Haemoglobin (Red Blood Cells)",
            "Carries ~98% of blood oxygen from lungs to brain and tissues",
            "Anaemia, blood donation (wait 24–48 hrs before flying), or Carbon Monoxide binding (200–250× affinity) causes Anaemic/Hypemic Hypoxia",
          ],
          [
            "Central Nervous System (CNS)",
            "Brain & Spinal Cord — processes sensory inputs, judgment, and motor commands",
            "Most sensitive organ to oxygen deprivation (brain uses ~20% of body's O₂); severely impaired by hypoxia, alcohol & fatigue",
          ],
          [
            "Autonomic Nervous System (Sympathetic vs. Parasympathetic)",
            "Sympathetic = 'Fight or Flight' (adrenaline, elevated heart rate/BP, pupil dilation); Parasympathetic = 'Rest & Digest'",
            "Acute cockpit emergencies trigger Sympathetic surge — useful briefly, but prolonged stress degrades fine cyclic/pedal motor control",
          ],
        ],
      },
      quickCheck: {
        question:
          "Which division of the Autonomic Nervous System is activated during an acute in-flight helicopter emergency, releasing adrenaline to increase heart rate and alertness?",
        options: [
          "The Parasympathetic Nervous System.",
          "The Sympathetic Nervous System ('Fight or Flight').",
          "The Somatic Vestibular System.",
          "The Pulmonary Venous System.",
        ],
        correctIndex: 1,
        explanation:
          "The Sympathetic Nervous System mobilizes the body's 'Fight or Flight' response via adrenaline — raising heart rate, blood pressure, and blood flow to muscles, whereas the Parasympathetic system restores calm 'Rest and Digest' balance.",
      },
    },
    {
      id: "HP_OV_6_1",
      partLabel: "6. Human Information Processing, Situational Awareness & ADM",
      sectionCode: "6.1",
      title: "Memory, Attention, Situational Awareness, Workload & Error Models",
      summary:
        "Most helicopter accidents stem not from mechanical failure, but from cognitive bottlenecks — working-memory overload, tunnel vision, loss of situational awareness, and latent organizational/human errors.",
      subItemsLayout: "grid-2",
      subItems: [
        {
          badge: "MEMORY & ATTENTION",
          title: "Information Processing Bottlenecks",
          details: [
            { label: "Short-Term / Working Memory", value: "Limited to ~7 ± 2 items for ~15–30 seconds unless rehearsed (write down ATC clearances/frequencies immediately!)", tone: "amber" },
            { label: "Long-Term Memory", value: "Virtually unlimited; stores semantic facts & procedural motor skills (hovering, autorotations)", tone: "emerald" },
            { label: "Attention Traps", value: "Channelised Attention (fixating on one gauge/GPS) & Confirmation Bias (seeing only what you expect to see)", tone: "rose" },
          ],
        },
        {
          badge: "WORKLOAD & SAFETY MODELS",
          title: "Yerkes-Dodson Arousal Curve & Reason's Swiss Cheese",
          details: [
            { label: "Yerkes-Dodson Law", value: "Performance peaks at MODERATE arousal/workload; both under-arousal (boredom/complacency) and over-arousal (panic/overload) sharply degrade performance", tone: "cyan" },
            { label: "Reason's Swiss Cheese Model", value: "Accidents happen when holes (active pilot errors + latent system failures) align through multiple defensive layers", tone: "amber" },
            { label: "Situational Awareness (SA)", value: "3 levels: 1. Perceive current state · 2. Comprehend meaning · 3. Project future status ahead of the helicopter", tone: "emerald" },
          ],
        },
      ],
      quickCheck: {
        question:
          "According to the Yerkes-Dodson arousal-performance relationship, at what level of stress/arousal is a helicopter pilot's cognitive and motor performance optimal?",
        options: [
          "At zero arousal (complete drowsiness).",
          "At maximum panic-level arousal.",
          "At a moderate, optimal level of arousal — where alertness is high without cognitive overload.",
          "Arousal has no measurable effect on pilot performance.",
        ],
        correctIndex: 2,
        explanation:
          "The Yerkes-Dodson inverted-U curve shows that performance peaks at moderate arousal. Too little arousal produces complacency/missed checks; excessive arousal causes tunnel vision, working-memory collapse, and errors.",
      },
    },
    {
      id: "HP_OV_6_2",
      partLabel: "6. Human Information Processing, Situational Awareness & ADM",
      sectionCode: "6.2",
      title: "Aeronautical Decision Making (ADM), 5 Hazardous Attitudes & TEM",
      summary:
        "Good airmanship relies on structured decision-making (3P / DECIDE models), Threat and Error Management (TEM), and actively countering the five classic Hazardous Attitudes with their specific antidotes.",
      table: {
        caption: "The Five Hazardous Attitudes & Mandatory Antidotes (SACAA Exam Favourite)",
        headers: ["Hazardous Attitude", "Typical Thought Pattern", "Corrective Antidote"],
        rows: [
          ["Anti-Authority", "'Don't tell me what to do — those rules are for someone else.'", "'Follow the rules. They are usually right.'"],
          ["Impulsivity", "'Do something quickly — anything!'", "'Not so fast. Think first.'"],
          ["Invulnerability", "'It won't happen to me.'", "'It could happen to me.'"],
          ["Macho", "'I can do it — watch this!'", "'Taking chances is foolish.'"],
          ["Resignation", "'What's the use? There's nothing I can do.'", "'I'm not helpless. I can make a difference.'"],
        ],
      },
      callout: {
        type: "exam-tip",
        title: "Threat & Error Management (TEM) & 3P Model",
        body: "TEM identifies external Threats (weather, high DA, terrain, ATC) and pilot Errors (slips, lapses, mistakes) before they produce an Undesired Aircraft State (UAS). Use 3P continuously: Perceive (PAVE) → Process (CARE) → Perform (TEAM).",
      },
      quickCheck: {
        question:
          "A helicopter pilot ignores a deteriorating weather briefing and says, 'I'll be fine — bad weather accidents only happen to inexperienced pilots.' Which hazardous attitude is this, and what is its antidote?",
        options: [
          "Resignation — 'I'm not helpless. I can make a difference.'",
          "Invulnerability — 'It could happen to me.'",
          "Impulsivity — 'Not so fast. Think first.'",
          "Anti-Authority — 'Follow the rules. They are usually right.'",
        ],
        correctIndex: 1,
        explanation:
          "Believing 'it won't happen to me' is the Invulnerability hazardous attitude. Its antidote is consciously reminding yourself: 'It could happen to me.'",
      },
    },
    {
      id: "HP_OV_7_1",
      partLabel: "7. Flying Fitness, Fatigue, Substances & Pilot Health",
      sectionCode: "7.1",
      title: "IMSAFE Self-Assessment, Alcohol/Medications, Fatigue & Circadian Rhythms",
      summary:
        "Even with a valid SACAA Class 1 or 2 Medical Certificate, the Pilot-in-Command is legally obligated to verify personal physiological and mental fitness before every single flight using the IMSAFE checklist.",
      table: {
        caption: "IMSAFE Pre-Flight Fitness Checklist & SACAA Physiological Limits",
        headers: ["Factor", "Key Risk & Aviation Rule", "Operational Action"],
        rows: [
          ["I — Illness", "Colds/sinus infections block Eustachian tubes → severe ear/sinus barotrauma in descent", "Do NOT fly with upper respiratory congestion or fever"],
          ["M — Medication", "Antihistamines, painkillers, sedatives & decongestants impair alertness and reaction time", "Never self-medicate; consult a Designated Aviation Medical Examiner (DAME)"],
          ["S — Stress", "Acute (cockpit workload) & Chronic (financial/personal) stress narrows attention", "Recognize stress spillover; delay non-essential flights during major life crises"],
          ["A — Alcohol", "SACAA CAR 91: Minimum 8 hours 'bottle to throttle', BAC < 0.02 g/100 ml, AND no lingering hangover effects", "Alcohol causes histotoxic hypoxia, impairs vestibular balance, and lingers longer at altitude"],
          ["F — Fatigue", "Acute (short-term sleep loss) & Chronic (cumulative); Circadian Rhythm low ('Window of Circadian Low') occurs ~02:00–06:00", "Prioritize 7–8 hrs quality sleep; caffeine only masks fatigue temporarily — only sleep cures it"],
          ["E — Eating / Emotion", "Hypoglycaemia (skipped meals) & dehydration cause headaches, poor judgment & lower +G tolerance", "Stay hydrated and eat balanced meals before flying; never fly emotionally distressed"],
        ],
      },
      callout: {
        type: "caution",
        title: "SCUBA Diving Before Flying (Decompression Sickness)",
        body: "Never fly immediately after SCUBA diving — dissolved nitrogen in body tissues forms painful/fatal bubbles as cabin pressure drops. Wait at least 12 hours after a single no-decompression dive, and at least 24 hours after multiple dives or any decompression-stop dive.",
      },
      quickCheck: {
        question:
          "Under SACAA regulations and aviation physiology standards, why is flying with a hangover still unsafe even if more than 8 hours have passed since your last alcoholic drink?",
        options: [
          "Because alcohol improves vestibular stability after 8 hours.",
          "Because residual alcohol/hangover symptoms still impair judgment, balance, and cellular oxygen utilization (histotoxic hypoxia), and SACAA prohibits flying while still under any after-effects.",
          "Because the 8-hour rule only applies to night flights.",
          "Because alcohol evaporates instantly above 5,000 ft.",
        ],
        correctIndex: 1,
        explanation:
          "The 8-hour rule is an absolute legal MINIMUM — you must ALSO have a BAC below 0.02 g/100 ml and be completely free of any hangover or physiological impairment before acting as flight crew.",
      },
    },
  ],
};
