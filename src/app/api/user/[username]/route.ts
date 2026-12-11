import { NextResponse } from "next/server";
import { user, envelopeStatus } from "@/src/lib/api";
export const runtime = "nodejs";
// NOTE: the param is the provider's NUMERIC user id, not a username —
// sfile.co/user/<username> is a 404. Open users from a file page, which
// links /user/<numeric id>.
export async function GET(_req: Request, { params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const r = await user(username); return NextResponse.json(r, { status: envelopeStatus(r) });
}
