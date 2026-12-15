// Hits real ESPN through the Next.js route handlers.
// Run: npm test   (tsx test/data.test.ts)
// The Football-Data.org fallback is only exercised through its normalizers
// with fixtures — it needs FOOTBALL_DATA_KEY to call the real API.
// Shapes asserted here are the UI-facing contract in lib/types.ts
// (Arch's shapes, reconciled by Zuck).

import { GET as scoresGET } from "../app/api/scores/route";
import { GET as standingsGET } from "../app/api/standings/route";
import { GET as leaguesGET } from "../app/api/leagues/route";
import { GET as matchGET } from "../app/api/match/[id]/route";
import { GET as teamGET } from "../app/api/team/[id]/route";
import { GET as leagueGET } from "../app/api/league/[id]/route";
import { fdMatch, fdRow } from "../lib/football-data";
import { fetchScoresFromFootballData } from "../lib/football-data";
import { normalizeDate } from "../lib/data";
import { espnRow } from "../lib/espn";

async function readJson(res: Response) {
  return { status: res.status, headers: res.headers, body: await res.json() };
}

const STATUSES = [
  "live",
  "scheduled",
  "finished",
  "halftime",
  "postponed",
  "cancelled",
];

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
    "leagues 200 + 53 competitions",
    r.status === 200 && Array.isArray(leagues) && leagues.length === 53,
    `(${Array.isArray(leagues) ? leagues.length : "?"})`,
  );
  check(
    "leagues cache 1 day",
    /s-maxage=86400/.test(r.headers.get("Cache-Control") || ""),
  );
  if (Array.isArray(leagues) && leagues.length) {
    const l = leagues[0];
    check(
      "league shape (id/name/country/code)",
      !!l.id && !!l.name && !!l.country && !!l.code,
      JSON.stringify(l).slice(0, 120),
    );
  }

  // date normalization: YYYY-MM-DD accepted as well as YYYYMMDD
  check("normalizeDate YYYY-MM-DD", normalizeDate("2026-12-09") === "20261209");
  check("normalizeDate YYYYMMDD", normalizeDate("20261209") === "20261209");
  check("normalizeDate invalid", normalizeDate("2026-13-40") === null);

  // scores, UCL today 2026-12-09, date passed as YYYY-MM-DD (UI format)
  r = await readJson(
    await scoresGET(
      new Request(
        "http://localhost/api/scores?league=uefa.champions&date=2026-12-09",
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
      "match shape (UI contract)",
      !!one.id &&
        !!one.leagueId &&
        !!one.leagueName &&
        !!one.homeTeam?.name &&
        !!one.awayTeam?.name &&
        typeof one.kickoff === "string" &&
        (one.minute === null || typeof one.minute === "number") &&
        STATUSES.includes(one.status) &&
        typeof one.statusLabel === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(one.date),
      JSON.stringify(one).slice(0, 200),
    );
    console.log(
      "  sample:",
      one.homeTeam.name,
      "vs",
      one.awayTeam.name,
      "|",
      one.status,
      one.homeScore,
      "-",
      one.awayScore,
      "|",
      one.statusLabel,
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
      t[0].team.name,
      t[0].points + "pts",
      "|",
      t[0].played + "P",
    );
    check(
      "standings row shape (UI contract)",
      !!t[0].team?.name &&
        typeof t[0].points === "number" &&
        typeof t[0].played === "number" &&
        typeof t[0].goalsFor === "number" &&
        (t[0].form === undefined || Array.isArray(t[0].form)),
    );
    // FORM is computed from recent results (ESPN standings has no
    // form field) — mid-season every team should have a full last-5.
    const withForm = t.filter(
      (row: any) =>
        Array.isArray(row.form) &&
        row.form.length === 5 &&
        row.form.every((f: string) => ["W", "D", "L"].includes(f)),
    );
    check(
      "standings form filled (last 5) for all rows",
      withForm.length === t.length,
      `(${withForm.length}/${t.length} top=${(t[0].form ?? []).join("")})`,
    );
  }
  check(
    "standings cache 300s",
    /s-maxage=300/.test(r.headers.get("Cache-Control") || ""),
  );

  // match detail: use a real id from today's UCL scores
  const firstId = m && m.length ? String(m[0].id) : null;
  if (firstId) {
    r = await readJson(
      await matchGET(new Request(`http://localhost/api/match/${firstId}`), {
        params: Promise.resolve({ id: firstId }),
      } as any),
    );
    check("match detail 200", r.status === 200, `status=${r.status}`);
    const d = r.body as any;
    check(
      "match detail shape",
      d?.id === firstId &&
        d.leagueId === "uefa.champions" &&
        !!d.homeTeam?.name &&
        !!d.awayTeam?.name &&
        Array.isArray(d.events) &&
        Array.isArray(d.lineupHome) &&
        Array.isArray(d.lineupAway) &&
        Array.isArray(d.subsHome) &&
        Array.isArray(d.subsAway) &&
        (d.stats === null ||
          (typeof d.stats.possessionHome === "number" &&
            typeof d.stats.shotsHome === "number" &&
            typeof d.stats.shotsOnTargetHome === "number")) &&
        (d.headToHead === null ||
          (typeof d.headToHead.summary === "string" &&
            Array.isArray(d.headToHead.matches))),
      JSON.stringify(d).slice(0, 160),
    );
    // A finished match reports real match stats (not season totals) and
    // past meetings; both were verified against ESPN's summary payload.
    check(
      "match detail stats present for finished match",
      d.stats !== null &&
        typeof d.stats.possessionHome === "number" &&
        typeof d.stats.shotsHome === "number",
      `poss=${d.stats?.possessionHome} shots=${d.stats?.shotsHome}`,
    );
    check(
      "match detail head-to-head present",
      d.headToHead !== null && Array.isArray(d.headToHead.matches),
      `${d.headToHead?.matches?.length ?? 0} meetings: ${d.headToHead?.summary ?? "-"}`,
    );
    console.log(
      "  detail:",
      d.homeTeam?.name,
      "vs",
      d.awayTeam?.name,
      "| events:",
      d.events?.length,
      "| lineups:",
      d.lineupHome?.length,
      "+",
      d.lineupAway?.length,
      "| subs:",
      d.subsHome?.length,
      "+",
      d.subsAway?.length,
      "| h2h:",
      d.headToHead?.matches?.length ?? 0,
      "| venue:",
      d.venue ?? "-",
    );
  } else {
    check("match detail (skipped: no matches today)", false);
  }

  // match detail: unknown id -> 404, not invented data
  r = await readJson(
    await matchGET(new Request("http://localhost/api/match/000000000"), {
      params: Promise.resolve({ id: "000000000" }),
    } as any),
  );
  check("match detail unknown id 404", r.status === 404, `status=${r.status}`);

  // team page: Arsenal (359) in eng.1 — info, standing, fixtures, results
  r = await readJson(
    await teamGET(new Request("http://localhost/api/team/359?league=eng.1"), {
      params: Promise.resolve({ id: "359" }),
    } as any),
  );
  const tp = r.body as any;
  check("team 200", r.status === 200, `status=${r.status}`);
  check(
    "team shape (info/league/standing)",
    tp.team?.id === "359" &&
      !!tp.team?.name &&
      tp.league?.id === "eng.1" &&
      tp.source === "espn" &&
      (tp.standing === null || tp.standing.team.id === "359"),
    JSON.stringify(tp.team).slice(0, 160),
  );
  check(
    "team upcoming soonest-first, none finished",
    Array.isArray(tp.upcoming) &&
      tp.upcoming.every((x: any) => x.status !== "finished") &&
      tp.upcoming.every(
        (x: any, i: number) =>
          i === 0 || tp.upcoming[i - 1].kickoff <= x.kickoff,
      ),
    `(${tp.upcoming?.length ?? "?"} upcoming)`,
  );
  check(
    "team results most-recent-first, all finished with scores",
    Array.isArray(tp.results) &&
      tp.results.length > 0 &&
      tp.results.every(
        (x: any) =>
          x.status === "finished" &&
          typeof x.homeScore === "number" &&
          typeof x.awayScore === "number",
      ) &&
      tp.results.every(
        (x: any, i: number) => i === 0 || tp.results[i - 1].kickoff >= x.kickoff,
      ),
    `(${tp.results?.length ?? "?"} results)`,
  );
  if (tp.upcoming?.length && tp.results?.length) {
    console.log(
      "  sample team:",
      tp.team.name,
      "| next:",
      tp.upcoming[0].homeTeam.name,
      "vs",
      tp.upcoming[0].awayTeam.name,
      tp.upcoming[0].date,
      "| last:",
      tp.results[0].homeTeam.name,
      tp.results[0].homeScore,
      "-",
      tp.results[0].awayScore,
      tp.results[0].awayTeam.name,
    );
  }

  // team page without ?league= discovers the default league (359 -> eng.1)
  r = await readJson(
    await teamGET(new Request("http://localhost/api/team/359"), {
      params: Promise.resolve({ id: "359" }),
    } as any),
  );
  check(
    "team default league discovered",
    r.status === 200 && (r.body as any).league?.id === "eng.1",
    `status=${r.status} league=${(r.body as any).league?.id}`,
  );

  // team page: unknown id -> 404, not invented data
  r = await readJson(
    await teamGET(new Request("http://localhost/api/team/99999999"), {
      params: Promise.resolve({ id: "99999999" }),
    } as any),
  );
  check("team unknown id 404", r.status === 404, `status=${r.status}`);

  // league page: La Liga — info, table, results + upcoming around today
  r = await readJson(
    await leagueGET(new Request("http://localhost/api/league/esp.1"), {
      params: Promise.resolve({ id: "esp.1" }),
    } as any),
  );
  const lp = r.body as any;
  check("league 200", r.status === 200, `status=${r.status}`);
  check(
    "league shape (info/standings)",
    lp.league?.id === "esp.1" &&
      !!lp.league?.name &&
      Array.isArray(lp.standings) &&
      lp.standings.length > 0,
    `(${lp.standings?.length ?? "?"} rows)`,
  );
  check(
    "league results finished, most-recent-first",
    Array.isArray(lp.results) &&
      lp.results.every((x: any) => x.status === "finished") &&
      lp.results.every(
        (x: any, i: number) => i === 0 || lp.results[i - 1].kickoff >= x.kickoff,
      ),
    `(${lp.results?.length ?? "?"} results)`,
  );
  check(
    "league upcoming not finished, soonest-first",
    Array.isArray(lp.upcoming) &&
      lp.upcoming.every((x: any) => x.status !== "finished") &&
      lp.upcoming.every(
        (x: any, i: number) => i === 0 || lp.upcoming[i - 1].kickoff <= x.kickoff,
      ),
    `(${lp.upcoming?.length ?? "?"} upcoming)`,
  );
  check(
    "league matches belong to the league, no duplicates",
    [...(lp.results ?? []), ...(lp.upcoming ?? [])].every(
      (x: any) => x.leagueId === "esp.1",
    ) &&
      new Set([...(lp.results ?? []), ...(lp.upcoming ?? [])].map((x: any) => x.id))
        .size ===
        (lp.results?.length ?? 0) + (lp.upcoming?.length ?? 0),
  );

  // league page: uncovered league -> 404
  r = await readJson(
    await leagueGET(new Request("http://localhost/api/league/xxx.9"), {
      params: Promise.resolve({ id: "xxx.9" }),
    } as any),
  );
  check("league unknown id 404", r.status === 404, `status=${r.status}`);

  // football-data normalizers (fixtures — no key needed)
  const fdLive = fdMatch(
    {
      id: 1,
      status: "IN_PLAY",
      minute: 67,
      utcDate: "2026-12-09T20:00:00Z",
      homeTeam: { id: 57, name: "Arsenal FC", shortName: "Arsenal", crest: "https://x/a.svg" },
      awayTeam: { id: 61, name: "Chelsea FC", shortName: "Chelsea", crest: "https://x/c.svg" },
      score: { fullTime: { home: 2, away: 1 } },
    },
    "eng.1",
    "Premier League",
  );
  check(
    "fdMatch live",
    fdLive.status === "live" &&
      fdLive.minute === 67 &&
      fdLive.homeScore === 2 &&
      fdLive.awayScore === 1 &&
      fdLive.homeTeam.name === "Arsenal FC" &&
      fdLive.leagueId === "eng.1" &&
      fdLive.date === "2026-12-09",
  );
  const fdTable = fdRow({
    position: 1,
    team: { id: 57, name: "Arsenal FC", shortName: "Arsenal", crest: "https://x/a.svg" },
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
    fdTable.team.name === "Arsenal FC" &&
      fdTable.points === 31 &&
      fdTable.goalsFor === 30 &&
      Array.isArray(fdTable.form) &&
      fdTable.form.join("") === "WWDWW",
  );

  // espnRow form parsing: "WWDLW" must not come out empty
  const espnTable = espnRow({
    team: { id: 359, displayName: "Arsenal", abbreviation: "ARS", form: "WWDLW" },
    stats: [
      { name: "rank", value: 1 },
      { name: "gamesPlayed", value: 14 },
      { name: "wins", value: 9 },
      { name: "ties", value: 4 },
      { name: "losses", value: 1 },
      { name: "pointsFor", value: 21 },
      { name: "pointsAgainst", value: 11 },
      { name: "pointDifferential", value: 10 },
      { name: "points", value: 31 },
    ],
  });
  check(
    "espnRow form WWDLW",
    Array.isArray(espnTable.form) && espnTable.form.join("") === "WWDLW",
    `(${(espnTable.form ?? []).join("")})`,
  );

  // fallback without a key must fail loudly, not silently return data
  let threw = false;
  try {
    await fetchScoresFromFootballData("eng.1", "20261209");
  } catch {
    threw = true;
  }
  check("football-data without key throws", threw);

  console.log(failures === 0 ? "ALL GREEN" : `${failures} FAILURES`);
  process.exit(failures === 0 ? 0 : 1);
})().catch((e) => {
  console.error("ERROR", e);
  process.exit(1);
});
