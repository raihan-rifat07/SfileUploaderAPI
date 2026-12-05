// Multiprovider registry — SFileX v3.0.0.
//
// Every provider here is guest/no-key. "verified" means a real file was
// uploaded AND downloaded back byte-identical from this environment;
// anything else is labelled honestly in `verified` + `verifyNote` and in
// the UI/docs, never presented as tested.

export type ProviderId = "sfile" | "uploadkon" | "tmpfiles" | "catbox";

export interface ProviderCaps {
  /** public search / listings / categories / file pages */
  discovery: boolean;
  /** resumable chunked upload (sfile Flow.js) */
  chunkedUpload: boolean;
  /** single-shot multipart upload through our /api/upload/provider route */
  singleUpload: boolean;
  /** provider returns a delete link after upload */
  deleteLink: boolean;
  /** files are served as direct bytes from the share URL */
  directBytes: boolean;
  /** report/abuse flow */
  report: boolean;
}

export interface ProviderMeta {
  id: ProviderId;
  name: string;
  /** short tagline shown in the provider picker */
  tagline: string;
  baseUrl: string;
  /** guest per-file cap, bytes */
  maxGuestBytes: number;
  /** how long guest files live (provider's own words) */
  retention: string;
  /** guest allowed extensions; empty = any */
  allowedExtensions: string[];
  /** guest upload needs this many files max per batch (0 = unlimited) */
  maxFilesPerBatch: number;
  caps: ProviderCaps;
  verified: boolean;
  verifyNote: string;
}

export const MB = 1024 * 1024;

export const PROVIDERS: ProviderMeta[] = [
  {
    id: "sfile",
    name: "Sfile",
    tagline: "Search, browse & resumable upload — sfile.co",
    baseUrl: "https://sfile.co",
    maxGuestBytes: 250 * MB,
    retention: "No expiry stated for guest files",
    allowedExtensions: [], // ~100 exts, enforced by src/lib/upload-config.ts
    maxFilesPerBatch: 1,
    caps: { discovery: true, chunkedUpload: true, singleUpload: false, deleteLink: false, directBytes: false, report: true },
    verified: true,
    verifyNote: "Verified 2026-11-30: live search/browse/file pages, real 124 B upload + duplicate check, chunk resume, Playwright UI 0 errors."
  },
  {
    id: "uploadkon",
    name: "UploadKon",
    tagline: "Persian file & image host — uploadkon.ir",
    baseUrl: "https://uploadkon.ir",
    maxGuestBytes: 100 * MB,
    retention: "Guest files deleted after 15 days",
    allowedExtensions: ["gif", "png", "jpg", "jpeg", "bmp", "zip", "rar", "docx", "doc", "pdf", "psd", "ppt", "xls", "xlsx", "ppsx", "iso", "xml", "srt", "7z", "svg", "mp3", "z01", "z02", "gz", "m4a"],
    maxFilesPerBatch: 25,
    caps: { discovery: false, chunkedUpload: false, singleUpload: true, deleteLink: true, directBytes: true, report: true },
    verified: false,
    verifyNote: "Protocol mapped from the live site's own client code (Kleeja filedrop: POST / with file + submitr=1 + ajax=1, 10 MB chunks, 25 exts x 100 MB, 15-day retention). Live upload produces NO result: from this VM the POST is blocked (site's own security-system JSON + HTTP 500s), and a real-browser check (2026-11-30, 3 attempts) reached 100/100 progress then showed nothing in #messages — no link, no error. Adapter ships per the verified protocol, flagged unverified; try it from a normal network/Render."
  },
  {
    id: "tmpfiles",
    name: "tmpfiles",
    tagline: "Temporary files, direct links — tmpfiles.org",
    baseUrl: "https://tmpfiles.org",
    maxGuestBytes: 100 * MB,
    retention: "Deleted after 1 hour by default (expire param 60–172800s)",
    allowedExtensions: [],
    maxFilesPerBatch: 1,
    caps: { discovery: false, chunkedUpload: false, singleUpload: true, deleteLink: false, directBytes: true, report: false },
    verified: true,
    verifyNote: "Verified 2026-11-30: real 68 B PNG upload 200, preview URL + /dl/<token>/<id>/<name> download byte-identical."
  },
  {
    id: "catbox",
    name: "Catbox",
    tagline: "Permanent-ish file host — catbox.moe",
    baseUrl: "https://catbox.moe",
    maxGuestBytes: 200 * MB,
    retention: "Files stay unless inactive/abuse-reported (provider policy)",
    allowedExtensions: [],
    maxFilesPerBatch: 1,
    caps: { discovery: false, chunkedUpload: false, singleUpload: true, deleteLink: false, directBytes: true, report: false },
    verified: true,
    verifyNote: "Verified 2026-11-30 in a real browser: guest web upload of the 68 B test PNG returned https://files.catbox.moe/b93hul.png, opened as a direct 1x1 image. NOTE: catbox.moe + files.catbox.moe both time out from this VM, so the /user/api.php route in this app is implemented from Catbox's documented API and not yet verified from this server — it should work on Render/normal egress."
  }
];

export function getProvider(id: string): ProviderMeta | undefined {
  return PROVIDERS.find((p) => p.id === id);
}

export function providerMaxBytes(id: ProviderId): number {
  return getProvider(id)?.maxGuestBytes ?? 0;
}

/** Human label for a provider's guest cap, e.g. "100 MB". */
export function providerCapLabel(id: ProviderId): string {
  const b = providerMaxBytes(id);
  return b >= MB ? `${Math.round(b / MB)} MB` : `${Math.round(b / 1024)} KB`;
}
