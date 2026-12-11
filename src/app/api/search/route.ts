import { NextRequest, NextResponse } from "next/server";
import { search, envelopeStatus, parsePage } from "@/src/lib/api";
export const runtime = "nodejs";
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() || "";
  if (!q) return NextResponse.json({ ok: false, source: "sfile", error: "Missing q" }, { status: 400 });
  const r = await search(q, parsePage(req.nextUrl.searchParams.get("page")));
  return NextResponse.json(r, { status: envelopeStatus(r) });
}
