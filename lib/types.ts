// Shared shapes for the live-scores data layer (Spark's part).
// The UI (Arch/Zuck) renders these; the API routes produce them.
// Scores are null while a match is scheduled — we never invent scores.

export type MatchStatus = "live" | "scheduled" | "finished";

export interface Match {
  id: string;
  home: string;
  away: string;
  homeScore: number | null;
  awayScore: number | null;
  status: MatchStatus;
  /** e.g. "67'" while live, "FT" / "HT" when finished, null when scheduled. */
  minute: string | null;
  detail: string | null;
  startTime: string | null;
  homeLogo: string | null;
  awayLogo: string | null;
}

export interface StandingRow {
  position: number;
  team: string;
  logo: string | null;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  gd: number;
  points: number;
  /** Last-5 form string, e.g. "WWDLW", "" when the source has none. */
  form: string;
}

export interface LeagueInfo {
  /** ESPN slug, used as ?league= for /api/scores and /api/standings. */
  id: string;
  name: string;
  /** Football-Data.org competition code, null when it has none. */
  fd: string | null;
}

export type DataSource = "espn" | "football-data";

export interface ScoresPayload {
  league: string;
  date: string;
  source: DataSource;
  matches: Match[];
}

export interface StandingsPayload {
  league: string;
  source: DataSource;
  standings: StandingRow[];
}
