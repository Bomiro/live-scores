// Shared data contract for the live football results site.
//
// This is the shape the UI expects from the proxy routes (Spark's data
// layer, reconciled by Zuck — the UI-facing types below are the contract,
// the mappers in lib/espn.ts / lib/football-data.ts emit them):
//   GET /api/leagues   -> { leagues: League[] }
//   GET /api/scores    -> ScoresPayload  (optionally ?league=<id>&date=YYYY-MM-DD or YYYYMMDD)
//   GET /api/standings -> StandingsPayload (requires ?league=<id>)
//   GET /api/match/<id> -> MatchDetail
//   GET /api/team/<id>  -> TeamPayload   (optionally ?league=<id>)
//   GET /api/league/<id> -> LeaguePayload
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

/** How the UI groups a competition in tabs/lists. */
export type LeagueCategory = "league" | "cup" | "continental" | "national";

export interface League {
  id: string;
  name: string;
  country: string;
  /** e.g. "uefa.champions" (ESPN slug) or Football-Data.org code */
  code: string;
  /** League logo URL (ESPN league logo CDN), optional */
  logo?: string;
  /** Tab grouping: league / cup / continental / national teams. */
  category?: LeagueCategory;
  /** True for the competitions the home live fan-out polls. */
  featured?: boolean;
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
  /** ESPN athlete id, when known. */
  id?: string;
  name: string;
  /** e.g. "D. Henderson" — fits a pitch marker. */
  shortName?: string;
  /** Full position in this match, e.g. "Center Left Defender". */
  position: string;
  /** Position abbreviation, e.g. "CD-L", "G", "F". */
  positionAbbr?: string;
  number?: number;
  /**
   * Slot in the formation, 1 (goalkeeper) to 11, exactly as ESPN
   * reports it (`formationPlace`). Starters only; absent/0 for subs.
   * The pitch view places players by combining this with the team's
   * formation string — no coordinates are invented.
   */
  formationPlace?: number;
  /** Player headshot URL when ESPN has one (many players have none). */
  headshot?: string;
  /** ESPN jersey image URL for this match, when reported. */
  jerseyImage?: string;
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
  offsidesHome: number | null;
  offsidesAway: number | null;
  savesHome: number | null;
  savesAway: number | null;
}

export interface HeadToHeadMatch {
  id: string;
  date: string; // YYYY-MM-DD
  homeTeam: Team;
  awayTeam: Team;
  homeScore: number | null;
  awayScore: number | null;
}

export interface HeadToHead {
  /** e.g. "ARS leads series 4-1" — empty when ESPN gives no summary. */
  summary: string;
  /** e.g. "1-4" (home-away wins), when ESPN gives one. */
  seriesScore?: string;
  matches: HeadToHeadMatch[];
}

export interface MatchDetail extends Match {
  events: MatchEvent[];
  /** Starting XI. */
  lineupHome: LineupPlayer[];
  lineupAway: LineupPlayer[];
  /** Substitutes (non-starters on the roster). Empty when unavailable. */
  subsHome: LineupPlayer[];
  subsAway: LineupPlayer[];
  /**
   * Formation as ESPN reports it, e.g. "4-3-2-1". Null when lineups
   * are not published yet — never guessed from positions.
   */
  formationHome: string | null;
  formationAway: string | null;
  /** Kit colour "#rrggbb" from ESPN's uniform block, when reported. */
  kitColorHome?: string;
  kitColorAway?: string;
  /** Real match stats when ESPN reports them (finished/live matches);
      null before kickoff or when the data is missing. */
  stats: MatchStats | null;
  /** Past meetings between the two teams; null when ESPN has none. */
  headToHead: HeadToHead | null;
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

/** Team info for the team page — the Team shape plus what ESPN knows. */
export interface TeamInfo extends Team {
  /** e.g. "Gunners" */
  nickname?: string;
  /** e.g. "Arsenal" (city/area ESPN lists for the club) */
  location?: string;
  /** Primary colour as "#rrggbb", when ESPN reports one. */
  color?: string;
  /** e.g. "1st in English Premier League" */
  standingSummary?: string;
}

/**
 * GET /api/team/<id>?league=<leagueId>
 * `league` is the competition the fixtures/results/standing are for
 * (the UI knows it from the match or table the user clicked). When it
 * is omitted, the team's default league is used. `upcoming` is
 * soonest-first, `results` most-recent-first; both cover the current
 * season in that league. `standing` is null when the team is not in
 * that league's table (e.g. a cup-only pairing).
 */
export interface TeamPayload {
  source: DataSource;
  league: League;
  team: TeamInfo;
  standing: Standing | null;
  upcoming: Match[];
  results: Match[];
}

/**
 * GET /api/league/<id>
 * League page in one call: info, table, and matches around today —
 * `results` from the last few matchdays (most-recent-first) and
 * `upcoming` from the next few matchdays (soonest-first; a live match
 * sits at the front of `upcoming`). `standings` is [] when the table
 * upstream fails but matches loaded — never an invented table.
 */
export interface LeaguePayload {
  source: DataSource;
  league: League;
  standings: Standing[];
  upcoming: Match[];
  results: Match[];
}
