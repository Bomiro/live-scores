// Data orchestration (Spark's part): ESPN first, Football-Data.org
// fallback. Throws when both sources fail — the route then answers 502.
//
// Reconciled by Zuck: the ?date= param accepts YYYY-MM-DD (what the UI
// sends) as well as YYYYMMDD (what ESPN wants); it is normalized here.
// All payloads carry the UI-facing shapes from lib/types.ts.

import type {
  DataSource,
  MatchDetail,
  ScoresPayload,
  StandingsPayload,
} from "./types";
import { resolveLeague } from "./leagues";
import {
  fetchMatchDetailFromEspn,
  fetchScoresFromEspn,
  fetchStandingsFromEspn,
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
