import { NextRequest, NextResponse } from "next/server";
import { category, envelopeStatus, parsePage } from "@/src/lib/api";
export const runtime = "nodejs";
export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const r = await category(slug, parsePage(req.nextUrl.searchParams.get("page")));
  return NextResponse.json(r, { status: envelopeStatus(r) });
}
