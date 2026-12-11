import { NextRequest, NextResponse } from "next/server";
import { submitReport, REPORT_REASONS } from "@/src/lib/sfile-client";
export const runtime = "nodejs";

// Forwards a file report to the provider's public report form
// (POST /v1/public-report-file.php). The provider reviews reports; this
// route only relays the user's own report, it does not decide anything.
export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Malformed JSON body" }, { status: 400 });
  }
  try {
    if (!body || typeof body !== "object") return NextResponse.json({ ok: false, error: "JSON object body required" }, { status: 400 });
    for (const k of ["short", "reportType", "details", "email"]) {
      if (body[k] != null && typeof body[k] !== "string") {
        return NextResponse.json({ ok: false, error: `${k} must be a string` }, { status: 400 });
      }
    }
    const short = String(body?.short || "").trim();
    const reportType = String(body?.reportType || "").trim();
    const details = String(body?.details || "").slice(0, 2000);
    const email = String(body?.email || "").slice(0, 200);
    if (!short) return NextResponse.json({ ok: false, error: "short is required" }, { status: 400 });
    if (!/^[A-Za-z0-9_-]{7,40}$/.test(short)) return NextResponse.json({ ok: false, error: "Invalid file link" }, { status: 400 });
    if (!REPORT_REASONS.includes(reportType as (typeof REPORT_REASONS)[number])) {
      return NextResponse.json({ ok: false, error: `reportType must be one of: ${REPORT_REASONS.join(", ")}` }, { status: 400 });
    }
    const result = await submitReport({ short, reportType, details, email });
    return NextResponse.json({ ok: result.ok, status: result.status, message: result.message });
  } catch (error) {
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : "Report failed" }, { status: 502 });
  }
}
