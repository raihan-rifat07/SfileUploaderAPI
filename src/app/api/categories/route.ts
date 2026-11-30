import { NextResponse } from "next/server";
import { categories } from "@/src/lib/api";
export const runtime = "nodejs";
export async function GET() { return NextResponse.json(await categories()); }
