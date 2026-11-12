import { NextRequest, NextResponse } from "next/server";
import { Question } from "@/types";

export async function POST(req: NextRequest) {
  try {
    const { subjectCode, subTopicId, topicName, difficulty } = await req.json();

    const timestamp = Date.now().toString().slice(-4);
    const newQuestion: Question = {
      question_id: `${subjectCode || 'GEN'}-${timestamp}`,
      subject_code: subjectCode || 'POF_H',
      subject_name: topicName || 'Principles of Flight — Helicopter',
      sub_topic_id: subTopicId || 'GENERAL',
      sub_topic_name: `${topicName} Dynamic Principles`,
      difficulty_level: difficulty || 'EXAM_STANDARD',
      question_text: `During transition through Effective Translational Lift (ETL) between 16 and 24 knots in a standard counter-clockwise rotor system, why does the helicopter experience an uncommanded pitch-up and right roll tendency (transverse flow effect)?`,
      options: [
        {
          option_id: 'A',
          text: 'Because advancing blade supersonic shockwaves bounce off the tail boom, creating upward elevator forces.',
          is_correct: false,
          explanation: 'Incorrect. Light training helicopters operate well below supersonic blade tip speeds.'
        },
        {
          option_id: 'B',
          text: 'Because airflow through the rear portion of the rotor disc has more time to be accelerated downward than through the front disc, resulting in greater induced downwash and less lift at the rear; gyroscopic precession shifts this effect 90 degrees downstream, causing a right roll.',
          is_correct: true,
          explanation: 'Correct. Transverse flow effect causes greater induced flow at the aft portion of the disc, reducing AOA and lift aft. Because of 90-degree gyroscopic precession, this aft lift deficit manifests on the right side of the rotor disc, causing a right roll.'
        },
        {
          option_id: 'C',
          text: 'Because the tail rotor pitch automatically doubles to overcome sudden engine overspeed.',
          is_correct: false,
          explanation: 'Incorrect. Tail rotor pitch is controlled by anti-torque pedal input and mechanical trim, not automatic airspeed doubling.'
        },
        {
          option_id: 'D',
          text: 'Because ground resonance vibrations vibrate through the landing skids, tilting the airframe.',
          is_correct: false,
          explanation: 'Incorrect. Transverse flow is purely an in-flight aerodynamic transition phenomenon.'
        }
      ],
      syllabus_reference: 'FAA-H-8083-21B Chapter 2 / SACAA PPL(H) Section 2.1.6',
      status: 'DRAFT',
    };

    return NextResponse.json({ question: newQuestion });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
