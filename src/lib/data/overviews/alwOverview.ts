import type { SubjectOverviewContent } from "@/lib/data/subjectOverviews";

export const ALW_OVERVIEW: SubjectOverviewContent = {
  sequenceNumber: 2,
  code: "ALW_H",
  displayTitle: "Air Law",
  overviewTitle: "Novice Pilot Conceptual Primer: Essential Air Law, Licensing, Medical Standards, and Flight Operations",
  phaseNumber: 1,
  phaseLabel: "Phase 1 · Pre-Solo Core",
  flightExerciseAlignment: "Aligns with First Solo Requirements, Circuit Rules & Local Airspace Entry",
  whyThisOrder:
    "Studied second right before your first solo so you master South African Civil Aviation Regulations (CAR Parts 12, 61, 62, 67, 91, 139), accident/incident duties, SPL/PPL privileges, Part 67 medical validity, alcohol/impairment rules, and helicopter logbook standards.",
  contentStatus: "READY",
  leadSummary:
    "A structured regulatory primer covering CAR Part architecture, critical aviation definitions (Accident/Incident/Flight Time/Ceiling/VMC/IMC), Part 12 ASIB reporting & wreckage preservation, Part 61 SPL/PPL licensing and Class vs. Type ratings, Part 67 medical validity & impairment duties, and Part 91 logbook & helicopter-specific operating rules.",
  flightExerciseLinks: [
    {
      exercise: "First Solo Authorization & Pre-Solo Sign-Off",
      connection:
        "Maps directly to all 8 SPL solo prerequisites, instructor written authorization, Day VMC domestic limits, and the 30-hour dual Director review rule.",
    },
    {
      exercise: "Daily Logbook & Helicopter Flight Time",
      connection:
        "Applies rotor-turn to rotor-stop helicopter flight time logging, PIC/Dual/SPIC/PICUS credit rules, 7-day / 48-hour entry windows, and 5-year retention.",
    },
    {
      exercise: "Personal Fitness & Emergency Reporting Duties",
      connection:
        "Reinforces Part 67 Class 1/2 medical validity, 8-hour / 0.02 g BAC alcohol rules, 21-day illness reporting, and Part 12 24-hour ASIB notification & wreckage preservation.",
    },
  ],
  customSections: [
    {
      id: "ALW_OV_1_1",
      partLabel: "1. Fundamentals of Civil Aviation Regulations & Core Terminology",
      sectionCode: "1.1",
      title: "Regulatory Architecture Overview (CAR Parts)",
      summary:
        "The Civil Aviation Regulations (CAR) form the legally binding framework for all aviation within national airspace, divided into structured Parts governing safety, licensing, medical fitness, flight rules, and aerodromes.",
      table: {
        caption: "Core Civil Aviation Regulation (CAR) Parts",
        headers: ["CAR Part", "Primary Scope & Operational Relevance"],
        rows: [
          [
            "Part 12",
            "Accidents and Incidents: Governs mandatory notification protocols, reporting timelines, and the legal preservation of aircraft wreckage and accident scenes.",
          ],
          [
            "Part 61",
            "Pilot Licensing: Sets the requirements, privileges, currency, and rating structures for student, private, commercial, and airline transport pilots (aeroplanes and helicopters).",
          ],
          [
            "Part 62",
            "National Pilot Licensing: Regulates licensing for non-type certificated aircraft and recreational aviation, including light sport aeroplanes (LSA), conventional microlights, gyroplanes, gliders, hang-gliders, and paragliders.",
          ],
          [
            "Part 67",
            "Medical Certification: Establishes physical fitness standards, medical examination classes, certificate validity periods, and pilot duty-to-report obligations regarding medical deficiencies.",
          ],
          [
            "Part 91",
            "General Operating and Flight Rules: Formulates the foundational rules of the air, operational limits, document carriage requirements, and safety duty rules applicable to all aircraft operations.",
          ],
          [
            "Part 139",
            "Aerodromes and Heliports: Regulates the licensing, operation, surface specifications, fire safety, and operational standards of land aerodromes and heliports.",
          ],
        ],
      },
      quickCheck: {
        question: "Which CAR Part governs Pilot Licensing for aeroplanes and helicopters, and which Part governs Accidents and Incidents?",
        options: [
          "Part 62 for Pilot Licensing; Part 91 for Accidents and Incidents",
          "Part 61 for Pilot Licensing; Part 12 for Accidents and Incidents",
          "Part 67 for Pilot Licensing; Part 139 for Accidents and Incidents",
          "Part 91 for Pilot Licensing; Part 61 for Accidents and Incidents",
        ],
        correctIndex: 1,
        explanation:
          "CAR Part 61 regulates Pilot Licensing (SPL/PPL/CPL/ATPL for aeroplanes and helicopters), while CAR Part 12 regulates Accidents and Incidents.",
      },
    },
    {
      id: "ALW_OV_1_2",
      partLabel: "1. Fundamentals of Civil Aviation Regulations & Core Terminology",
      sectionCode: "1.2",
      title: "Critical Aviation Definitions",
      summary:
        "Precise legal boundaries distinguishing Accidents, Incidents, and Serious Incidents — plus Aeroplane vs. Helicopter Flight Time, Cloud Ceiling, and VMC vs. IMC.",
      subItemsLayout: "stack",
      subItems: [
        {
          badge: "OCCURRENCE CLASSIFICATIONS",
          title: "Accident vs. Incident vs. Serious Incident",
          details: [
            {
              label: "Accident",
              value:
                "An occurrence associated with aircraft operation — for manned aircraft: from the time any person boards with intention of flight until all persons have disembarked; for unmanned aircraft: from when ready to move for flight until it comes to rest and primary propulsion is shut down — where: (1) a person is fatally or seriously injured (in aircraft, direct contact with any part incl. detached components, or direct jet blast/rotor/propeller wake); OR (2) aircraft sustains structural failure/damage adversely affecting structural strength, performance, or flight characteristics requiring major repair (excluding engine failure or minor damage limited to cowlings, accessories, propellers, wingtips, antennas, tyres, brakes, fairings, small dents, or small puncture holes); OR (3) aircraft is missing or completely inaccessible.",
              tone: "rose",
            },
            {
              label: "Incident",
              value: "An occurrence, other than an accident, associated with the operation of an aircraft that affects or could affect the safety of operation.",
              tone: "amber",
            },
            {
              label: "Serious Incident",
              value:
                "An incident involving circumstances indicating that an accident nearly occurred — e.g., near-collisions requiring an avoidance maneuver, controlled flight into terrain (CFIT) marginally avoided, aborted takeoffs or landings on closed/engaged runways, fire or smoke in the cockpit/cabin, engine disintegration, or uncommanded external sling-load release.",
              tone: "amber",
            },
          ],
        },
        {
          badge: "FLIGHT TIME & METEOROLOGICAL DEFINITIONS",
          title: "Flight Time, Cloud Ceiling & VMC vs. IMC",
          details: [
            {
              label: "Flight Time — Aeroplanes vs. Helicopters",
              value:
                "Aeroplanes: From the moment an aeroplane first moves under its own power for takeoff until it finally comes to rest at the end of flight. Helicopters: From the moment the rotor blades start turning until the helicopter finally comes to rest and the rotor blades are completely stopped.",
              tone: "cyan",
            },
            {
              label: "Cloud Ceiling",
              value: "The height above the surface of the base of the lowest cloud layer below 20,000 feet that covers more than half (more than 4/8ths) of the sky.",
              tone: "cyan",
            },
            {
              label: "VMC vs. IMC",
              value:
                "VMC (Visual Meteorological Conditions): Visibility, distance from cloud, and ceiling meeting or exceeding minimum VFR limits. IMC (Instrument Meteorological Conditions): Visibility, distance from cloud, or ceiling falling below minimum VFR thresholds.",
              tone: "emerald",
            },
          ],
        },
      ],
      quickCheck: {
        question: "How is Helicopter Flight Time legally measured, and how is Cloud Ceiling defined under the CARs?",
        options: [
          "From liftoff to touchdown; lowest cloud layer below 10,000 ft covering 2/8ths of the sky",
          "From the moment the rotor blades start turning until the helicopter comes to rest and rotor blades are completely stopped; lowest cloud layer below 20,000 ft covering more than half (> 4/8ths) of the sky",
          "From engine start to engine off; any cloud layer below 36,090 ft",
          "From first movement under power to parking brake set; lowest scattered cloud layer",
        ],
        correctIndex: 1,
        explanation:
          "Helicopter flight time runs from the moment the rotor blades start turning until the helicopter comes to rest and the blades come to a complete stop. Cloud Ceiling is the base of the lowest cloud layer below 20,000 ft covering more than half (> 4/8ths) of the sky.",
      },
    },
    {
      id: "ALW_OV_2_1",
      partLabel: "2. Emergency Management: Accident & Incident Reporting (Part 12)",
      sectionCode: "2.1",
      title: "Notification Responsibilities, Timelines & Required Particulars",
      summary:
        "CAR Part 12 establishes a strict 24-hour notification chain to the Aviation Safety Investigation Authority (ASIB), ATSU, or SAPS — using ACCID, SINCID, and INCID identifiers.",
      subItemsLayout: "grid-2",
      subItems: [
        {
          badge: "24-HOUR REPORTING CHAIN",
          title: "Who Must Notify ASIB, ATSU, or SAPS",
          details: [
            {
              label: "1. Primary Duty — Pilot-in-Command (PIC)",
              value: "Must notify ASIB, an Air Traffic Service Unit (ATSU), or the nearest South African Police Service (SAPS) station as soon as possible and within 24 hours.",
              tone: "rose",
            },
            {
              label: "2. Secondary Duty — Crew / Operator / Owner",
              value: "If PIC is deceased/incapacitated → surviving flight crew within 24 hours. If all crew are deceased/incapacitated → air service operator or aircraft owner within 24 hours.",
              tone: "amber",
            },
            {
              label: "3. Inter-Agency Relay",
              value: "Any ATSU or police station receiving an accident or incident notification must immediately relay all details to the ASIB.",
              tone: "cyan",
            },
          ],
        },
        {
          badge: "STANDARD IDENTIFIERS",
          title: "Notification Category Codes",
          details: [
            { label: "ACCID", value: "Aircraft Accident.", tone: "rose" },
            { label: "SINCID", value: "Serious Incident (accident nearly occurred).", tone: "amber" },
            { label: "INCID", value: "Incident (affects or could affect flight safety).", tone: "cyan" },
          ],
        },
      ],
      keyPoints: [
        "Particular 1: Aircraft manufacturer, model, nationality, registration marks, and serial number.",
        "Particular 2: Name of the owner, air service operator, or lessee.",
        "Particular 3: Qualifications of the Pilot-in-Command (PIC).",
        "Particular 4: Date and time of the occurrence (Local Time or UTC).",
        "Particular 5: Last point of departure and intended point of landing.",
        "Particular 6: Geographical position (latitude, longitude, or an easily defined geographical point).",
        "Particular 7: Number and nationality of crew members, passengers, and others killed or seriously injured.",
        "Particular 8: Description of the occurrence and extent of known damage to the aircraft.",
        "Particular 9: Physical characteristics of the accident site, access difficulties, and dangerous goods on board.",
      ],
      quickCheck: {
        question: "Within what maximum timeframe must the PIC (or surviving crew / operator / owner) notify the ASIB, an ATSU, or the nearest SAPS station after an accident or incident?",
        options: [
          "Within 48 hours",
          "As soon as possible and within 24 hours",
          "Within 7 days (same as Part 91 logbook entry)",
          "Within 72 hours",
        ],
        correctIndex: 1,
        explanation:
          "Under CAR Part 12, notification must be made to the ASIB, an ATSU, or the nearest SAPS station as soon as possible and within 24 hours (with any ATSU/SAPS immediately relaying details to ASIB).",
      },
    },
    {
      id: "ALW_OV_2_2",
      partLabel: "2. Emergency Management: Accident & Incident Reporting (Part 12)",
      sectionCode: "2.2",
      title: "Preservation of Accident Scenes & Wreckage",
      summary:
        "Interfering with or moving accident wreckage, components, contents, or ground impact marks is strictly prohibited until authorized by the Investigator-in-Charge (IIC) and cleared by customs — except under 5 explicit emergency exceptions.",
      callout: {
        type: "caution",
        title: "Strict Scene Preservation Mandate",
        body: "No person may interfere with an aircraft involved in an accident, its wreckage, component parts, contents, or ground impact marks until authorized by the Investigator-in-Charge (IIC) and cleared by a customs officer (where applicable).",
      },
      keyPoints: [
        "Legal Exception 1: Extricating or rescuing persons or animals trapped in the wreckage.",
        "Legal Exception 2: Protecting the aircraft or wreckage from destruction by fire or other environmental hazards.",
        "Legal Exception 3: Safeguarding precious metals, jewelry, or valuables by the owner, operator, or police guards.",
        "Legal Exception 4: Preventing immediate danger or removing an obstruction to public transport, other aircraft, or the general public.",
        "Legal Exception 5: Moving an aircraft or its components to a safe location when it has landed in water or is otherwise severely endangered.",
      ],
      quickCheck: {
        question: "Before the Investigator-in-Charge (IIC) arrives, under which condition is moving accident wreckage legally permitted?",
        options: [
          "To clear a private hangar apron for convenience",
          "To extricate trapped persons or animals, prevent destruction by fire, prevent obstruction/danger to public transport, safeguard valuables, or move an endangered aircraft from water",
          "To allow the aircraft owner to begin mechanical repairs immediately",
          "Never — not even to rescue trapped occupants",
        ],
        correctIndex: 1,
        explanation:
          "Wreckage interference is strictly prohibited until IIC (and customs, if applicable) clearance, except for the 5 explicit emergency exceptions (rescue, fire/hazard protection, valuables protection, preventing public/transport danger, or moving an endangered aircraft in water).",
      },
    },
    {
      id: "ALW_OV_3_1",
      partLabel: "3. Pilot Licensing Pathway & Privileges (Part 61)",
      sectionCode: "3.1",
      title: "Student Pilot Licence (SPL) Concepts, Solo Prerequisites & Limits",
      summary:
        "The SPL is the entry-level training licence allowing supervised solo flight — governed by 8 strict solo prerequisites, 5 operational limitations, and the 30-hour Director safety review threshold.",
      interactiveCalculator: "ALW_LICENSING",
      subItemsLayout: "grid-2",
      subItems: [
        {
          badge: "8 SOLO PREREQUISITES",
          title: "Required Before First Solo Flight",
          details: [
            { label: "Age, Medical & Dual Hours", value: "Minimum age 16 years • Valid Class 1 or Class 2 Medical • Minimum 10 hours dual flight instruction.", tone: "cyan" },
            { label: "Knowledge & Syllabus Exercises", value: "Demonstrated knowledge of basic principles of flight • Satisfactory completion of flight training exercises 1 through 13.", tone: "cyan" },
            { label: "Critical Emergency & Landing Skills", value: "Engine failure on initial climb-out and downwind • Recovery from ballooned or bounced landing • Go-around from full-flaps configuration.", tone: "emerald" },
          ],
        },
        {
          badge: "SPL OPERATIONAL LIMITS",
          title: "Strict Solo Flight Restrictions",
          details: [
            { label: "Authorization & Type", value: "Prior written instructor authorization for every solo flight/sequence; fly ONLY the specific aircraft type & model endorsed in logbook.", tone: "amber" },
            { label: "Passengers, Borders & Weather", value: "NO passengers • NO international flights (national borders only) • Strictly Day VMC (unless enrolled in an integrated program with night/instrument endorsements).", tone: "rose" },
            { label: "30-Hour Safety Review Threshold", value: "A student pilot who fails to reach solo status within 30 hours of dual instruction is a safety concern subject to formal review by the Director.", tone: "amber" },
          ],
        },
      ],
      quickCheck: {
        question: "What is the minimum age and minimum dual flight time required for SPL solo flight, and after how many dual hours without soloing is a student subject to Director review?",
        options: [
          "17 years, 15 hours dual; review after 45 hours",
          "16 years, 10 hours dual; review if failing to reach solo within 30 hours of dual instruction",
          "16 years, 5 hours dual; review after 20 hours",
          "18 years, 25 hours dual; no review limit exists",
        ],
        correctIndex: 1,
        explanation:
          "SPL solo requires minimum age 16, valid Class 1/2 medical, minimum 10 hours dual instruction, exercises 1–13, and emergency/landing proficiency. Failing to solo within 30 dual hours triggers formal review by the Director.",
      },
    },
    {
      id: "ALW_OV_3_2",
      partLabel: "3. Pilot Licensing Pathway & Privileges (Part 61)",
      sectionCode: "3.2",
      title: "Private Pilot Licence (PPL) Milestones, Exams & Currency",
      summary:
        "Complete Part 61 PPL eligibility, 45-hour flight experience structure, theoretical/skills test windows, 10-year/24-month revalidation rules, lapsed competency tiers, and 90-day passenger recency.",
      table: {
        caption: "PPL Legal, Experience & Examination Milestones",
        headers: ["Milestone Category", "Specific Legal & Experience Requirements"],
        rows: [
          [
            "Eligibility & Certifications",
            "Minimum age 17 years; valid Class 1 or Class 2 Medical Certificate; Restricted Aeronautical Radiotelephony Operator Certificate; holds or has held an SPL.",
          ],
          [
            "Flight Hour Requirements",
            "Minimum 45 total flight hours (MCM > 450 kg): Min 25h dual instruction (up to 5h in approved FSTD); Min 15h solo flight time; Min 5h solo cross-country including 1 triangular XC ≥ 150 NM with full-stop landings at 2 separate aerodromes away from base and at least one leg ≥ 50 NM from base.",
          ],
          [
            "Examinations & Skills Test Windows",
            "75% pass mark across all theoretical exams; all subjects passed within 18 months from first pass credit. Practical skills test passed within 36 months of final theoretical exam AND within 30 days of last dual instruction. Licence application submitted within 30 days of passing skills test.",
          ],
        ],
      },
      subItemsLayout: "grid-2",
      subItems: [
        {
          badge: "MAINTENANCE OF COMPETENCY",
          title: "10-Year Validity & 24-Month Revalidation",
          details: [
            { label: "Standard Revalidation", value: "Valid for 10 years provided annual currency fees are paid and competency is revalidated with a Grade I or Grade II instructor every 24 months.", tone: "emerald" },
            { label: "Passenger Carrying Recency", value: "To act as PIC carrying passengers: at least 3 takeoffs and 3 landings within the preceding 90 days in the same class or similar type.", tone: "cyan" },
          ],
        },
        {
          badge: "LAPSED COMPETENCY TIERS",
          title: "≤ 36 Months vs. > 36 Months Lapsed",
          details: [
            { label: "Lapsed ≤ 36 Months", value: "Undergo ground and flight training at an approved ATO, satisfy recency requirements, and pass a revalidation check in the same aircraft category.", tone: "amber" },
            { label: "Lapsed > 36 Months", value: "Must REWRITE the Air Law theoretical exam, complete refresher ground & flight training at an ATO, meet recency requirements, and pass an INITIAL licence skills test.", tone: "rose" },
          ],
        },
      ],
      quickCheck: {
        question: "If a PPL holder's competency has lapsed for MORE than 36 months, what extra exam and flight test are required compared to a lapse of 36 months or less?",
        options: [
          "Rewrite Meteorology and complete a 3-landing recency flight",
          "Rewrite the Air Law theoretical exam and pass an initial licence skills test (plus ATO refresher training & recency)",
          "Only pay double annual currency fees",
          "Rewrite all 8 theoretical exams from scratch",
        ],
        correctIndex: 1,
        explanation:
          "When competency lapses by more than 36 months, the pilot must rewrite the Air Law theoretical examination, complete ATO ground/flight refresher training, meet recency, and pass an initial licence skills test.",
      },
    },
    {
      id: "ALW_OV_3_3",
      partLabel: "3. Pilot Licensing Pathway & Privileges (Part 61)",
      sectionCode: "3.3",
      title: "Class Ratings vs. Type Ratings",
      summary:
        "Class Ratings group similar single-pilot aircraft categories (including SEH for single-engine helicopters), while Type Ratings mandate machine-specific training for complex, jet, multi-crew, or Director-designated aircraft.",
      table: {
        caption: "Class Ratings vs. Type Ratings",
        variant: "comparison",
        headers: ["Rating Category", "Scope & Operational Definition", "Representative Examples"],
        rows: [
          [
            "Class Rating",
            "Groups aircraft of similar operational characteristics certified for single-pilot operations (single-engine, multi-engine, land, and sea variants).",
            "• SEA(L): Single-Engine Aeroplane (Land) • SEA(S): Single-Engine Aeroplane (Sea) • MEA(L): Multi-Engine Aeroplane (Land) • SEH: Single-Engine Helicopter",
          ],
          [
            "Type Rating",
            "Required for complex, high-performance, or specialized aircraft demanding dedicated machine-specific theoretical and practical training.",
            "• Multi-crew certified aeroplanes • All turbojet & turbofan aeroplanes • Multi-crew certified helicopters • Any aircraft specifically designated by the Director",
          ],
        ],
      },
      quickCheck: {
        question: "Which rating category covers single-pilot Single-Engine Helicopters (SEH), and which is mandatory for multi-crew certified helicopters?",
        options: [
          "Type Rating for SEH; Class Rating for multi-crew helicopters",
          "Class Rating (SEH) for single-pilot single-engine helicopters; Type Rating for multi-crew certified helicopters",
          "National Pilot Licence (Part 62) for both",
          "No rating is required once a PPL is issued",
        ],
        correctIndex: 1,
        explanation:
          "Single-pilot single-engine helicopters fall under the Single-Engine Helicopter (SEH) Class Rating, whereas multi-crew certified helicopters require a dedicated Type Rating.",
      },
    },
    {
      id: "ALW_OV_4_1",
      partLabel: "4. Pilot Physiology, Medical Fitness & Duty Rules (Part 67 & Part 91)",
      sectionCode: "4.1",
      title: "Medical Certificate Classes & Validity Matrix (Part 67)",
      summary:
        "Designated aviation medical examiners issue Class 1 and Class 2 certificates whose validity shortens with age and single-crew commercial operations. A higher-class medical automatically covers all lower-class privileges.",
      interactiveCalculator: "ALW_MEDICAL",
      table: {
        caption: "Part 67 Medical Certificate Validity Matrix",
        headers: ["Certificate Class", "Target Pilot Privilege Group", "Validity (< 40 Yrs)", "Validity (40–49 Yrs)", "Validity (50+ Yrs)"],
        rows: [
          [
            "Class 1",
            "Commercial (CPL), Airline Transport (ATPL), Class 1 Test Pilot, Instrument Rating",
            "12 Calendar Months",
            "12 Calendar Months (Multi-crew commercial & CPL) • 6 Calendar Months (Single-crew ATPL/CPL)",
            "12 Calendar Months (Multi-crew commercial age 50–59) • 6 Calendar Months (Aged 60+ all commercial; or single-crew age 40+)",
          ],
          [
            "Class 2",
            "Student (SPL), Private Pilot (PPL), Class II Test Pilot, Commercial Glider",
            "60 Calendar Months",
            "24 Calendar Months",
            "12 Calendar Months",
          ],
        ],
      },
      keyPoints: [
        "Privilege Cascade: A higher-class medical automatically grants all privileges of lower classes (e.g., Class 1 covers Class 2, 3, and 4).",
        "Class 1 (< 40 years): Valid for 12 calendar months.",
        "Class 1 (Age 40+ Single-Crew Commercial): Drops to 6 calendar months for single-crew commercial air transport.",
        "Class 1 (Age 40–59 Multi-Crew Commercial & CPL): Remains 12 calendar months.",
        "Class 1 (Age 60+ All Commercial Operations): Drops to 6 calendar months regardless of crew configuration.",
      ],
      quickCheck: {
        question: "How long is a Class 2 Medical Certificate valid for a 35-year-old PPL pilot, versus a 45-year-old PPL pilot?",
        options: [
          "12 months for 35-year-old; 6 months for 45-year-old",
          "60 calendar months for 35-year-old (< 40); 24 calendar months for 45-year-old (40–49)",
          "24 calendar months for both",
          "60 calendar months until age 50",
        ],
        correctIndex: 1,
        explanation:
          "Class 2 validity is 60 calendar months (< 40 years), 24 calendar months (40–49 years), and 12 calendar months (50+ years).",
      },
    },
    {
      id: "ALW_OV_4_2",
      partLabel: "4. Pilot Physiology, Medical Fitness & Duty Rules (Part 67 & Part 91)",
      sectionCode: "4.2",
      title: "Medical Fitness Duties & Alcohol / Substance Restrictions",
      summary:
        "Pilots carry an active legal duty to notify medical authorities without delay upon specific medical events and must obey strict alcohol and zero-tolerance psychoactive substance regulations.",
      subItemsLayout: "grid-2",
      subItems: [
        {
          badge: "MANDATORY MEDICAL NOTIFICATIONS",
          title: "6 Events Requiring Immediate Authority Notification",
          details: [
            { label: "1. Injury / Hospitalization", value: "Any significant personal injury or hospitalization.", tone: "amber" },
            { label: "2. Surgery", value: "Any surgical operation or invasive medical procedure.", tone: "amber" },
            { label: "3. Regular Medication", value: "Commencement of any regular, prescribed medication usage." },
            { label: "4. Pregnancy", value: "Must notify without delay. Normal pregnancy: female pilots may fly between 12 and 26 weeks of gestation, subject to technical guidelines.", tone: "cyan" },
            { label: "5. Extended Illness (> 21 Days)", value: "Any illness causing inability to perform pilot duties for a period exceeding 21 days.", tone: "rose" },
            { label: "6. Psychiatric Treatment", value: "Receipt of any psychiatric treatment.", tone: "rose" },
          ],
        },
        {
          badge: "ZERO IMPAIRMENT · PART 91",
          title: "Alcohol & Psychoactive Substance Limits",
          details: [
            { label: "Bottle-to-Throttle Timeframe", value: "Absolute minimum 8 hours between consuming alcohol and reporting for operational duty or commencing a shift.", tone: "rose" },
            { label: "Blood Alcohol Concentration (BAC)", value: "Maximum permissible BAC is 0.02 grams per 100 millilitres of blood.", tone: "rose" },
            { label: "In-Flight & Standby Ban", value: "Consuming alcohol during operational duty or while on standby for operational duty is strictly prohibited.", tone: "amber" },
            { label: "Psychoactive Substances", value: "Absolute zero tolerance — must never exercise licence privileges under the influence of any psychoactive substance or narcotic drug.", tone: "rose" },
          ],
        },
      ],
      quickCheck: {
        question: "What are the legal minimum bottle-to-throttle period, maximum permissible BAC limit, and illness duration triggering mandatory medical reporting?",
        options: [
          "12 hours; 0.05 g/100 ml; 14 days",
          "8 hours; 0.02 g/100 ml; illness exceeding 21 days",
          "6 hours; 0.00 g/100 ml; 30 days",
          "24 hours; 0.04 g/100 ml; 7 days",
        ],
        correctIndex: 1,
        explanation:
          "Regulations require an absolute minimum 8-hour bottle-to-throttle window, maximum BAC of 0.02 g per 100 ml of blood, and mandatory medical notification for any illness preventing pilot duties for more than 21 days.",
      },
    },
    {
      id: "ALW_OV_5_1",
      partLabel: "5. Flight Logging & Helicopter Regulatory Operating Rules",
      sectionCode: "5.1",
      title: "Logbook Mechanics, Credit Rules & Retention Timelines",
      summary:
        "Every pilot must keep a permanent logbook (electronic logbooks printed & filed every 90 days), accurately crediting PIC/PICUS/SPIC/Dual/Co-pilot/Instrument time within strict entry deadlines.",
      subItemsLayout: "grid-2",
      subItems: [
        {
          badge: "6 FLIGHT TIME CATEGORIES",
          title: "Logbook Credit Rules",
          details: [
            { label: "PIC (Pilot-in-Command)", value: "Logged by the designated PIC, a student flying solo, or a flight instructor giving dual instruction.", tone: "emerald" },
            { label: "PICUS (PIC Under Supervision)", value: "Performing PIC duties under direct supervision of a supervising PIC on multi-crew aircraft (requires supervising PIC remarks certification).", tone: "cyan" },
            { label: "SPIC (Student PIC)", value: "Student in CPL or CPL/IR integrated training acting as PIC under supervision, provided the instructor does NOT intervene or influence any part of the flight.", tone: "cyan" },
            { label: "Dual, Co-pilot & Instrument Time", value: "Dual: training with qualified instructor noting air exercises. Co-pilot: multi-pilot certified aircraft. Instrument: controlling solely by instruments in actual or simulated IMC." },
          ],
        },
        {
          badge: "ENTRY & RETENTION DEADLINES",
          title: "Logbook Compliance Timelines",
          details: [
            { label: "Electronic Logbooks", value: "Permitted provided entries are printed on paper at least every 90 days and filed sequentially in a binder.", tone: "cyan" },
            { label: "Part 91 & Flight Training", value: "Entries must be made within 7 days of flight completion.", tone: "emerald" },
            { label: "International Commercial & Remote Ops", value: "International Commercial: within 14 days. Remote Ops away from home base: within 48 hours of returning to base.", tone: "amber" },
            { label: "Mandatory Record Retention", value: "Retain logbooks for at least 60 months (5 years) from the date you no longer hold a valid pilot licence.", tone: "rose" },
          ],
        },
      ],
      quickCheck: {
        question: "Within how many days must Part 91 flight training entries be logged, how often must electronic logbooks be printed, and how long must logbooks be retained after no longer holding a valid licence?",
        options: [
          "Within 48 hours; printed every 30 days; retained 24 months",
          "Within 7 days; printed at least every 90 days; retained at least 60 months (5 years)",
          "Within 14 days; printed annually; retained 36 months",
          "Within 30 days; no printing required; retained 10 years",
        ],
        correctIndex: 1,
        explanation:
          "Part 91 / flight training entries must be logged within 7 days (48 hours upon returning from remote ops; 14 days for international commercial). Electronic logbooks must be printed every 90 days, and logbooks must be retained for at least 60 months (5 years) after no longer holding a valid licence.",
      },
    },
    {
      id: "ALW_OV_5_2",
      partLabel: "5. Flight Logging & Helicopter Regulatory Operating Rules",
      sectionCode: "5.2",
      title: "Helicopter-Specific Regulatory Adjustments",
      summary:
        "Key regulatory differences distinguishing helicopter operations from fixed-wing aeroplanes across flight time measurement, night rating cross-country minimums, and SEH class structure.",
      table: {
        caption: "Helicopter vs. Aeroplane Regulatory Comparison",
        variant: "comparison",
        headers: ["Regulatory Area", "Helicopter Rule", "Aeroplane Comparison"],
        rows: [
          [
            "Flight Time Measurement",
            "Begins the moment the rotor blades start turning and ends when the helicopter stops at the conclusion of flight and the rotors come to a complete standstill.",
            "Begins when the aeroplane first moves under its own power for takeoff until it finally comes to rest.",
          ],
          [
            "Night Rating Dual Cross-Country",
            "Minimum total distance of 75 NM (with landings at two separate aerodromes away from base).",
            "Minimum total distance of 150 NM.",
          ],
          [
            "Class vs. Type Rating Structure",
            "Single-engine single-pilot helicopters fall under Single-Engine Helicopter (SEH) Class Rating; multi-crew helicopters mandate dedicated Type Ratings.",
            "Single-pilot variants use SEA(L)/SEA(S)/MEA(L) Class Ratings; multi-crew & turbojet/turbofan require Type Ratings.",
          ],
        ],
      },
      quickCheck: {
        question: "What is the minimum total distance for the mandatory dual cross-country flight for a Helicopter Night Rating (compared to an Aeroplane Night Rating)?",
        options: [
          "50 NM (vs. 100 NM for aeroplanes)",
          "75 NM with landings at two separate aerodromes away from base (vs. 150 NM for aeroplanes)",
          "150 NM for both helicopters and aeroplanes",
          "100 NM with one full-stop landing",
        ],
        correctIndex: 1,
        explanation:
          "A Helicopter Night Rating requires a minimum 75 NM dual cross-country flight with landings at two separate aerodromes away from base (half the 150 NM minimum required for aeroplanes).",
      },
    },
    {
      id: "ALW_OV_6_1",
      partLabel: "6. Registration, Maintenance & Part 91 Operating Rules",
      sectionCode: "6.1",
      title: "Parts 43 & 47: Aircraft Registration, MPI Schedules & Release to Service",
      summary:
        "Every South African civil helicopter carries a mandatory nationality and registration mark (Part 47) and must remain airworthy through scheduled Mandatory Periodic Inspections and a valid Certificate of Release to Service (Part 43).",
      table: {
        caption: "SACAA Parts 43 & 47 Core Exam Reference",
        headers: ["Regulatory Area", "SACAA Rule / Standard", "Key Exam Detail"],
        rows: [
          [
            "Nationality Marks (Part 47)",
            "ZS- (Type-Certificated), ZT- (Type-Certificated/Helicopters), ZU- (Non-Type-Certificated / NTCA)",
            "Followed by 3 letters (e.g., ZS-HAA); Certificate of Registration (C of R) must be carried on board",
          ],
          [
            "Mandatory Periodic Inspection (MPI)",
            "Every 100 flight hours OR 12 calendar months (whichever occurs first)",
            "Aircraft may NOT fly beyond MPI expiry without a formal SACAA extension / ferry permit",
          ],
          [
            "Certificate of Release to Service (CRS)",
            "Issued by a licensed AME / AMO after maintenance or MPI",
            "Must be verified valid by the PIC in the Flight Folio BEFORE every flight",
          ],
          [
            "Pilot-Permitted Maintenance",
            "Simple preventive tasks (e.g., tyre pressure, cleaning, refuelling, checking oil/sump drains, replacing bulbs where approved)",
            "Must be recorded in the Flight Folio; complex rigging, rotor balancing, or structural work strictly requires an AME",
          ],
        ],
      },
      quickCheck: {
        question:
          "How frequently must a South African type-certificated training helicopter undergo a Mandatory Periodic Inspection (MPI) under SACAA CAR Part 43?",
        options: [
          "Every 250 flight hours or 24 months.",
          "Every 100 flight hours or 12 calendar months, whichever occurs first.",
          "Only when a defect is reported by a student pilot.",
          "Every 50 flight hours regardless of calendar time.",
        ],
        correctIndex: 1,
        explanation:
          "Under SACAA Part 43, an MPI is mandatory every 100 flight hours or 12 months, whichever comes first, before a fresh Certificate of Release to Service is issued.",
      },
    },
    {
      id: "ALW_OV_6_2",
      partLabel: "6. Registration, Maintenance & Part 91 Operating Rules",
      sectionCode: "6.2",
      title: "Part 91: Onboard Documents, Right-of-Way, Min Safe Heights & Semi-Circular Rule",
      summary:
        "CAR Part 91 establishes the everyday legal duties of a Helicopter Pilot-in-Command — from mandatory documents on board and collision avoidance right-of-way to minimum safe heights and VFR cruising levels.",
      subItemsLayout: "grid-2",
      subItems: [
        {
          badge: "MANDATORY ONBOARD",
          title: "Required Helicopter Documents (Part 91)",
          details: [
            { label: "Aircraft Docs", value: "Certificate of Registration (C of R), Certificate of Airworthiness (C of A), Certificate of Release to Service (CRS), Radio Station Licence, Approved POH, Mass & Balance (valid 5 yrs), Flight Folio", tone: "cyan" },
            { label: "Pilot Docs", value: "Valid Pilot Licence (SPL/PPL(H)), Valid Medical Certificate, Radio Telephony Certificate, Current Aeronautical Charts", tone: "emerald" },
          ],
        },
        {
          badge: "COLLISION AVOIDANCE",
          title: "Right-of-Way & Semi-Circular Cruising Levels",
          details: [
            { label: "Priority Order", value: "Distress > Balloons > Gliders > Airships > Power-Driven (aircraft towing/refuelling have right-of-way over other power-driven)", tone: "amber" },
            { label: "Same Category Rules", value: "Converging: give way to aircraft on your RIGHT · Head-on: BOTH alter heading RIGHT · Overtaking: pass on the RIGHT · Landing: lower aircraft has right-of-way", tone: "cyan" },
            { label: "Semi-Circular VFR Levels (> 1,500 ft AGL)", value: "Magnetic Track 000°–179° (East): ODD thousands + 500 ft (e.g., 5,500 ft, FL075) · Magnetic Track 180°–359° (West): EVEN thousands + 500 ft (e.g., 6,500 ft, FL085)", tone: "emerald" },
          ],
        },
      ],
      callout: {
        type: "sacaa-note",
        title: "Helicopter Minimum Safe Heights & VFR Fuel Reserves (CAR Part 91)",
        body: "Over congested/built-up areas or open-air assemblies, a helicopter must fly high enough to land safely without undue hazard to persons or property on the ground in the event of power failure (and never below 1,000 ft above the highest obstacle within 2,000 ft unless taking off/landing or specifically authorized). Minimum Helicopter VFR Reserves: 20 min Day VFR / 30 min Night VFR at normal cruise.",
      },
      quickCheck: {
        question:
          "You are flying a helicopter VFR above 1,500 ft AGL on a Magnetic Track of 245° (Westbound). Which of the following is a valid SACAA VFR cruising level?",
        options: [
          "5,500 ft AMSL / FL055",
          "6,500 ft AMSL / FL065",
          "7,000 ft AMSL / FL070",
          "7,500 ft AMSL / FL075",
        ],
        correctIndex: 1,
        explanation:
          "For Magnetic Tracks 180°–359° (Westbound), the SACAA Semi-Circular Rule requires EVEN thousands + 500 ft for VFR flights (e.g., 4,500 ft, 6,500 ft, FL065, FL085). Eastbound (000°–179°) uses ODD + 500 ft.",
      },
    },
    {
      id: "ALW_OV_7_1",
      partLabel: "7. Airspace Classification, VFR Weather Minima & Aerodrome Signals",
      sectionCode: "7.1",
      title: "South African Airspace Classes (A–G), Helicopter VFR Minima & Light Signals",
      summary:
        "Knowing what clearances, radio comms, and VFR visibility/cloud clearance minima apply inside controlled (A, C, D, E) versus uncontrolled (F, G) airspace — plus light gun signals if your radio fails — is essential for every SACAA Air Law exam.",
      table: {
        caption: "SACAA Airspace Classes & Helicopter VFR Weather Minima (Class G ≤ 1,000 ft AGL)",
        headers: ["Airspace / Signal", "Key Requirement / Meaning", "Helicopter VFR Operational Rule"],
        rows: [
          [
            "Class A (Controlled)",
            "IFR ONLY — VFR strictly prohibited",
            "Two-way comms + ATC clearance mandatory; separation provided for all IFR traffic",
          ],
          [
            "Class C & D (CTR / TMA / ATZ)",
            "ATC clearance + continuous two-way VHF radio required BEFORE entry",
            "VFR Minima: 5 km visibility, 1,500 m horizontal / 1,000 ft vertical from cloud (below FL100); Special VFR requires ATC clearance",
          ],
          [
            "Class G (Uncontrolled) & Special Rules Areas (SRA)",
            "No ATC clearance required; broadcast TIBA position reports on designated SRA / 124.8 MHz frequency",
            "Helicopters at or below 1,000 ft AGL (clear of cloud, in sight of surface): minimum 800 m visibility (at speeds allowing timely obstacle/traffic avoidance)!",
          ],
          [
            "Aerodrome Light Gun (Comms Failure)",
            "Steady Green = Cleared to land/take off · Flashing Green = Return for landing / cleared to taxi · Steady Red = Give way & continue circling / STOP · Flashing Red = Aerodrome unsafe, do NOT land / taxi clear · Flashing White = Return to starting point",
            "Acknowledge light signals in flight by rocking helicopter gently (or flashing landing light at night)",
          ],
        ],
      },
      quickCheck: {
        question:
          "During a complete VHF radio failure approaching a controlled towered aerodrome, ATC shines a FLASHING RED light gun signal at your helicopter in flight. What does this command mean?",
        options: [
          "Cleared to land immediately on the active pad.",
          "Aerodrome is unsafe — do NOT land.",
          "Return for landing and wait for steady green.",
          "Give way to other aircraft and continue circling.",
        ],
        correctIndex: 1,
        explanation:
          "In flight: Steady Red = Give way & continue circling; Flashing Red = Aerodrome unsafe, DO NOT LAND; Steady Green = Cleared to land; Flashing Green = Return for landing.",
      },
    },
    {
      id: "ALW_OV_8_1",
      partLabel: "8. Part 139 Heliports, ICAO Annexes & Search and Rescue (SAR)",
      sectionCode: "8.1",
      title: "ICAO Chicago Convention, Key Annexes, Flight Plans & SAR Alerting Phases",
      summary:
        "South African Civil Aviation Regulations derive directly from the 1944 Chicago Convention (ICAO), with Annex 12 governing Search and Rescue (SAR) alerting phases whenever a filed flight plan goes overdue.",
      table: {
        caption: "High-Yield ICAO Annexes & Three SAR Emergency Phases",
        headers: ["ICAO Reference / SAR Phase", "Scope / Trigger", "Operational Meaning"],
        rows: [
          [
            "Key ICAO Annexes",
            "Annex 1 (Personnel Licensing) · Annex 2 (Rules of the Air) · Annex 6 (Operation of Aircraft) · Annex 8 (Airworthiness) · Annex 12 (SAR) · Annex 13 (Accident Investigation) · Annex 14 Vol. II (Heliports)",
            "Memorise these core annex numbers — frequently tested in SACAA Air Law multiple-choice questions",
          ],
          [
            "SAR Phase 1 · INCERFA",
            "Uncertainty Phase",
            "Uncertainty exists regarding the safety of an aircraft and its occupants (e.g., failed to report or close flight plan within 30 min of ETA)",
          ],
          [
            "SAR Phase 2 · ALERFA",
            "Alert Phase",
            "Apprehension exists as to the safety of the aircraft and occupants (e.g., failed to land after clearance or communication searches unsuccessful)",
          ],
          [
            "SAR Phase 3 · DETRESFA",
            "Distress Phase",
            "Reasonable certainty that the aircraft and occupants are threatened by grave and imminent danger (e.g., fuel exhausted, MAYDAY received, forced landing reported)",
          ],
        ],
      },
      callout: {
        type: "exam-tip",
        title: "Always Close Your Flight Plan (SAR)!",
        body: "When filing a VFR flight plan with SAR requested (e.g., 'SAR Normal' or 'SAR +1 hr'), failing to cancel SAR on arrival triggers INCERFA → ALERFA → DETRESFA and launches costly search assets.",
      },
      quickCheck: {
        question:
          "Under ICAO Annex 12 Search and Rescue (SAR) procedures, what is the correct escalating sequence of the three emergency phases?",
        options: [
          "ALERFA → INCERFA → DETRESFA",
          "INCERFA (Uncertainty) → ALERFA (Alert) → DETRESFA (Distress)",
          "DETRESFA → ALERFA → INCERFA",
          "PAN PAN → INCERFA → MAYDAY",
        ],
        correctIndex: 1,
        explanation:
          "SAR emergency phases escalate strictly in order: INCERFA (Uncertainty Phase) → ALERFA (Alert Phase) → DETRESFA (Distress Phase).",
      },
    },
  ],
};
