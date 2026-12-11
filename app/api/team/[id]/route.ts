// GET /api/team/<id>?league=<leagueId>
// Team page proxy (Spark's part): team info, upcoming fixtures,
// recent results and the team's standing row, all in one league.
// Pass ?league= with the competition the user clicked from (match or
// table); omitted, the team's default league is used. ESPN only —
// Football-Data.org ids are a different namespace. 404 when ESPN does
// not know the id; 502 when the upstream is down. Never invents data.

import { NextResponse } from "next/server";
import { getTeamDetail } from "@/lib/data";

export async function GET(
  request: Request,
  props: { params: Promise<{ id: string }> },
) {
  const { id } = await props.params;
  const { searchParams } = new URL(request.url);
  try {
    const payload = await getTeamDetail(id, searchParams.get("league"));
    if (!payload) {
      return NextResponse.json({ error: "team not found" }, { status: 404 });
    }
    return NextResponse.json(payload, {
      headers: {
        // Fixtures/results move slower than live scores; a live match
        // of this team still refreshes within a minute.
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
