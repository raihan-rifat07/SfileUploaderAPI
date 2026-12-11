import { NextRequest, NextResponse } from "next/server";
import { sfileChunkExists, sfileUploadChunk, extractUploadUrl } from "@/src/lib/sfile-client";
import { publicShareUrl } from "@/src/lib/public-url";
import { validateUpload } from "@/src/lib/upload-config";
export const runtime = "nodejs";

// Live guest limit from the provider's own upload config is 250 MB
// (262144000 bytes); the marketing copy says 100 MB, the config wins.
const MAX_BYTES = Number(process.env.SFILE_MAX_BYTES || 262144000);
const CHUNK_SIZE = Number(process.env.SFILE_CHUNK_SIZE || 1048576);

export async function POST(req: NextRequest) {
  // Reject oversize bodies before formData() buffers them into memory.
  const contentLength = Number(req.headers.get("content-length") || 0);
  if (contentLength > CHUNK_SIZE + 1024 * 1024) {
    return NextResponse.json({ ok: false, error: "Chunk too large" }, { status: 413 });
  }
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ ok: false, error: "Malformed multipart body" }, { status: 400 });
  }
  try {
    const chunk = form.get("file");
    const filename = String(form.get("filename") || "");
    const fileHash = String(form.get("fileHash") || "");
    const description = String(form.get("description") || "");
    const fileSize = Number(form.get("fileSize"));
    const chunkNumber = Number(form.get("chunkNumber"));
    const totalChunks = Number(form.get("totalChunks"));
    const identifier = String(form.get("identifier") || "");
    const checkOnly = String(form.get("checkOnly") || "0") === "1";

    if (!filename || !fileSize || !chunkNumber || !totalChunks || !identifier) {
      return NextResponse.json({ ok: false, error: "Invalid upload chunk metadata" }, { status: 400 });
    }
    // Negative/fractional metadata used to pass straight through to the
    // provider (chunkNumber=-1 answered 200 {exists:false}).
    if (!Number.isInteger(fileSize) || fileSize < 1 ||
        !Number.isInteger(chunkNumber) || chunkNumber < 1 ||
        !Number.isInteger(totalChunks) || totalChunks < 1 ||
        chunkNumber > totalChunks ||
        totalChunks !== Math.ceil(fileSize / CHUNK_SIZE) ||
        filename.length > 255 || identifier.length > 300 || description.length > 2000) {
      return NextResponse.json({ ok: false, error: "Invalid upload chunk metadata" }, { status: 400 });
    }
    if (fileSize > MAX_BYTES) return NextResponse.json({ ok: false, error: `File exceeds ${Math.round(MAX_BYTES / 1024 / 1024)}MB guest limit.` }, { status: 413 });
    const validationError = validateUpload(filename, description);
    if (validationError) return NextResponse.json({ ok: false, error: validationError }, { status: 400 });

    if (checkOnly) {
      const exists = await sfileChunkExists({ chunkNumber, totalChunks, fileSize, identifier, filename, chunkSize: CHUNK_SIZE });
      return NextResponse.json({ ok: true, exists });
    }

    if (!(chunk instanceof Blob) || !fileHash) {
      return NextResponse.json({ ok: false, error: "file and fileHash are required" }, { status: 400 });
    }
    if (chunk.size > CHUNK_SIZE) return NextResponse.json({ ok: false, error: "Chunk too large" }, { status: 413 });

    // Live client retries a failed chunk up to 3 times; a single failed
    // chunk used to kill the whole upload.
    let raw: unknown = null;
    let lastError: Error | null = null;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        raw = await sfileUploadChunk({ chunk, chunkNumber, totalChunks, fileSize, identifier, filename, description, fileHash, chunkSize: CHUNK_SIZE });
        lastError = null;
        break;
      } catch (e) {
        lastError = e instanceof Error ? e : new Error("Upload failed");
        if (attempt < 3) await new Promise((r) => setTimeout(r, 800 * attempt));
      }
    }
    if (lastError) throw lastError;
    const providerUrl = extractUploadUrl(raw);
    return NextResponse.json({ ok: true, completed: chunkNumber >= totalChunks, shareUrl: publicShareUrl(providerUrl), providerUrl, raw });
  } catch (error) {
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : "Upload failed" }, { status: 502 });
  }
}
