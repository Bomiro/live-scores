// ESPN — primary data source (free public API, no key, no signup).
// Scores: /apis/site/v2/sports/soccer/<league>/scoreboard?dates=YYYYMMDD
// Standings: /apis/v2/sports/soccer/<league>/standings
//   NOTE: the standings endpoint lives under /apis/v2/ —
//   /apis/site/v2/.../standings returns 404, do not use it.
// Match detail: /apis/site/v2/sports/soccer/<league>/summary?event=<id>
//   (events/lineups/head-to-head from the summary + the match day's
//   scoreboard). The summary boxscore carries REAL match stats
//   (possessionPct, totalShots, ...) once a match has started; before
//   kickoff it only has season totals (totalGoals, goalAssists, ...),
//   so stats are null until the match-stat keys appear — we never
//   present season totals as match stats. Head-to-head comes from the
//   summary's `seasonseries` entry of type "head-to-head".
//
// All mappers emit the UI-facing contract in lib/types.ts (Arch's shapes,
// reconciled by Zuck): Team objects, minute as a number, halftime /
// postponed / cancelled statuses, date as YYYY-MM-DD.

import type {
  HeadToHead,
  HeadToHeadMatch,
  LineupPlayer,
  Match,
  MatchDetail,
  MatchEvent,
  MatchStats,
  MatchStatus,
  Standing,
  Team,
} from "./types";
import { LEAGUES } from "./leagues";

