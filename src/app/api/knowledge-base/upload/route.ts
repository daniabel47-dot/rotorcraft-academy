import crypto from "crypto";
import { NextResponse } from "next/server";
import { getGeminiConfig } from "@/lib/geminiRagTutor";
import {
  findSubjectServer,
  invalidateLiveGeminiStoreCache,
  loadUploadedKnowledgeSources,
  saveUploadedKnowledgeSources,
} from "@/lib/knowledgeCatalogServer";
import { isMandatorySubjectCode } from "@/lib/data/subjects";
import {
  DEFAULT_CHUNK_GRANULARITY,
  MAX_PROXY_CHUNK_BYTES,
  MAX_WEB_UPLOAD_BYTES,
  MAX_WEB_UPLOAD_MB,
  toAsciiSafe,
} from "@/lib/knowledgeSubjectClassifier";
import { KnowledgeSourceEntry } from "@/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const GEMINI_API_BASE = "https://generativelanguage.googleapis.com";
const SESSION_TTL_MS = 30 * 60 * 1000; // 30 minutes
const MAX_ACCEPTED_CHUNK_BYTES = 4 * 1024 * 1024; // Safety guard under Vercel's 4.5 MB limit

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

interface UploadSessionPayload {
  uploadUrl: string;
  subjectCode: string;
  subjectName: string;
  fileName: string;
  fileSizeBytes: number;
  displayName: string;
  isOptional: boolean;
  exp: number;
}

function jsonResponse(payload: unknown, status = 200) {
  return NextResponse.json(payload, { status, headers: NO_STORE_HEADERS });
}

function signUploadSession(payload: UploadSessionPayload, secret: string): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

function verifyUploadSession(token: string, secret: string): UploadSessionPayload | null {
  if (!token || !token.includes(".")) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
  const sigBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as UploadSessionPayload;
    if (!parsed || typeof parsed.uploadUrl !== "string" || typeof parsed.exp !== "number") {
      return null;
    }
    if (Date.now() > parsed.exp) return null;
    if (!parsed.uploadUrl.startsWith(`${GEMINI_API_BASE}/`)) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function upsertUploadedSourceEntry(
  session: UploadSessionPayload,
  details: { documentName?: string | null; state: string }
): Promise<KnowledgeSourceEntry> {
  const existing = await loadUploadedKnowledgeSources();
  const newEntry: KnowledgeSourceEntry = {
    id: `src_${session.subjectCode}_${Date.now()}`,
    subjectCode: session.subjectCode,
    subjectName: session.subjectName,
    displayName: session.displayName,
    fileName: session.fileName,
    fileSizeBytes: session.fileSizeBytes,
    documentName: details.documentName || null,
    state: details.state,
    indexedAt: new Date().toISOString(),
    isOptional: session.isOptional,
    sourceOrigin: "UPLOADED",
  };

  const next = [
    ...existing.filter(
      (e) =>
        !(
          e.subjectCode === session.subjectCode &&
          e.fileName.toLowerCase() === session.fileName.toLowerCase()
        )
    ),
    newEntry,
  ];
  await saveUploadedKnowledgeSources(next);
  invalidateLiveGeminiStoreCache();
  return newEntry;
}

async function forwardChunkWithRetry(params: {
  uploadUrl: string;
  apiKey: string;
  chunkBytes: Uint8Array;
  offset: number;
  isFinal: boolean;
}): Promise<Response> {
  const { uploadUrl, apiKey, chunkBytes, offset, isFinal } = params;
  const command = isFinal ? "upload, finalize" : "upload";
  let lastError: unknown = null;

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(uploadUrl, {
        method: "POST",
        headers: {
          "x-goog-api-key": apiKey,
          "Content-Length": String(chunkBytes.byteLength),
          "X-Goog-Upload-Offset": String(offset),
          "X-Goog-Upload-Command": command,
        },
        body: Buffer.from(chunkBytes),
      });

      if (res.status < 500 && res.status !== 429) {
        return res;
      }
      lastError = new Error(`Upstream returned HTTP ${res.status}`);
    } catch (err) {
      lastError = err;
    }

    if (attempt < 2) {
      await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
    }
  }

  throw lastError || new Error("Chunk upload to Gemini File Search Store failed.");
}

