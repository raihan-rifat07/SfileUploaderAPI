import { NextResponse } from "next/server";
import { providerMeta } from "@/src/lib/sfile-client";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({ ok: true, service: "SFileX", provider: providerMeta(), timestamp: new Date().toISOString() }, {
    headers: { "Cache-Control": "no-store" }
  });
}
