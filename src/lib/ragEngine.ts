import { KnowledgeChunk, AiTutorQueryResponse, SubjectCode } from "@/types";

interface QueryContext {
  questionText?: string;
  subjectCode?: SubjectCode;
  subTopicId?: string;
  userPrompt?: string;
  customChunks?: KnowledgeChunk[];
}

export function searchKnowledgeChunks(
  _query: string,
  _subjectCode?: SubjectCode,
  _customChunks?: KnowledgeChunk[]
): { chunk: KnowledgeChunk; score: number }[] {
  // All demo textbook chunks have been removed; live search runs exclusively
  // against the uploaded SACAA PPL(H) textbooks in Gemini File Search.
  return [];
}

export function executeRagGroundTutorQuery(_ctx: QueryContext): AiTutorQueryResponse {
  return {
    answer:
      "The SACAA PPL(H) textbook knowledge store is currently offline. I am strictly restricted to answering from the 6 uploaded SACAA-approved textbooks and will not use unverified or demo data. Please check the server configuration or consult your flight instructor.",
    citations: [],
    source_citations: [],
    grounded_chunks: [],
    is_grounded: false,
    refusal: true,
    engine: "LOCAL_FALLBACK",
  };
}
