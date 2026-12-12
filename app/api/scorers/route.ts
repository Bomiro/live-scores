// GET /api/scorers?league=eng.1&limit=20
// Top scorers + assists proxy (Spark's part). ESPN statistics endpoint,
// verified for all 8 leagues 2026-12-12. On upstream failure we answer
// HTTP 502 — we never invent a scorer list.

import { NextResponse } from "next/server";
import { getScorers } from "@/lib/scorers";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  try {
    const payload = await getScorers(
      searchParams.get("league"),
      searchParams.get("limit"),
    );
    return NextResponse.json(payload, {
      headers: {
        // Scorer tables change only when goals are scored.
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=300",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "upstream unavailable" },
      { status: 502 },
    );
  }
}
