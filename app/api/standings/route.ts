// GET /api/standings?league=eng.1
// League table proxy (Spark's part). ESPN primary, Football-Data.org
// fallback (only when FOOTBALL_DATA_KEY is set). On any upstream failure
// we answer HTTP 502 — we never invent a table.

import { NextResponse } from "next/server";
import { getStandings } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  try {
    const payload = await getStandings(searchParams.get("league"));
    return NextResponse.json(payload, {
      headers: {
        // Tables change slowly: cache longer than live scores.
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
