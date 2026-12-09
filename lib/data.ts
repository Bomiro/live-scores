// Data orchestration (Spark's part): ESPN first, Football-Data.org
// fallback. Throws when both sources fail — the route then answers 502.

import type { DataSource, ScoresPayload, StandingsPayload } from "./types";
import { resolveLeague } from "./leagues";
import { fetchScoresFromEspn, fetchStandingsFromEspn } from "./espn";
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

export function isValidDate(value: string | null): value is string {
  if (typeof value !== "string" || !/^\d{8}$/.test(value)) return false;
  const month = Number(value.slice(4, 6));
  const day = Number(value.slice(6, 8));
  return month >= 1 && month <= 12 && day >= 1 && day <= 31;
}

export async function getScores(
  leagueParam: string | null,
  dateParam: string | null,
): Promise<ScoresPayload> {
  const league = resolveLeague(leagueParam);
  const date = isValidDate(dateParam) ? dateParam : todayUTC();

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
