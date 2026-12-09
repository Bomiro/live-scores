// Hits real ESPN through the Next.js route handlers.
// Run: npm test   (tsx test/data.test.ts)
// The Football-Data.org fallback is only exercised through its normalizers
// with fixtures — it needs FOOTBALL_DATA_KEY to call the real API.

import { GET as scoresGET } from "../app/api/scores/route";
import { GET as standingsGET } from "../app/api/standings/route";
import { GET as leaguesGET } from "../app/api/leagues/route";
import { fdMatch, fdRow } from "../lib/football-data";
import { fetchScoresFromFootballData } from "../lib/football-data";
import {
  hasLiveMatch,
  LIVE_INTERVAL_MS,
  IDLE_INTERVAL_MS,
} from "../lib/live-update";

async function readJson(res: Response) {
  return { status: res.status, headers: res.headers, body: await res.json() };
}

(async () => {
  let failures = 0;
  const check = (name: string, ok: boolean, extra = "") => {
    console.log(`${ok ? "PASS" : "FAIL"} ${name} ${extra}`);
    if (!ok) failures++;
  };

  // leagues
  let r = await readJson(await leaguesGET());
  const leagues = (r.body as any).leagues;
  check(
    "leagues 200 + 8 leagues",
    r.status === 200 && Array.isArray(leagues) && leagues.length === 8,
    `(${Array.isArray(leagues) ? leagues.length : "?"})`,
  );
  check(
    "leagues cache 1 day",
    /s-maxage=86400/.test(r.headers.get("Cache-Control") || ""),
  );

  // scores, UCL today 2026-12-09
  r = await readJson(
    await scoresGET(
      new Request(
        "http://localhost/api/scores?league=uefa.champions&date=20261209",
      ),
    ),
  );
  const m = (r.body as any).matches;
  check("scores 200", r.status === 200, `status=${r.status}`);
  check("scores source=espn", (r.body as any).source === "espn");
  check(
    "scores has matches",
    Array.isArray(m) && m.length > 0,
    `(${m ? m.length : 0} matches)`,
  );
  if (m && m.length) {
    const one = m[0];
    check(
      "match shape",
      !!one.id &&
        !!one.home &&
        !!one.away &&
        ["live", "scheduled", "finished"].includes(one.status),
      JSON.stringify(one).slice(0, 160),
    );
    console.log(
      "  sample:",
      one.home,
      "vs",
      one.away,
      "|",
      one.status,
      one.homeScore,
      "-",
      one.awayScore,
      "|",
      one.detail,
    );
  }
  check(
    "scores cache 30s",
    /s-maxage=30/.test(r.headers.get("Cache-Control") || ""),
  );

  // scores, Premier League today (default date)
  r = await readJson(
    await scoresGET(new Request("http://localhost/api/scores?league=eng.1")),
  );
  check(
    "scores eng.1 200",
    r.status === 200,
    `(${(r.body as any).matches?.length ?? 0} matches)`,
  );

  // standings
  r = await readJson(
    await standingsGET(
      new Request("http://localhost/api/standings?league=eng.1"),
    ),
  );
  const t = (r.body as any).standings;
  check("standings 200", r.status === 200, `status=${r.status}`);
  check(
    "standings has 20 rows",
    Array.isArray(t) && t.length === 20,
    `(${t ? t.length : 0})`,
  );
  if (t && t.length) {
    console.log(
      "  top:",
      t[0].position,
      t[0].team,
      t[0].points + "pts",
      "|",
      t[0].played + "P",
    );
    check(
      "standings row shape",
      !!t[0].team &&
        typeof t[0].points === "number" &&
        typeof t[0].played === "number",
    );
  }
  check(
    "standings cache 300s",
    /s-maxage=300/.test(r.headers.get("Cache-Control") || ""),
  );

  // football-data normalizers (fixtures — no key needed)
  const fdLive = fdMatch({
    id: 1,
    status: "IN_PLAY",
    minute: 67,
    utcDate: "2026-12-09T20:00:00Z",
    homeTeam: { shortName: "Arsenal", crest: "https://x/a.svg" },
    awayTeam: { shortName: "Chelsea", crest: "https://x/c.svg" },
    score: { fullTime: { home: 2, away: 1 } },
  });
  check(
    "fdMatch live",
    fdLive.status === "live" &&
      fdLive.minute === "67'" &&
      fdLive.homeScore === 2 &&
      fdLive.awayScore === 1,
  );
  const fdTable = fdRow({
    position: 1,
    team: { shortName: "Arsenal", crest: "https://x/a.svg" },
    playedGames: 14,
    won: 10,
    draw: 1,
    lost: 3,
    goalsFor: 30,
    goalsAgainst: 12,
    goalDifference: 18,
    points: 31,
    form: "W,W,D,W,W",
  });
  check(
    "fdRow shape",
    fdTable.team === "Arsenal" && fdTable.points === 31 && fdTable.gd === 18,
  );

  // fallback without a key must fail loudly, not silently return data
  let threw = false;
  try {
    await fetchScoresFromFootballData("eng.1", "20261209");
  } catch {
    threw = true;
  }
  check("football-data without key throws", threw);

  // live-update logic
  check(
    "hasLiveMatch true",
    hasLiveMatch({ matches: [{ status: "live" } as any] }) === true,
  );
  check(
    "hasLiveMatch false",
    hasLiveMatch({ matches: [{ status: "finished" } as any] }) === false,
  );
  check(
    "intervals 30s/60s",
    LIVE_INTERVAL_MS === 30000 && IDLE_INTERVAL_MS === 60000,
  );

  console.log(failures === 0 ? "ALL GREEN" : `${failures} FAILURES`);
  process.exit(failures === 0 ? 0 : 1);
})().catch((e) => {
  console.error("ERROR", e);
  process.exit(1);
});
