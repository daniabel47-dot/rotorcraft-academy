import { MandatorySubjectCode, Subject, SubjectCode } from "@/types";

export const MANDATORY_SUBJECT_CODES: MandatorySubjectCode[] = [
  "POF_H",
  "ATG_H",
  "FPP_H",
  "ALW_H",
  "MET_H",
  "HP_H",
  "NAV_H",
  "COM_H",
];

const MANDATORY_SET = new Set<string>(MANDATORY_SUBJECT_CODES);

export const COMING_SOON_SUBJECT_CODES: MandatorySubjectCode[] = [
  "COM_H",
];

const COMING_SOON_SET = new Set<string>(COMING_SOON_SUBJECT_CODES);

export const AVAILABLE_MANDATORY_SUBJECT_CODES: MandatorySubjectCode[] =
  MANDATORY_SUBJECT_CODES.filter((code) => !COMING_SOON_SET.has(code));

export const DEFAULT_ACTIVE_SUBJECT_CODE: MandatorySubjectCode = "POF_H";

/**
 * Returns true ONLY for the 8 official mandatory SACAA PPL(H) subjects
 * that count toward Exam Readiness % and the ATO SACAA Sign-Off Sheet.
 */
export function isMandatorySubjectCode(code?: SubjectCode | string | null): code is MandatorySubjectCode {
  return Boolean(code && MANDATORY_SET.has(String(code).toUpperCase()));
}

/**
 * Returns true for mandatory subjects that do not yet have uploaded textbook
 * resources and are currently marked as "Coming Soon" across the platform.
 */
export function isComingSoonSubjectCode(code?: SubjectCode | string | null): boolean {
  return Boolean(code && COMING_SOON_SET.has(String(code).toUpperCase()));
}

/**
 * Dynamically unlocks any "Coming Soon" subject (e.g. COM_H) in the browser
 * as soon as the live Knowledge Base reports indexed PDF resources for it.
 */
export function applyLiveIndexedSubjects(indexedCodes: string[] = []): boolean {
  let changed = false;
  for (const raw of indexedCodes) {
    const code = String(raw || "").toUpperCase() as MandatorySubjectCode;
    if (COMING_SOON_SET.has(code)) {
      COMING_SOON_SET.delete(code);
      const csIdx = COMING_SOON_SUBJECT_CODES.indexOf(code);
      if (csIdx !== -1) COMING_SOON_SUBJECT_CODES.splice(csIdx, 1);
      if (MANDATORY_SET.has(code) && !AVAILABLE_MANDATORY_SUBJECT_CODES.includes(code)) {
        AVAILABLE_MANDATORY_SUBJECT_CODES.push(code);
      }
      const subj = SUBJECTS.find((s) => s.code === code);
      if (subj && subj.isComingSoon) {
        subj.isComingSoon = false;
      }
      changed = true;
    }
  }
  if (changed && typeof window !== "undefined") {
    window.dispatchEvent(new Event("rotorcraft_subjects_updated"));
  }
  return changed;
}

