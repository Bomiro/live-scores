// GET /api/leagues
// Static list of the leagues the site covers (Spark's part). No upstream
// call, so this endpoint never fails and is cached for a day.
// Returns { leagues: League[] } in the UI-facing League shape.

import { NextResponse } from "next/server";
import { leagueList } from "@/lib/leagues";


export async function GET() {
  return NextResponse.json(
    { leagues: leagueList() },
    {
      headers: {
        "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=86400",
      },
    },
  );
}
