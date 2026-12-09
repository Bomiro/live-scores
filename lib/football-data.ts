// Football-Data.org — fallback source (free tier, needs FOOTBALL_DATA_KEY).
// Only used when ESPN fails. If the key is missing the fetch throws and
// the route answers 502 — we never invent scores or tables.

import type { Match, StandingRow } from "./types";
import { LEAGUES } from "./leagues";

async function fetchJson(url: string, headers: Record<string, string>) {
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

function fdStatus(match: any): Match["status"] {
  if (match.status === "IN_PLAY" || match.status === "PAUSED") return "live";
  if (match.status === "FINISHED") return "finished";
  return "scheduled";
}

export function fdMatch(match: any): Match {
  const full = match.score && match.score.fullTime;
  const state = fdStatus(match);
  return {
    id: String(match.id),
    home: (match.homeTeam && match.homeTeam.shortName) || "",
    away: (match.awayTeam && match.awayTeam.shortName) || "",
    homeScore: state === "scheduled" ? null : full ? full.home : null,
    awayScore: state === "scheduled" ? null : full ? full.away : null,
    status: state,
    minute: match.minute != null ? `${match.minute}'` : null,
    detail: match.status || null,
    startTime: match.utcDate || null,
    homeLogo: (match.homeTeam && match.homeTeam.crest) || null,
    awayLogo: (match.awayTeam && match.awayTeam.crest) || null,
  };
}

export async function fetchScoresFromFootballData(
  league: string,
  date: string,
): Promise<Match[]> {
  const key = process.env.FOOTBALL_DATA_KEY;
  const code = LEAGUES[league]?.fd;
  if (!key || !code) throw new Error("football-data not configured");
  const day = `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6, 8)}`;
  const url =
    `https://api.football-data.org/v4/competitions/${code}/matches` +
    `?dateFrom=${day}&dateTo=${day}`;
  const data = await fetchJson(url, { "X-Auth-Token": key });
  const matches = Array.isArray(data.matches) ? data.matches : [];
  return matches.map(fdMatch);
}

export function fdRow(row: any): StandingRow {
  const team = row.team || {};
  return {
    position: row.position || 0,
    team: team.shortName || team.name || "",
    logo: team.crest || null,
    played: row.playedGames || 0,
    won: row.won || 0,
    drawn: row.draw || 0,
    lost: row.lost || 0,
    gf: row.goalsFor || 0,
    ga: row.goalsAgainst || 0,
    gd: row.goalDifference || 0,
    points: row.points || 0,
    form: row.form || "",
  };
}

export async function fetchStandingsFromFootballData(
  league: string,
): Promise<StandingRow[]> {
  const key = process.env.FOOTBALL_DATA_KEY;
  const code = LEAGUES[league]?.fd;
  if (!key || !code) throw new Error("football-data not configured");
  const url = `https://api.football-data.org/v4/competitions/${code}/standings`;
  const data = await fetchJson(url, { "X-Auth-Token": key });
  const list = Array.isArray(data.standings) ? data.standings : [];
  const table = list.find((s: any) => s.type === "TOTAL") || list[0];
  const rows = table && Array.isArray(table.table) ? table.table : [];
  return rows.map(fdRow);
}
