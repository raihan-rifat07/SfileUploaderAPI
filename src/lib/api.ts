import { demoFiles } from "@/src/lib/demo-data";
import type { ApiEnvelope, FileItem, ListingResult } from "@/src/types";
import { getFile, getUser, getUserFiles, getCategories, scrapeList, searchFiles } from "@/src/lib/sfile-client";

const DEMO = process.env.SFILE_DEMO === "1";

// Demo data is ONLY used when SFILE_DEMO=1 is set explicitly. The old
// code silently returned fake files whenever the provider errored, so a
// dead upstream looked like a working site. That is gone: a provider
// error is now reported as an error.
function ok<T>(data: T, extra?: Partial<ApiEnvelope<T>>): ApiEnvelope<T> {
  return { ok: true, source: DEMO ? "demo" : "sfile", data, ...extra };
}
function fail<T = never>(error: string): ApiEnvelope<T> { return { ok: false, source: "sfile", error }; }

// Routes used to return every envelope with HTTP 200 — a missing file and
// a dead provider both looked like success to HTTP clients. Map the
// envelope to a real status without changing its shape.
export function envelopeStatus(r: { ok: boolean; error?: string }): number {
  if (r.ok) return 200;
  const e = r.error || "";
  if (/not found/i.test(e)) return 404;
  if (/invalid|numeric id|unknown category/i.test(e)) return 400;
  return 502;
}

// page=1e999 (Infinity) and page=2.5 were forwarded to the provider as-is.
export function parsePage(raw: string | null): number {
  const n = Number(raw || 1);
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(100000, Math.floor(n));
}

function demoListing(): ListingResult {
  return { files: demoFiles, page: 1, totalPages: 1, total: demoFiles.length };
}

export async function latest(page = 1): Promise<ApiEnvelope<FileItem[]>> {
  if (DEMO) { const d = demoListing(); return ok(d.files, { page: d.page, totalPages: d.totalPages, total: d.total }); }
  try {
    const r = await scrapeList("/latest", page);
    return ok(r.files, { page: r.page, totalPages: r.totalPages, total: r.total });
  } catch (e) { return fail(e instanceof Error ? e.message : "Provider request failed"); }
}

export async function trending(page = 1): Promise<ApiEnvelope<FileItem[]>> {
  if (DEMO) { const d = demoListing(); return ok(d.files, { page: d.page, totalPages: d.totalPages, total: d.total }); }
  try {
    const r = await scrapeList("/trends", page);
    return ok(r.files, { page: r.page, totalPages: r.totalPages, total: r.total });
  } catch (e) { return fail(e instanceof Error ? e.message : "Provider request failed"); }
}

export async function search(query: string, page = 1): Promise<ApiEnvelope<FileItem[]>> {
  if (DEMO) {
    const f = demoFiles.filter((x) => x.name.toLowerCase().includes(query.toLowerCase()));
    return ok(f, { page: 1, totalPages: 1, total: f.length });
  }
  try {
    const r = await searchFiles(query, page);
    return ok(r.files, { page: r.page, totalPages: r.totalPages, total: r.total });
  } catch (e) { return fail(e instanceof Error ? e.message : "Provider request failed"); }
}

const CATEGORY_SLUGS = ["apk", "config", "document", "image", "other"];
export async function category(slug: string, page = 1): Promise<ApiEnvelope<FileItem[]>> {
  if (!CATEGORY_SLUGS.includes(slug.toLowerCase())) {
    return fail(`Unknown category: ${slug}. Valid: ${CATEGORY_SLUGS.join(", ")}`);
  }
  if (DEMO) {
    const f = demoFiles.filter((x) => String(x.category).toLowerCase() === slug.toLowerCase());
    return ok(f, { page: 1, totalPages: 1, total: f.length });
  }
  try {
    const r = await scrapeList(`/category/${encodeURIComponent(slug)}`, page);
    return ok(r.files, { page: r.page, totalPages: r.totalPages, total: r.total });
  } catch (e) { return fail(e instanceof Error ? e.message : "Provider request failed"); }
}

export async function categories() {
  if (DEMO) return ok(CATEGORIES_FALLBACK);
  try { return ok(await getCategories()); } catch (e) { return fail(e instanceof Error ? e.message : "Provider request failed"); }
}

const CATEGORIES_FALLBACK = [
  { slug: "apk", label: "APK", pages: 1 },
  { slug: "config", label: "Config", pages: 1 },
  { slug: "document", label: "Document", pages: 1 },
  { slug: "image", label: "Image", pages: 1 },
  { slug: "other", label: "Other", pages: 1 }
];

export async function file(short: string) {
  if (DEMO) return ok({ ...demoFiles[0], id: short, short, name: `Preview file ${short}`, url: `https://sfile.co/${short}`, viewUrl: `https://sfile.co/${short}`, downloadUrl: `https://sfile.co/${short}` });
  try { return ok(await getFile(short)); } catch (e) { return fail(e instanceof Error ? e.message : "Provider request failed"); }
}

export async function user(userId: string) {
  if (DEMO) return ok({ username: userId, userId, totalFiles: demoFiles.length, files: demoFiles, profileUrl: `https://sfile.co/user/${userId}`, filesUrl: `https://sfile.co/user/${userId}/files` });
  try {
    const profile = await getUser(userId);
    return ok(profile);
  } catch (e) { return fail(e instanceof Error ? e.message : "Provider request failed"); }
}

export async function userFiles(userId: string, page = 1): Promise<ApiEnvelope<FileItem[]>> {
  if (DEMO) { const d = demoListing(); return ok(d.files, { page: d.page, totalPages: d.totalPages, total: d.total }); }
  try {
    const r = await getUserFiles(userId, page);
    return ok(r.files, { page: r.page, totalPages: r.totalPages, total: r.total });
  } catch (e) { return fail(e instanceof Error ? e.message : "Provider request failed"); }
}
