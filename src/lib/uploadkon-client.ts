// UploadKon (uploadkon.ir) adapter — Kleeja-based Persian file/image host.
//
// Protocol mapped from the live site's own client code (2026-11-30):
//   Home page wires jQuery filedrop on #zone (fallback input #fallbackFile):
//     POST https://uploadkon.ir/
//     multipart: file=<blob> (+ filename), submitr=1, ajax=1
//     header: X-Requested-With: XMLHttpRequest
//     max 25 files, maxfilesize 100 (MB)
//   Files over 10 MB use the chunked path in filedrop.js (uploadChunks):
//     10 MB slices, same POST, extra fields chunk=<i>, chunks=<n>,
//     filename=<name>, filesize=<bytes> (+ submitr/ajax).
//   Response: JSON array [{ message_type: "info"|"error",
//     message_content: "<html with the download/delete links>" }, ...]
//     rendered by show_messages() into #messages.
//   Guest rules (go.php?go=rules + go.php?go=guide, live 2026-11-30):
//     free cap 100 MB per file, files deleted after 15 days; guests may
//     upload 25 extensions (see UPLOADKON_ALLOWED_EXTS); logged-in users
//     also get mp4/mkv/ts/targz. No login is used here (guest only).
//
// LIVE UPLOAD STATUS: the upload POST produces NO result right now — from
// this VM it is blocked (one attempt returned the site's own security-system
// JSON "سیستم امنیتی سایت فعال شده است..." = "the site's security system has
// been activated", other attempts HTTP 500 empty), and a real-browser check
// (2026-11-30, 3 attempts incl. after reload) reached 100/100 progress and
// then showed nothing in #messages — no link, no error. The code below
// follows the verified client protocol exactly; the provider is flagged
// unverified in src/lib/providers.ts until a real upload succeeds from a
// normal network (likely an IP/WAF block on datacenter egress).

const BASE_URL = (process.env.UPLOADKON_BASE_URL || "https://uploadkon.ir").replace(/\/$/, "");
const TIMEOUT_MS = Number(process.env.UPLOADKON_TIMEOUT_MS || 120000);
const BROWSER_UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";

export const UPLOADKON_MAX_BYTES = 100 * 1024 * 1024;
export const UPLOADKON_CHUNK_BYTES = 10 * 1024 * 1024;
export const UPLOADKON_MAX_FILES = 25;

/** Guest extensions from the live home page's allowed_exts (2026-11-30). */
export const UPLOADKON_ALLOWED_EXTS: string[] = [
  "gif", "png", "jpg", "jpeg", "bmp", "zip", "rar", "docx", "doc", "pdf",
  "psd", "ppt", "xls", "xlsx", "ppsx", "iso", "xml", "srt", "7z", "svg",
  "mp3", "z01", "z02", "gz", "m4a"
];

export function uploadkonValidate(filename: string): string | undefined {
  const ext = filename.split(".").pop()?.toLowerCase() || "";
  if (!ext) return "UploadKon needs a file extension.";
  if (!UPLOADKON_ALLOWED_EXTS.includes(ext)) {
    return `UploadKon does not accept .${ext} for guests (allowed: ${UPLOADKON_ALLOWED_EXTS.join(", ")}).`;
  }
  return undefined;
}

export interface UploadkonLinks {
  /** provider download/page link from the success message */
  downloadUrl?: string;
  /** direct file bytes link, when the message carries one */
  directUrl?: string;
  /** delete link from the success message, when present */
  deleteUrl?: string;
  /** every uploadkon.ir URL found in the success message */
  allUrls: string[];
}

export interface UploadkonUpload {
  links: UploadkonLinks;
  /** raw message HTML from the provider (for the UI to render/inspect) */
  messages: string[];
  raw: unknown;
}

function uploadHeaders(): HeadersInit {
  return {
    "User-Agent": BROWSER_UA,
    "Referer": `${BASE_URL}/`,
    "Origin": BASE_URL,
    "X-Requested-With": "XMLHttpRequest",
    Accept: "*/*"
  };
}

async function fetchWithTimeout(url: string, init: RequestInit = {}, timeoutMs = TIMEOUT_MS): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal, cache: "no-store" });
  } finally {
    clearTimeout(timer);
  }
}

function stripTags(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
}

