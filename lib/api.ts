// API client for the proxy routes (Spark's data layer, wired by Zuck).
//
//   GET /api/leagues                 -> { leagues: League[] }
//   GET /api/scores                  -> ScoresPayload { matches: Match[] }
//                                      (?league=<id>&date=YYYY-MM-DD)
//   GET /api/standings?league=<id>   -> StandingsPayload { standings: Standing[] }
//   GET /api/match/<id>              -> MatchDetail (404 when unknown)
//
// Real data only. Every fetch throws on a non-OK response (502 when the
// upstream is down) so the UI shows its error state — there is no mock
// fallback and no invented data anywhere in the app.

import type { League, Match, MatchDetail, Standing } from "./types";

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const detail =
      body && typeof body.error === "string" ? `: ${body.error}` : "";
    throw new Error(`Request failed (${res.status})${detail}`);
  }
  return (await res.json()) as T;
}

export async function fetchLeagues(): Promise<League[]> {
  const payload = await fetchJson<{ leagues: League[] }>("/api/leagues");
  return payload.leagues ?? [];
}

export async function fetchScores(opts?: {
  leagueId?: string;
  date?: string;
}): Promise<Match[]> {
  const q = new URLSearchParams();
  if (opts?.leagueId) q.set("league", opts.leagueId);
  if (opts?.date) q.set("date", opts.date);
  const url = `/api/scores${q.toString() ? `?${q}` : ""}`;
  const payload = await fetchJson<{ matches: Match[] }>(url);
  return payload.matches ?? [];
}

export async function fetchStandings(leagueId: string): Promise<Standing[]> {
  const payload = await fetchJson<{ standings: Standing[] }>(
    `/api/standings?league=${encodeURIComponent(leagueId)}`,
  );
  return payload.standings ?? [];
}

/** Returns null when the match id is unknown (404); throws otherwise. */
export async function fetchMatchDetail(id: string): Promise<MatchDetail | null> {
  const res = await fetch(`/api/match/${encodeURIComponent(id)}`, {
    cache: "no-store",
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const detail =
      body && typeof body.error === "string" ? `: ${body.error}` : "";
    throw new Error(`Request failed (${res.status})${detail}`);
  }
  return (await res.json()) as MatchDetail;
}

/** Today's date in YYYY-MM-DD, used as the default scores filter. */
export function getToday(): string {
  return todayISO();
}
