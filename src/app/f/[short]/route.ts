import { NextResponse } from "next/server";

export const runtime = "nodejs";

const BASE_URL = (process.env.SFILE_BASE_URL || "https://sfile.co").replace(/\/$/, "");

export async function GET(_req: Request, { params }: { params: Promise<{ short: string }> }) {
  const { short } = await params;
  if (!/^[A-Za-z0-9_-]{7,40}$/.test(short)) {
    return NextResponse.json({ ok: false, error: "Invalid file link" }, { status: 400 });
  }
  return NextResponse.redirect(`${BASE_URL}/${short}`, 302);
}
