// Football-Data.org — fallback source (free tier, needs FOOTBALL_DATA_KEY).
// Only used when ESPN fails. If the key is missing the fetch throws and
// the route answers 502 — we never invent scores or tables.
//
// Mappers emit the UI-facing contract in lib/types.ts (Arch's shapes,
// reconciled by Zuck): Team objects, minute as a number, halftime /
// postponed / cancelled statuses, date as YYYY-MM-DD.

import type { Match, MatchStatus, Standing, Team } from "./types";
import { LEAGUES } from "./leagues";

async function fetchJson(url: string, headers: Record<string, string>) {
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

function fdStatus(match: any): MatchStatus {
  if (match.status === "IN_PLAY" || match.status === "PAUSED") return "live";
  if (match.status === "FINISHED" || match.status === "AWARDED") return "finished";
  if (match.status === "POSTPONED") return "postponed";
  if (match.status === "CANCELLED") return "cancelled";
  return "scheduled";
}

function fdTeam(team: any): Team {
  const out: Team = {
    id: String(team?.id ?? ""),
    name: team?.name || team?.shortName || "",
    shortName: team?.shortName || team?.name || "",
  };
  if (team?.crest) out.crest = team.crest;
  return out;
}

export function fdMatch(
  match: any,
  leagueId: string,
  leagueName: string,
): Match {
  const full = match.score && match.score.fullTime;
  const state = fdStatus(match);
  const kickoff = match.utcDate || "";
  return {
    id: String(match.id),
    leagueId,
    leagueName,
    homeTeam: fdTeam(match.homeTeam),
    awayTeam: fdTeam(match.awayTeam),
    homeScore: state === "scheduled" ? null : full ? full.home : null,
    awayScore: state === "scheduled" ? null : full ? full.away : null,
    kickoff,
    minute: match.minute != null ? Number(match.minute) : null,
    status: state,
    statusLabel: match.status || kickoff,
    date: kickoff ? kickoff.slice(0, 10) : "",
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
  const leagueName = LEAGUES[league]?.name || league;
  return matches.map((m: any) => fdMatch(m, league, leagueName));
}

export function fdRow(row: any): Standing {
  const team = row.team || {};
  const form =
    typeof row.form === "string" && row.form.trim() !== ""
      ? row.form
          .split(",")
          .map((s: string) => s.trim().toUpperCase())
          .filter((s: string) => ["W", "D", "L"].includes(s))
      : undefined;
  return {
    position: row.position || 0,
    team: fdTeam(team),
    played: row.playedGames || 0,
    won: row.won || 0,
    drawn: row.draw || 0,
    lost: row.lost || 0,
    goalsFor: row.goalsFor || 0,
    goalsAgainst: row.goalsAgainst || 0,
    goalDifference: row.goalDifference || 0,
    points: row.points || 0,
    form,
  };
}

export async function fetchStandingsFromFootballData(
  league: string,
): Promise<Standing[]> {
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
