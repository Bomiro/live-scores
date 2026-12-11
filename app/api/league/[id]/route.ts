// GET /api/league/<id>
// League page proxy (Spark's part): league info, standings, recent
// results and upcoming fixtures around today, in one call. <id> is a
// covered league slug (eng.1, esp.1, uefa.champions, ... — see
// GET /api/leagues). 404 for a league we do not cover; 502 when the
// upstream is down. Never invents data.

import { NextResponse } from "next/server";
import { getLeagueDetail } from "@/lib/data";

export async function GET(
  _request: Request,
  props: { params: Promise<{ id: string }> },
) {
  const { id } = await props.params;
  try {
    const payload = await getLeagueDetail(id);
    if (!payload) {
      return NextResponse.json({ error: "league not found" }, { status: 404 });
    }
    return NextResponse.json(payload, {
      headers: {
        // Contains possibly-live matches: cache a minute at the edge.
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "upstream unavailable" },
      { status: 502 },
    );
  }
}
