// GET /api/leagues
// Static list of the leagues the site covers (Spark's part). No upstream
// call, so this endpoint never fails and is cached for a day.
// The UI uses these ids as ?league= for /api/scores and /api/standings.

import { NextResponse } from "next/server";
import { LEAGUE_LIST } from "@/lib/leagues";

export const dynamic = "force-dynamic";

export async function GET() {
  const leagues = LEAGUE_LIST.map(({ id, name }) => ({ id, name }));
  return NextResponse.json(
    { leagues },
    {
      headers: {
        "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=86400",
      },
    },
  );
}
