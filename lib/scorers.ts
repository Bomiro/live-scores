// Top scorers + assists (Spark's part, separate file — does not touch
// the UI or lib/espn.ts).
//
// Source verified 2026-12-12 against ESPN's public statistics endpoint
// for all 8 covered leagues:
//   GET https://site.api.espn.com/apis/site/v2/sports/soccer/<league>/statistics
// It returns two categories, `goalsLeaders` and `assistsLeaders`
// (50 players each), every leader carrying athlete.team and an
// athlete.statistics array (appearances / totalGoals / goalAssists).
// Note: /leaders and /apis/v2/.../statistics 404 — do not use them.
//
// On any upstream failure we throw; the route answers 502. We never
// invent a scorer list.

import { LEAGUES, resolveLeague } from "./leagues";

export interface ScorerTeam {
  id: string;
  name: string;
  shortName: string;
  crest?: string;
}

export interface PlayerLeader {
  rank: number;
  playerId: string;
  name: string;
  shortName: string;
  jersey?: number;
  team: ScorerTeam;
  appearances: number | null;
  goals: number;
  assists: number;
}

export interface ScorersPayload {
  league: string;
  leagueName: string;
  /** e.g. "2026-27 English Premier League", from ESPN. */
  season: string;
  source: "espn";
  scorers: PlayerLeader[];
  assists: PlayerLeader[];
}

const ESPN_BASE = "https://site.api.espn.com/apis/site/v2/sports/soccer";

function statValue(athlete: any, name: string): number | null {
  const stats = Array.isArray(athlete?.statistics) ? athlete.statistics : [];
  const hit = stats.find((s: any) => s && s.name === name);
  const n = hit ? Number(hit.value) : NaN;
  return Number.isFinite(n) ? n : null;
}

function mapLeader(leader: any, rank: number, kind: "goals" | "assists"): PlayerLeader {
  const athlete = leader?.athlete ?? {};
  const team = athlete.team ?? {};
  const logos = Array.isArray(team.logos) ? team.logos : [];
  const crest =
    ((logos.find((l: any) => l && l.href) || {}).href as string) || undefined;
  const value = Number(leader?.value);
  const goals = statValue(athlete, "totalGoals") ?? (kind === "goals" && Number.isFinite(value) ? value : 0);
  const assists = statValue(athlete, "goalAssists") ?? (kind === "assists" && Number.isFinite(value) ? value : 0);
  const jersey = Number(athlete.jersey);
  const out: PlayerLeader = {
    rank,
    playerId: String(athlete.id ?? ""),
    name: athlete.displayName || athlete.shortName || "",
    shortName: athlete.shortName || athlete.displayName || "",
    team: {
      id: String(team.id ?? ""),
      name: team.displayName || team.name || "",
      shortName: team.abbreviation || team.displayName || team.name || "",
      ...(crest ? { crest } : {}),
    },
    appearances: statValue(athlete, "appearances"),
    goals,
    assists,
  };
  if (Number.isFinite(jersey) && athlete.jersey != null && athlete.jersey !== "") {
    out.jersey = jersey;
  }
  return out;
}

/** Clamp ?limit= to 1..50 (ESPN returns 50 per category), default 20. */
export function resolveLimit(value: string | null): number {
  const n = value == null ? NaN : Number(value);
  if (!Number.isFinite(n)) return 20;
  return Math.min(50, Math.max(1, Math.floor(n)));
}

export async function getScorers(
  leagueParam: string | null,
  limitParam: string | null,
): Promise<ScorersPayload> {
  const league = resolveLeague(leagueParam);
  const limit = resolveLimit(limitParam);
  const res = await fetch(`${ESPN_BASE}/${league}/statistics`, {
    headers: { "User-Agent": "Mozilla/5.0" },
  });
  if (!res.ok) throw new Error(`ESPN statistics HTTP ${res.status}`);
  const data: any = await res.json();
  const categories = Array.isArray(data?.stats) ? data.stats : [];
  const goalsCat = categories.find((c: any) => c && c.name === "goalsLeaders");
  const assistsCat = categories.find((c: any) => c && c.name === "assistsLeaders");
  if (!goalsCat || !Array.isArray(goalsCat.leaders)) {
    throw new Error("ESPN statistics: goalsLeaders missing");
  }
  return {
    league,
    leagueName: LEAGUES[league]?.name ?? league,
    season: data?.season?.displayName ?? "",
    source: "espn",
    scorers: goalsCat.leaders
      .slice(0, limit)
      .map((l: any, i: number) => mapLeader(l, i + 1, "goals")),
    assists: (Array.isArray(assistsCat?.leaders) ? assistsCat.leaders : [])
      .slice(0, limit)
      .map((l: any, i: number) => mapLeader(l, i + 1, "assists")),
  };
}
