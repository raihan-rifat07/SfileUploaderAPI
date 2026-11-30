import { NextRequest, NextResponse } from "next/server";
import { search } from "@/src/lib/api";
export const runtime = "nodejs";
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() || "";
  if (!q) return NextResponse.json({ ok: false, source: "sfile", error: "Missing q" }, { status: 400 });
  const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") || 1) || 1);
  return NextResponse.json(await search(q, page));
}
