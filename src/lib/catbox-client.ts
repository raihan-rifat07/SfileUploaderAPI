// Catbox.moe adapter — implemented from Catbox's documented user API.
//
//   POST https://catbox.moe/user/api.php
//   form fields: reqtype=fileupload, fileToUpload=<file>, userHash=<optional>
//   -> 200 + plain-text URL (https://files.catbox.moe/<id>.<ext>), or an error string.
// Guest limit is 200 MB. No key is needed for guest uploads.
//
// NOT yet verified live: catbox.moe times out (60s, no response) from this
// VM's egress, and the cloud-browser confirmation is still pending. The
// code follows the documented API exactly, but the provider is flagged
// unverified in src/lib/providers.ts until a real upload succeeds.

const API_URL = (process.env.CATBOX_API_URL || "https://catbox.moe/user/api.php").replace(/\/$/, "");
const TIMEOUT_MS = Number(process.env.CATBOX_TIMEOUT_MS || 120000);
const BROWSER_UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";

export const CATBOX_MAX_BYTES = 200 * 1024 * 1024;

export interface CatboxUpload {
  /** direct file URL, e.g. https://files.catbox.moe/abc123.png */
  url: string;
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

export async function catboxUpload(opts: { file: Blob; filename: string; userHash?: string }): Promise<CatboxUpload> {
  if (opts.file.size > CATBOX_MAX_BYTES) throw new Error("Catbox guest limit is 200 MB per file.");
  const form = new FormData();
  form.set("reqtype", "fileupload");
  form.set("fileToUpload", opts.file, opts.filename);
  if (opts.userHash) form.set("userHash", opts.userHash);
  let res: Response;
  try {
    res = await fetchWithTimeout(API_URL, { method: "POST", headers: { "User-Agent": BROWSER_UA }, body: form });
  } catch (e) {
    throw new Error(`Catbox request failed: ${e instanceof Error ? e.message : "network error"}`);
  }
  const text = (await res.text()).trim();
  if (!res.ok) throw new Error(`Catbox returned HTTP ${res.status}: ${text.slice(0, 200)}`);
  if (!/^https:\/\/files\.catbox\.moe\//.test(text)) {
    throw new Error(`Catbox returned an unexpected response: ${text.slice(0, 200)}`);
  }
  return { url: text };
}
