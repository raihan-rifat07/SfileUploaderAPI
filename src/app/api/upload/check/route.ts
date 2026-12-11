import { NextRequest, NextResponse } from "next/server";
import { sfileCheckHash, extractUploadUrl } from "@/src/lib/sfile-client";
import { publicShareUrl } from "@/src/lib/public-url";
import { validateUpload } from "@/src/lib/upload-config";
export const runtime = "nodejs";

// Maps the provider's real hash-check responses (verified 2026-11-30):
//   2xx {status:"success", file_name}        -> proceed (name normalized)
//   2xx {status:"success", duplicate:true}   -> duplicate (no file_short!)
//   2xx {status:"error", ...} / 403          -> blocked, do not upload
//   409 {reason:"duplicate_hash", file_short} -> duplicate, reuse link
//   network error                            -> fail-open, proceed
export async function POST(req: NextRequest) {
  let parsed: { hash?: unknown; filename?: unknown };
  try {
    parsed = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Malformed JSON body" }, { status: 400 });
  }
  try {
    const { hash, filename } = parsed || {};
    if (!hash || !filename) return NextResponse.json({ ok: false, error: "hash and filename are required" }, { status: 400 });
    if (typeof hash !== "string" || !/^[a-f0-9]{32}$/i.test(hash)) {
      return NextResponse.json({ ok: false, error: "hash must be a 32-character MD5 hex digest" }, { status: 400 });
    }
    if (typeof filename !== "string" || filename.length > 255) {
      return NextResponse.json({ ok: false, error: "filename must be a string up to 255 characters" }, { status: 400 });
    }
    const validationError = validateUpload(String(filename), "");
    if (validationError) return NextResponse.json({ ok: false, error: validationError }, { status: 400 });
    const result = await sfileCheckHash(String(hash), String(filename));
    if (result.kind === "duplicate") {
      return NextResponse.json({ ok: true, duplicate: true, shareUrl: result.shareUrl ? publicShareUrl(result.shareUrl) : undefined, providerUrl: result.shareUrl, raw: result.raw });
    }
    if (result.kind === "blocked") {
      return NextResponse.json({ ok: false, blocked: true, resetUpload: result.resetUpload, error: result.message, reason: result.reason, raw: result.raw }, { status: 403 });
    }
    if (result.kind === "skipped") {
      return NextResponse.json({ ok: true, duplicate: false, skipped: true });
    }
    return NextResponse.json({ ok: true, duplicate: false, normalizedName: result.normalizedName, raw: result.raw });
  } catch (error) {
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : "Hash check failed" }, { status: 502 });
  }
}
