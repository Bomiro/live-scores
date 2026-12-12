// GET /api/where-to-watch?league=eng.1&country=MA
// Official broadcasters by country (Spark's part). Curated rights
// table verified 2026-12-12 (see lib/where-to-watch.ts) — names and
// official platforms only, never a stream link. Countries outside
// the table return an empty broadcasters list.

import { NextResponse } from "next/server";
import { getWhereToWatch } from "@/lib/where-to-watch";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const payload = getWhereToWatch(
    searchParams.get("league"),
    searchParams.get("country"),
  );
  return NextResponse.json(payload, {
    headers: {
      // Rights table is static between verifications.
      "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=86400",
    },
  });
}
