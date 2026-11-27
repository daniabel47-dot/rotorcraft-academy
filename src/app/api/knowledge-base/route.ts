import { NextResponse } from "next/server";
import { loadTextbookCatalog } from "@/lib/geminiRagTutor";

export const dynamic = "force-dynamic";

export async function GET() {
  const configured = Boolean(
    process.env.GEMINI_API_KEY && process.env.GEMINI_FILE_SEARCH_STORE_NAME
  );
  const catalog = loadTextbookCatalog();

  return NextResponse.json({
    configured,
    engine: configured ? "GEMINI_FILE_SEARCH" : "LOCAL_FALLBACK",
    totalSubjects: catalog?.totalSubjects ?? 8,
    indexedSubjects: catalog?.indexedSubjects ?? [],
    missingSubjects: catalog?.missingSubjects ?? [
      "POF_H",
      "ATG_H",
      "FPP_H",
      "ALW_H",
      "MET_H",
      "HP_H",
      "NAV_H",
      "COM_H",
    ],
    textbooks: catalog?.textbooks ?? [],
    updatedAt: catalog?.updatedAt ?? null,
  });
}
