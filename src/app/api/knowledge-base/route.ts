import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { getGeminiConfig } from "@/lib/geminiRagTutor";
import {
  findSubjectServer,
  invalidateLiveGeminiStoreCache,
  loadMergedKnowledgeCatalog,
  loadUploadedKnowledgeSources,
  saveUploadedKnowledgeSources,
} from "@/lib/knowledgeCatalogServer";
import { isMandatorySubjectCode } from "@/lib/data/subjects";
import { MAX_WEB_UPLOAD_BYTES, MAX_WEB_UPLOAD_MB, toAsciiSafe } from "@/lib/knowledgeSubjectClassifier";
import { KnowledgeSourceEntry } from "@/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

function jsonResponse(payload: unknown, status = 200) {
  return NextResponse.json(payload, { status, headers: NO_STORE_HEADERS });
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const forceRefresh = url.searchParams.get("refresh") === "1" || url.searchParams.get("refresh") === "true";
  const { configured, hasApiKey, hasStoreName, storeName } = getGeminiConfig();
  const catalog = await loadMergedKnowledgeCatalog({ forceRefresh });

  return jsonResponse({
    configured,
    hasApiKey,
    hasStoreName,
    storeName,
    engine: configured ? "GEMINI_FILE_SEARCH" : "LOCAL_FALLBACK",
    totalSubjects: catalog.totalSubjects,
    indexedSubjects: catalog.indexedSubjects,
    indexedMandatorySubjects: catalog.indexedMandatorySubjects,
    missingSubjects: catalog.missingSubjects,
    textbooks: catalog.textbooks,
    sourcesBySubject: catalog.sourcesBySubject,
    unassignedSources: catalog.unassignedSources,
    optionalSubjects: catalog.optionalSubjects,
    liveStoreSynced: catalog.liveStoreSynced,
    liveStoreDocumentCount: catalog.liveStoreDocumentCount,
    maxUploadMb: MAX_WEB_UPLOAD_MB,
    updatedAt: catalog.updatedAt,
  });
}

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type") || "";

  // 1. Multipart FormData: Direct PDF upload to Gemini File Search Store (supports multiple PDFs per subject!)
  // Note: For PDFs larger than 3 MB (up to 40 MB), the Admin UI uses the chunked resumable endpoint /api/knowledge-base/upload.
  if (contentType.includes("multipart/form-data")) {
    try {
      const { configured, apiKey, storeName } = getGeminiConfig();
      if (!configured || !apiKey || !storeName) {
        return jsonResponse(
          { error: "GEMINI_API_KEY is not configured on the server." },
          503
        );
      }

      const formData = await request.formData();
      const file = formData.get("file");
      const subjectCode = String(formData.get("subjectCode") || "").trim().toUpperCase();
      const customLabel = String(formData.get("displayName") || "").trim();

      if (!subjectCode) {
        return jsonResponse({ error: "subjectCode is required." }, 400);
      }
      const subjectObj = await findSubjectServer(subjectCode);
      if (!subjectObj) {
        return jsonResponse({ error: `Unknown subject code: ${subjectCode}` }, 404);
      }
      if (!file || typeof file === "string") {
        return jsonResponse({ error: "A PDF file is required." }, 400);
      }

      const fileName = file.name || `${subjectCode}_source.pdf`;
      if (!fileName.toLowerCase().endsWith(".pdf")) {
        return jsonResponse({ error: "Only PDF (.pdf) knowledge source files are supported." }, 400);
      }

      const arrayBuffer = await file.arrayBuffer();
      const fileSizeBytes = arrayBuffer.byteLength;
      if (fileSizeBytes === 0) {
        return jsonResponse({ error: "Uploaded PDF file is empty." }, 400);
      }
      if (fileSizeBytes > MAX_WEB_UPLOAD_BYTES) {
        return jsonResponse(
          {
            error: `"${fileName}" exceeds the ${MAX_WEB_UPLOAD_MB} MB web upload limit. For files larger than ${MAX_WEB_UPLOAD_MB} MB, run node scripts/ingest_sacaa_textbooks.mjs.`,
          },
          413
        );
      }

      const baseStem = toAsciiSafe(fileName.replace(/\.pdf$/i, "").trim());
      const isOptional = !isMandatorySubjectCode(subjectCode);
      const displayName = toAsciiSafe(
        customLabel ||
          `${subjectCode} - ${baseStem} (${isOptional ? "Optional Reference PDF" : "SACAA PPL-H Source"})`
      );

      const ai = new GoogleGenAI({ apiKey });
      const pdfBlob = new Blob([arrayBuffer], { type: "application/pdf" });

      let op: any = await ai.fileSearchStores.uploadToFileSearchStore({
        fileSearchStoreName: storeName,
        file: pdfBlob,
        config: {
          displayName,
          mimeType: "application/pdf",
          customMetadata: [
            { key: "subject_code", stringValue: subjectCode },
            {
              key: "curriculum",
              stringValue: isOptional ? "OPTIONAL_SUPPLEMENTAL" : "SACAA_PPL_H",
            },
            { key: "source_file", stringValue: toAsciiSafe(fileName) },
          ],
        },
      });

      const startMs = Date.now();
      while (op && !op.done && Date.now() - startMs < 45000) {
        await new Promise((r) => setTimeout(r, 2500));
        op = await ai.operations.get({ operation: op });
      }
      if (op?.error) {
        throw new Error(`Indexing failed: ${JSON.stringify(op.error)}`);
      }

      const documentName =
        op?.response?.documentName || op?.metadata?.documentName || null;

      const existing = await loadUploadedKnowledgeSources();
      const newEntry: KnowledgeSourceEntry = {
        id: `src_${subjectCode}_${Date.now()}`,
        subjectCode,
        subjectName: subjectObj.name,
        displayName,
        fileName,
        fileSizeBytes,
        documentName,
        state: op?.done ? "ACTIVE" : "INDEXING",
        indexedAt: new Date().toISOString(),
        isOptional,
        sourceOrigin: "UPLOADED",
      };

      const next = [
        ...existing.filter(
          (e) =>
            !(
              e.subjectCode === subjectCode &&
              e.fileName.toLowerCase() === fileName.toLowerCase()
            )
        ),
        newEntry,
      ];
      await saveUploadedKnowledgeSources(next);

      const catalog = await loadMergedKnowledgeCatalog({ forceRefresh: true });
      return jsonResponse({
        success: true,
        source: newEntry,
        textbooks: catalog.textbooks,
        sourcesBySubject: catalog.sourcesBySubject,
        unassignedSources: catalog.unassignedSources,
        indexedSubjects: catalog.indexedSubjects,
        indexedMandatorySubjects: catalog.indexedMandatorySubjects,
        missingSubjects: catalog.missingSubjects,
        optionalSubjects: catalog.optionalSubjects,
      });
    } catch (err: any) {
      console.error("POST /api/knowledge-base upload error:", err);
      return jsonResponse(
        {
          error:
            err?.message ||
            `Failed to upload PDF knowledge source. For PDFs larger than ${MAX_WEB_UPLOAD_MB} MB, run node scripts/ingest_sacaa_textbooks.mjs.`,
        },
        500
      );
    }
  }

  // 2. JSON Actions: delete an uploaded or live-synced cloud store source
  try {
    const body = await request.json();
    if (body?.action === "delete_source") {
      const id = String(body.id || "");
      const documentName = String(body.documentName || "");
      const existing = await loadUploadedKnowledgeSources();
      const targetUploaded = existing.find(
        (e) => (id && e.id === id) || (documentName && e.documentName === documentName)
      );
      const targetDocumentName = targetUploaded?.documentName || documentName;

      if (!targetUploaded && !targetDocumentName) {
        return jsonResponse({ error: "Uploaded PDF source not found." }, 404);
      }

      if (targetDocumentName) {
        try {
          const { apiKey } = getGeminiConfig();
          if (apiKey) {
            const ai = new GoogleGenAI({ apiKey });
            await ai.fileSearchStores.documents.delete({
              name: targetDocumentName,
              config: { force: true },
            });
          }
        } catch {
          // Non-fatal if already deleted upstream
        }
      }

      if (targetUploaded) {
        const next = existing.filter((e) => e !== targetUploaded);
        await saveUploadedKnowledgeSources(next);
      } else {
        invalidateLiveGeminiStoreCache();
      }

      const catalog = await loadMergedKnowledgeCatalog({ forceRefresh: true });
      return jsonResponse({
        success: true,
        textbooks: catalog.textbooks,
        sourcesBySubject: catalog.sourcesBySubject,
        unassignedSources: catalog.unassignedSources,
        indexedSubjects: catalog.indexedSubjects,
        indexedMandatorySubjects: catalog.indexedMandatorySubjects,
        missingSubjects: catalog.missingSubjects,
        optionalSubjects: catalog.optionalSubjects,
      });
    }

    return jsonResponse({ error: "Unsupported knowledge-base action." }, 400);
  } catch (err: any) {
    return jsonResponse({ error: err?.message || "Invalid request payload." }, 400);
  }
}
