import { NextResponse } from "next/server";
import { PROVIDERS } from "@/src/lib/providers";
export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({ ok: true, source: "providers", data: PROVIDERS });
}
