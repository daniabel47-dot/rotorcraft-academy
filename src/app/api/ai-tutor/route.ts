import { NextRequest, NextResponse } from "next/server";
import { executeGeminiFileSearchTutor } from "@/lib/geminiRagTutor";
import { SubjectCode, TutorChatTurn } from "@/types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      questionText,
      subjectCode,
      subTopicId,
      userPrompt,
      customChunks,
      conversationHistory,
    } = body;

    const result = await executeGeminiFileSearchTutor({
      questionText,
      subjectCode: subjectCode && subjectCode !== "ALL" ? (subjectCode as SubjectCode) : undefined,
      subTopicId,
      userPrompt,
      customChunks,
      conversationHistory: Array.isArray(conversationHistory)
        ? (conversationHistory as TutorChatTurn[])
        : [],
    });

    return NextResponse.json(result);
  } catch (error: any) {
    console.error("[/api/ai-tutor] Error:", error?.message || error);
    return NextResponse.json(
      {
        answer:
          "I encountered a temporary issue connecting to the SACAA textbook knowledge store. Please try again in a moment or consult your flight instructor.",
        citations: [],
        source_citations: [],
        grounded_chunks: [],
        is_grounded: false,
        refusal: true,
        error: error?.message || "Internal ground tutor processing failure",
      },
      { status: 500 }
    );
  }
}
