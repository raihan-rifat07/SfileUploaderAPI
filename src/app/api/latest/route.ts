import { NextRequest, NextResponse } from "next/server";
import { latest, envelopeStatus, parsePage } from "@/src/lib/api";
export const runtime = "nodejs";
export async function GET(req: NextRequest) {
  const r = await latest(parsePage(req.nextUrl.searchParams.get("page")));
  return NextResponse.json(r, { status: envelopeStatus(r) });
}
