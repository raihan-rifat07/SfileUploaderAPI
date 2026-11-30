import type { FileDetail, FileItem, FileCategory, ApiEnvelope, UserProfile, ListingResult, DownloadFlow, CategoryInfo, ApkInfo, ArchiveInfo } from "@/src/types";
import * as cheerio from "cheerio";
import { categoryFromName, safeText, formatBytes, parseSizeBytes, parseIdDate } from "@/src/lib/format";

const BASE_URL = (process.env.SFILE_BASE_URL || "https://sfile.co").replace(/\/$/, "");
const UPLOAD_URL = process.env.SFILE_UPLOAD_URL || `${BASE_URL}/upload/resume_v1_guest.php`;
const TIMEOUT_MS = Number(process.env.SFILE_TIMEOUT_MS || 30000);

// Live site serves logged-out HTML fine with a browser UA. The old
// "SFileX/1.0" UA also worked, but a real browser UA is less likely to
// trip Cloudflare's bot handling on the download interstitial.
const BROWSER_UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";

const headers: Record<string, string> = {
  "User-Agent": BROWSER_UA,
  "Referer": `${BASE_URL}/`,
  "Accept": "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8",
  "Accept-Language": "en-US,en;q=0.9,id;q=0.8"
};

/* ------------------------------------------------------------------ */
/* Cookie jar (the download flow needs the session cookies set by the  */
/* file page: PHPSESSID + _v<fileId> — without them the dw-url shows   */
/* "Expired Download Link"). Node fetch does not keep cookies, so we   */
/* carry them by hand.                                                 */
/* ------------------------------------------------------------------ */

export interface CookieJar {
  cookies: Map<string, string>;
}

export function createJar(): CookieJar {
  return { cookies: new Map() };
}

function jarHeader(jar?: CookieJar): string | undefined {
  if (!jar || jar.cookies.size === 0) return undefined;
  return [...jar.cookies.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
}

function storeCookies(jar: CookieJar | undefined, res: Response): void {
  if (!jar) return;
  const setCookies: string[] =
    typeof (res.headers as unknown as { getSetCookie?: () => string[] }).getSetCookie === "function"
      ? (res.headers as unknown as { getSetCookie: () => string[] }).getSetCookie()
      : res.headers.get("set-cookie") ? [res.headers.get("set-cookie") as string] : [];
  for (const raw of setCookies) {
    const pair = raw.split(";")[0].trim();
    const eq = pair.indexOf("=");
    if (eq > 0) jar.cookies.set(pair.slice(0, eq), pair.slice(eq + 1));
  }
}

async function fetchWithTimeout(url: string, init: RequestInit = {}, timeoutMs = TIMEOUT_MS, jar?: CookieJar): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const cookie = jarHeader(jar);
    const res = await fetch(url, {
      ...init,
      signal: controller.signal,
      cache: "no-store",
      headers: { ...(init.headers as Record<string, string> | undefined), ...(cookie ? { Cookie: cookie } : {}) }
    });
    storeCookies(jar, res);
    return res;
  } finally {
    clearTimeout(timer);
  }
}

export function absoluteUrl(href: string): string {
  try { return new URL(href, BASE_URL).toString(); } catch { return href; }
}

// Live short ids are 11 chars (e.g. WL2wAy8X3DL); allow 7-30 so a future
// length change does not break parsing, but exclude nav words.
const SHORT_RE = /^[A-Za-z0-9_-]{7,30}$/;
const RESERVED_PATHS = new Set(["search", "latest", "trends", "signup", "login", "signin", "privacy", "terms", "category", "categories", "upload", "download", "memberpayment", "about", "contact", "dmca", "registration", "signin", "v1"]);