async function fetchJson(url: string, headers: Record<string, string>) {
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

function espnStatus(type: { state?: string; name?: string; detail?: string }): MatchStatus {
  const name = (type.name || "").toUpperCase();
  if (name.includes("HALFTIME") || type.detail === "HT") return "halftime";
  if (name.includes("POSTPON")) return "postponed";
  if (name.includes("CANCEL")) return "cancelled";
  if (type.state === "in") return "live";
  if (type.state === "post") return "finished";
  return "scheduled"; // "pre" and anything unknown
}

/** "67'" -> 67, anything else -> null. */
function parseMinute(value: unknown): number | null {
  if (typeof value !== "string") return null;
  const m = value.match(/(\d+)/);
  return m ? Number(m[1]) : null;
}

function espnTeam(team: any): Team {
  const logos = Array.isArray(team?.logos) ? team.logos : [];
  const logo =
    ((logos.find((l: any) => l && l.href) || {}).href as string) ||
    team?.logo ||
    undefined;
  const out: Team = {
    id: String(team?.id ?? ""),
    name: team?.displayName || team?.name || "",
    shortName:
      team?.abbreviation || team?.shortDisplayName || team?.displayName || "",
  };
  if (logo) out.crest = logo;
  return out;
}

function scoreOf(c: any): number | null {
  return c && c.score != null && c.score !== "" ? Number(c.score) : null;
}

/**
 * Map one ESPN scoreboard/summary competition to the UI Match shape.
 * `leagueId`/`leagueName` come from the scoreboard response's league
 * block (or the requested league as fallback).
 */
export function espnMatch(
  event: any,
  leagueId: string,
  leagueName: string,
): Match {
  const comp = (event.competitions && event.competitions[0]) || {};
  const status = comp.status || {};
  const type = status.type || {};
  const state = espnStatus(type);
  const list = Array.isArray(comp.competitors) ? comp.competitors : [];
  const home = list.find((c: any) => c.homeAway === "home") || {};
  const away = list.find((c: any) => c.homeAway === "away") || {};
  // Score is a string in ESPN's payload ("2"); null while scheduled.
  // Minute only makes sense while a match is in progress.
  // displayClock is e.g. "67'"; type.detail is e.g. "FT" / "HT" / "15:00".
  const kickoff = comp.date || event.date || "";
  const minute =
    state === "live" || state === "halftime"
      ? parseMinute(status.displayClock)
      : null;
  return {
    id: String(event.id),
    leagueId,
    leagueName,
    homeTeam: espnTeam(home.team),
    awayTeam: espnTeam(away.team),
    homeScore: state === "scheduled" ? null : scoreOf(home),
    awayScore: state === "scheduled" ? null : scoreOf(away),
    kickoff,
    minute,
    status: state,
    statusLabel: type.detail || status.displayClock || kickoff,
    date: kickoff ? kickoff.slice(0, 10) : "",
  };
}

export async function fetchScoresFromEspn(
  league: string,
  date: string,
): Promise<Match[]> {
  const url =
    `https://site.api.espn.com/apis/site/v2/sports/soccer/` +
    `${encodeURIComponent(league)}/scoreboard?dates=${date}`;
  const data = await fetchJson(url, { Accept: "application/json" });
  const events = Array.isArray(data.events) ? data.events : [];
  // The scoreboard carries its own league block; fall back to our registry.
  const leagueBlock = Array.isArray(data.leagues) ? data.leagues[0] : null;
  const leagueId = leagueBlock?.slug || league;
  const leagueName = leagueBlock?.name || LEAGUES[league]?.name || league;
  return events.map((e: any) => espnMatch(e, leagueId, leagueName));
}

function statMap(entry: any): Record<string, any> {
  const map: Record<string, any> = {};
  // Standings entries use `stats`; summary boxscore teams use `statistics`.
  const stats = Array.isArray(entry.stats)
    ? entry.stats
    : Array.isArray(entry.statistics)
      ? entry.statistics
      : [];
  for (const stat of stats) {
    if (stat && stat.name != null) map[stat.name] = stat;
  }
  return map;
}

// Numeric value of a stat; falls back to parsing displayValue ("+10").
function statValue(
  map: Record<string, any>,
  name: string,
  fallbackName?: string,
): number {
  const stat = map[name] || (fallbackName ? map[fallbackName] : null);
  if (!stat) return 0;
  if (typeof stat.value === "number" && Number.isFinite(stat.value)) {
    return stat.value;
  }
  const parsed = Number.parseInt(String(stat.displayValue || ""), 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

/** "WWDLW" or "W,W,D" -> ["W","W","D","L","W"]. */
function parseForm(value: unknown): string[] | undefined {
  if (typeof value !== "string" || value.trim() === "") return undefined;
  const parts = value
    .split(/[^WDL]/i)
    .filter(Boolean)
    .map((s) => s.toUpperCase());
  return parts.length > 0 ? parts : undefined;
}

export function espnRow(entry: any): Standing {
  const team = entry.team || {};
  const stats = statMap(entry);
  const logos = Array.isArray(team.logos) ? team.logos : [];
  const logo =
    ((logos.find((l: any) => l && l.href) || {}).href as string) ||
    team.logo ||
    undefined;
  // ESPN soccer standings use pointsFor/pointsAgainst for goals.
  // Accept goalsFor/goalsAgainst too, in case the naming ever changes.
  const gf = statValue(stats, "pointsFor", "goalsFor");
  const ga = statValue(stats, "pointsAgainst", "goalsAgainst");
  const espnTeamObj = espnTeam(team);
  return {
    position: statValue(stats, "rank"),
    team: espnTeamObj,
    played: statValue(stats, "gamesPlayed"),
    won: statValue(stats, "wins"),
    drawn: statValue(stats, "ties"),
    lost: statValue(stats, "losses"),
    goalsFor: gf,
    goalsAgainst: ga,
    goalDifference: statValue(stats, "pointDifferential"),
    points: statValue(stats, "points"),
    form: parseForm(team.form || entry.form),
  };
}

export async function fetchStandingsFromEspn(
  league: string,
): Promise<Standing[]> {
  const url =
    `https://site.api.espn.com/apis/v2/sports/soccer/` +
    `${encodeURIComponent(league)}/standings`;
  const data = await fetchJson(url, { Accept: "application/json" });
  const children = Array.isArray(data.children) ? data.children : [];
  const firstGroup =
    children.length > 0 && children[0].standings
      ? children[0].standings
      : null;
  const entries =
    firstGroup && Array.isArray(firstGroup.entries)
      ? firstGroup.entries
      : [];
  return entries.map(espnRow);
}

// ---- Match detail -------------------------------------------------------

function espnEventType(detail: any): MatchEvent["type"] {
  if (detail.penaltyKick) return "penalty";
  if (detail.redCard) return "card-red";
  if (detail.yellowCard) return "card-yellow";
  if (detail.scoringPlay) return "goal";
  const text = String(detail.type?.text || "").toLowerCase();
  if (text.includes("substitut")) return "substitution";
  if (text.includes("goal") || text.includes("penalty")) return "goal";
  if (text.includes("yellow")) return "card-yellow";
  if (text.includes("red")) return "card-red";
  return "other";
}

function espnEvents(comp: any): MatchEvent[] {
  const details = Array.isArray(comp.details) ? comp.details : [];
  return details.map((d: any, i: number) => {
    const athlete = Array.isArray(d.athletesInvolved)
      ? d.athletesInvolved[0]
      : null;
    return {
      id: `${d.type?.id ?? "ev"}-${i}`,
      minute: parseMinute(d.clock?.displayValue) ?? 0,
      type: espnEventType(d),
      teamId: String(d.team?.id ?? ""),
      player: athlete?.displayName || athlete?.fullName || "",
      detail: d.type?.text || undefined,
    };
  });
}

function espnLineup(roster: any): {
  starters: LineupPlayer[];
  subs: LineupPlayer[];
} {
  const entries = Array.isArray(roster?.roster) ? roster.roster : [];
  const players = entries
    .map((p: any) => ({
      player: {
        name: p.athlete?.displayName || p.athlete?.fullName || "",
        position:
          p.athlete?.position?.displayName ||
          p.athlete?.position?.abbreviation ||
          "",
        number: p.jersey != null ? Number(p.jersey) : undefined,
      } as LineupPlayer,
      starter: p.starter === true,
    }))
    .filter(({ player }: { player: LineupPlayer }) => player.name !== "");
  return {
    starters: players
      .filter(({ starter }: { starter: boolean }) => starter)
      .map(({ player }: { player: LineupPlayer }) => player),
    subs: players
      .filter(({ starter }: { starter: boolean }) => !starter)
      .map(({ player }: { player: LineupPlayer }) => player),
  };
}

// Float value of a stat (possessionPct is 38.9, not an int); null when absent.
function statFloat(
  map: Record<string, any>,
  name: string,
): number | null {
  const stat = map[name];
  if (!stat) return null;
  if (typeof stat.value === "number" && Number.isFinite(stat.value)) {
    return stat.value;
  }
  const parsed = Number.parseFloat(String(stat.displayValue || ""));
  return Number.isFinite(parsed) ? parsed : null;
}

// Integer match stat; null when ESPN does not report it.
function statInt(map: Record<string, any>, name: string): number | null {
  const stat = map[name];
  if (!stat) return null;
  if (typeof stat.value === "number" && Number.isFinite(stat.value)) {
    return Math.trunc(stat.value);
  }
  const parsed = Number.parseInt(String(stat.displayValue || ""), 10);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Real match stats from the summary boxscore — but only when the
 * match-stat keys are there. Before kickoff the boxscore holds season
 * totals only (totalGoals, goalAssists, ...), so this returns null and
 * the UI says stats are not available yet instead of showing them.
 */
function espnMatchStats(boxscore: any): MatchStats | null {
  const teams = Array.isArray(boxscore?.teams) ? boxscore.teams : [];
  const homeEntry = teams.find((t: any) => t.homeAway === "home") || {};
  const awayEntry = teams.find((t: any) => t.homeAway === "away") || {};
  const homeMap = statMap(homeEntry);
  const awayMap = statMap(awayEntry);
  // Match-stat keys exist only once a match has started.
  const hasMatchStats =
    homeMap.possessionPct != null ||
    homeMap.totalShots != null ||
    awayMap.possessionPct != null ||
    awayMap.totalShots != null;
  if (!hasMatchStats) return null;
  return {
    possessionHome: statFloat(homeMap, "possessionPct"),
    possessionAway: statFloat(awayMap, "possessionPct"),
    shotsHome: statInt(homeMap, "totalShots"),
    shotsAway: statInt(awayMap, "totalShots"),
    shotsOnTargetHome: statInt(homeMap, "shotsOnTarget"),
    shotsOnTargetAway: statInt(awayMap, "shotsOnTarget"),
    cornersHome: statInt(homeMap, "wonCorners"),
    cornersAway: statInt(awayMap, "wonCorners"),
    foulsHome: statInt(homeMap, "foulsCommitted"),
    foulsAway: statInt(awayMap, "foulsCommitted"),
    offsidesHome: statInt(homeMap, "offsides"),
    offsidesAway: statInt(awayMap, "offsides"),
    savesHome: statInt(homeMap, "saves"),
    savesAway: statInt(awayMap, "saves"),
  };
}

/**
 * Past meetings between the two teams, from the summary's `seasonseries`
 * entry of type "head-to-head" (last 5 meetings, most recent first).
 * Returns null when ESPN reports no series for the pairing.
 */
function espnHeadToHead(data: any): HeadToHead | null {
  const series = Array.isArray(data?.seasonseries) ? data.seasonseries : [];
  const h2h =
    series.find((s: any) => s?.type === "head-to-head") || series[0];
  if (!h2h || !Array.isArray(h2h.events) || h2h.events.length === 0) {
    return null;
  }
  const matches: HeadToHeadMatch[] = h2h.events
    .map((ev: any) => {
      const list = Array.isArray(ev.competitors) ? ev.competitors : [];
      const home = list.find((c: any) => c.homeAway === "home") || {};
      const away = list.find((c: any) => c.homeAway === "away") || {};
      return {
        id: String(ev.id ?? ""),
        date: typeof ev.date === "string" ? ev.date.slice(0, 10) : "",
        homeTeam: espnTeam(home.team),
        awayTeam: espnTeam(away.team),
        homeScore: scoreOf(home),
        awayScore: scoreOf(away),
      };
    })
    .filter((m: HeadToHeadMatch) => m.id !== "" && m.date !== "");
  if (matches.length === 0) return null;
  const out: HeadToHead = {
    summary:
      typeof h2h.summary === "string" ? h2h.summary : "",
    matches,
  };
  if (typeof h2h.seriesScore === "string" && h2h.seriesScore !== "") {
    out.seriesScore = h2h.seriesScore;
  }
  return out;
}

/**
 * Fetch one match's detail from ESPN's summary endpoint. The summary
 * endpoint resolves the event globally (the league in the path is
 * ignored), so one request is enough — the true league comes from
 * `header.league.slug`. Returns null when ESPN does not know the id
 * (e.g. a Football-Data.org id from the fallback source).
 * Events come from the same league/day's scoreboard; lineups (XI +
 * substitutes), match stats and head-to-head come from the summary.
 * Stats are null before kickoff (the pre-match boxscore holds season
 * totals only) and whenever ESPN does not report them.
 */
export async function fetchMatchDetailFromEspn(
  id: string,
): Promise<MatchDetail | null> {
  let data: any;
  try {
    const url =
      `https://site.api.espn.com/apis/site/v2/sports/soccer/` +
      `eng.1/summary?event=${encodeURIComponent(id)}`;
    data = await fetchJson(url, { Accept: "application/json" });
  } catch {
    return null;
  }
  const comp = data?.header?.competitions?.[0];
  if (!comp || String(comp.id) !== String(id)) return null;

  // True league from the response, not the request path.
  const league: string = data?.header?.league?.slug || "eng.1";
  const leagueName: string =
    data?.header?.league?.name || LEAGUES[league]?.name || league;
  const event = { id, competitions: [comp], date: comp.date };
  const base = espnMatch(event, league, leagueName);

  // Events live on the scoreboard for the match day, not in the summary.
  let events: MatchEvent[] = [];
  const dateParam = base.kickoff ? base.kickoff.slice(0, 10).replaceAll("-", "") : "";
  if (dateParam) {
    try {
      const url =
        `https://site.api.espn.com/apis/site/v2/sports/soccer/` +
        `${encodeURIComponent(league)}/scoreboard?dates=${dateParam}`;
      const sb = await fetchJson(url, { Accept: "application/json" });
      const ev = (Array.isArray(sb.events) ? sb.events : []).find(
        (e: any) => String(e.id) === String(id),
      );
      if (ev?.competitions?.[0]) events = espnEvents(ev.competitions[0]);
    } catch {
      // Events stay empty — the UI says "no events recorded yet".
    }
  }

  const rosters = Array.isArray(data.rosters) ? data.rosters : [];
  const homeRoster = rosters.find((r: any) => r.homeAway === "home");
  const awayRoster = rosters.find((r: any) => r.homeAway === "away");
  const lineupHome = espnLineup(homeRoster);
  const lineupAway = espnLineup(awayRoster);

  return {
    ...base,
    events,
    lineupHome: lineupHome.starters,
    lineupAway: lineupAway.starters,
    subsHome: lineupHome.subs,
    subsAway: lineupAway.subs,
    // Real match stats when ESPN reports them; null before kickoff
    // (pre-match boxscore holds season totals only).
    stats: espnMatchStats(data.boxscore),
    headToHead: espnHeadToHead(data),
    venue: data.gameInfo?.venue?.fullName || undefined,
  };
}
