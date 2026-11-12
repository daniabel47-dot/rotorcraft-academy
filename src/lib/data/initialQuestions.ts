import { Question } from "@/types";

export const INITIAL_QUESTIONS: Question[] = [
  // --- PRINCIPLES OF FLIGHT (POF_H) ---
  {
    question_id: "POFH-00101",
    subject_code: "POF_H",
    subject_name: "Principles of Flight — Helicopter",
    sub_topic_id: "DISSYMMETRY_OF_LIFT",
    sub_topic_name: "Dissymmetry of Lift & Blade Flapping",
    difficulty_level: "EXAM_STANDARD",
    question_text: "In forward flight, how does a semi-rigid main rotor system automatically compensate for dissymmetry of lift?",
    options: [
      {
        option_id: "A",
        text: "By increasing collective pitch on the retreating blade automatically through mechanical mixer linkages.",
        is_correct: false,
        explanation: "Incorrect. Collective pitch changes the blade angle of all rotor blades simultaneously, and does not compensate for forward speed differential."
      },
      {
        option_id: "B",
        text: "By utilizing cyclic feathering inputs controlled strictly by the automatic flight control system (AFCS).",
        is_correct: false,
        explanation: "Incorrect. Blade flapping is an inherent aerodynamic response in teetering rotor heads, not dependent on AFCS."
      },
      {
        option_id: "C",
        text: "Through blade flapping: the advancing blade flaps up decreasing its angle of attack, while the retreating blade flaps down increasing its angle of attack.",
        is_correct: true,
        explanation: "Correct. Blade flapping changes relative wind velocity vectors. Upward flapping on the advancing blade decreases angle of attack, and downward flapping on the retreating blade increases angle of attack, equalizing lift across the rotor disc."
      },
      {
        option_id: "D",
        text: "Through horizontal hunting action controlled by the drag hinges on the advancing side.",
        is_correct: false,
        explanation: "Incorrect. Hunting action (lead/lag) compensates for Conservation of Angular Momentum (Coriolis Effect), not dissymmetry of lift."
      }
    ],
    syllabus_reference: "FAA-H-8083-21B Chapter 3 / SACAA PPL(H) Syllabus 2.1.4",
    status: "APPROVED"
  },
  {
    question_id: "POFH-00102",
    subject_code: "POF_H",
    subject_name: "Principles of Flight — Helicopter",
    sub_topic_id: "GYRO_PRECESSION",
    sub_topic_name: "Gyroscopic Precession & Phase Lag",
    difficulty_level: "EXAM_STANDARD",
    question_text: "Because of gyroscopic precession, if a cyclic input increases blade pitch at the 12 o'clock position (nose of helicopter) on a counter-clockwise rotating rotor system, where does the maximum upward blade deflection occur?",
    options: [
      {
        option_id: "A",
        text: "At the 9 o'clock position (left side of the rotor disc).",
        is_correct: true,
        explanation: "Correct. On a counter-clockwise rotating rotor system, 90 degrees in the direction of rotation from 12 o'clock is the 9 o'clock position (left flank), resulting in disc tilt."
      },
      {
        option_id: "B",
        text: "At the 12 o'clock position directly over the nose.",
        is_correct: false,
        explanation: "Incorrect. Due to gyroscopic precession, the result of an applied force occurs approximately 90 degrees later in the direction of rotation."
      },
      {
        option_id: "C",
        text: "At the 3 o'clock position (right side of the rotor disc).",
        is_correct: false,
        explanation: "Incorrect. 3 o'clock would be 90 degrees prior to or opposite the direction of counter-clockwise rotation."
      },
      {
        option_id: "D",
        text: "At the 6 o'clock position (aft rotor disc).",
        is_correct: false,
        explanation: "Incorrect. 6 o'clock represents a 180-degree shift, not the 90-degree phase lag of gyroscopic precession."
      }
    ],
    syllabus_reference: "FAA-H-8083-21B Chapter 2 / SACAA PPL(H) Syllabus 2.1.3",
    status: "APPROVED"
  },
  {
    question_id: "POFH-00103",
    subject_code: "POF_H",
    subject_name: "Principles of Flight — Helicopter",
    sub_topic_id: "CONING_CORIOLIS",
    sub_topic_name: "Coning Angle & Coriolis Effect",
    difficulty_level: "EXAM_STANDARD",
    question_text: "Why do fully articulated rotor heads incorporate lead-lag (drag) hinges?",
    options: [
      {
        option_id: "A",
        text: "To absorb the violent twisting moments produced during rapid throttle roll-off in autorotation.",
        is_correct: false,
        explanation: "Incorrect. Lead-lag hinges allow in-plane fore and aft movement, not torsional twist."
      },
      {
        option_id: "B",
        text: "To prevent teetering limits from causing catastrophic mast bumping during low-G maneuvers.",
        is_correct: false,
        explanation: "Incorrect. Mast bumping occurs on two-bladed semi-rigid teetering systems, not articulated heads with drag hinges."
      },
      {
        option_id: "C",
        text: "To increase total rotor thrust when hovering at high density altitudes.",
        is_correct: false,
        explanation: "Incorrect. Lead-lag hinges are structural stress-relief components and do not increase aerodynamic thrust."
      },
      {
        option_id: "D",
        text: "To relieve bending stresses caused by Coriolis effect (conservation of angular momentum) as the blades flap up and down.",
        is_correct: true,
        explanation: "Correct. As a rotor blade flaps upward, its center of mass moves closer to the axis of rotation. By the law of conservation of angular momentum, the blade accelerates forward (leads); when flapping down, it decelerates (lags). Drag hinges relieve the root bending stresses."
      }
    ],
    syllabus_reference: "FAA-H-8083-21B Chapter 2 / SACAA PPL(H) Syllabus 2.1.2",
    status: "APPROVED"
  },
  {
    question_id: "POFH-00104",
    subject_code: "POF_H",
    subject_name: "Principles of Flight — Helicopter",
    sub_topic_id: "VORTEX_RING_STATE",
    sub_topic_name: "Vortex Ring State (Settling with Power)",
    difficulty_level: "EXAM_STANDARD",
    question_text: "Which combination of flight conditions precipitates the onset of Vortex Ring State (Settling with Power)?",
    options: [
      {
        option_id: "A",
        text: "High forward airspeed above 70 knots, high rotor RPM, and zero engine power.",
        is_correct: false,
        explanation: "Incorrect. These conditions describe a normal forward descent or autorotation entry, not VRS."
      },
      {
        option_id: "B",
        text: "Steep turns at high gross weight exceeding the critical Mach number of the advancing blade.",
        is_correct: false,
        explanation: "Incorrect. This leads to blade tip compressibility effects, not vortex ring state."
      },
      {
        option_id: "C",
        text: "Low airspeed (below 30 kts), descent rate greater than 300 fpm, and 20% to 100% engine power applied.",
        is_correct: true,
        explanation: "Correct. Vortex Ring State requires low airspeed (less than ETL), a descent rate exceeding approximately 300 fpm, and engine power applied, causing the rotor to settle into its own recirculating downwash."
      },
      {
        option_id: "D",
        text: "Rapid throttle opening on the ground causing ground resonance through the landing gear.",
        is_correct: false,
        explanation: "Incorrect. That describes ground resonance dynamics, not aerodynamic settling with power."
      }
    ],
    syllabus_reference: "FAA-H-8083-21B Chapter 11 / SACAA PPL(H) Syllabus 2.1.8",
    status: "APPROVED"
  },
  {
    question_id: "POFH-00105",
    subject_code: "POF_H",
    subject_name: "Principles of Flight — Helicopter",
    sub_topic_id: "FLIGHT_HAZARDS",
    sub_topic_name: "Mast Bumping & Ground Resonance",
    difficulty_level: "EXAM_STANDARD",
    question_text: "What is the immediate, mandatory corrective pilot action if low-G conditions occur in a helicopter equipped with a semi-rigid teetering rotor system?",
    options: [
      {
        option_id: "A",
        text: "Apply full lateral cyclic into the direction of roll to level the fuselage.",
        is_correct: false,
        explanation: "Incorrect. Lateral cyclic during low-G will exceed the flapping hinge limits and trigger immediate catastrophic mast bumping."
      },
      {
        option_id: "B",
        text: "Apply gentle, smooth aft cyclic to restore positive G-loading on the rotor disc before making any lateral cyclic corrections.",
        is_correct: true,
        explanation: "Correct. In low-G, rotor thrust is near zero so cyclic produces little attitude change while tail rotor thrust rolls the fuselage. Applying gentle aft cyclic reloads the rotor disc with positive G. Only once positive G is restored should roll be corrected."
      },
      {
        option_id: "C",
        text: "Dump collective fully down and apply full left anti-torque pedal.",
        is_correct: false,
        explanation: "Incorrect. Lowering collective further reduces rotor thrust and exacerbates the low-G condition."
      },
      {
        option_id: "D",
        text: "Immediately pull full aft cyclic and engage the rotor brake.",
        is_correct: false,
        explanation: "Incorrect. Violent cyclic application can bump the mast, and engaging the rotor brake in flight is catastrophic."
      }
    ],
    syllabus_reference: "FAA-H-8083-21B Chapter 11 / SACAA PPL(H) Syllabus 2.1.12",
    status: "APPROVED"
  },
  {
    question_id: "POFH-00106",
    subject_code: "POF_H",
    subject_name: "Principles of Flight — Helicopter",
    sub_topic_id: "AUTOROTATION",
    sub_topic_name: "Autorotation Aerodynamics & Flare",
    difficulty_level: "EXAM_STANDARD",
    question_text: "During steady vertical autorotation, which region of the rotor blade produces the driving force (autorotative force) that maintains rotor RPM?",
    options: [
      {
        option_id: "A",
        text: "The driven region at the blade tips (approx. outer 30%).",
        is_correct: false,
        explanation: "Incorrect. In the driven region, the total aerodynamic force vector tilts aft of the axis of rotation, creating drag that slows the blade down."
      },
      {
        option_id: "B",
        text: "The driving region located in the middle section of the blade (approx. 25% to 70% radius).",
        is_correct: true,
        explanation: "Correct. In the driving (autorotative) region, the resultant aerodynamic force vector tilts forward of the axis of rotation, providing continuous thrust that overcomes drag from the driven and stall regions, keeping the rotor turning."
      },
      {
        option_id: "C",
        text: "The stall region located nearest to the blade root (inner 25%).",
        is_correct: false,
        explanation: "Incorrect. The inner stall region operates above the critical angle of attack and produces only drag."
      },
      {
        option_id: "D",
        text: "The hub assembly through residual engine flywheel inertia.",
        is_correct: false,
        explanation: "Incorrect. The engine is disengaged via the freewheel clutch; the rotor is sustained solely by aerodynamic forces across the driving blade region."
      }
    ],
    syllabus_reference: "FAA-H-8083-21B Chapter 3 / SACAA PPL(H) Syllabus 2.1.11",
    status: "APPROVED"
  },

  // --- AIRCRAFT TECHNICAL & GENERAL (ATG_H) ---
  {
    question_id: "ATGH-00201",
    subject_code: "ATG_H",
    subject_name: "Aircraft Technical & General — Helicopter",
    sub_topic_id: "DRIVETRAIN",
    sub_topic_name: "Drivetrain, Gearboxes & Clutches",
    difficulty_level: "EXAM_STANDARD",
    question_text: "What is the primary function of the sprag clutch (freewheel unit) in a helicopter drivetrain?",
    options: [
      {
        option_id: "A",
        text: "To allow the tail rotor to turn faster than the main rotor during taxi operations.",
        is_correct: false,
        explanation: "Incorrect. The tail rotor and main rotor remain mechanically synchronized via gear ratios."
      },
      {
        option_id: "B",
        text: "To automatically disengage the engine from the main rotor drive system whenever engine RPM falls below rotor RPM.",
        is_correct: true,
        explanation: "Correct. The sprag (freewheeling) unit automatically disconnects the engine from the transmission during an engine failure or autorotation, preventing engine drag from slowing down the main rotor."
      },
      {
        option_id: "C",
        text: "To modulate rotor speed automatically without pilot collective movement.",
        is_correct: false,
        explanation: "Incorrect. Rotor RPM is governed by throttles, governors, or correlators, not the freewheel clutch."
      },
      {
        option_id: "D",
        text: "To lock the rotor blades during windy shutdown conditions on the tarmac.",
        is_correct: false,
        explanation: "Incorrect. The rotor brake performs rotor deceleration and tie-down locking, not the freewheeling sprag clutch."
      }
    ],
    syllabus_reference: "FAA-H-8083-21B Chapter 4 / SACAA PPL(H) Syllabus 2.2.3",
    status: "APPROVED"
  },
  {
    question_id: "ATGH-00202",
    subject_code: "ATG_H",
    subject_name: "Aircraft Technical & General — Helicopter",
    sub_topic_id: "FLIGHT_CONTROLS",
    sub_topic_name: "Flight Controls & Swashplate Assembly",
    difficulty_level: "EXAM_STANDARD",
    question_text: "How does raising the collective lever affect the swashplate assembly?",
    options: [
      {
        option_id: "A",
        text: "It tilts the swashplate forward and to the left to overcome translational tendency.",
        is_correct: false,
        explanation: "Incorrect. Tilting is caused by cyclic inputs, not collective lever elevation."
      },
      {
        option_id: "B",
        text: "It translates the entire swashplate assembly vertically along the mast without tilting it, increasing pitch equally on all main rotor blades.",
        is_correct: true,
        explanation: "Correct. Raising the collective moves the stationary and rotating swashplates vertically along the main rotor mast as a unit, increasing the pitch angle of all blades simultaneously and equally."
      },
      {
        option_id: "C",
        text: "It increases tail rotor blade pitch while decreasing main rotor pitch to conserve engine torque.",
        is_correct: false,
        explanation: "Incorrect. Raising collective increases main rotor blade pitch, which increases torque and requires right/left pedal input to compensate."
      },
      {
        option_id: "D",
        text: "It disengages the drive scissors allowing the rotating swashplate to spin freely at double speed.",
        is_correct: false,
        explanation: "Incorrect. Drive scissors keep the rotating swashplate synchronized with the mast at all times."
      }
    ],
    syllabus_reference: "FAA-H-8083-21B Chapter 4 / SACAA PPL(H) Syllabus 2.2.2",
    status: "APPROVED"
  },
  {
    question_id: "ATGH-00203",
    subject_code: "ATG_H",
    subject_name: "Aircraft Technical & General — Helicopter",
    sub_topic_id: "PISTON_POWERPLANT",
    sub_topic_name: "Piston Powerplants (Lycoming O-320/O-360/IO-540)",
    difficulty_level: "EXAM_STANDARD",
    question_text: "Why are helicopters powered by carbureted piston engines (such as the Lycoming O-360 in the Robinson R22) exceptionally vulnerable to carburetor icing during descent?",
    options: [
      {
        option_id: "A",
        text: "Because descent is conducted with low manifold pressure (partially closed throttle valve), creating maximum fuel vaporization drop and pressure drop across the venturi.",
        is_correct: true,
        explanation: "Correct. During descent with low collective/throttle, the throttle butterfly is restricted. This creates maximum pressure drop and temperature depression across the venturi, causing rapid moisture condensation and ice accretion even in ambient temperatures up to 25°C."
      },
      {
        option_id: "B",
        text: "Because cooling fans force cold ambient air directly into the intake manifold during descent.",
        is_correct: false,
        explanation: "Incorrect. The cooling fan cools the engine cylinders, not the internal intake venturi."
      },
      {
        option_id: "C",
        text: "Because the fuel-air mixture automatically enriches to 100% fuel when collective is lowered.",
        is_correct: false,
        explanation: "Incorrect. Mixture ratio does not automatically richen to 100% on collective reduction."
      },
      {
        option_id: "D",
        text: "Because tail rotor wash is directed through the air intake filter when descending backwards.",
        is_correct: false,
        explanation: "Incorrect. Carburetor icing is purely a thermodynamic phenomenon inside the carburetor venturi."
      }
    ],
    syllabus_reference: "FAA-H-8083-21B Chapter 4 / SACAA PPL(H) Syllabus 2.2.4",
    status: "APPROVED"
  },

  // --- FLIGHT PLANNING & PERFORMANCE (FPP_H) ---
  {
    question_id: "FPPH-00301",
    subject_code: "FPP_H",
    subject_name: "Flight Planning & Performance — Helicopter",
    sub_topic_id: "HEIGHT_VELOCITY",
    sub_topic_name: "Height-Velocity Diagram (Dead Man’s Curve)",
    difficulty_level: "EXAM_STANDARD",
    question_text: "What danger exists when hovering in the upper shaded region of a helicopter's Height-Velocity (H/V) Diagram (high altitude, zero airspeed)?",
    options: [
      {
        option_id: "A",
        text: "The main rotor blades will exceed their critical tip Mach number and disbond.",
        is_correct: false,
        explanation: "Incorrect. Mach tuck and blade disbonding are high-speed forward flight issues."
      },
      {
        option_id: "B",
        text: "If an engine failure occurs, there is insufficient forward airspeed to generate an effective flare, and insufficient altitude to convert potential energy into adequate rotor RPM before ground impact.",
        is_correct: true,
        explanation: "Correct. In the high-hover shaded area, zero airspeed means no translational lift can be gained quickly. As the helicopter enters autorotative descent, high sink rate develops before the pilot can achieve sufficient airspeed to execute a safe flare."
      },
      {
        option_id: "C",
        text: "The tail rotor immediately reverses direction due to anti-torque governor failure.",
        is_correct: false,
        explanation: "Incorrect. Tail rotor mechanics are unaffected by the H/V diagram envelope."
      },
      {
        option_id: "D",
        text: "Ground effect will push the helicopter into an uncontrolled climb.",
        is_correct: false,
        explanation: "Incorrect. The upper region is high out of ground effect (HOGE)."
      }
    ],
    syllabus_reference: "FAA-H-8083-21B Chapter 7 / SACAA PPL(H) Syllabus 2.3.3",
    status: "APPROVED"
  },
  {
    question_id: "FPPH-00302",
    subject_code: "FPP_H",
    subject_name: "Flight Planning & Performance — Helicopter",
    sub_topic_id: "HOVER_PERFORMANCE",
    sub_topic_name: "Hover Performance Charts (HIGE vs HOGE)",
    difficulty_level: "EXAM_STANDARD",
    question_text: "How does hovering Out of Ground Effect (HOGE) compare to hovering In Ground Effect (HIGE) at the same gross weight and density altitude?",
    options: [
      {
        option_id: "A",
        text: "HOGE requires substantially less power because the downwash encounters zero ground friction.",
        is_correct: false,
        explanation: "Incorrect. HOGE requires more power, not less."
      },
      {
        option_id: "B",
        text: "HOGE requires more engine power because induced flow and wingtip/blade tip vortex recirculation are larger, requiring higher blade pitch and generating more induced drag.",
        is_correct: true,
        explanation: "Correct. Out of ground effect (above approximately one rotor diameter), downwash is unrestricted, tip vortices expand, and induced flow increases dramatically. This requires a higher blade pitch angle to maintain lift, significantly increasing induced drag and horsepower required."
      },
      {
        option_id: "C",
        text: "HOGE and HIGE require identical power as rotor lift is strictly governed by gross weight.",
        is_correct: false,
        explanation: "Incorrect. Ground proximity fundamentally alters the airflow geometry and induced flow velocity."
      },
      {
        option_id: "D",
        text: "HIGE requires more power due to ground bounce acoustic backpressure.",
        is_correct: false,
        explanation: "Incorrect. HIGE reduces required power by damping induced flow."
      }
    ],
    syllabus_reference: "FAA-H-8083-21B Chapter 7 / SACAA PPL(H) Syllabus 2.3.2",
    status: "APPROVED"
  },
  {
    question_id: "FPPH-00303",
    subject_code: "FPP_H",
    subject_name: "Flight Planning & Performance — Helicopter",
    sub_topic_id: "WEIGHT_BALANCE_LAT",
    sub_topic_name: "Lateral Weight & Balance & Fuel Burn",
    difficulty_level: "EXAM_STANDARD",
    question_text: "Why is lateral Center of Gravity (CG) calculation far more critical in helicopters than in light fixed-wing aircraft?",
    options: [
      {
        option_id: "A",
        text: "Because helicopters have no rudder pedals to offset asymmetric loading.",
        is_correct: false,
        explanation: "Incorrect. Helicopters possess anti-torque pedals."
      },
      {
        option_id: "B",
        text: "Because helicopters have a very narrow lateral CG margin; an extreme lateral CG offset may exhaust available lateral cyclic control authority in hover or crosswind landings.",
        is_correct: true,
        explanation: "Correct. A helicopter's lateral CG limits typically span only a few inches to the left and right of the centerline. Solo flight with offset passenger or fuel configurations requires cyclic compensation; if limits are exceeded, the pilot will run out of lateral cyclic travel."
      },
      {
        option_id: "C",
        text: "Because fuel burns outward from the tips toward the fuselage during flight.",
        is_correct: false,
        explanation: "Incorrect. Light helicopters have central fuselage fuel tanks, not tip tanks."
      },
      {
        option_id: "D",
        text: "Because lateral CG shifts will cause the rotor head to unbolt from the mast.",
        is_correct: false,
        explanation: "Incorrect. Mechanical integrity is not compromised by balance, but flight control range is."
      }
    ],
    syllabus_reference: "FAA-H-8083-21B Chapter 6 / SACAA PPL(H) Syllabus 2.3.5",
    status: "APPROVED"
  },

  // --- AIR LAW (ALW_H) ---
  {
    question_id: "ALWH-00401",
    subject_code: "ALW_H",
    subject_name: "Air Law & Operational Procedures",
    sub_topic_id: "CAR_PART_91_RULES",
    sub_topic_name: "General Operating Rules (CAR Part 91)",
    difficulty_level: "EXAM_STANDARD",
    question_text: "Under SACAA CAR Part 91, what is the minimum safe altitude a helicopter may operate over built-up areas or congested crowds, except when necessary for takeoff or landing?",
    options: [
      {
        option_id: "A",
        text: "1,000 feet above the highest obstacle within a 600m radius, provided an emergency landing can be made without hazard to persons or property on the ground in case of power loss.",
        is_correct: true,
        explanation: "Correct. CAR 91.06.32 specifies 1,000 ft above the highest obstacle within a 600m radius over built-up areas, and the helicopter must always be operated at an altitude and profile enabling a safe forced landing."
      },
      {
        option_id: "B",
        text: "500 feet above ground level at all times regardless of population density.",
        is_correct: false,
        explanation: "Incorrect. 500 ft applies to open country/water, not congested built-up areas."
      },
      {
        option_id: "C",
        text: "Helicopters have zero altitude restrictions and may hover at roof height over cities.",
        is_correct: false,
        explanation: "Incorrect. Strict minimum safe heights apply to rotorcraft to ensure forced landing safety."
      },
      {
        option_id: "D",
        text: "2,000 feet above ground level over all South African airspace.",
        is_correct: false,
        explanation: "Incorrect. 2,000 ft is not the standard VFR minimum for built-up areas."
      }
    ],
    syllabus_reference: "SACAA CAR Part 91.06.32 / CATS 91",
    status: "APPROVED"
  },
  {
    question_id: "ALWH-00402",
    subject_code: "ALW_H",
    subject_name: "Air Law & Operational Procedures",
    sub_topic_id: "HELICOPTER_OPS",
    sub_topic_name: "Helicopter Specific Operations & Helipads",
    difficulty_level: "EXAM_STANDARD",
    question_text: "What are the minimum fuel reserve requirements under SACAA regulations for a helicopter operating under Day VFR conditions?",
    options: [
      {
        option_id: "A",
        text: "Sufficient fuel to fly to the destination plus 10 minutes reserve.",
        is_correct: false,
        explanation: "Incorrect. 10 minutes is non-compliant with standard safety reserves."
      },
      {
        option_id: "B",
        text: "Fuel to reach the destination plus a minimum of 20 minutes reserve at normal cruising speed.",
        is_correct: true,
        explanation: "Correct. SACAA CAR Part 91 specifies that for day VFR helicopter operations, the minimum final reserve fuel must not be less than 20 minutes at planned cruising speed."
      },
      {
        option_id: "C",
        text: "Fuel to reach the destination plus 45 minutes reserve (same as fixed-wing IFR).",
        is_correct: false,
        explanation: "Incorrect. 45 minutes is the standard fixed-wing IFR / night requirement, not Day VFR helicopter."
      },
      {
        option_id: "D",
        text: "Zero reserve is required provided the landing point is within 10 NM.",
        is_correct: false,
        explanation: "Incorrect. Fuel reserve is legally mandatory for all flights."
      }
    ],
    syllabus_reference: "SACAA CAR Part 91.07.7 / CATS 91",
    status: "APPROVED"
  },

  // --- METEOROLOGY (MET_H) ---
  {
    question_id: "METH-00501",
    subject_code: "MET_H",
    subject_name: "Meteorology",
    sub_topic_id: "VISIBILITY_ICING",
    sub_topic_name: "Fog Classification & Rotor Blade Icing",
    difficulty_level: "EXAM_STANDARD",
    question_text: "What are the immediate aerodynamic dangers of structural icing accretion on helicopter main rotor blades?",
    options: [
      {
        option_id: "A",
        text: "Only a minor weight increase with no effect on blade profile drag or lift generation.",
        is_correct: false,
        explanation: "Incorrect. Icing dramatically alters the blade airfoil profile."
      },
      {
        option_id: "B",
        text: "Destruction of the aerodynamic airfoil section leading to rapid lift loss, high profile drag, severe rotor vibration, and excessive power demand leading to rotor RPM decay.",
        is_correct: true,
        explanation: "Correct. Rotor blades operate at high rotational velocity. Ice accumulation alters the leading-edge airfoil contour, drastically reducing maximum lift coefficient, greatly increasing drag, and inducing dangerous aerodynamic and mechanical rotor imbalance."
      },
      {
        option_id: "C",
        text: "Immediate engine overspeed due to reduced blade drag.",
        is_correct: false,
        explanation: "Incorrect. Drag increases enormously, leading to engine droop or over-torque."
      },
      {
        option_id: "D",
        text: "Freezing of the sprag clutch causing the main rotor to permanently decouple from the engine.",
        is_correct: false,
        explanation: "Incorrect. The sprag clutch is bathed in hot transmission oil inside the main gearbox."
      }
    ],
    syllabus_reference: "FAA-H-8083-21B Chapter 12 / SACAA PPL(H) Meteorology Syllabus",
    status: "APPROVED"
  },
  {
    question_id: "METH-00502",
    subject_code: "MET_H",
    subject_name: "Meteorology",
    sub_topic_id: "LOCAL_WINDS_HAZARDS",
    sub_topic_name: "Wind Systems, Microbursts & Mountain Waves",
    difficulty_level: "EXAM_STANDARD",
    question_text: "When approaching a ridgeline or mountain crest in a helicopter with strong winds blowing perpendicular to the ridge, from which side must the approach be planned?",
    options: [
      {
        option_id: "A",
        text: "From the leeward side directly down the downdraft zone at low airspeed.",
        is_correct: false,
        explanation: "Incorrect. Leeward approaches enter severe downdrafts and turbulent rotors where available engine power may be insufficient to maintain level flight."
      },
      {
        option_id: "B",
        text: "At a 45-degree angle to the ridge from the windward side, allowing an immediate 180-degree escape turn away from high terrain if severe downdrafts or loss of performance occur.",
        is_correct: true,
        explanation: "Correct. Approaching at a 45-degree angle to the ridge ensures that if unexpected downdrafts or obstacles arise, the helicopter can turn away toward lower terrain with minimal bank angle and altitude loss."
      },
      {
        option_id: "C",
        text: "Perpendicular (at 90 degrees) directly at the crest to minimize transit time.",
        is_correct: false,
        explanation: "Incorrect. A 90-degree approach traps the helicopter without a prompt escape path if downdrafts exceed climb capability."
      },
      {
        option_id: "D",
        text: "Directly in a vertical hover above the crest within the mountain wave rotor.",
        is_correct: false,
        explanation: "Incorrect. Mountain rotors produce violent turbulence that can cause loss of control or mast bumping."
      }
    ],
    syllabus_reference: "FAA-H-8083-21B Chapter 10 / SACAA PPL(H) Meteorology Syllabus",
    status: "APPROVED"
  },

  // --- HUMAN PERFORMANCE (HP_H) ---
  {
    question_id: "HPH-00601",
    subject_code: "HP_H",
    subject_name: "Human Performance",
    sub_topic_id: "VESTIBULAR_ILLUSIONS",
    sub_topic_name: "Vestibular & Visual Illusions",
    difficulty_level: "EXAM_STANDARD",
    question_text: "What causes 'Flicker Vertigo' in helicopter operations, and what are its physiological effects?",
    options: [
      {
        option_id: "A",
        text: "Cockpit instrument panel reflections in night goggles causing acute hypoxia.",
        is_correct: false,
        explanation: "Incorrect. Flicker vertigo is not related to night goggle reflections or hypoxia."
      },
      {
        option_id: "B",
        text: "Sunlight strobing through rotating main rotor blades at frequencies between 4 to 20 Hz, causing nausea, dizziness, disorientation, or even seizures in susceptible individuals.",
        is_correct: true,
        explanation: "Correct. Flicker vertigo is triggered by light flashing through the rotor disc at 4 to 20 Hz. Symptoms include lightheadedness, nausea, unconsciousness, or photosensitive epileptic reactions. Corrective action is turning out of the sun or donning sunglasses."
      },
      {
        option_id: "C",
        text: "Rapid yaw movement during maximum rate pedal turns causing inner ear fluid cavitation.",
        is_correct: false,
        explanation: "Incorrect. That causes vestibular Coriolis illusion, not flicker vertigo."
      },
      {
        option_id: "D",
        text: "Inhalation of exhaust carbon monoxide in piston helicopter cabins.",
        is_correct: false,
        explanation: "Incorrect. CO poisoning causes histotoxic/hypemic hypoxia, not flicker vertigo."
      }
    ],
    syllabus_reference: "FAA-H-8083-21B Chapter 13 / SACAA PPL(H) Human Performance Syllabus",
    status: "APPROVED"
  },
  {
    question_id: "HPH-00602",
    subject_code: "HP_H",
    subject_name: "Human Performance",
    sub_topic_id: "PHYSIOLOGY_HYPOXIA",
    sub_topic_name: "Respiration, Circulation & Hypoxia Types",
    difficulty_level: "EXAM_STANDARD",
    question_text: "A pilot who smokes heavily or is exposed to exhaust leaks in the helicopter cockpit is most susceptible to which form of hypoxia?",
    options: [
      {
        option_id: "A",
        text: "Hypoxic Hypoxia.",
        is_correct: false,
        explanation: "Incorrect. Hypoxic hypoxia is caused by low ambient oxygen partial pressure at high altitudes."
      },
      {
        option_id: "B",
        text: "Hypemic (Anemic) Hypoxia.",
        is_correct: true,
        explanation: "Correct. Carbon monoxide binds to hemoglobin with over 200 times the affinity of oxygen, reducing the blood's oxygen-carrying capacity. This is defined as hypemic (or anemic) hypoxia."
      },
      {
        option_id: "C",
        text: "Stagnant Hypoxia.",
        is_correct: false,
        explanation: "Incorrect. Stagnant hypoxia is caused by poor blood circulation, such as during high-G maneuvers or shock."
      },
      {
        option_id: "D",
        text: "Histotoxic Hypoxia.",
        is_correct: false,
        explanation: "Incorrect. Histotoxic hypoxia is caused by cellular inability to utilize oxygen due to toxins like cyanide or alcohol."
      }
    ],
    syllabus_reference: "FAA-H-8083-21B Chapter 13 / SACAA PPL(H) Human Performance Syllabus",
    status: "APPROVED"
  },

  // --- NAVIGATION (NAV_H) ---
  {
    question_id: "NAVH-00701",
    subject_code: "NAV_H",
    subject_name: "Navigation",
    sub_topic_id: "MAGNETISM_COMPASS",
    sub_topic_name: "Magnetism, Variation & Compass Errors",
    difficulty_level: "EXAM_STANDARD",
    question_text: "In the Southern Hemisphere (e.g. South Africa), when accelerating a helicopter on an East or West magnetic heading, what error is indicated on the direct-reading magnetic compass?",
    options: [
      {
        option_id: "A",
        text: "The compass briefly indicates a turn toward the South (SAND rule: South Accelerate, North Decelerate).",
        is_correct: true,
        explanation: "Correct. In the Southern Hemisphere, compass acceleration error is governed by SAND: Accelerate shows a turn toward South, Decelerate shows a turn toward North (the inverse of Northern Hemisphere ANDS)."
      },
      {
        option_id: "B",
        text: "The compass indicates a turn toward North (ANDS rule).",
        is_correct: false,
        explanation: "Incorrect. ANDS applies in the Northern Hemisphere; in the Southern Hemisphere, dip causes South turns on acceleration."
      },
      {
        option_id: "C",
        text: "The compass remains perfectly stationary due to gyroscopic dampening.",
        is_correct: false,
        explanation: "Incorrect. A magnetic compass has no gyroscope and is subject to inertia and magnetic dip."
      },
      {
        option_id: "D",
        text: "The compass spins counter-clockwise at twice the main rotor RPM.",
        is_correct: false,
        explanation: "Incorrect. Main rotor rotation does not spin the magnetic compass."
      }
    ],
    syllabus_reference: "SACAA PPL(H) Navigation Syllabus / Flight Navigation Handbook",
    status: "APPROVED"
  },
  {
    question_id: "NAVH-00702",
    subject_code: "NAV_H",
    subject_name: "Navigation",
    sub_topic_id: "DEAD_RECKONING",
    sub_topic_name: "Dead Reckoning & E6B Computer Navigation",
    difficulty_level: "EXAM_STANDARD",
    question_text: "Given: True Track = 140°, True Airspeed (TAS) = 90 kts, Wind Vector = 230° / 20 kts. Using standard triangle of velocities, what is the calculated Wind Correction Angle (WCA) and Groundspeed (GS)?",
    options: [
      {
        option_id: "A",
        text: "WCA = +13° (Right drift correction), Groundspeed ≈ 90 kts.",
        is_correct: true,
        explanation: "Correct. Wind from 230° relative to track 140° is a 90° right crosswind component of 20 kts. Sin(90°) * 20 / 90 ≈ 0.222 -> WCA ≈ +13°. Since wind is directly abeam, GS remains approximately 90 kts."
      },
      {
        option_id: "B",
        text: "WCA = -25°, Groundspeed = 120 kts.",
        is_correct: false,
        explanation: "Incorrect. A direct crosswind cannot increase groundspeed by 30 knots."
      },
      {
        option_id: "C",
        text: "WCA = 0°, Groundspeed = 70 kts.",
        is_correct: false,
        explanation: "Incorrect. Crosswind requires a crab angle correction to stay on track."
      },
      {
        option_id: "D",
        text: "WCA = +45°, Groundspeed = 45 kts.",
        is_correct: false,
        explanation: "Incorrect. 45 degrees exceeds the required drift correction for 20 kts of wind at 90 kts TAS."
      }
    ],
    syllabus_reference: "SACAA PPL(H) Navigation Syllabus 2.7.3",
    status: "APPROVED"
  },

  // --- RADIOTELEPHONY / COMMUNICATIONS (COM_H) ---
  {
    question_id: "COMH-00801",
    subject_code: "COM_H",
    subject_name: "Radiotelephony / Communications",
    sub_topic_id: "HELICOPTER_CALLOUTS",
    sub_topic_name: "Helicopter Aerodrome & Off-Field Callouts",
    difficulty_level: "EXAM_STANDARD",
    question_text: "What is the primary operational difference between ATC instructions 'Hover Taxi' versus 'Air Taxi' for a helicopter at a controlled aerodrome?",
    options: [
      {
        option_id: "A",
        text: "Hover Taxi requires flying above 100 feet AGL at 60 knots, while Air Taxi is ground contact rolling on wheels.",
        is_correct: false,
        explanation: "Incorrect. Air Taxi is flown faster and higher than Hover Taxi."
      },
      {
        option_id: "B",
        text: "Hover Taxi is conducted at slow ground speed (usually <20 kts) in ground effect (<25 ft AGL) generating high rotorwash; Air Taxi is conducted expeditiously below 100 ft AGL and above ETL (typically 20–60 kts).",
        is_correct: true,
        explanation: "Correct. Hover taxi is movement in ground effect at slow walking/jogging pace, creating localized rotorwash. Air taxi is used for greater distances across an aerodrome, operating at higher speed (usually 20-60 kts) up to 100 ft AGL to avoid surface obstacles and blowback."
      },
      {
        option_id: "C",
        text: "Hover Taxi is only authorized for tandem-rotor helicopters.",
        is_correct: false,
        explanation: "Incorrect. All helicopter configurations perform hover and air taxi."
      },
      {
        option_id: "D",
        text: "Air Taxi requires the student pilot to surrender controls to the control tower radar.",
        is_correct: false,
        explanation: "Incorrect. Pilot remains in total command of the aircraft."
      }
    ],
    syllabus_reference: "ICAO Doc 9432 / SACAA Radiotelephony Handbook",
    status: "APPROVED"
  },
  {
    question_id: "COMH-00802",
    subject_code: "COM_H",
    subject_name: "Radiotelephony / Communications",
    sub_topic_id: "RADIO_PROPAGATION",
    sub_topic_name: "VHF Wave Propagation & Transponders",
    difficulty_level: "EXAM_STANDARD",
    question_text: "What transponder Mode A code must be selected immediately in the event of total two-way communications radio failure?",
    options: [
      {
        option_id: "A",
        text: "Squawk 7500.",
        is_correct: false,
        explanation: "Incorrect. 7500 is reserved for Unlawful Interference (Hijacking)."
      },
      {
        option_id: "B",
        text: "Squawk 7700.",
        is_correct: false,
        explanation: "Incorrect. 7700 indicates a general state of emergency or distress."
      },
      {
        option_id: "C",
        text: "Squawk 7600.",
        is_correct: true,
        explanation: "Correct. Mode A Code 7600 informs ATC radar immediately that the aircraft has experienced a radio communications failure."
      },
      {
        option_id: "D",
        text: "Squawk 2000.",
        is_correct: false,
        explanation: "Incorrect. 2000 is the standard entry code for uncontrolled VFR airspace."
      }
    ],
    syllabus_reference: "ICAO Annex 10 / SACAA CAR Part 91 Communications",
    status: "APPROVED"
  }
];