export async function POST(request: Request) {
  const { configured, apiKey, storeName } = getGeminiConfig();
  if (!configured || !apiKey || !storeName) {
    return jsonResponse(
      { error: "GEMINI_API_KEY is not configured on the server." },
      503
    );
  }

  const contentType = (request.headers.get("content-type") || "").toLowerCase();

  // 1. Raw binary chunk upload (always <= 3 MiB per request so it works cleanly on Vercel!)
  if (contentType.includes("application/octet-stream")) {
    try {
      const token = request.headers.get("x-upload-token") || "";
      const session = verifyUploadSession(token, apiKey);
      if (!session) {
        return jsonResponse(
          { error: "Upload session expired or invalid. Please retry uploading the PDF." },
          401
        );
      }

      const offset = Number(request.headers.get("x-chunk-offset") || "0");
      const isFinal = request.headers.get("x-is-final") === "true";

      if (!Number.isFinite(offset) || offset < 0 || offset >= session.fileSizeBytes) {
        return jsonResponse({ error: "Invalid chunk byte offset." }, 400);
      }

      const buf = await request.arrayBuffer();
      const chunkBytes = new Uint8Array(buf);
      if (chunkBytes.byteLength === 0) {
        return jsonResponse({ error: "Empty upload chunk." }, 400);
      }
      if (chunkBytes.byteLength > MAX_ACCEPTED_CHUNK_BYTES) {
        return jsonResponse({ error: "Chunk size exceeds server proxy limit." }, 413);
      }
      if (offset + chunkBytes.byteLength > session.fileSizeBytes) {
        return jsonResponse({ error: "Chunk exceeds declared file size." }, 400);
      }

      const upstreamRes = await forwardChunkWithRetry({
        uploadUrl: session.uploadUrl,
        apiKey,
        chunkBytes,
        offset,
        isFinal,
      });

      const uploadStatus = (upstreamRes.headers.get("x-goog-upload-status") || "").toLowerCase();

      if (!upstreamRes.ok) {
        const errText = await upstreamRes.text().catch(() => "");
        return jsonResponse(
          {
            error: `Gemini upload failed (HTTP ${upstreamRes.status}): ${errText.slice(0, 300) || "Upstream error"}`,
          },
          upstreamRes.status >= 400 && upstreamRes.status < 500 ? upstreamRes.status : 502
        );
      }

      if (!isFinal) {
        if (uploadStatus && uploadStatus !== "active") {
          return jsonResponse(
            { error: `Unexpected upload status before final chunk: ${uploadStatus}` },
            502
          );
        }
        return jsonResponse({
          status: "active",
          uploadedBytes: offset + chunkBytes.byteLength,
        });
      }

      // Final chunk completed — parse Gemini File Search indexing operation
      const opJson: any = await upstreamRes.json().catch(() => ({}));
      if (opJson?.error) {
        return jsonResponse(
          {
            error: `Gemini indexing error: ${opJson.error?.message || JSON.stringify(opJson.error)}`,
          },
          500
        );
      }

      const operationName = typeof opJson?.name === "string" ? opJson.name : null;
      const done = Boolean(opJson?.done);
      const documentName =
        opJson?.response?.documentName || opJson?.metadata?.documentName || null;

      const entry = await upsertUploadedSourceEntry(session, {
        documentName,
        state: done ? "ACTIVE" : "INDEXING",
      });

      return jsonResponse({
        status: "final",
        done,
        operationName,
        documentName,
        entry,
      });
    } catch (err: any) {
      console.error("POST /api/knowledge-base/upload chunk error:", err);
      return jsonResponse(
        { error: err?.message || "Failed to forward PDF chunk to Gemini File Search Store." },
        500
      );
    }
  }

  // 2. JSON actions: init | register_direct | poll
  try {
    const body = await request.json();
    const action = String(body?.action || "");

    if (action === "init") {
      const subjectCode = String(body?.subjectCode || "").trim().toUpperCase();
      const fileName = String(body?.fileName || "").trim();
      const fileSizeBytes = Number(body?.fileSizeBytes || 0);
      const customLabel = String(body?.displayName || "").trim();

      if (!subjectCode) {
        return jsonResponse({ error: "subjectCode is required." }, 400);
      }
      const subjectObj = await findSubjectServer(subjectCode);
      if (!subjectObj) {
        return jsonResponse({ error: `Unknown subject code: ${subjectCode}` }, 404);
      }
      if (!fileName || !fileName.toLowerCase().endsWith(".pdf")) {
        return jsonResponse(
          { error: "Only PDF (.pdf) knowledge source files are supported." },
          400
        );
      }
      if (!Number.isFinite(fileSizeBytes) || fileSizeBytes <= 0) {
        return jsonResponse({ error: "Uploaded PDF file is empty." }, 400);
      }
      if (fileSizeBytes > MAX_WEB_UPLOAD_BYTES) {
        return jsonResponse(
          {
            error: `"${fileName}" is ${(fileSizeBytes / (1024 * 1024)).toFixed(1)} MB, which exceeds the ${MAX_WEB_UPLOAD_MB} MB web upload limit. For files larger than ${MAX_WEB_UPLOAD_MB} MB, use: node scripts/ingest_sacaa_textbooks.mjs`,
          },
          413
        );
      }

      const asciiFile = toAsciiSafe(fileName);
      const baseStem = toAsciiSafe(fileName.replace(/\.pdf$/i, "").trim());
      const isOptional = !isMandatorySubjectCode(subjectCode);
      const displayName = toAsciiSafe(
        customLabel ||
          `${subjectCode} - ${baseStem} (${isOptional ? "Optional Reference PDF" : "SACAA PPL-H Source"})`
      );

      const startUrl = `${GEMINI_API_BASE}/upload/v1beta/${storeName}:uploadToFileSearchStore`;
      const initRes = await fetch(startUrl, {
        method: "POST",
        headers: {
          "x-goog-api-key": apiKey,
          "Content-Type": "application/json",
          "X-Goog-Upload-Protocol": "resumable",
          "X-Goog-Upload-Command": "start",
          "X-Goog-Upload-Header-Content-Length": String(fileSizeBytes),
          "X-Goog-Upload-Header-Content-Type": "application/pdf",
          "X-Goog-Upload-File-Name": asciiFile,
        },
        body: JSON.stringify({
          displayName,
          mimeType: "application/pdf",
          customMetadata: [
            { key: "subject_code", stringValue: subjectCode },
            {
              key: "curriculum",
              stringValue: isOptional ? "OPTIONAL_SUPPLEMENTAL" : "SACAA_PPL_H",
            },
            { key: "source_file", stringValue: asciiFile },
          ],
        }),
      });

      if (!initRes.ok) {
        const errText = await initRes.text().catch(() => "");
        return jsonResponse(
          {
            error: `Could not start Gemini resumable upload (HTTP ${initRes.status}): ${errText.slice(0, 300) || "Upstream error"}`,
          },
          502
        );
      }

      const uploadUrl =
        initRes.headers.get("x-goog-upload-url") ||
        initRes.headers.get("X-Goog-Upload-URL");
      if (!uploadUrl || !uploadUrl.startsWith(`${GEMINI_API_BASE}/`)) {
        return jsonResponse(
          { error: "Gemini API did not return a valid resumable upload session URL." },
          502
        );
      }

      const rawGranularity = Number(
        initRes.headers.get("x-goog-upload-chunk-granularity") || DEFAULT_CHUNK_GRANULARITY
      );
      const chunkGranularity =
        Number.isFinite(rawGranularity) && rawGranularity > 0
          ? rawGranularity
          : DEFAULT_CHUNK_GRANULARITY;

      let uploadMode: "proxy" | "direct" = "proxy";
      let chunkSize = MAX_PROXY_CHUNK_BYTES;

      if (fileSizeBytes <= MAX_PROXY_CHUNK_BYTES) {
        uploadMode = "proxy";
        chunkSize = fileSizeBytes;
      } else if (chunkGranularity <= MAX_PROXY_CHUNK_BYTES) {
        uploadMode = "proxy";
        chunkSize = Math.max(
          chunkGranularity,
          Math.floor(MAX_PROXY_CHUNK_BYTES / chunkGranularity) * chunkGranularity
        );
      } else if (!/[?&]key=/i.test(uploadUrl)) {
        // Fallback ONLY if Google mandates chunk alignment > 3 MiB (e.g., 8 MiB)
        uploadMode = "direct";
        chunkSize = chunkGranularity;
      } else {
        return jsonResponse(
          {
            error: `Upstream requires ${(chunkGranularity / (1024 * 1024)).toFixed(1)} MB upload chunks. Please ingest this PDF via CLI: node scripts/ingest_sacaa_textbooks.mjs`,
          },
          413
        );
      }

      const sessionPayload: UploadSessionPayload = {
        uploadUrl,
        subjectCode,
        subjectName: subjectObj.name,
        fileName,
        fileSizeBytes,
        displayName,
        isOptional,
        exp: Date.now() + SESSION_TTL_MS,
      };
      const uploadToken = signUploadSession(sessionPayload, apiKey);

      return jsonResponse({
        uploadToken,
        uploadMode,
        chunkSize,
        chunkGranularity,
        displayName,
        ...(uploadMode === "direct" ? { directUploadUrl: uploadUrl } : {}),
      });
    }

    if (action === "register_direct") {
      const token = String(body?.uploadToken || "");
      const session = verifyUploadSession(token, apiKey);
      if (!session) {
        return jsonResponse({ error: "Invalid or expired upload session." }, 401);
      }
      const done = Boolean(body?.done);
      const documentName =
        typeof body?.documentName === "string" && body.documentName.trim()
          ? body.documentName.trim()
          : null;

      const entry = await upsertUploadedSourceEntry(session, {
        documentName,
        state: done ? "ACTIVE" : "INDEXING",
      });

      return jsonResponse({ success: true, entry });
    }

    if (action === "poll") {
      const operationName = String(body?.operationName || "").trim();
      const entryId = String(body?.entryId || "").trim();
      if (
        !operationName ||
        (!operationName.startsWith("fileSearchStores/") && !operationName.startsWith("operations/"))
      ) {
        return jsonResponse({ error: "Invalid Gemini operation name." }, 400);
      }

      const pollRes = await fetch(`${GEMINI_API_BASE}/v1beta/${operationName}`, {
        method: "GET",
        headers: {
          "x-goog-api-key": apiKey,
        },
      });

      if (!pollRes.ok) {
        const errText = await pollRes.text().catch(() => "");
        return jsonResponse(
          {
            error: `Could not check indexing status (HTTP ${pollRes.status}): ${errText.slice(0, 200)}`,
          },
          502
        );
      }

      const op: any = await pollRes.json().catch(() => ({}));
      if (op?.error) {
        return jsonResponse({
          done: true,
          state: "FAILED",
          error: op.error?.message || JSON.stringify(op.error),
        });
      }

      const done = Boolean(op?.done);
      const documentName =
        op?.response?.documentName || op?.metadata?.documentName || null;

      if (done && entryId) {
        const existing = await loadUploadedKnowledgeSources();
        let changed = false;
        const next = existing.map((item) => {
          if (item.id === entryId) {
            changed = true;
            return {
              ...item,
              state: "ACTIVE",
              documentName: documentName || item.documentName || null,
            };
          }
          return item;
        });
        if (changed) {
          await saveUploadedKnowledgeSources(next);
        } else {
          invalidateLiveGeminiStoreCache();
        }
      }

      return jsonResponse({
        done,
        state: done ? "ACTIVE" : "INDEXING",
        documentName,
      });
    }

    return jsonResponse({ error: "Unsupported upload action." }, 400);
  } catch (err: any) {
    console.error("POST /api/knowledge-base/upload error:", err);
    return jsonResponse({ error: err?.message || "Invalid upload request." }, 400);
  }
}
