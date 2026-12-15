// API client for the proxy routes (Spark's data layer, wired by Zuck).
//
//   GET /api/leagues                 -> { leagues: League[] }
//   GET /api/scores                  -> ScoresPayload { matches: Match[] }
//                                      (?league=<id>&date=YYYY-MM-DD)
//   fetchAllScores({ date }) fetches every covered league in parallel
//   and merges the results, so Home/Matches show all leagues, not just
//   the eng.1 default.
//   GET /api/standings?league=<id>   -> StandingsPayload { standings: Standing[] }
//   GET /api/match/<id>              -> MatchDetail (404 when unknown)
//   GET /api/team/<id>?league=<id>   -> TeamPayload (404 when unknown)
//   GET /api/league/<id>             -> LeaguePayload (404 when not covered)
//   GET /api/where-to-watch?league=<id>&country=MA -> WhereToWatchPayload
//   GET /api/scorers?league=<id>&limit=20          -> ScorersPayload
//
// Real data only. Every fetch throws on a non-OK response (502 when the
// upstream is down) so the UI shows its error state — there is no mock
// fallback and no invented data anywhere in the app.

import type {
  League,
  LeaguePayload,
  Match,
  MatchDetail,
  Standing,
  TeamPayload,
} from "./types";
import { FEATURED_LEAGUES } from "./leagues";
import type { ScorersPayload } from "./scorers";
import type { WhereToWatchPayload } from "./where-to-watch";

export type { PlayerLeader, ScorersPayload } from "./scorers";
export type { Broadcaster, WhereToWatchPayload } from "./where-to-watch";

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

/**
 * Fetch today's (or the given date's) matches for the FEATURED
 * competitions. The registry now covers 50+ competitions; polling
 * all of them every 30s would multiply the live fan-out for mostly
 * empty scoreboards, so non-featured competitions are fetched on
 * demand (league page / category tabs).
 * /api/scores with no ?league= defaults to eng.1 only, so the Home and
 * Matches pages must fan out per league — otherwise they show an empty
 * page on days when the Premier League has no matches even though other
 * leagues do. One league failing does not sink the page; we throw only
 * when every league fails, so the UI shows its error state.
 */
export async function fetchAllScores(opts?: { date?: string }): Promise<Match[]> {
  const results = await Promise.allSettled(
    FEATURED_LEAGUES.map((league) =>
      fetchScores({ leagueId: league.id, date: opts?.date }),
    ),
  );
  const matches: Match[] = [];
  const seen = new Set<string>();
  let failures = 0;
  for (const result of results) {
    if (result.status === "fulfilled") {
      for (const m of result.value) {
        if (!seen.has(m.id)) {
          seen.add(m.id);
          matches.push(m);
        }
      }
    } else {
      failures += 1;
    }
  }
  if (matches.length === 0 && failures === results.length) {
    throw new Error("Request failed for all leagues");
  }
  return matches;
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

/**
 * Team page data: info, standing row, upcoming fixtures (soonest
 * first) and results (most recent first) in one league. Pass the
 * leagueId the user clicked from; omitted, the team's default league
 * is used. Returns null when the team id is unknown (404).
 */
export async function fetchTeamDetail(
  teamId: string,
  leagueId?: string,
): Promise<TeamPayload | null> {
  const q = leagueId ? `?league=${encodeURIComponent(leagueId)}` : "";
  const res = await fetch(`/api/team/${encodeURIComponent(teamId)}${q}`, {
    cache: "no-store",
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const detail =
      body && typeof body.error === "string" ? `: ${body.error}` : "";
    throw new Error(`Request failed (${res.status})${detail}`);
  }
  return (await res.json()) as TeamPayload;
}

/**
 * League page data: info, standings, recent results (most recent
 * first) and upcoming fixtures (soonest first) around today.
 * Returns null for a league we do not cover (404).
 */
export async function fetchLeagueDetail(
  leagueId: string,
): Promise<LeaguePayload | null> {
  const res = await fetch(`/api/league/${encodeURIComponent(leagueId)}`, {
    cache: "no-store",
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const detail =
      body && typeof body.error === "string" ? `: ${body.error}` : "";
    throw new Error(`Request failed (${res.status})${detail}`);
  }
  return (await res.json()) as LeaguePayload;
}

/** Today's date in YYYY-MM-DD, used as the default scores filter. */
export function getToday(): string {
  return todayISO();
}

/**
 * Official broadcasters for a league in a country (default Morocco).
 * Pass the fixture to also resolve the exact channel for that match
 * (broadcasters[0].channel / exactChannel / watchUrl) when the
 * official guide lists it; channel stays null when unannounced.
 */
export async function fetchWhereToWatch(
  leagueId: string,
  country = "MA",
  match?: { homeTeam: string; awayTeam: string; kickoff?: string },
): Promise<WhereToWatchPayload> {
  const q = new URLSearchParams({ league: leagueId, country });
  if (match?.homeTeam && match?.awayTeam) {
    q.set("home", match.homeTeam);
    q.set("away", match.awayTeam);
    if (match.kickoff) q.set("kickoff", match.kickoff);
  }
  return fetchJson<WhereToWatchPayload>(`/api/where-to-watch?${q}`);
}

/** Top scorers + assists leaders for a league. */
export async function fetchScorers(
  leagueId: string,
  limit = 20,
): Promise<ScorersPayload> {
  const q = new URLSearchParams({ league: leagueId, limit: String(limit) });
  return fetchJson<ScorersPayload>(`/api/scorers?${q}`);
}
