// GET /api/where-to-watch?league=eng.1&country=MA
//   [&home=Manchester%20City&away=Chelsea&kickoff=2026-12-12T17:30:00Z]
// Official broadcasters by country (Spark's part). Curated rights
// table verified 2026-12-12 (see lib/where-to-watch.ts) — names and
// official platforms only, never a stream link. Countries outside
// the table return an empty broadcasters list.
// With home/away, beIN leagues also resolve the EXACT channel for
// that fixture from beIN's official MENA TV guide (lib/bein-guide.ts):
// broadcasters[0].channel = "beIN SPORTS 2", exactChannel = true.
// Unannounced fixtures return channel = null, exactChannel = false,
// plus guideUrl/watchUrl (official guide) — never a guessed number.

import { NextResponse } from "next/server";
import { getWhereToWatchForMatch } from "@/lib/where-to-watch";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const hasMatch = Boolean(searchParams.get("home") && searchParams.get("away"));
  const payload = await getWhereToWatchForMatch(
    searchParams.get("league"),
    searchParams.get("country"),
    searchParams.get("home"),
    searchParams.get("away"),
    searchParams.get("kickoff"),
  );
  return NextResponse.json(payload, {
    headers: {
      // Rights table is static; exact channel can appear on match
      // day, so match lookups cache for half an hour only.
      "Cache-Control": hasMatch
        ? "public, s-maxage=1800, stale-while-revalidate=1800"
        : "public, s-maxage=86400, stale-while-revalidate=86400",
    },
  });
}
