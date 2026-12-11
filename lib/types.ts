// Shared data contract for the live football results site.
//
// This is the shape the UI expects from the proxy routes (Spark's data
// layer, reconciled by Zuck — the UI-facing types below are the contract,
// the mappers in lib/espn.ts / lib/football-data.ts emit them):
//   GET /api/leagues   -> { leagues: League[] }
//   GET /api/scores    -> ScoresPayload  (optionally ?league=<id>&date=YYYY-MM-DD or YYYYMMDD)
//   GET /api/standings -> StandingsPayload (requires ?league=<id>)
//   GET /api/match/<id> -> MatchDetail
//
// Sources behind the proxy (per Spark): ESPN primary, Football-Data.org
// fallback, 30s server-side cache. Scores are null while a match is
// scheduled — we never invent scores.

export type MatchStatus =
  | "scheduled"
  | "live"
  | "halftime"
  | "finished"
  | "postponed"
  | "cancelled";

export interface Team {
  id: string;
  name: string;
  shortName: string;
  crest?: string; // URL, optional
}

export interface League {
  id: string;
  name: string;
  country: string;
  /** e.g. "uefa.champions" (ESPN slug) or Football-Data.org code */
  code: string;
  /** League logo URL (ESPN league logo CDN), optional */
  logo?: string;
}

export interface Match {
  id: string;
  leagueId: string;
  leagueName: string;
  homeTeam: Team;
  awayTeam: Team;
  homeScore: number | null;
  awayScore: number | null;
  /** Kickoff time, ISO 8601 UTC */
  kickoff: string;
  /** Live minute, e.g. 67, or null when not live */
  minute: number | null;
  status: MatchStatus;
  /** Human status label from the provider, e.g. "FT", "HT", "19:45" */
  statusLabel: string;
  date: string; // YYYY-MM-DD (local date of the match)
}

export interface MatchEvent {
  id: string;
  minute: number;
  type: "goal" | "card-yellow" | "card-red" | "substitution" | "penalty" | "other";
  teamId: string;
  player: string;
  detail?: string;
}

export interface LineupPlayer {
  name: string;
  position: string;
  number?: number;
}

export interface MatchStats {
  possessionHome: number | null;
  possessionAway: number | null;
  shotsHome: number | null;
  shotsAway: number | null;
  shotsOnTargetHome: number | null;
  shotsOnTargetAway: number | null;
  cornersHome: number | null;
  cornersAway: number | null;
  foulsHome: number | null;
  foulsAway: number | null;
}

export interface MatchDetail extends Match {
  events: MatchEvent[];
  lineupHome: LineupPlayer[];
  lineupAway: LineupPlayer[];
  stats: MatchStats | null;
  venue?: string;
  referee?: string;
}

export interface Standing {
  position: number;
  team: Team;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
  form?: string[]; // last results, e.g. ["W","D","W","L","W"]
}

export function isLive(m: Match): boolean {
  return m.status === "live" || m.status === "halftime";
}

/** Which upstream served a payload. */
export type DataSource = "espn" | "football-data";

export interface ScoresPayload {
  league: string;
  /** Requested date, YYYYMMDD. */
  date: string;
  source: DataSource;
  matches: Match[];
}

export interface StandingsPayload {
  league: string;
  source: DataSource;
  standings: Standing[];
}
