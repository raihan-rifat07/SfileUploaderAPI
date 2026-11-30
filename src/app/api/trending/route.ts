import { NextRequest, NextResponse } from "next/server";
import { trending } from "@/src/lib/api";
export const runtime = "nodejs";
export async function GET(req: NextRequest) {
  const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") || 1) || 1);
  return NextResponse.json(await trending(page));
}
