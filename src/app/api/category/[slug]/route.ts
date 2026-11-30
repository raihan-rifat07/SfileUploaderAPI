import { NextRequest, NextResponse } from "next/server";
import { category } from "@/src/lib/api";
export const runtime = "nodejs";
export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") || 1) || 1);
  return NextResponse.json(await category(slug, page));
}
