// GET /api/scores?league=eng.1&date=YYYYMMDD
// Live scores proxy (Spark's part). ESPN primary, Football-Data.org
// fallback (only when FOOTBALL_DATA_KEY is set). On any upstream failure
// we answer HTTP 502 — we never invent scores.

import { NextResponse } from "next/server";
import { getScores } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  try {
    const payload = await getScores(
      searchParams.get("league"),
      searchParams.get("date"),
    );
    return NextResponse.json(payload, {
      headers: {
        // Live data: short edge cache, revalidate in background.
        "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "upstream unavailable" },
      { status: 502 },
    );
  }
}