/** Pull every uploadkon.ir URL out of a message HTML fragment. */
export function extractUploadkonUrls(messageHtml: string): string[] {
  const out: string[] = [];
  const re = /https?:\/\/uploadkon\.ir\/[^\s"'<>]+/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(messageHtml))) {
    const url = m[0].replace(/&amp;/g, "&").replace(/[),.]+$/, "");
    if (!out.includes(url)) out.push(url);
  }
  return out;
}

/** Classify the URLs from a success message into download/direct/delete. */
export function parseUploadkonLinks(messageHtml: string): UploadkonLinks {
  const allUrls = extractUploadkonUrls(messageHtml);
  const text = stripTags(messageHtml);
  const downloadUrl = allUrls.find((u) => /\/download\//i.test(u) || /do\.php/i.test(u));
  const deleteUrl = allUrls.find((u) => /delete/i.test(u) || /del/i.test(u));
  // A direct-bytes link usually ends in the uploaded filename/extension.
  const directUrl = allUrls.find((u) => /\.(png|jpe?g|gif|bmp|zip|rar|pdf|mp3|7z|svg|gz|m4a|docx?|pptx?|xlsx?|iso|xml|srt|psd)$/i.test(u));
  void text;
  return { downloadUrl: downloadUrl ?? directUrl ?? allUrls[0], directUrl, deleteUrl, allUrls };
}

interface UploadkonMessage {
  t?: string;
  message_type?: string;
  message_content?: string;
  i?: string;
}

function parseUploadResponse(text: string): UploadkonUpload {
  let payload: unknown;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new Error(`UploadKon returned a non-JSON response: ${text.slice(0, 200)}`);
  }
  if (!Array.isArray(payload)) throw new Error("UploadKon returned an unexpected response shape");
  const messages = payload as UploadkonMessage[];
  const errors = messages.filter((m) => m.message_type === "error");
  if (errors.length) {
    const msg = errors.map((m) => m.message_content || m.i || m.t || "upload error").join(" ");
    throw new Error(`UploadKon rejected the upload: ${stripTags(msg).slice(0, 300)}`);
  }
  const contents = messages.map((m) => m.message_content || "").filter(Boolean);
  const joined = contents.join("\n");
  return { links: parseUploadkonLinks(joined), messages: contents, raw: payload };
}

async function postChunk(opts: {
  blob: Blob;
  filename: string;
  chunkIndex?: number;
  totalChunks?: number;
  fileSize?: number;
}): Promise<string> {
  const form = new FormData();
  form.set("file", opts.blob, opts.filename);
  form.set("submitr", "1");
  form.set("ajax", "1");
  if (opts.chunkIndex !== undefined && opts.totalChunks !== undefined && opts.fileSize !== undefined) {
    form.set("chunk", String(opts.chunkIndex));
    form.set("chunks", String(opts.totalChunks));
    form.set("filename", opts.filename);
    form.set("filesize", String(opts.fileSize));
  }
  const res = await fetchWithTimeout(BASE_URL + "/", { method: "POST", headers: uploadHeaders(), body: form });
  const text = await res.text();
  if (!res.ok) throw new Error(`UploadKon returned HTTP ${res.status}${text ? `: ${text.slice(0, 200)}` : " (empty body)"}`);
  return text;
}

/** Upload one file to UploadKon (guest). Files over 10 MB go up in 10 MB chunks. */
export async function uploadkonUpload(opts: {
  file: Blob;
  filename: string;
  onProgress?: (percent: number) => void;
}): Promise<UploadkonUpload> {
  if (opts.file.size > UPLOADKON_MAX_BYTES) throw new Error("UploadKon guest limit is 100 MB per file.");
  const validation = uploadkonValidate(opts.filename);
  if (validation) throw new Error(validation);
  if (opts.file.size <= UPLOADKON_CHUNK_BYTES) {
    opts.onProgress?.(50);
    const text = await postChunk({ blob: opts.file, filename: opts.filename });
    opts.onProgress?.(100);
    return parseUploadResponse(text);
  }
  const totalChunks = Math.ceil(opts.file.size / UPLOADKON_CHUNK_BYTES);
  let lastText = "";
  for (let i = 0; i < totalChunks; i++) {
    const start = i * UPLOADKON_CHUNK_BYTES;
    const end = Math.min(start + UPLOADKON_CHUNK_BYTES, opts.file.size);
    const slice = opts.file.slice(start, end);
    lastText = await postChunk({ blob: slice, filename: opts.filename, chunkIndex: i, totalChunks, fileSize: opts.file.size });
    opts.onProgress?.(Math.round(((i + 1) / totalChunks) * 100));
  }
  return parseUploadResponse(lastText);
}
