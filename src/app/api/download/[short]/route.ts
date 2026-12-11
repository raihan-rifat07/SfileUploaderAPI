import { NextResponse } from "next/server";
import { getDownloadFlow } from "@/src/lib/sfile-client";
export const runtime = "nodejs";
export const maxDuration = 120;

// Returns the provider's real download flow for a file: the interstitial
// URL, the countdown seconds, and the direct/smartlink URLs from the
// interstitial. It does NOT stream file bytes — the final step on
// sfile.co is ad-gated (first click opens the provider smartlink), and
// a server-side GET of the direct URL just redirects to the file page
// (verified 2026-11-30). The UI shows the countdown and hands the user
// to the provider download page to finish in their browser.
export async function GET(_req: Request, { params }: { params: Promise<{ short: string }> }) {
  const { short } = await params;
  if (!/^[A-Za-z0-9_-]{7,40}$/.test(short)) {
    return NextResponse.json({ ok: false, source: "sfile", error: "Invalid file link" }, { status: 400 });
  }
  try {
    const flow = await getDownloadFlow(short);
    return NextResponse.json({ ok: true, source: "sfile", data: flow }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Download flow failed";
    const status = /not found/i.test(message) ? 404 : 502;
    return NextResponse.json({ ok: false, source: "sfile", error: message }, { status });
  }
}
