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
// Team page: /apis/site/v2/sports/soccer/<league>/teams/<id> plus
//   .../teams/<id>/schedule (results; ?fixture=true for upcoming).
// League page matches: scoreboard calendar -> last/next matchdays.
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
  TeamInfo,
} from "./types";
import { LEAGUES, toLeague } from "./leagues";
import type { League } from "./types";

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
  if (!c || c.score == null || c.score === "") return null;
  // Scoreboard: score is a string ("2"). Team schedule: score is an
  // object ({ value: 2, displayValue: "2" }) and null before kickoff.
  const raw =
    typeof c.score === "object" ? (c.score.value ?? c.score.displayValue) : c.score;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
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
    // Scheduled detail on the team schedule is a long sentence
    // ("Sun, December 13th at 9:00 AM EST"); the UI wants a short
    // label, so fall back to the UTC kickoff time for those.
    statusLabel:
      state === "scheduled" &&
      typeof type.detail === "string" &&
      type.detail.length > 12 &&
      kickoff.length >= 16
        ? kickoff.slice(11, 16)
        : type.detail || status.displayClock || kickoff,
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

/** "WWDLW" or "W,W,D" -> ["W","W","D","L","W"] (last 5). */
function parseForm(value: unknown): string[] | undefined {
  if (typeof value !== "string" || value.trim() === "") return undefined;
  // Extract the letters — splitting ON [^WDL] turns "WWDLW" into empty
  // strings, which is why the FORM column used to come out blank.
  const parts = value.toUpperCase().match(/[WDL]/g) ?? [];
  return parts.length > 0 ? parts.slice(-5) : undefined;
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

/**
 * Last-5 form per team, computed from real results. ESPN's standings
 * payload carries no form field at all (verified live: team keys and
 * stat names have nothing form-like), so the FORM column can only be
 * filled by looking at recent finished matches. Walk the scoreboard
 * calendar backwards a few matchdays at a time until every team has
 * 5 results (or the calendar runs out early in a season); a matchday
 * spans several calendar dates, hence the batching. Returns a map of
 * teamId -> ["W","D",...] oldest first, most recent last.
 */
async function fetchFormFromEspn(
  league: string,
  teamIds: string[],
): Promise<Map<string, string[]>> {
  const wanted = new Set(teamIds);
  const form = new Map<string, string[]>();
  if (wanted.size === 0) return form;

  const todayISO = new Date().toISOString().slice(0, 10);
  const base =
    `https://site.api.espn.com/apis/site/v2/sports/soccer/` +
    `${encodeURIComponent(league)}/scoreboard`;
  const first = await fetchJson(
    `${base}?dates=${todayISO.replaceAll("-", "")}`,
    { Accept: "application/json" },
  );
  const calendar: string[] = (
    Array.isArray(first.leagues?.[0]?.calendar)
      ? first.leagues[0].calendar
      : []
  )
    .map((d: unknown) => (typeof d === "string" ? d.slice(0, 10) : ""))
    .filter((d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && d <= todayISO)
    .sort()
    .reverse()
    .slice(0, 40); // ~8 matchdays worst case; batching stops earlier

  const seen = new Set<string>();
  const record = (m: Match) => {
    if (seen.has(m.id) || m.status !== "finished") return;
    if (m.homeScore === null || m.awayScore === null) return;
    seen.add(m.id);
    const sides: Array<[string, number, number]> = [
      [m.homeTeam.id, m.homeScore, m.awayScore],
      [m.awayTeam.id, m.awayScore, m.homeScore],
    ];
    for (const [teamId, scored, conceded] of sides) {
      if (!wanted.has(teamId)) continue;
      const list = form.get(teamId) ?? [];
      if (list.length < 5) {
        // Days are walked newest-first, so prepend to keep the list
        // oldest-first with the most recent result last.
        list.unshift(scored > conceded ? "W" : scored < conceded ? "L" : "D");
        form.set(teamId, list);
      }
    }
  };

  const complete = () =>
    [...wanted].every((id) => (form.get(id)?.length ?? 0) >= 5);

  for (let i = 0; i < calendar.length && !complete(); i += 4) {
    const days = calendar.slice(i, i + 4);
    const perDay = await Promise.all(
      days.map(async (day) => {
        if (day === todayISO) {
          const events = Array.isArray(first.events) ? first.events : [];
          return events.map((e: any) => espnMatch(e, league, league)) as Match[];
        }
        try {
          return await fetchScoresFromEspn(league, day.replaceAll("-", ""));
        } catch {
          return [] as Match[]; // one bad day does not sink the table
        }
      }),
    );
    // Newest kickoff first within the batch, so prepending yields
    // chronological order even when a matchday spans several dates.
    perDay
      .flat()
      .sort((a, b) => b.kickoff.localeCompare(a.kickoff))
      .forEach(record);
  }
  return form;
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
  const rows = entries.map(espnRow);
  // Fill FORM from recent results (ESPN standings has no form field).
  // Best-effort: a form outage must not sink the whole table.
  try {
    const form = await fetchFormFromEspn(
      league,
      rows.map((r: Standing) => r.team.id),
    );
    for (const row of rows) {
      const f = form.get(row.team.id);
      if (f && f.length > 0) row.form = f;
    }
  } catch (err) {
    console.error("[standings] form failed:", (err as Error).message);
  }
  return rows;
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

/**
 * Lineup from one summary roster block. Verified live 2026-12-15
 * (eng.1 event 740747, esp.1 event 748295): the roster block carries
 * `formation` ("3-4-2-1") and `uniform.color`; each entry carries
 * `starter`, `jersey`, `formationPlace` ("1".."11" for starters,
 * "0" for subs) and `position` AT ENTRY LEVEL — athlete.position is
 * null, which is why positions used to come out empty. Headshots
 * exist for only some players; jerseyImages exist for all in the
 * sampled matches. Everything absent stays absent — no invention.
 */
export function espnLineup(roster: any): {
  starters: LineupPlayer[];
  subs: LineupPlayer[];
  formation: string | null;
  kitColor?: string;
} {
  const entries = Array.isArray(roster?.roster) ? roster.roster : [];
  const players = entries
    .map((p: any) => {
      const athlete = p.athlete || {};
      const place = Number(p.formationPlace);
      const jerseyImage = Array.isArray(athlete.jerseyImages)
        ? athlete.jerseyImages.find((j: any) => j && j.href)?.href
        : undefined;
      const player: LineupPlayer = {
        name: athlete.displayName || athlete.fullName || "",
        position:
          p.position?.displayName ||
          p.position?.name ||
          athlete.position?.displayName ||
          "",
      };
      if (athlete.id != null) player.id = String(athlete.id);
      if (athlete.shortName) player.shortName = athlete.shortName;
      const abbr = p.position?.abbreviation || athlete.position?.abbreviation;
      if (abbr) player.positionAbbr = abbr;
      if (p.jersey != null && Number.isFinite(Number(p.jersey))) {
        player.number = Number(p.jersey);
      }
      if (Number.isFinite(place) && place > 0) player.formationPlace = place;
      if (athlete.headshot?.href) player.headshot = athlete.headshot.href;
      if (jerseyImage) player.jerseyImage = jerseyImage;
      return { player, starter: p.starter === true };
    })
    .filter(({ player }: { player: LineupPlayer }) => player.name !== "");
  const starters = players
    .filter(({ starter }: { starter: boolean }) => starter)
    .map(({ player }: { player: LineupPlayer }) => player)
    // Formation order 1..11 so the pitch view can lay out lines
    // directly; players without a place keep ESPN's order at the end.
    .sort(
      (a: LineupPlayer, b: LineupPlayer) =>
        (a.formationPlace ?? 99) - (b.formationPlace ?? 99),
    );
  const formation =
    typeof roster?.formation === "string" && roster.formation.trim() !== ""
      ? roster.formation.trim()
      : null;
  const rawColor = roster?.uniform?.color;
  const kitColor =
    typeof rawColor === "string" && /^[0-9a-f]{6}$/i.test(rawColor)
      ? `#${rawColor.toLowerCase()}`
      : undefined;
  return {
    starters,
    subs: players
      .filter(({ starter }: { starter: boolean }) => !starter)
      .map(({ player }: { player: LineupPlayer }) => player),
    formation: starters.length > 0 ? formation : null,
    kitColor,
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
    formationHome: lineupHome.formation,
    formationAway: lineupAway.formation,
    kitColorHome: lineupHome.kitColor,
    kitColorAway: lineupAway.kitColor,
    // Real match stats when ESPN reports them; null before kickoff
    // (pre-match boxscore holds season totals only).
    stats: espnMatchStats(data.boxscore),
    headToHead: espnHeadToHead(data),
    venue: data.gameInfo?.venue?.fullName || undefined,
  };
}

// ---- Team page ----------------------------------------------------------
// Team info: /apis/site/v2/sports/soccer/<league>/teams/<id>
//   Unknown ids answer HTTP 200 with {} — no team block means not found.
//   The league in the path scopes standingSummary/record; the team's
//   own competition is team.defaultLeague.slug (works via any league
//   path, so it doubles as discovery when the UI passes no ?league=).
// Fixtures/results: .../teams/<id>/schedule
//   Default = results so far this season in that league;
//   ?fixture=true = upcoming fixtures. Both are Match-shaped events
//   whose league block names the competition.

export interface EspnTeamPage {
  league: League;
  team: TeamInfo;
  upcoming: Match[];
  results: Match[];
}

function espnTeamInfo(team: any): TeamInfo {
  const base = espnTeam(team);
  const out: TeamInfo = { ...base };
  if (team?.nickname) out.nickname = team.nickname;
  if (team?.location) out.location = team.location;
  if (typeof team?.color === "string" && /^[0-9a-f]{6}$/i.test(team.color)) {
    out.color = `#${team.color.toLowerCase()}`;
  }
  if (team?.standingSummary) out.standingSummary = team.standingSummary;
  return out;
}

async function fetchTeamSchedule(
  league: string,
  id: string,
  fixture: boolean,
): Promise<Match[]> {
  const url =
    `https://site.api.espn.com/apis/site/v2/sports/soccer/` +
    `${encodeURIComponent(league)}/teams/${encodeURIComponent(id)}/schedule` +
    (fixture ? "?fixture=true" : "");
  const data = await fetchJson(url, { Accept: "application/json" });
  const events = Array.isArray(data.events) ? data.events : [];
  return events.map((e: any) =>
    espnMatch(
      e,
      e.league?.slug || league,
      e.league?.name || LEAGUES[league]?.name || league,
    ),
  );
}

/**
 * Team page data from ESPN. `league` null = discover the team's
 * default league first. Returns null when ESPN does not know the id.
 */
export async function fetchTeamFromEspn(
  id: string,
  league: string | null,
): Promise<EspnTeamPage | null> {
  const probeLeague = league ?? "eng.1";
  const url =
    `https://site.api.espn.com/apis/site/v2/sports/soccer/` +
    `${encodeURIComponent(probeLeague)}/teams/${encodeURIComponent(id)}`;
  const data = await fetchJson(url, { Accept: "application/json" });
  const team = data?.team;
  if (!team || String(team.id) !== String(id)) return null;

  const defaultSlug: string | undefined = team.defaultLeague?.slug;
  const resolved =
    league ?? (defaultSlug && LEAGUES[defaultSlug] ? defaultSlug : probeLeague);

  // When discovery landed on another league, re-read the team under it
  // so standingSummary/record describe that competition; if that read
  // fails, keep the probe payload rather than sinking the page.
  let teamBlock = team;
  if (resolved !== probeLeague) {
    try {
      const again = await fetchJson(
        `https://site.api.espn.com/apis/site/v2/sports/soccer/` +
          `${encodeURIComponent(resolved)}/teams/${encodeURIComponent(id)}`,
        { Accept: "application/json" },
      );
      if (again?.team) teamBlock = again.team;
    } catch {
      // keep probe payload
    }
  }

  const [upcomingRaw, resultsRaw] = await Promise.all([
    fetchTeamSchedule(resolved, id, true),
    fetchTeamSchedule(resolved, id, false),
  ]);
  const byKickoff = (a: Match, b: Match) => a.kickoff.localeCompare(b.kickoff);
  return {
    league: toLeague(LEAGUES[resolved]),
    team: espnTeamInfo(teamBlock),
    upcoming: upcomingRaw
      .filter((m) => m.status !== "finished")
      .sort(byKickoff),
    results: resultsRaw
      .filter((m) => m.status === "finished")
      .sort((a, b) => byKickoff(b, a)),
  };
}

// ---- League page matches ------------------------------------------------
// The scoreboard takes ONE date (a YYYYMMDD-YYYYMMDD range is HTTP
// 400), but its league block carries `calendar`: every match date of
// the season. So: one call for the calendar, then fetch the last few
// matchdays up to today and the next few after today — recent results
// and upcoming fixtures for the league page, sparse cups included.

const LEAGUE_MATCHDAYS_BACK = 5;
const LEAGUE_MATCHDAYS_FORWARD = 5;

export async function fetchLeagueMatchesFromEspn(
  league: string,
  todayISO: string, // YYYY-MM-DD
): Promise<{ upcoming: Match[]; results: Match[] }> {
  const compact = todayISO.replaceAll("-", "");
  const base =
    `https://site.api.espn.com/apis/site/v2/sports/soccer/` +
    `${encodeURIComponent(league)}/scoreboard`;
  const first = await fetchJson(`${base}?dates=${compact}`, {
    Accept: "application/json",
  });
  const calendar: string[] = (
    Array.isArray(first.leagues?.[0]?.calendar)
      ? first.leagues[0].calendar
      : []
  )
    .map((d: unknown) => (typeof d === "string" ? d.slice(0, 10) : ""))
    .filter((d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    .sort();
  const past = calendar.filter((d) => d <= todayISO).slice(-LEAGUE_MATCHDAYS_BACK);
  const future = calendar
    .filter((d) => d > todayISO)
    .slice(0, LEAGUE_MATCHDAYS_FORWARD);
  const days = [...new Set([...past, todayISO, ...future])];

  const perDay = await Promise.all(
    days.map(async (day) => {
      if (day === todayISO) {
        const events = Array.isArray(first.events) ? first.events : [];
        const block = Array.isArray(first.leagues) ? first.leagues[0] : null;
        return events.map((e: any) =>
          espnMatch(e, block?.slug || league, block?.name || LEAGUES[league]?.name || league),
        ) as Match[];
      }
      try {
        return await fetchScoresFromEspn(league, day.replaceAll("-", ""));
      } catch {
        return [] as Match[]; // one bad day does not sink the page
      }
    }),
  );
  const seen = new Set<string>();
  const all: Match[] = [];
  for (const m of perDay.flat()) {
    if (!seen.has(m.id)) {
      seen.add(m.id);
      all.push(m);
    }
  }
  const byKickoff = (a: Match, b: Match) => a.kickoff.localeCompare(b.kickoff);
  return {
    // Live/halftime sit at the front: they kicked off earliest.
    upcoming: all.filter((m) => m.status !== "finished").sort(byKickoff),
    results: all
      .filter((m) => m.status === "finished")
      .sort((a, b) => byKickoff(b, a)),
  };
}
