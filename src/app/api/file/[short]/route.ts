import { NextResponse } from "next/server";
import { file } from "@/src/lib/api";
export const runtime = "nodejs";
export async function GET(_req: Request, { params }: { params: Promise<{ short: string }> }) {
  const { short } = await params;
  return NextResponse.json(await file(short));
}
