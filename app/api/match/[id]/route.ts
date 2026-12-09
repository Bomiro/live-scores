// GET /api/match/<id>
// Match detail proxy (Zuck's part, built on Spark's ESPN layer).
// Events + lineups come from ESPN's summary/scoreboard endpoints; match
// stats are NOT available from ESPN (its summary boxscore stats are
// season totals), so stats is always null rather than faked.
// 404 when no covered league knows the id (e.g. a Football-Data.org id
// from the fallback source); 502 when the upstream is down.

import { NextResponse } from "next/server";
import { getMatchDetail } from "@/lib/data";


export async function GET(
  _request: Request,
  props: { params: Promise<{ id: string }> },
) {
  const { id } = await props.params;
  try {
    const detail = await getMatchDetail(id);
    if (!detail) {
      return NextResponse.json({ error: "match not found" }, { status: 404 });
    }
    return NextResponse.json(detail, {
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
