import { NextResponse } from "next/server";
import { categories, envelopeStatus } from "@/src/lib/api";
export const runtime = "nodejs";
export async function GET() { const r = await categories(); return NextResponse.json(r, { status: envelopeStatus(r) }); }
