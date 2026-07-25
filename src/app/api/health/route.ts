import { NextResponse } from "next/server";

/**
 * Health check + example Route Handler.
 *
 * Route Handlers under /api are where a future public/mobile REST or RPC API
 * lives. The MVP keeps mutations in Server Actions (co-located with the UI);
 * when native apps arrive, the same query/action logic in src/lib is exposed
 * here as versioned endpoints (e.g. /api/v1/books/[id]) that authenticate via
 * bearer token instead of the access-session cookie.
 */
export async function GET() {
  return NextResponse.json({ status: "ok", service: "memorybook", time: new Date().toISOString() });
}
