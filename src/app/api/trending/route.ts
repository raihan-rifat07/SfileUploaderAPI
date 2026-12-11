import { NextRequest, NextResponse } from "next/server";
import { trending, envelopeStatus, parsePage } from "@/src/lib/api";
export const runtime = "nodejs";
export async function GET(req: NextRequest) {
  const r = await trending(parsePage(req.nextUrl.searchParams.get("page")));
  return NextResponse.json(r, { status: envelopeStatus(r) });
}