function looksLikeFileUrl(href: string): boolean {
  try {
    const u = new URL(href, BASE_URL);
    const path = u.pathname.replace(/^\//, "");
    if (!path || path.includes("/") || RESERVED_PATHS.has(path.toLowerCase())) return false;
    return SHORT_RE.test(path);
  } catch { return false; }
}

function iconExt($: cheerio.CheerioAPI, root: cheerio.Cheerio<any>): string | undefined {
  const src = root.find('img[src*="/icon/smallicon/"]').attr("src") || "";
  const m = src.match(/\/smallicon\/([a-z0-9]+)\.svg/i);
  return m ? m[1].toLowerCase() : undefined;
}

/* ------------------------------------------------------------------ */
/* Listings — live card (verified 2026-11-30):                        */
/*   div.group > img /icon/smallicon/<ext>.svg                        */
/*             > a[href="https://sfile.co/<12-char>"]  filename      */
/*             > p  "<size> • 30 Nov 2026"  (NO downloads in lists)  */
/*   20 cards/page. Pagination: "Page X of N" + ?page=N links.       */
/* ------------------------------------------------------------------ */

function parseCards($: cheerio.CheerioAPI): FileItem[] {
  const seen = new Set<string>();
  const files: FileItem[] = [];
  // Scope to the main list: the first divide-y container holds the file
  // cards. Sidebars (trending/related) use the same link shape.
  const list = $("div.divide-y").first();
  const scope = list.length ? list : $("body");
  scope.find("div.group").each((_, el) => {
    const root = $(el);
    const a = root.find('a[href]').filter((_, x) => looksLikeFileUrl($(x).attr("href") || "")).first();
    if (!a.length) return;
    const href = a.attr("href") || "";
    const short = new URL(href, BASE_URL).pathname.split("/").filter(Boolean).pop() || "";
    if (!short || seen.has(short)) return;
    const name = safeText(a.text()) || `File ${short}`;
    const meta = safeText(root.find("p").first().text());
    const [sizeRaw, dateRaw, extraRaw] = meta.split("•").map((s) => s.trim());
    const dlMatch = extraRaw?.match(/Download:\s*([\d.,]+)/);
    const ext = iconExt($, root);
    const item: FileItem = {
      id: short,
      short,
      name,
      size: sizeRaw || "—",
      sizeBytes: sizeRaw ? parseSizeBytes(sizeRaw) : undefined,
      date: dateRaw || "—", // user-files cards carry no date on the live site
      dateIso: dateRaw ? parseIdDate(dateRaw) : undefined,
      downloads: dlMatch ? Number(dlMatch[1].replace(/\./g, "").replace(/,/g, "")) : undefined,
      category: (ext ? categoryFromName(`file.${ext}`) : categoryFromName(name)) as FileCategory | string,
      url: absoluteUrl(href),
      icon: ext
    };
    seen.add(short);
    files.push(item);
  });
  return files;
}

function parsePagination(html: string): { page: number; totalPages: number; total?: number } {
  const m = html.match(/Page\s*<span[^>]*>(\d+)<\/span>\s*of\s*<span[^>]*>([\d,]+)<\/span>/);
  const page = m ? Number(m[1]) : 1;
  const totalPages = m ? Number(m[2].replace(/,/g, "")) : 1;
  // Search heading: "40 results for ..." / "Showing 1-20 of 40 results"
  const total =
    html.match(/Showing\s+[\d,]+-[\d,]+\s+of\s+([\d,]+)\s+results/)?.[1] ||
    html.match(/([\d,]+)\s+results\s+for/)?.[1] ||
    html.match(/Total:\s*([\d.,]+)\s+files/)?.[1];
  return { page, totalPages, total: total ? Number(total.replace(/[.,]/g, "")) : undefined };
}

function parseListing(html: string): ListingResult {
  const $ = cheerio.load(html);
  const files = parseCards($);
  const { page, totalPages, total } = parsePagination(html);
  return { files, page, totalPages, total };
}

export async function scrapeList(path: string, page = 1): Promise<ListingResult> {
  const url = absoluteUrl(path) + (page > 1 ? `${path.includes("?") ? "&" : "?"}page=${page}` : "");
  const res = await fetchWithTimeout(url, { headers });
  if (!res.ok) throw new Error(`Sfile returned HTTP ${res.status}`);
  return parseListing(await res.text());
}

export async function searchFiles(query: string, page = 1): Promise<ListingResult> {
  // Live search takes exactly one param: /search?q=<query> (+ &page=N).
  // The old q/keyword/search fallback loop was wrong; only q works.
  const res = await fetchWithTimeout(absoluteUrl(`/search?q=${encodeURIComponent(query.trim())}${page > 1 ? `&page=${page}` : ""}`), { headers });
  if (!res.ok) throw new Error(`Sfile returned HTTP ${res.status}`);
  return parseListing(await res.text());
}

/* ------------------------------------------------------------------ */
/* File detail — live page (verified 2026-11-30, lang=id):             */
/*   <title> Download <name> (<EXT>, <size>) – sfile.co </title>      */
/*   mime + Indonesian description, uploader /user/<numeric id>,       */
/*   "Diunggah: 30 November 2026", "Diunduh: N kali", SHA-256,         */
/*   APK manifest, ZIP archive contents, "File Terkait" x10,           */
/*   #download[data-dw-url][data-wait-seconds], report form.           */
/* ------------------------------------------------------------------ */

function textAfter($: cheerio.CheerioAPI, label: RegExp): string {
  // "Detail file" rows are <div class="px-6 py-3">Label: value</div>.
  // Matching any <div> grabs the whole card (its text contains every row).
  let out = "";
  $("div.px-6.py-3").each((_, el) => {
    const t = safeText($(el).text());
    if (label.test(t) && !out) out = t;
  });
  if (out) return out;
  $("div").each((_, el) => {
    const t = safeText($(el).text());
    if ($(el).find("div").length === 0 && label.test(t) && !out) out = t;
  });
  return out;
}

function parseDetail(html: string, short: string): FileDetail {
  const $ = cheerio.load(html);
  const bodyText = safeText($("body").text());
  const ogTitle = $('meta[property="og:title"]').attr("content") || $("title").text() || "";
  const titleMatch = ogTitle.match(/^Download\s+(.+?)\s+\(([A-Za-z0-9]+),\s*(.+?)\)\s*[–-]/);
  const h1 = safeText($("h1").first().text());
  const name = titleMatch?.[1] || h1 || `File ${short}`;
  const extLabel = titleMatch?.[2];
  const size = titleMatch?.[3] || (bodyText.match(/Ukuran:\s*([\d.,]+\s*(?:bytes|B|KB|MB|GB|TB))/i)?.[1] ?? "—");

  const mime = bodyText.match(/(application\/[a-z0-9.+-]+|text\/[a-z0-9.+-]+|image\/[a-z0-9.+-]+|audio\/[a-z0-9.+-]+|video\/[a-z0-9.+-]+)/i)?.[1];
  const description = $('meta[name="description"]').attr("content") || $('meta[property="og:description"]').attr("content") || "";

  const userLink = $('a[href*="/user/"]').first();
  const userHref = userLink.attr("href") || "";
  const userId = userHref.match(/\/user\/(\d+)/)?.[1];
  const uploader = safeText(userLink.text()) || undefined;
  const catLink = $('a[href*="/category/"]').first();
  const categorySlug = catLink.attr("href")?.match(/\/category\/([a-z]+)/)?.[1];

  const dateRaw = bodyText.match(/Diunggah:\s*(\d{1,2}\s+[A-Za-z]+\s+\d{4})/)?.[1] || "";
  const downloadsRaw = bodyText.match(/Diunduh:\s*([\d.,]+)/)?.[1];
  const downloads = downloadsRaw ? Number(downloadsRaw.replace(/\./g, "").replace(/,/g, "")) : undefined;
  const sha256 = bodyText.match(/SHA-256:\s*([a-f0-9]{64})/i)?.[1];
  const fileId = $('input[name="file_id"]').attr("value") || undefined;
  const csrf = $('input[name="csrf_token"]').attr("value") || undefined;

  const dw = $("#download");
  const dwUrl = dw.attr("data-dw-url") || undefined;
  const waitSeconds = dw.attr("data-wait-seconds") ? Number(dw.attr("data-wait-seconds")) : undefined;

  // APK manifest facts ("Detail file" rows)
  let apk: ApkInfo | undefined;
  const apkApp = textAfter($, /^Nama aplikasi:/).replace(/^Nama aplikasi:\s*/, "");
  if (apkApp) {
    const pkg = textAfter($, /^Nama paket:/).replace(/^Nama paket:\s*/, "");
    const ver = textAfter($, /^Versi:/);
    const verMatch = ver.match(/Versi:\s*([^\s(]+)(?:\s*\(kode versi\s*(\d+)\))?/);
    const min = textAfter($, /^Minimal:/);
    const minMatch = min.match(/Minimal:\s*(.+?)(?:\s*\(API\s*(\d+)\))?$/);
    apk = {
      appName: apkApp || undefined,
      packageName: pkg || undefined,
      version: verMatch?.[1],
      versionCode: verMatch?.[2] ? Number(verMatch[2]) : undefined,
      minAndroid: minMatch?.[1]?.trim(),
      minApi: minMatch?.[2] ? Number(minMatch[2]) : undefined
    };
  }

  // ZIP archive contents: "Isi arsip: 52.911 file, 9.31 MB setelah diekstrak"
  // followed by entry paths and "dan N file lainnya".
  let archive: ArchiveInfo | undefined;
  const archMatch = bodyText.match(/Isi arsip:\s*([\d.,]+)\s*file\s*,\s*(.+?)\s+setelah diekstrak/);
  if (archMatch) {
    const entries: string[] = [];
    const detailSection = html.slice(html.indexOf("Isi arsip"));
    const entryRe = />([^<>]{10,220}?\.[a-z0-9]{2,10})</gi;
    let m: RegExpExecArray | null;
    while ((m = entryRe.exec(detailSection.slice(0, 20000))) && entries.length < 15) {
      const e = m[1].trim();
      if (e.includes("/") && !entries.includes(e)) entries.push(e);
    }
    const more = bodyText.match(/dan\s+([\d.,]+)\s+file lainnya/)?.[1];
    archive = {
      fileCount: Number(archMatch[1].replace(/\./g, "").replace(/,/g, "")),
      extractedSize: archMatch[2],
      entries,
      moreCount: more ? Number(more.replace(/\./g, "").replace(/,/g, "")) : undefined
    };
  }

  // Related files ("File Terkait", 10 items: name / size / Diunduh: N)
  const related: FileItem[] = [];
  const relHeading = $("h2").filter((_, el) => /File Terkait/.test(safeText($(el).text())));
  if (relHeading.length) {
    const section = relHeading.closest("div").parent();
    section.find("div.group").each((_, el) => {
      const root = $(el);
      const a = root.find('a[href]').filter((_, x) => looksLikeFileUrl($(x).attr("href") || "")).first();
      if (!a.length) return;
      const href = a.attr("href") || "";
      const rShort = new URL(href, BASE_URL).pathname.split("/").filter(Boolean).pop() || "";
      if (!rShort || related.some((r) => r.short === rShort)) return;
      const rName = safeText(a.text());
      const rMeta = safeText(root.text());
      const rSize = rMeta.match(/([\d.,]+\s*(?:bytes|B|KB|MB|GB|TB))/)?.[1] || "—";
      const rDl = rMeta.match(/Diunduh:\s*([\d.,]+)/)?.[1];
      related.push({
        id: rShort, short: rShort, name: rName, size: rSize,
        sizeBytes: parseSizeBytes(rSize), date: "",
        downloads: rDl ? Number(rDl.replace(/\./g, "").replace(/,/g, "")) : undefined,
        category: categoryFromName(rName), url: absoluteUrl(href), icon: iconExt($, root)
      });
    });
  }

  const item: FileDetail = {
    id: short,
    short,
    name,
    size,
    sizeBytes: parseSizeBytes(size),
    date: dateRaw || "—",
    dateIso: dateRaw ? parseIdDate(dateRaw) : undefined,
    downloads,
    category: (categorySlug || categoryFromName(name)) as FileCategory | string,
    categorySlug,
    url: absoluteUrl(`/${short}`),
    viewUrl: absoluteUrl(`/${short}`),
    // The old code took the first anchor whose TEXT matched /download/i
    // and fell back to the file page itself — the Download button just
    // reloaded the file page. The real download starts at data-dw-url
    // (5-7s countdown, session cookies); direct bytes are ad-gated, so the
    // honest downloadUrl is the provider file page.
    downloadUrl: absoluteUrl(`/${short}`),
    dwUrl,
    waitSeconds,
    uploader,
    userId,
    uploaderUrl: userId ? absoluteUrl(`/user/${userId}`) : undefined,
    mime: mime || undefined,
    description,
    sha256,
    fileId,
    reportCsrf: csrf,
    apk,
    archive,
    related: related.length ? related : undefined
  };
  return item;
}

export async function getFile(short: string): Promise<FileDetail> {
  if (!SHORT_RE.test(short) && !/^[A-Za-z0-9_-]{7,40}$/.test(short)) throw new Error("Invalid file link");
  const res = await fetchWithTimeout(absoluteUrl(`/${encodeURIComponent(short)}`), { headers });
  if (res.status === 404) throw new Error("File not found on Sfile (404)");
  if (!res.ok) throw new Error(`File page returned HTTP ${res.status}`);
  return parseDetail(await res.text(), short);
}

/* ------------------------------------------------------------------ */
/* Users — live: /user/<numeric id> ONLY. /user/<username> is a 404.   */
/* Profile: Username / Level / Total Downloaded / Total Uploads, and   */
/* "View Files" -> /user/<id>/files (same 20/page listing).            */
/* ------------------------------------------------------------------ */

export async function getUser(userId: string): Promise<UserProfile> {
  if (!/^\d+$/.test(userId)) throw new Error("User pages use a numeric ID — open a user from a file page (e.g. /user/7112801723577425)");
  const res = await fetchWithTimeout(absoluteUrl(`/user/${encodeURIComponent(userId)}`), { headers });
  if (res.status === 404) throw new Error("User not found on Sfile (404)");
  if (!res.ok) throw new Error(`User page returned HTTP ${res.status}`);
  const html = await res.text();
  const $ = cheerio.load(html);
  const text = safeText($("body").text());
  const username = safeText($("h1").first().text()).replace(/'s Profile$/, "") || `user-${userId}`;
  const level = text.match(/Level\s+([A-Za-z ]+?)(?:Total Downloaded|Total Uploads|$)/)?.[1]?.trim();
  const totalDownloaded = text.match(/Total Downloaded\s*([\d.,]+)/)?.[1];
  const totalFiles = text.match(/Total Uploads\s*([\d.,]+)/)?.[1];
  return {
    username,
    userId,
    level: level || undefined,
    totalDownloaded: totalDownloaded ? Number(totalDownloaded.replace(/\./g, "").replace(/,/g, "")) : undefined,
    totalFiles: totalFiles ? Number(totalFiles.replace(/\./g, "").replace(/,/g, "")) : undefined,
    files: [],
    profileUrl: absoluteUrl(`/user/${userId}`),
    filesUrl: absoluteUrl(`/user/${userId}/files`)
  };
}

export async function getUserFiles(userId: string, page = 1): Promise<ListingResult> {
  if (!/^\d+$/.test(userId)) throw new Error("User pages use a numeric ID");
  return scrapeList(`/user/${encodeURIComponent(userId)}/files`, page);
}

/* ------------------------------------------------------------------ */
/* Categories — live slugs: apk / config / document / image / other.   */
/* Page counts are read from each category's own pagination.           */
/* ------------------------------------------------------------------ */

export const CATEGORIES: { slug: string; label: string }[] = [
  { slug: "apk", label: "APK" },
  { slug: "config", label: "Config" },
  { slug: "document", label: "Document" },
  { slug: "image", label: "Image" },
  { slug: "other", label: "Other" }
];

let categoriesCache: { at: number; data: CategoryInfo[] } | null = null;

export async function getCategories(): Promise<CategoryInfo[]> {
  if (categoriesCache && Date.now() - categoriesCache.at < 10 * 60 * 1000) return categoriesCache.data;
  const data: CategoryInfo[] = [];
  for (const c of CATEGORIES) {
    try {
      const listing = await scrapeList(`/category/${c.slug}`, 1);
      data.push({ ...c, pages: listing.totalPages, total: listing.total ?? listing.totalPages * 20 });
    } catch {
      data.push({ ...c, pages: 1 });
    }
  }
  categoriesCache = { at: Date.now(), data };
  return data;
}

/* ------------------------------------------------------------------ */
/* Download flow — verified 2026-11-30:                               */
/*  1. GET /<short> (jar keeps PHPSESSID + _v<fileId>)                 */
/*  2. wait data-wait-seconds (5-7s)                                  */
/*  3. GET data-dw-url (/download/<short>?fid=<b64(short&key=HEX)>)    */
/*     with cookies+Referer, else "Expired Download Link"              */
/*  4. interstitial #download[data-direct-download] etc.               */
/*  Direct bytes: GET of data-direct-download redirects back to the    */
/*  file page even with safe_link_counter cookie / ?auto=1 (verified   */
/*  3 ways) — the final step is ad-gated (smartlink click). We do NOT  */
/*  automate the ad click; the flow data is returned so the UI can     */
/*  show the real countdown and hand the user to the provider page.    */
/* ------------------------------------------------------------------ */

export async function getDownloadFlow(short: string): Promise<DownloadFlow> {
  const jar = createJar();
  const fileRes = await fetchWithTimeout(absoluteUrl(`/${encodeURIComponent(short)}`), { headers }, TIMEOUT_MS, jar);
  if (fileRes.status === 404) throw new Error("File not found on Sfile (404)");
  if (!fileRes.ok) throw new Error(`File page returned HTTP ${fileRes.status}`);
  const detail = parseDetail(await fileRes.text(), short);
  if (!detail.dwUrl) throw new Error("No download link on this file page");
  const waitSeconds = detail.waitSeconds ?? 7;
  await new Promise((resolve) => setTimeout(resolve, waitSeconds * 1000));
  const dwRes = await fetchWithTimeout(detail.dwUrl, { headers: { ...headers, Referer: absoluteUrl(`/${short}`) } }, TIMEOUT_MS, jar);
  const dwHtml = await dwRes.text();
  if (/Expired Download Link/i.test(dwHtml)) {
    return { short, dwUrl: detail.dwUrl, waitSeconds, expired: true, note: "Provider says the download link expired — re-request it from the file page." };
  }
  const $ = cheerio.load(dwHtml);
  const btn = $("#download");
  return {
    short,
    dwUrl: detail.dwUrl,
    waitSeconds,
    directUrl: btn.attr("data-direct-download")?.replace(/&amp;/g, "&"),
    smartlinkUrl: btn.attr("data-smartlink"),
    expired: false,
    note: "Direct bytes are ad-gated on sfile.co (first click opens the provider smartlink, then the direct link). Open the provider download page to finish the download in your browser."
  };
}

/* ------------------------------------------------------------------ */
/* Report — POST /v1/public-report-file.php (live form fields).        */
/* A fresh file-page fetch supplies the CSRF token + session cookies.  */
/* ------------------------------------------------------------------ */

export const REPORT_REASONS = ["Copyright infringement", "Malware / virus", "Spam", "Illegal content", "Harassment / abuse", "Other"] as const;

export async function submitReport(opts: { short: string; reportType: string; details?: string; email?: string }): Promise<{ ok: boolean; status: number; message?: string }> {
  if (!REPORT_REASONS.includes(opts.reportType as (typeof REPORT_REASONS)[number])) {
    throw new Error(`reportType must be one of: ${REPORT_REASONS.join(", ")}`);
  }
  const jar = createJar();
  const fileRes = await fetchWithTimeout(absoluteUrl(`/${encodeURIComponent(opts.short)}`), { headers }, TIMEOUT_MS, jar);
  if (!fileRes.ok) throw new Error(`File page returned HTTP ${fileRes.status}`);
  const detail = parseDetail(await fileRes.text(), opts.short);
  if (!detail.reportCsrf || !detail.fileId) throw new Error("Could not read the report form from the file page");
  const body = new URLSearchParams({
    csrf_token: detail.reportCsrf,
    file_id: detail.fileId,
    file_short: opts.short,
    page_url: absoluteUrl(`/${opts.short}`),
    website: "",
    report_type: opts.reportType,
    details: opts.details || "",
    email: opts.email || ""
  });
  const res = await fetchWithTimeout(`${BASE_URL}/v1/public-report-file.php`, {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/x-www-form-urlencoded", Referer: absoluteUrl(`/${opts.short}`) },
    body
  }, TIMEOUT_MS, jar);
  const text = await res.text();
  return { ok: res.ok, status: res.status, message: safeText(text).slice(0, 300) || undefined };
}

/* ------------------------------------------------------------------ */
/* Upload — live protocol (home-page Flow.js, verified 2026-11-30):    */
/*  Hash check: POST form-urlencoded                                   */
/*    intent=check-hash&file_hash=<md5>&file_name=<name>               */
/*    2xx {status:"success", file_name} -> proceed (name may be        */
/*         normalized by the server)                                   */
/*    2xx {status:"error", message, reason, file_short, file_id}       */
/*    409 {message, reason:"duplicate_hash", file_short, file_id}      */
/*    403 {message, reset_upload} -> blocked, reset the form           */
/*    other / network error -> fail-open (proceed anyway)              */
/*  Chunks: Flow.js multipart to the same endpoint, query params        */
/*    des / file_hash / desired_name + flowChunkNumber etc.            */
/*    Final chunk response: {status:"success", share_url, ...}         */
/* ------------------------------------------------------------------ */

export type HashCheckResult =
  | { kind: "ok"; normalizedName?: string; raw: unknown }
  | { kind: "duplicate"; fileShort?: string; shareUrl?: string; raw: unknown }
  | { kind: "blocked"; message: string; reason?: string; resetUpload: boolean; raw: unknown }
  | { kind: "skipped"; raw?: unknown };

export async function sfileCheckHash(fileHash: string, filename: string): Promise<HashCheckResult> {
  const body = new URLSearchParams({ intent: "check-hash", file_hash: fileHash, file_name: filename });
  let res: Response;
  try {
    res = await fetchWithTimeout(UPLOAD_URL, {
      method: "POST",
      headers: { ...uploadHeaders(), "Content-Type": "application/x-www-form-urlencoded" },
      body
    });
  } catch {
    return { kind: "skipped" }; // network error -> fail-open, like the live client
  }
  let payload: unknown = null;
  try { payload = await res.json(); } catch { payload = { raw: await res.text().catch(() => "") }; }
  const data = (payload ?? {}) as Record<string, unknown>;
  if (res.status === 409) {
    const short = typeof data.file_short === "string" ? data.file_short : undefined;
    return { kind: "duplicate", fileShort: short, shareUrl: short ? `${BASE_URL}/${short}` : undefined, raw: payload };
  }
  if (res.status === 403) {
    return { kind: "blocked", message: typeof data.message === "string" ? data.message : "File upload failed.", reason: typeof data.reason === "string" ? data.reason : undefined, resetUpload: data.reset_upload === true, raw: payload };
  }
  if (res.ok) {
    if (data.status === "error") {
      return { kind: "blocked", message: typeof data.message === "string" ? data.message : "File cannot be uploaded.", reason: typeof data.reason === "string" ? data.reason : undefined, resetUpload: data.reset_upload === true, raw: payload };
    }
    // Verified 2026-11-30: a re-uploaded hash also comes back 2xx with
    // {status:"success", duplicate:true, file_name:"name (2).txt"} —
    // note: this shape carries NO file_short, so no share URL to reuse.
    if (data.duplicate === true) {
      const short = typeof data.file_short === "string" ? data.file_short : undefined;
      return { kind: "duplicate", fileShort: short, shareUrl: short ? `${BASE_URL}/${short}` : undefined, raw: payload };
    }
    return { kind: "ok", normalizedName: typeof data.file_name === "string" ? data.file_name : undefined, raw: payload };
  }
  return { kind: "skipped", raw: payload }; // other HTTP errors -> fail-open
}

function uploadHeaders(): HeadersInit {
  return {
    "User-Agent": BROWSER_UA,
    "Referer": `${BASE_URL}/`,
    "Origin": BASE_URL
  };
}

// Flow.js default identifier lives in upload-config.ts (client-safe).
export { buildIdentifier } from "@/src/lib/upload-config";

export async function sfileChunkExists(opts: {
  chunkNumber: number; totalChunks: number; fileSize: number; identifier: string; filename: string; chunkSize: number;
}): Promise<boolean> {
  const params = new URLSearchParams({
    flowChunkNumber: String(opts.chunkNumber), flowChunkSize: String(opts.chunkSize),
    flowCurrentChunkSize: String(Math.min(opts.chunkSize, opts.fileSize - (opts.chunkNumber - 1) * opts.chunkSize)),
    flowTotalSize: String(opts.fileSize), flowIdentifier: opts.identifier,
    flowFilename: opts.filename, flowRelativePath: opts.filename,
    flowTotalChunks: String(opts.totalChunks)
  });
  try {
    const res = await fetchWithTimeout(`${UPLOAD_URL}?${params.toString()}`, { headers: uploadHeaders() }, 15000);
    return res.status === 200;
  } catch { return false; }
}

export async function sfileUploadChunk(opts: {
  chunk: Blob; chunkNumber: number; totalChunks: number; fileSize: number; identifier: string;
  filename: string; description: string; fileHash: string; chunkSize: number;
}): Promise<unknown> {
  const form = new FormData();
  form.set("flowChunkNumber", String(opts.chunkNumber));
  form.set("flowChunkSize", String(opts.chunkSize));
  form.set("flowCurrentChunkSize", String(opts.chunk.size));
  form.set("flowTotalSize", String(opts.fileSize));
  form.set("flowIdentifier", opts.identifier);
  form.set("flowFilename", opts.filename);
  form.set("flowRelativePath", opts.filename);
  form.set("flowTotalChunks", String(opts.totalChunks));
  form.set("des", opts.description);
  form.set("file_hash", opts.fileHash);
  form.set("desired_name", opts.filename);
  form.set("file", opts.chunk, opts.filename);
  const res = await fetchWithTimeout(UPLOAD_URL, { method: "POST", headers: uploadHeaders(), body: form }, 120000);
  const text = await res.text();
  if (!res.ok) throw new Error(`Chunk ${opts.chunkNumber} failed: HTTP ${res.status}`);
  try { return JSON.parse(text); } catch { return text; }
}

export function extractUploadUrl(payload: unknown): string | undefined {
  if (typeof payload === "string") {
    const value = payload.trim();
    return value.startsWith("http") ? value : undefined;
  }
  if (!payload || typeof payload !== "object") return undefined;
  const data = payload as Record<string, unknown>;
  if (typeof data.share_url === "string") return data.share_url;
  const actions = data.actions as Record<string, unknown> | undefined;
  if (typeof actions?.view === "string") return actions.view;
  const file = data.file as Record<string, unknown> | undefined;
  if (typeof file?.download_url === "string") return file.download_url;
  if (typeof file?.short === "string") return `${BASE_URL}/${file.short}`;
  if (typeof data.file_short === "string") return `${BASE_URL}/${data.file_short}`;
  for (const key of ["url", "link", "download_url"]) if (typeof data[key] === "string" && String(data[key]).startsWith("http")) return String(data[key]);
  return undefined;
}

export function providerMeta(): Record<string, string> {
  return {
    baseUrl: BASE_URL,
    uploadUrl: UPLOAD_URL,
    // Live window.uploadConfig: maxUploadBytes 262144000 (250 MB).
    // The marketing copy says 100 MB for guests; the enforced config is 250 MB.
    maxGuest: formatBytes(Number(process.env.SFILE_MAX_BYTES || 262144000)),
    chunkSize: formatBytes(Number(process.env.SFILE_CHUNK_SIZE || 1048576))
  };
}

export type { ApiEnvelope };
