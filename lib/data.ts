// Data orchestration (Spark's part): ESPN first, Football-Data.org
// fallback. Throws when both sources fail — the route then answers 502.
//
// Reconciled by Zuck: the ?date= param accepts YYYY-MM-DD (what the UI
// sends) as well as YYYYMMDD (what ESPN wants); it is normalized here.
// All payloads carry the UI-facing shapes from lib/types.ts.

import type {
  DataSource,
  LeaguePayload,
  MatchDetail,
  ScoresPayload,
  StandingsPayload,
  TeamPayload,
} from "./types";
import { LEAGUES, resolveLeague, toLeague } from "./leagues";
import {
  fetchLeagueMatchesFromEspn,
  fetchMatchDetailFromEspn,
  fetchScoresFromEspn,
  fetchStandingsFromEspn,
  fetchTeamFromEspn,
} from "./espn";
import {
  fetchScoresFromFootballData,
  fetchStandingsFromFootballData,
} from "./football-data";

export function todayUTC(): string {
  const now = new Date();
  const pad = (v: number) => String(v).padStart(2, "0");
  return `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(
    now.getUTCDate(),
  )}`;
}

/** Accept YYYYMMDD or YYYY-MM-DD; return YYYYMMDD, or null if invalid. */
export function normalizeDate(value: string | null): string | null {
  if (typeof value !== "string") return null;
  const compact = value.replace(/-/g, "");
  if (!/^\d{8}$/.test(compact)) return null;
  const month = Number(compact.slice(4, 6));
  const day = Number(compact.slice(6, 8));
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return compact;
}

export function isValidDate(value: string | null): value is string {
  return normalizeDate(value) !== null;
}

export async function getScores(
  leagueParam: string | null,
  dateParam: string | null,
): Promise<ScoresPayload> {
  const league = resolveLeague(leagueParam);
  const date = normalizeDate(dateParam) ?? todayUTC();

  let source: DataSource = "espn";
  try {
    const matches = await fetchScoresFromEspn(league, date);
    return { league, date, source, matches };
  } catch (err) {
    console.error("[scores] ESPN failed:", (err as Error).message);
  }
  try {
    const matches = await fetchScoresFromFootballData(league, date);
    source = "football-data";
    return { league, date, source, matches };
  } catch (err) {
    console.error("[scores] fallback failed:", (err as Error).message);
    throw new Error("upstream unavailable");
  }
}

export async function getStandings(
  leagueParam: string | null,
): Promise<StandingsPayload> {
  const league = resolveLeague(leagueParam);

  let source: DataSource = "espn";
  try {
    const standings = await fetchStandingsFromEspn(league);
    return { league, source, standings };
  } catch (err) {
    console.error("[standings] ESPN failed:", (err as Error).message);
  }
  try {
    const standings = await fetchStandingsFromFootballData(league);
    source = "football-data";
    return { league, source, standings };
  } catch (err) {
    console.error("[standings] fallback failed:", (err as Error).message);
    throw new Error("upstream unavailable");
  }
}

/**
 * Match detail from ESPN's summary endpoint. Returns null when no covered
 * league knows the id — the route answers 404 and the UI shows
 * "Match not found" instead of inventing a detail page.
 */
export async function getMatchDetail(id: string): Promise<MatchDetail | null> {
  try {
    return await fetchMatchDetailFromEspn(id);
  } catch (err) {
    console.error("[match] ESPN failed:", (err as Error).message);
    throw new Error("upstream unavailable");
  }
}

/**
 * Team page: info + upcoming fixtures + results in one league, plus
 * the team's row in that league's table when it has one. ESPN only —
 * Football-Data.org team ids are a different namespace, so a fallback
 * would mix ids. Returns null when ESPN does not know the id (route
 * answers 404). `leagueParam` null/invalid = the team's default league.
 */
export async function getTeamDetail(
  id: string,
  leagueParam: string | null,
): Promise<TeamPayload | null> {
  const league =
    leagueParam && LEAGUES[leagueParam] ? leagueParam : null;
  let page;
  try {
    page = await fetchTeamFromEspn(id, league);
  } catch (err) {
    console.error("[team] ESPN failed:", (err as Error).message);
    throw new Error("upstream unavailable");
  }
  if (!page) return null;

  // Standing is best-effort: a cup pairing or a table outage must not
  // sink the whole team page.
  let standing = null;
  try {
    const table = await fetchStandingsFromEspn(page.league.id);
    standing = table.find((row) => row.team.id === String(id)) ?? null;
  } catch (err) {
    console.error("[team] standings failed:", (err as Error).message);
  }
  return { source: "espn", ...page, standing };
}

/**
 * League page in one call: info, table, recent results and upcoming
 * fixtures around today. Returns null for a league we do not cover
 * (route answers 404). Standings are best-effort ([] on failure);
 * matches failing entirely throws so the route answers 502.
 */
export async function getLeagueDetail(
  leagueId: string,
): Promise<LeaguePayload | null> {
  const info = LEAGUES[leagueId];
  if (!info) return null;
  const todayISO = new Date().toISOString().slice(0, 10);

  const [matches, standings] = await Promise.all([
    fetchLeagueMatchesFromEspn(leagueId, todayISO).catch((err) => {
      console.error("[league] ESPN matches failed:", (err as Error).message);
      throw new Error("upstream unavailable");
    }),
    getStandings(leagueId)
      .then((p) => p.standings)
      .catch(() => []),
  ]);
  return {
    source: "espn",
    league: toLeague(info),
    standings,
    upcoming: matches.upcoming,
    results: matches.results,
  };
}
