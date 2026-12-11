import { NextResponse } from "next/server";
import { file, envelopeStatus } from "@/src/lib/api";
export const runtime = "nodejs";
export async function GET(_req: Request, { params }: { params: Promise<{ short: string }> }) {
  const { short } = await params;
  const r = await file(short); return NextResponse.json(r, { status: envelopeStatus(r) });
}
