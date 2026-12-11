import { NextResponse } from "next/server";
export const runtime = "nodejs";

// Unknown API paths returned the HTML 404 page; API clients get JSON.
function notFound() {
  return NextResponse.json({ ok: false, error: "Unknown API endpoint" }, { status: 404 });
}
export const GET = notFound;
export const POST = notFound;
export const PUT = notFound;
export const PATCH = notFound;
export const DELETE = notFound;
