import { NextRequest, NextResponse } from "next/server";
import { generateTextbookGroundedQuestions } from "@/lib/geminiQuestionGenerator";
import { SubjectCode } from "@/types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      subjectCode,
      subTopicId,
      difficulty,
      questionType,
      count,
      focusTopic,
      prompt,
      existingQuestionIds,
    } = body;

    if (!subjectCode) {
      return NextResponse.json(
        { error: "subjectCode is required." },
        { status: 400 }
      );
    }

    const result = await generateTextbookGroundedQuestions({
      subjectCode: subjectCode as SubjectCode,
      subTopicId,
      difficulty: difficulty || "EXAM_STANDARD",
      questionType: questionType === "MOCK" ? "MOCK" : "PRACTICE",
      count: typeof count === "number" ? count : 3,
      focusTopic: focusTopic || prompt || "",
      existingQuestionIds: Array.isArray(existingQuestionIds)
        ? existingQuestionIds
        : [],
    });

    return NextResponse.json({
      ...result,
      // Backwards-compatible single-question alias
      question: result.questions[0] || null,
    });
  } catch (error: any) {
    console.error("[/api/generate-question] Error:", error?.message || error);
    const status = String(error?.message || "").includes("No uploaded SACAA textbook")
      ? 400
      : 500;
    return NextResponse.json(
      { error: error?.message || "Failed to generate textbook-grounded questions." },
      { status }
    );
  }
}
