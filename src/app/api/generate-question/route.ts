import { NextRequest, NextResponse } from "next/server";
import { generateTextbookGroundedQuestions } from "@/lib/geminiQuestionGenerator";
import { SubjectCode } from "@/types";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      subjectCode,
      subTopicId,
      subTopicIds,
      difficulty,
      questionType,
      count,
      focusTopic,
      prompt,
      existingQuestionIds,
      existingQuestionStems,
    } = body;

    if (!subjectCode) {
      return NextResponse.json(
        { error: "subjectCode is required." },
        { status: 400 }
      );
    }

    const numericCount = Number(count);
    const boundedCount = Number.isFinite(numericCount)
      ? Math.min(30, Math.max(1, Math.floor(numericCount)))
      : 3;

    const effectiveQuestionType: "PRACTICE" | "MOCK" =
      questionType === "MOCK" ? "MOCK" : "PRACTICE";

    const normalizedDiff = String(difficulty || "EXAM_STANDARD").trim().toUpperCase();
    const validDifficulty: "STANDARD" | "EXAM_STANDARD" | "ADVANCED" =
      effectiveQuestionType === "MOCK"
        ? "ADVANCED"
        : normalizedDiff === "STANDARD" ||
          normalizedDiff === "ADVANCED" ||
          normalizedDiff === "EXAM_STANDARD"
        ? normalizedDiff
        : "EXAM_STANDARD";

    const result = await generateTextbookGroundedQuestions({
      subjectCode: subjectCode as SubjectCode,
      subTopicId,
      subTopicIds: Array.isArray(subTopicIds)
        ? subTopicIds.map((id: unknown) => String(id)).filter(Boolean)
        : undefined,
      difficulty: validDifficulty,
      questionType: effectiveQuestionType,
      count: boundedCount,
      focusTopic: focusTopic || prompt || "",
      existingQuestionIds: Array.isArray(existingQuestionIds)
        ? existingQuestionIds
        : [],
      existingQuestionStems: Array.isArray(existingQuestionStems)
        ? existingQuestionStems.map((s: unknown) => String(s || "").trim()).filter(Boolean)
        : [],
    });

    return NextResponse.json({
      ...result,
      // Backwards-compatible single-question alias
      question: result.questions[0] || null,
    });
  } catch (error: any) {
    console.error("[/api/generate-question] Error:", error?.message || error);
    const msg = String(error?.message || "");
    const status =
      msg.includes("No uploaded SACAA textbook") || msg.includes("No uploaded PDF")
        ? 400
        : 500;
    return NextResponse.json(
      { error: error?.message || "Failed to generate textbook-grounded questions." },
      { status }
    );
  }
}
