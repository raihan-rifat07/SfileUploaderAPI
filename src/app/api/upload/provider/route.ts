import { NextRequest, NextResponse } from "next/server";
import { getProvider, type ProviderId } from "@/src/lib/providers";
import { uploadkonUpload, uploadkonValidate, UPLOADKON_MAX_BYTES } from "@/src/lib/uploadkon-client";
import { tmpfilesUpload, TMPFILES_MAX_BYTES } from "@/src/lib/tmpfiles-client";
import { catboxUpload, CATBOX_MAX_BYTES } from "@/src/lib/catbox-client";
export const runtime = "nodejs";

// Single-shot guest uploads for the multiprovider hosts (sfile keeps its
// own chunked route: /api/upload/chunk + /api/upload/check).
//   POST /api/upload/provider  multipart: provider, file, expireSeconds?
//   -> { ok, provider, shareUrl, directUrl?, deleteUrl?, pageUrl?, note? }
// UploadKon files over 10 MB are chunked server-side (10 MB slices) per
// the provider's own filedrop.js protocol.

const MAX_BY_PROVIDER: Record<string, number> = {
  uploadkon: UPLOADKON_MAX_BYTES,
  tmpfiles: TMPFILES_MAX_BYTES,
  catbox: CATBOX_MAX_BYTES
};

export async function POST(req: NextRequest) {
  // Largest guest cap is 200 MB (Catbox); reject bigger bodies before
  // formData() buffers the whole upload into memory.
  const contentLength = Number(req.headers.get("content-length") || 0);
  if (contentLength > 200 * 1024 * 1024 + 1024 * 1024) {
    return NextResponse.json({ ok: false, error: "File exceeds the largest guest limit of 200 MB." }, { status: 413 });
  }
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ ok: false, error: "Malformed multipart body" }, { status: 400 });
  }
  try {
    const providerId = String(form.get("provider") || "");
    const file = form.get("file");
    if (!providerId) return NextResponse.json({ ok: false, error: "provider is required (uploadkon | tmpfiles | catbox)" }, { status: 400 });
    const provider = getProvider(providerId);
    if (!provider) return NextResponse.json({ ok: false, error: `Unknown provider: ${providerId}` }, { status: 400 });
    if (providerId === "sfile") {
      return NextResponse.json({ ok: false, error: "Sfile uses the chunked upload: POST /api/upload/check then /api/upload/chunk" }, { status: 400 });
    }
    if (!(file instanceof Blob) || file.size === 0) {
      return NextResponse.json({ ok: false, error: "file is required" }, { status: 400 });
    }
    const filename = (file as File).name || "upload";
    const maxBytes = MAX_BY_PROVIDER[providerId] ?? provider.maxGuestBytes;
    if (file.size > maxBytes) {
      return NextResponse.json({ ok: false, error: `File exceeds the ${provider.name} guest limit of ${Math.round(maxBytes / 1024 / 1024)} MB.` }, { status: 413 });
    }
    if (providerId === "uploadkon") {
      const blocked = uploadkonValidate(filename);
      if (blocked) return NextResponse.json({ ok: false, error: blocked }, { status: 400 });
      const result = await uploadkonUpload({ file, filename });
      return NextResponse.json({
        ok: true,
        provider: providerId as ProviderId,
        shareUrl: result.links.downloadUrl,
        directUrl: result.links.directUrl,
        deleteUrl: result.links.deleteUrl,
        note: result.links.downloadUrl
          ? `Uploaded to UploadKon — guest files are deleted after 15 days.${provider.verified ? "" : " (provider unverified from this server — see /docs)"}`
          : "UploadKon accepted the file but returned no link — see raw message.",
        raw: result.raw
      });
    }
    if (providerId === "tmpfiles") {
      const expireRaw = Number(form.get("expireSeconds") || 3600);
      const expireSeconds = Number.isFinite(expireRaw) ? Math.min(172800, Math.max(60, Math.floor(expireRaw))) : 3600;
      const result = await tmpfilesUpload({ file, filename, expireSeconds });
      return NextResponse.json({
        ok: true,
        provider: providerId as ProviderId,
        shareUrl: result.directUrl || result.pageUrl,
        directUrl: result.directUrl,
        pageUrl: result.pageUrl,
        note: `Uploaded to tmpfiles — deleted after ${Math.round(expireSeconds / 60)} min.`
      });
    }
    // catbox
    const result = await catboxUpload({ file, filename });
    return NextResponse.json({
      ok: true,
      provider: providerId as ProviderId,
      shareUrl: result.url,
      directUrl: result.url,
      note: "Uploaded to Catbox — direct link." + (provider.verified ? "" : " (provider unverified from this server — see /docs)")
    });
  } catch (error) {
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : "Upload failed" }, { status: 502 });
  }
}
