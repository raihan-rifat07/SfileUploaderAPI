import { NextRequest, NextResponse } from "next/server";
import { userFiles, envelopeStatus, parsePage } from "@/src/lib/api";
export const runtime = "nodejs";
// NOTE: the param is the provider's NUMERIC user id, not a username.
export async function GET(req: NextRequest, { params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const r = await userFiles(username, parsePage(req.nextUrl.searchParams.get("page")));
  return NextResponse.json(r, { status: envelopeStatus(r) });
}
