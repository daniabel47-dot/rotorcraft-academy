import { KnowledgeChunk } from "@/types";

export const RAG_KNOWLEDGE_BASE: KnowledgeChunk[] = [
  {
    chunk_id: "FAA-HFH-CH3-001",
    source_title: "FAA Helicopter Flying Handbook (FAA-H-8083-21B)",
    source_chapter: "Chapter 3: Aerodynamics of Flight",
    subject_code: "POF_H",
    sub_topic_id: "DISSYMMETRY_OF_LIFT",
    keywords: ["dissymmetry of lift", "flapping", "advancing blade", "retreating blade", "relative wind", "angle of attack"],
    content: "Dissymmetry of lift is the differential lift that exists between the advancing half of the rotor disk and the retreating half. It is caused by the fact that in forward flight the advancing blade has the combination of blade velocity and forward airspeed, while the retreating blade loses airspeed relative to the rotor tip speed. If not compensated for, the helicopter would pitch up and roll uncontrollably. In semi-rigid and fully articulated systems, this is automatically compensated for by blade flapping. As the advancing blade moves into higher relative wind, it creates more lift and flaps upward. Upward flapping introduces a downward component of relative wind (induced flow), reducing the effective angle of attack (AoA) and decreasing lift. Conversely, the retreating blade experiences lower relative wind, loses lift, and flaps down. Downward flapping introduces an upward component of relative wind, increasing the effective AoA and restoring lift across the rotor disc.",
    citation: "Source: FAA Helicopter Flying Handbook (FAA-H-8083-21B), Chapter 3: Aerodynamics of Flight, 'Dissymmetry of Lift'"
  },
  {
    chunk_id: "FAA-HFH-CH2-002",
    source_title: "FAA Helicopter Flying Handbook (FAA-H-8083-21B)",
    source_chapter: "Chapter 2: Aerodynamics of Flight",
    subject_code: "POF_H",
    sub_topic_id: "GYRO_PRECESSION",
    keywords: ["gyroscopic precession", "phase lag", "90 degrees", "cyclic feathering", "swashplate", "disc tilt"],
    content: "Gyroscopic precession is an inherent property of rotating bodies whereby an applied force is manifested 90 degrees later in the direction of rotation. In a helicopter rotor system, when the pilot applies a cyclic input to tilt the rotor disc forward, the mechanical linkage actually increases the pitch angle of the blade at the 90-degree prior point (over the side). As the blade rotates, the maximum aerodynamic displacement occurs 90 degrees downstream in the rotational path. Helicopter control linkages and swashplates are engineered with phase angle offset to compensate directly for this 90-degree phase lag, ensuring cyclic stick movement corresponds directly to disc tilting direction.",
    citation: "Source: FAA Helicopter Flying Handbook (FAA-H-8083-21B), Chapter 2: Aerodynamics of Flight, 'Gyroscopic Precession'"
  },
  {
    chunk_id: "FAA-HFH-CH2-003",
    source_title: "FAA Helicopter Flying Handbook (FAA-H-8083-21B)",
    source_chapter: "Chapter 2: Aerodynamics of Flight",
    subject_code: "POF_H",
    sub_topic_id: "CONING_CORIOLIS",
    keywords: ["coning", "coriolis effect", "angular momentum", "lead lag", "hunting", "drag hinge", "centrifugal force"],
    content: "Coning is the upward bending of rotor blades resulting from the balance between lift force (tending to bend blades upward) and centrifugal force (tending to keep blades horizontal in plane). As gross weight or G-loading increases, or as rotor RPM decreases, coning angle increases. When blades cone or flap upward, their center of mass shifts closer to the mast axis of rotation. In accordance with the law of conservation of angular momentum (Coriolis Effect), the blade must accelerate in its plane of rotation (lead). Conversely, as the blade flaps down, the center of mass moves outward, and the blade slows down (lags). In fully articulated rotor heads, lead-lag (drag) hinges and dampers are installed to relieve these enormous cyclic bending stresses.",
    citation: "Source: FAA Helicopter Flying Handbook (FAA-H-8083-21B), Chapter 2: Aerodynamics of Flight, 'Coning and Coriolis Effect'"
  },
  {
    chunk_id: "FAA-HFH-CH11-004",
    source_title: "FAA Helicopter Flying Handbook (FAA-H-8083-21B)",
    source_chapter: "Chapter 11: Helicopter Emergencies & Hazards",
    subject_code: "POF_H",
    sub_topic_id: "VORTEX_RING_STATE",
    keywords: ["vortex ring state", "settling with power", "vuichard", "descent rate", "induced flow", "recirculation"],
    content: "Vortex Ring State (VRS), historically termed 'Settling with Power', is an aerodynamic condition wherein the helicopter settles into its own downwash. The required conditions are: airspeed less than Effective Translational Lift (typically <30 knots), a descent rate greater than 300 feet per minute, and engine power applied (20% to 100%). In VRS, the airflow recirculates in an unsteady toroidal vortex ring around the rotor tips, destroying lift. Increasing collective pitch aggravates the condition by expanding the vortices and accelerating descent rate up to 3,000+ fpm. Recovery methods: 1) Traditional: lower collective gently and push cyclic forward to fly into clean air; 2) Vuichard Technique: apply lateral cyclic toward the advancing blade (right cyclic on American counter-clockwise systems) while applying opposite pedal to maintain heading and pulling collective to climb quickly across the vortex boundary into clean upward air.",
    citation: "Source: FAA Helicopter Flying Handbook (FAA-H-8083-21B), Chapter 11: Helicopter Emergencies, 'Vortex Ring State'"
  },
  {
    chunk_id: "FAA-HFH-CH11-005",
    source_title: "FAA Helicopter Flying Handbook (FAA-H-8083-21B)",
    source_chapter: "Chapter 11: Helicopter Emergencies & Hazards",
    subject_code: "POF_H",
    sub_topic_id: "FLIGHT_HAZARDS",
    keywords: ["mast bumping", "teetering rotor", "low g", "pushover", "weightlessness", "tail rotor thrust"],
    content: "Mast bumping is an extreme hazard peculiar to two-bladed semi-rigid teetering rotor systems. It is precipitated primarily by low-G flight conditions, such as rapid forward cyclic pushovers after climb, or severe turbulence. In low-G, rotor thrust is unloaded towards zero. With no rotor thrust, cyclic inputs have little effect on fuselage attitude; however, tail rotor thrust (which is mounted above the center of gravity) causes an immediate uncommanded right roll. If the pilot reacts instinctively with left cyclic, the flapping stops on the teetering hinge hit the rotor mast. The rotor hub strikes the mast with violent force, resulting in structural mast severing or blade strike into the fuselage. Recovery rule: ALWAYS apply gentle aft cyclic first to reload the rotor disc with positive G before attempting any lateral cyclic roll corrections.",
    citation: "Source: FAA Helicopter Flying Handbook (FAA-H-8083-21B), Chapter 11: Helicopter Emergencies, 'Low-G Hazards and Mast Bumping'"
  },
  {
    chunk_id: "FAA-HFH-CH3-006",
    source_title: "FAA Helicopter Flying Handbook (FAA-H-8083-21B)",
    source_chapter: "Chapter 3: Aerodynamics of Flight",
    subject_code: "POF_H",
    sub_topic_id: "AUTOROTATION",
    keywords: ["autorotation", "driven region", "driving region", "stall region", "freewheeling unit", "flare"],
    content: "Autorotation is a state of flight where the main rotor is driven solely by upward airflow as the helicopter descends, following engine failure or power decoupling via the sprag clutch. The rotor blade is divided into three distinct aerodynamic regions: 1) Driven Region (outer ~30% tip): Total aerodynamic force vector tilts aft of the axis of rotation, creating drag; 2) Driving (Autorotative) Region (~25% to 70% mid-blade): Total aerodynamic force tilts forward of the axis of rotation, producing positive driving thrust that overcomes tip drag and sustains rotor RPM; 3) Stall Region (inner ~25% root): Operates beyond critical AoA, contributing only drag. During the landing sequence, the pilot executes an autorotative flare using aft cyclic to convert forward airspeed into rotational rotor energy and arrest the sink rate, then applies collective pitch at 5-10 feet AGL to cushion touchdown.",
    citation: "Source: FAA Helicopter Flying Handbook (FAA-H-8083-21B), Chapter 3: Aerodynamics of Flight, 'Autorotation'"
  },
  {
    chunk_id: "SACAA-POH-CH4-007",
    source_title: "Robinson R22 / R44 Pilot's Operating Handbook (POH)",
    source_chapter: "Section 4 & 7: Systems Description",
    subject_code: "ATG_H",
    sub_topic_id: "DRIVETRAIN",
    keywords: ["sprag clutch", "freewheel", "chip detector", "clutch actuator", "belts"],
    content: "The helicopter drivetrain transfers engine power to the main and tail rotors. In the Robinson R22/R44, multi-V-belt sheave systems utilize an electric actuator to tension belts during startup. Crucially, a sprag freewheeling clutch is positioned inside the upper pulley hub. This mechanical one-way roller clutch allows the main rotor to rotate freely during engine failure or throttle reductions in autorotation. Magnetic chip detectors with cockpit annunciators are situated in the main gearbox and tail rotor gearbox to attract and detect ferrous metallic debris in lubricating oil, alerting the pilot to imminent bearing or gear failure.",
    citation: "Source: Robinson R22/R44 POH Section 7: Systems Description, 'Drive System & Freewheel Mechanism'"
  },
  {
    chunk_id: "FAA-HFH-CH7-008",
    source_title: "FAA Helicopter Flying Handbook (FAA-H-8083-21B)",
    source_chapter: "Chapter 7: Helicopter Performance",
    subject_code: "FPP_H",
    sub_topic_id: "HEIGHT_VELOCITY",
    keywords: ["height velocity diagram", "dead mans curve", "safe operating envelope", "takeoff profile"],
    content: "The Height-Velocity (H/V) Diagram, colloquially known as the 'Dead Man's Curve', depicts height and airspeed combinations where a successful autorotative landing cannot be guaranteed after single-engine failure. It contains two shaded avoidance regions: 1) High Altitude / Low Airspeed: Lacks forward airspeed to flare, and high hover altitude allows excessive vertical sink rate to build before autorotation can be stabilized; 2) Low Altitude / High Airspeed: Flying high speed very close to the ground leaves insufficient pilot reaction time to avoid ground obstacles during sudden power loss. The safe takeoff profile climbs within ground effect until reaching translational lift (approx. 45–50 knots) before initiating sustained vertical climb.",
    citation: "Source: FAA Helicopter Flying Handbook (FAA-H-8083-21B), Chapter 7: Helicopter Performance, 'Height-Velocity Diagram'"
  },
  {
    chunk_id: "SACAA-CAR91-009",
    source_title: "South African Civil Aviation Authority (SACAA) CAR Part 91",
    source_chapter: "Subpart 6: Rules of the Air",
    subject_code: "ALW_H",
    sub_topic_id: "CAR_PART_91_RULES",
    keywords: ["minimum safe altitude", "car part 91", "built-up areas", "1000 feet", "fuel reserve"],
    content: "Under SACAA CAR Part 91.06.32, except when necessary for takeoff or landing, an aircraft shall not be flown over congested areas of cities, towns, or settlements, or over an open-air assembly of persons, unless at an altitude of not less than 1,000 feet above the highest obstacle within a 600m radius of the aircraft. For helicopters, flight at lower heights is permitted only when specifically authorized, provided an emergency landing can be effected without hazard to persons or property on the ground in the event of an engine failure. Under CAR Part 91.07.7, Day VFR helicopter flights must carry sufficient fuel to reach the intended landing point plus a minimum final reserve of 20 minutes at cruise speed.",
    citation: "Source: SACAA Civil Aviation Regulations (CAR) Part 91.06.32 & Part 91.07.7"
  },
  {
    chunk_id: "FAA-HFH-CH13-010",
    source_title: "FAA Helicopter Flying Handbook (FAA-H-8083-21B)",
    source_chapter: "Chapter 13: Aeronautical Decision-Making & Flight Physiology",
    subject_code: "HP_H",
    sub_topic_id: "VESTIBULAR_ILLUSIONS",
    keywords: ["flicker vertigo", "vestibular illusions", "spatial disorientation", "somatogravic", "coriolis illusion"],
    content: "Flicker vertigo is an incapacitating condition caused by light flashing through rotating helicopter blades or sunlight reflecting off water/rotor discs at frequencies between 4 and 20 Hz. Symptoms include dizziness, nausea, disorientation, seizures, and loss of consciousness. To mitigate flicker vertigo, pilots should turn the helicopter out of the sun, wear polarized sunglasses, or close one eye while altering course. Spatial disorientation occurs when false vestibular signals from semicircular canals and otolith organs contradict actual flight attitudes. In inadvertent IMC, rotorcraft pilots must immediately transfer instrument scan to the attitude indicator and cross-check airspeed and altimeter, ignoring misleading bodily sensations.",
    citation: "Source: FAA Helicopter Flying Handbook (FAA-H-8083-21B), Chapter 13: Flight Physiology, 'Sensory Illusions & Flicker Vertigo'"
  }
];
