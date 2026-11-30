import { NextResponse } from "next/server";
import { getGeminiConfig, loadTextbookCatalog } from "@/lib/geminiRagTutor";

export const dynamic = "force-dynamic";

export async function GET() {
  const { configured, hasApiKey, hasStoreName, storeName } = getGeminiConfig();
  const catalog = loadTextbookCatalog();

  return NextResponse.json({
    configured,
    hasApiKey,
    hasStoreName,
    storeName,
    engine: configured ? "GEMINI_FILE_SEARCH" : "LOCAL_FALLBACK",
    totalSubjects: catalog?.totalSubjects ?? 8,
    indexedSubjects: catalog?.indexedSubjects ?? [],
    missingSubjects: catalog?.missingSubjects ?? ["POF_H", "COM_H"],
    textbooks: catalog?.textbooks ?? [],
    updatedAt: catalog?.updatedAt ?? null,
  });
}
