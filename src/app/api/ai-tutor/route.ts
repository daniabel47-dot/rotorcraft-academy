import { NextRequest, NextResponse } from "next/server";
import { executeRagGroundTutorQuery } from "@/lib/ragEngine";
import { SubjectCode } from "@/types";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { questionText, subjectCode, subTopicId, userPrompt } = body;

    const result = executeRagGroundTutorQuery({
      questionText,
      subjectCode: subjectCode as SubjectCode,
      subTopicId,
      userPrompt,
    });

    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json(
      {
        error: "Internal ground tutor processing failure",
        message: error.message,
      },
      { status: 500 }
    );
  }
}
