import { NextRequest, NextResponse } from "next/server";
import { userFiles } from "@/src/lib/api";
export const runtime = "nodejs";
// NOTE: the param is the provider's NUMERIC user id, not a username.
export async function GET(req: NextRequest, { params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") || 1) || 1);
  return NextResponse.json(await userFiles(username, page));
}