export const SUBJECTS: Subject[] = [
  {
    code: 'POF_H',
    name: 'Principles of Flight — Helicopter',
    shortName: 'Principles of Flight',
    iconName: 'RotateCw',
    description: 'Complete helicopter aerodynamics, rotor disc forces, blade motion, stability & control, power curves, autorotation, translational lift, vortex ring state, LTE, and flight limits.',
    sacaaQuestionCount: 35,
    timeLimitMinutes: 50,
    subTopics: [
      { id: 'BASIC_AERO', name: 'Chapter 1: Basic Aerodynamics & Rotor Disc Forces', description: 'Airfoil geometry, chord line, angle of attack, total rotor thrust (TRT), lift/thrust/drag vector resolution on helicopter rotor blades.' },
      { id: 'CONING_CORIOLIS', name: 'Chapter 2: Coning Angle, Centrifugal Force & Coriolis Effect', description: 'Balance of lift and centrifugal force, coning angle limits, conservation of angular momentum, and lead/lag hunting in articulated rotor heads.' },
      { id: 'GYRO_PRECESSION', name: 'Chapter 3: Gyroscopic Precession & Phase Lag', description: '90-degree gyroscopic phase lag, swashplate pitch link geometry, and cyclic control input vs maximum rotor blade displacement.' },
      { id: 'DISSYMMETRY_OF_LIFT', name: 'Chapter 4: Dissymmetry of Lift & Blade Flapping', description: 'Advancing vs retreating blade airflow velocity in forward helicopter flight and automatic compensation via flapping-to-equality.' },
      { id: 'TRANSLATIONAL_LIFT', name: 'Chapter 5: Translational Lift & ETL', description: 'Transition from hover into clean airflow (16–24 kts), induced flow reduction, power savings, and nose-up blowback tendency.' },
      { id: 'TRANSVERSE_FLOW', name: 'Chapter 6: Transverse Flow Effect', description: 'Differential induced flow between front and aft rotor disc halves (10–20 kts) and resulting lateral roll tendency and vibration.' },
      { id: 'TAIL_ROTOR_DRIFT', name: 'Chapter 7: Torque Reaction & Translating Tendency (Tail Rotor Drift)', description: 'Main rotor torque reaction, anti-torque tail rotor thrust drift, mast tilt, and cyclic bias compensation in a hover.' },
      { id: 'GROUND_EFFECT', name: 'Chapter 8: Ground Effect (HIGE vs HOGE)', description: 'Hovering in ground effect within one rotor diameter, tip vortex suppression, induced drag reduction, and power differences vs HOGE.' },
      { id: 'POWER_REQUIRED_AVAILABLE', name: 'Chapter 9: Helicopter Power Curves, Hover & Climb Performance', description: 'Induced, profile, and parasite power required vs power available, best endurance speed, best range speed, and maximum rate of climb.' },
      { id: 'STABILITY_CONTROL', name: 'Chapter 10: Helicopter Stability, Control & Trim', description: 'Static and dynamic stability of helicopters, pendular action, horizontal stabiliser function, cyclic/collective/pedal control coupling.' },
      { id: 'VORTEX_RING_STATE', name: 'Chapter 11: Vortex Ring State (Settling with Power)', description: 'Recirculating downwash envelope (low airspeed, high descent rate, power applied) and Vuichard / traditional recovery techniques.' },
      { id: 'RETREATING_BLADE_STALL', name: 'Chapter 12: Retreating Blade Stall & Vne Limits', description: 'High airspeed, high gross weight, high density altitude, turbulence, pitch-up and roll symptoms, and immediate recovery protocol.' },
      { id: 'AUTOROTATION', name: 'Chapter 13: Autorotation Aerodynamics & Flare', description: 'Driven, driving, and stall rotor regions during engine-off descent, collective management, RPM control, flare dynamics, and touchdown cushioning.' },
      { id: 'TAIL_ROTOR_FAILURES_LTE', name: 'Chapter 14: Loss of Tail Rotor Effectiveness (LTE) & Anti-Torque Failures', description: 'Main rotor disc vortex interference, weathercock stability, tail rotor vortex ring state, LTE recovery, and tail rotor drive/pitch failures.' },
      { id: 'FLIGHT_HAZARDS', name: 'Chapter 15: Dynamic Rollover, Mast Bumping & Ground Resonance', description: 'Pivot-point dynamic rollover limits, teetering rotor low-G pushover mast bumping hazards, and articulated rotor ground resonance coupling.' },
    ],
  },
  {
    code: 'ATG_H',
    name: 'Aircraft Technical & General — Helicopter',
    shortName: 'Aircraft Technical',
    iconName: 'Wrench',
    description: 'Helicopter airframe & undercarriage, flight controls, piston engines & systems, fluid/hydraulic systems, main & tail rotor assemblies, instruments, electrics, emergencies, and airworthiness.',
    sacaaQuestionCount: 30,
    timeLimitMinutes: 45,
    subTopics: [
      { id: 'ATG_CH1_AIRFRAME_UNDERCARRIAGE', name: 'Chapter 1: Airframe and Undercarriage', description: 'Helicopter structural stresses, fuselage construction types, tail boom layouts, and helicopter undercarriage (skids and wheels) configurations.' },
      { id: 'ATG_CH2_HELICOPTER_CONTROLS', name: 'Chapter 2: Helicopter Controls', description: 'Collective pitch lever, throttle/correlator/governor, cyclic stick, and anti-torque pedal controls alongside their aerodynamic effects.' },
      { id: 'ATG_CH3_PISTON_ENGINES', name: 'Chapter 3: Piston Engines', description: 'Design, construction, components, four-stroke operating principles, and valve timing of helicopter piston engines.' },
      { id: 'ATG_CH4_PISTON_ENGINE_SYSTEMS', name: 'Chapter 4: Piston Engine Systems', description: 'Fuel metering, carburettors, carburettor icing, fuel injection, dual magneto ignition systems, cooling, and helicopter engine management.' },
      { id: 'ATG_CH5_FLUID_BASED_SYSTEMS', name: 'Chapter 5: Fluid Based Systems', description: 'Helicopter fuel systems, aviation fuels, lubrication properties, oil systems, and helicopter hydraulic flight control servo systems.' },
      { id: 'ATG_CH6_ROTOR_ASSEMBLIES', name: 'Chapter 6: Main and Tail Rotor Assemblies', description: 'Rotor hinges (flapping, drag, feathering), rotor head classifications, swashplate mechanics, main/tail gearboxes, freewheel clutches, and anti-torque tail systems.' },
      { id: 'ATG_CH7_INSTRUMENTS', name: 'Chapter 7: Instruments', description: 'Helicopter pitot-static systems, flight instruments, gyroscopes, magnetic compass errors, and rotor/engine tachometer indicators.' },
      { id: 'ATG_CH8_ELECTRICAL_SYSTEM', name: 'Chapter 8: Electrical System', description: 'Electrical principles, helicopter batteries, DC/AC power generation, alternators, starters, busbars, and circuit protection devices.' },
      { id: 'ATG_CH9_EMERGENCY_PROCEDURES', name: 'Chapter 9: Emergency Procedures', description: 'Onboard extinguishing agents, portable fire extinguishers, warning annunciators, and handling technical in-flight helicopter emergencies.' },
      { id: 'ATG_CH10_AIRWORTHINESS_LIMITATIONS', name: 'Chapter 10: Airworthiness and Limitations', description: 'Helicopter maintenance logs, mandatory periodic inspections, component retirement lives, operational limitations, and regulatory standards.' },
    ],
  },
  {
    code: 'FPP_H',
    name: 'Flight Planning & Performance — Helicopter',
    shortName: 'Flight Planning',
    iconName: 'Calculator',
    description: 'Helicopter performance definitions, atmospheric behaviour & ISA, heliports & landing sites, performance graphs & H/V diagrams, fuel weight & endurance, longitudinal/lateral mass & balance, and hazards.',
    sacaaQuestionCount: 30,
    timeLimitMinutes: 60,
    subTopics: [
      { id: 'FPP_CH1_INTRO_DEFINITIONS', name: 'Chapter 1: Introduction & Definitions', description: 'Basic helicopter performance definitions, units of measurement, Newton’s laws of motion, and airspeed classifications (IAS, CAS, EAS, TAS).' },
      { id: 'FPP_CH2_ATMOSPHERIC_PERFORMANCE', name: 'Chapter 2: Atmospheric Behaviour & Performance', description: 'Atmospheric gases, ISA, pressure altitude and density altitude effects on helicopter rotor lift and engine power, altimetry, and E6-B calculations.' },
      { id: 'FPP_CH3_AERODROMES', name: 'Chapter 3: Aerodromes & Heliports', description: 'Heliport and landing site limitations, FATO/TLOF characteristics, surface types, approach/departure obstacles, and wind component determinations for helicopters.' },
      { id: 'FPP_CH4_PERFORMANCE_GRAPHS', name: 'Chapter 4: Performance Graphs and Tables', description: 'Helicopter performance graphs, density altitude charts, wind components, HIGE/HOGE hover ceilings, cruise/climb speed graphs, and Height-Velocity (H/V) diagrams.' },
      { id: 'FPP_CH5_FUEL_WEIGHT_PERFORMANCE', name: 'Chapter 5: Fuel Weight & Performance', description: 'Helicopter fuel weight calculations, specific weight, specific gravity, fuel consumption rates, mandatory helicopter VFR fuel reserves, and endurance planning.' },
      { id: 'FPP_CH6_MASS_AND_BALANCE', name: 'Chapter 6: Mass and Balance', description: 'Helicopter longitudinal and lateral CG balance, mass-arm-moment relationships, loading definitions, weight-shift computations, and cabin/baggage floor loading.' },
      { id: 'FPP_CH7_PERFORMANCE_HAZARDS', name: 'Chapter 7: Performance Hazards', description: 'Environmental and operational helicopter performance hazards including rotor icing, wake turbulence avoidance, wind shear, and microburst effects.' },
    ],
  },
  {
    code: 'ALW_H',
    name: 'Air Law & Operational Procedures',
    shortName: 'Air Law',
    iconName: 'ShieldAlert',
    description: 'SACAA CAR Parts 1, 12, 43, 47, 61, 67, 91, 139, Airspace & ATS rules, ICAO Articles & Annexes, and the PPL(H) Helicopter Supplement.',
    sacaaQuestionCount: 30,
    timeLimitMinutes: 45,
    subTopics: [
      { id: 'ALW_PART_1_DEFINITIONS', name: 'Part 1: Definitions and Abbreviations', description: 'Key helicopter and general aviation terminology, acronyms, and standard definitions used across South African Civil Aviation Regulations.' },
      { id: 'ALW_PART_12_ACCIDENTS', name: 'Part 12: Accidents and Incidents', description: 'Mandatory notification protocols, reporting timelines, and site preservation rules for helicopter accidents and serious incidents.' },
      { id: 'ALW_PART_43_47_REG_MAINT', name: 'Parts 43 & 47: Registration, Marking & General Maintenance', description: 'Helicopter nationality and registration markings, Certificate of Registration, MPI schedules, release to service, and pilot-permitted maintenance.' },
      { id: 'ALW_PART_61_LICENCING', name: 'Part 61: Pilot Licensing (PPL(H) General & Subparts)', description: 'General rules, SPL, PPL(H) helicopter privileges, type ratings, recency/currency, theoretical exams, and helicopter skill test requirements.' },
      { id: 'ALW_PART_67_MEDICAL', name: 'Part 67: Medical Certification', description: 'Medical fitness classes (Class 1/2), validity periods, examination standards, and holder duties for helicopter flight crew.' },
      { id: 'ALW_PART_91_OPERATING_RULES', name: 'Part 91: General Operating and Flight Rules (Helicopters)', description: 'Helicopter flight preparation, PIC responsibilities, right-of-way, minimum safe heights for helicopters, altimetry, onboard documents, and VFR fuel reserves.' },
      { id: 'ALW_AIRSPACE_ATS', name: 'Airspace Classification, ATS & Rules of the Air', description: 'South African airspace classes (A–G), Special Rules Areas, ATZ/CTR/TMA clearances, flight plans, marshalling and aerodrome light signals for helicopters.' },
      { id: 'ALW_PART_139_AERODROMES', name: 'Part 139: Aerodromes and Heliports', description: 'Safety measures, heliport markings and lighting, FATO/TLOF standards, nighttime heliport provisions, and regulations for licensed heliports.' },
      { id: 'ALW_ICAO_ANNEXES', name: 'ICAO Articles, Annexes & Search and Rescue', description: 'Foundational ICAO articles, Chicago Convention principles, and operational annexes including Annex 12 Search and Rescue.' },
      { id: 'ALW_HELICOPTER_SUPPLEMENT', name: 'Helicopter Supplement: PPL(H) Air Law', description: 'Specialized helicopter VFR weather minima, off-airfield landing rules, rotor-turning passenger rules, underslung loads, and PPL(H) operational limitations.' },
    ],
  },
  {
    code: 'MET_H',
    name: 'Meteorology',
    shortName: 'Meteorology',
    iconName: 'CloudRain',
    description: 'Complete Chapters 1–17: atmosphere, temperature, pressure, air masses, humidity, adiabatic stability, density, wind, clouds, thunderstorms, visibility & fog, icing, turbulence, mountain weather, frontal theory, South African climatology, and weather analysis.',
    sacaaQuestionCount: 30,
    timeLimitMinutes: 45,
    subTopics: [
      { id: 'MET_CH1_ATMOSPHERE', name: 'Chapter 1: The Atmosphere', description: 'Atmospheric composition, condensation nuclei, atmospheric layers, heating mechanisms, general circulation, ITCZ, and ISA.' },
      { id: 'MET_CH2_TEMPERATURE', name: 'Chapter 2: Temperature', description: 'Temperature conversions, measurement instruments, insolation, terrestrial radiation, and diurnal temperature variation.' },
      { id: 'MET_CH3_PRESSURE', name: 'Chapter 3: Pressure', description: 'Pressure units, barometers, pressure systems (highs, lows, ridges, troughs, cols), pressure gradient, and helicopter altimetry.' },
      { id: 'MET_CH4_AIRMASSES', name: 'Chapter 4: Air Masses and Fronts', description: 'Air mass classification, source regions, characteristics, modification factors, and frontal weather transitions.' },
      { id: 'MET_CH5_HUMIDITY_WATER', name: 'Chapter 5: Water in the Atmosphere & Humidity', description: 'States of water, latent heat, humidity measurement, relative humidity, and temperature–dew point relationship.' },
      { id: 'MET_CH6_ADIABATIC_STABILITY', name: 'Chapter 6: Adiabatic Processes & Stability', description: 'Environmental lapse rate, DALR, SALR, absolute and conditional stability, isotherms, and temperature inversions.' },
      { id: 'MET_CH7_DENSITY', name: 'Chapter 7: Density', description: 'Ideal gas laws (Boyle’s and Charles’s laws), gas equation, and temperature/pressure/humidity effects on air density and helicopter rotor performance.' },
      { id: 'MET_CH8_WIND', name: 'Chapter 8: Wind Systems & Local Winds', description: 'Pressure gradient force, Coriolis force, geostrophic wind, surface friction, backing/veering, land/sea breezes, Föhn and Berg winds.' },
      { id: 'MET_CH9_CLOUDS', name: 'Chapter 9: Clouds & Precipitation', description: 'Cloud formation lifting mechanisms (convection, orographic, turbulence, frontal), cloud families and genera, precipitation types, and helicopter VFR cloud hazards.' },
      { id: 'MET_CH10_THUNDERSTORMS', name: 'Chapter 10: Thunderstorms', description: 'Thunderstorm development stages, types, avoidance strategies, lightning, hail, microbursts, squall lines, and tornadoes.' },
      { id: 'MET_CH11_VISIBILITY_FOG', name: 'Chapter 11: Visibility, Fog, Mist & Haze', description: 'Meteorological visibility, RVR, radiation/advection/upslope/steam/frontal fog formation and dispersal, mist, haze, smoke, and low-visibility helicopter risks.' },
      { id: 'MET_CH12_ICING', name: 'Chapter 12: Icing', description: 'Icing conditions, supercooled water droplets, clear/rime/mixed ice and hoar frost on helicopter rotor blades, carburettor icing, and anti-ice/de-ice measures.' },
      { id: 'MET_CH13_TURBULENCE', name: 'Chapter 13: Turbulence & Wind Shear', description: 'Mechanical, thermal/convective, wake, and clear-air turbulence, low-level wind shear, and operational helicopter handling in turbulent air.' },
      { id: 'MET_CH14_MOUNTAIN_WEATHER', name: 'Chapter 14: Flight Over Mountainous Areas & Mountain Waves', description: 'Orographic lifting, leeward downdraughts, standing/mountain waves, lenticular and rotor clouds, valley/katabatic/anabatic winds, and mountain altimetry errors.' },
      { id: 'MET_CH15_FRONTAL_THEORY', name: 'Chapter 15: Frontal Theory', description: 'Polar front, mid-latitude cyclones, cold fronts, warm fronts, occluded fronts, and frontal weather passage across South Africa.' },
      { id: 'MET_CH16_SA_CLIMATOLOGY', name: 'Chapter 16: South African Weather & Climatology', description: 'Southern African summer and winter synoptic regimes, coastal lows, cut-off lows, ridging anticyclones, Berg winds, and regional helicopter weather hazards.' },
      { id: 'MET_CH17_WEATHER_ANALYSIS', name: 'Chapter 17: Weather Analysis and Forecasting', description: 'Synoptic charts, station model decodes, prognostic and significant weather charts, upper winds/temperatures, METARs, SPECI, TAFs, and SIGMETs.' },
    ],
  },
  {
    code: 'HP_H',
    name: 'Human Performance',
    shortName: 'Human Performance',
    iconName: 'Activity',
    description: 'Complete Chapters 1–10: atmosphere & barotrauma, lungs & hypoxia, circulation, vision, hearing & vestibular illusions, acceleration, nervous system, information processing, ADM, and flying health.',
    sacaaQuestionCount: 30,
    timeLimitMinutes: 45,
    subTopics: [
      { id: 'HP_CH1_ATMOSPHERE', name: 'Chapter 1: The Atmosphere', description: 'Atmospheric composition, ISA, pressure/altitude effects, gas laws, trapped gas barotrauma, and decompression sickness.' },
      { id: 'HP_CH2_LUNGS_BREATHING', name: 'Chapter 2: The Lungs and Breathing', description: 'Lung physiology, gaseous exchange, hypoxia types, time of useful consciousness, hyperventilation, and carbon monoxide poisoning.' },
      { id: 'HP_CH3_HEART_CIRCULATION', name: 'Chapter 3: The Heart and Circulation', description: 'Heart physiology, blood circulation, blood composition, blood pressure, and cardiac complications affecting helicopter pilots.' },
      { id: 'HP_CH4_EYES_VISION', name: 'Chapter 4: The Eyes and Vision', description: 'Eye anatomy, rods/cones, night vision, visual scanning, refractive errors, rotor-blade flicker vertigo, and visual illusions.' },
      { id: 'HP_CH5_EARS_BALANCE', name: 'Chapter 5: The Ears — Hearing and Balance', description: 'Ear anatomy, helicopter noise hearing protection, semicircular canals, otoliths, spatial disorientation, and vestibular illusions.' },
      { id: 'HP_CH6_ACCELERATION', name: 'Chapter 6: Acceleration', description: 'Physiological and circulatory effects of positive, negative, and transverse G-forces on helicopter pilots.' },
      { id: 'HP_CH7_NERVOUS_SYSTEM', name: 'Chapter 7: The Nervous System', description: 'Central, peripheral, and autonomic nervous systems and their role in helicopter pilot reflexes and flight coordination.' },
      { id: 'HP_CH8_INFO_PROCESSING', name: 'Chapter 8: Human Information Processing', description: 'Attention, memory, information processing pathways, helicopter cockpit workload breakdowns, judgment, and situational awareness.' },
      { id: 'HP_CH9_HUMAN_BEHAVIOUR', name: 'Chapter 9: Human Behaviour & ADM', description: 'Personality traits, hazardous attitudes, Threat & Error Management, and Aeronautical Decision Making (3P model).' },
      { id: 'HP_CH10_FLYING_HEALTH', name: 'Chapter 10: Flying and Health', description: 'Medical fitness, alcohol, tobacco, medications, stress, circadian rhythms, sleep/fatigue, and toxic cabin hazards.' },
    ],
  },
  {
    code: 'NAV_H',
    name: 'Navigation',
    shortName: 'Navigation',
    iconName: 'Compass',
    description: 'Complete Chapters 1–8: Earth geometry, compass & magnetism, solar system & time, aeronautical charts, E6-B navigation computer, practical helicopter VFR navigation, radio nav aids, and plotting.',
    sacaaQuestionCount: 30,
    timeLimitMinutes: 60,
    subTopics: [
      { id: 'NAV_CH1_THE_EARTH', name: 'Chapter 1: The Earth', description: 'Earth geometry, latitude/longitude, direction and distance measurement, tracks, great circles, rhumb lines, and convergency.' },
      { id: 'NAV_CH2_COMPASS_MAGNETISM', name: 'Chapter 2: Compass & Magnetism', description: 'Earth magnetism, variation, deviation, magnetic dip, turning errors, and acceleration/deceleration errors in helicopters.' },
      { id: 'NAV_CH3_SOLAR_SYSTEM_TIME', name: 'Chapter 3: Solar System & Time', description: 'Earth orbital plane, UTC/LMT/SAST time measurement, time conversions, and sunrise/sunset calculations.' },
      { id: 'NAV_CH4_AERONAUTICAL_CHARTS', name: 'Chapter 4: Aeronautical Charts', description: 'Chart projections and construction, scale calculations, conversion factors, and aeronautical chart symbols for low-level helicopter VFR.' },
      { id: 'NAV_CH5_NAV_COMPUTER', name: 'Chapter 5: Navigation Computer', description: 'E6-B flight computer, triangle of velocities, wind calculations, TAS/GS, temperature, altitude, and helicopter fuel computations.' },
      { id: 'NAV_CH6_PRACTICAL_NAV', name: 'Chapter 6: Practical Navigation', description: 'Helicopter VFR navigation planning, 1-in-60 rule, track errors, heading corrections, PNR/ETP, and top of descent.' },
      { id: 'NAV_CH7_RADIO_NAV_AIDS', name: 'Chapter 7: Radio Navigation Aids', description: 'NDB/ADF, VDF, VOR, DME, GNSS/GPS, primary/secondary radar, and helicopter transponders.' },
      { id: 'NAV_CH8_PLOTTING', name: 'Chapter 8: Plotting', description: 'Practical helicopter route plotting techniques, bearings, fixes, and chart plotting exercises.' },
    ],
  },
  {
    code: 'COM_H',
    name: 'Radiotelephony / Communications',
    shortName: 'Radio Comms',
    iconName: 'Radio',
    description: 'Complete helicopter radiotelephony: VHF propagation & transponders, standard ICAO phraseology, aerodrome/heliport & uncontrolled calls, controlled airspace & SRA, distress/urgency/radio failure, and weather broadcasts.',
    sacaaQuestionCount: 25,
    timeLimitMinutes: 40,
    isComingSoon: true,
    subTopics: [
      { id: 'RADIO_PROPAGATION', name: 'Chapter 1: VHF Wave Propagation & Transponders', description: 'VHF line-of-sight limits, terrain masking at low helicopter altitudes, radio checks, and transponder squawk codes (7500, 7600, 7700, 2000).' },
      { id: 'PHRASEOLOGY_ALPHABET', name: 'Chapter 2: Standard Aviation Phraseology & Readbacks', description: 'ICAO phonetic alphabet, number and altitude pronunciation, callsign conventions, and mandatory ATC readback items.' },
      { id: 'HELICOPTER_CALLOUTS', name: 'Chapter 3: Helicopter Aerodrome, Heliport & Off-Field Callouts', description: 'Hover taxi, air taxi, lift-off, heliport arrival/departure reports, and uncontrolled airfield TIBA broadcast procedures.' },
      { id: 'CONTROLLED_AIRSPACE_SRA', name: 'Chapter 4: Controlled Airspace, Special Rules Areas & Flight Plans', description: 'CTR/TMA entry clearances, Special Rules Area broadcasts, position reports, and closing/activating VFR flight plans.' },
      { id: 'DISTRESS_URGENCY', name: 'Chapter 5: Distress (MAYDAY), Urgency (PAN PAN) & Radio Failure', description: 'Priority hierarchy, 3x repetition, standard emergency message format, communications failure procedures, and visual light signals.' },
      { id: 'WEATHER_BROADCASTS', name: 'Chapter 6: ATIS, VOLMET & Weather Information Broadcasts', description: 'Receiving and acknowledging ATIS, obtaining QNH/wind/visibility updates, and requesting in-flight weather from FIS/ATC.' },
    ],
  },
];
