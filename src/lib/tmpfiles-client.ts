// tmpfiles.org adapter — verified live 2026-11-30.
//
// Official API docs (https://tmpfiles.org/api):
//   POST https://tmpfiles.org/api/v1/upload
//   form field "file" (max 100 MB), optional "expire" seconds (60-172800, default 3600)
//   -> { "status": "success", "data": { "url": "https://tmpfiles.org/<id>/<name>" } }
// The returned URL is a preview page; the direct download link is inside it:
//   https://tmpfiles.org/dl/<token>/<id>/<name>
// Verified: 68 B PNG uploaded (200), direct link downloaded byte-identical.

const BASE_URL = (process.env.TMPFILES_BASE_URL || "https://tmpfiles.org").replace(/\/$/, "");
const API_URL = `${BASE_URL}/api/v1/upload`;
const TIMEOUT_MS = Number(process.env.TMPFILES_TIMEOUT_MS || 60000);
const BROWSER_UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";

export const TMPFILES_MAX_BYTES = 100 * 1024 * 1024;

export interface TmpfilesUpload {
  /** preview page URL, e.g. https://tmpfiles.org/wuAsY52fWZ3N/sfilex-test.png */
  pageUrl: string;
  /** direct byte URL, e.g. https://tmpfiles.org/dl/<token>/<id>/<name> */
  directUrl?: string;
  /** seconds until the provider deletes the file (default 3600) */
  expireSeconds: number;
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

/** Extract the direct /dl/<token>/<id>/<name> link from a preview page. */
export function extractDirectUrl(previewHtml: string): string | undefined {
  const m = previewHtml.match(/https:\/\/tmpfiles\.org\/dl\/[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+\/[^\s"'<>]+/);
  return m ? m[0].replace(/&amp;/g, "&") : undefined;
}

export async function tmpfilesResolveDirect(pageUrl: string): Promise<string | undefined> {
  // The preview-page GET can fail transiently on flaky egress (the upload
  // POST to the same host succeeds while this GET throws "fetch failed"),
  // so retry like the sfile chunk uploader does instead of giving up.
  let lastError: unknown = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetchWithTimeout(pageUrl, { headers: { "User-Agent": BROWSER_UA, Accept: "text/html,*/*" } });
      if (!res.ok) return undefined;
      return extractDirectUrl(await res.text());
    } catch (e) {
      lastError = e;
      if (attempt < 3) await new Promise((r) => setTimeout(r, 800 * attempt));
    }
  }
  throw lastError instanceof Error ? lastError : new Error("tmpfiles preview fetch failed");
}

export async function tmpfilesUpload(opts: {
  file: Blob;
  filename: string;
  /** seconds until deletion, 60-172800 (default 3600 = 1h) */
  expireSeconds?: number;
}): Promise<TmpfilesUpload> {
  if (opts.file.size > TMPFILES_MAX_BYTES) throw new Error("tmpfiles.org guest limit is 100 MB per file.");
  const expire = opts.expireSeconds ?? 3600;
  if (expire < 60 || expire > 172800) throw new Error("expire must be 60-172800 seconds.");
  const form = new FormData();
  form.set("file", opts.file, opts.filename);
  form.set("expire", String(expire));
  const res = await fetchWithTimeout(API_URL, {
    method: "POST",
    headers: { "User-Agent": BROWSER_UA },
    body: form
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`tmpfiles.org returned HTTP ${res.status}`);
  let payload: { status?: string; data?: { url?: string }; error?: string };
  try {
    payload = JSON.parse(text) as typeof payload;
  } catch {
    throw new Error("tmpfiles.org returned a non-JSON response");
  }
  if (payload.status !== "success" || !payload.data?.url) {
    throw new Error(payload.error || "tmpfiles.org upload failed");
  }
  const pageUrl = payload.data.url;
  const directUrl = await tmpfilesResolveDirect(pageUrl).catch(() => undefined);
  return { pageUrl, directUrl, expireSeconds: expire };
}
