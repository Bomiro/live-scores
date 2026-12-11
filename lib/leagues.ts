// The 8 leagues the site covers (Spark's part).
// ids are ESPN slugs; `fd` is the matching Football-Data.org code.
// `country` feeds the UI's League shape (Arch's contract).

import type { League } from "./types";

export interface LeagueInfo {
  /** ESPN slug, used as ?league= for /api/scores and /api/standings. */
  id: string;
  name: string;
  country: string;
  /** Football-Data.org competition code, null when it has none. */
  fd: string | null;
}

export const LEAGUES: Record<string, LeagueInfo> = {
  "eng.1": { id: "eng.1", name: "Premier League", country: "England", fd: "PL" },
  "esp.1": { id: "esp.1", name: "La Liga", country: "Spain", fd: "PD" },
  "ita.1": { id: "ita.1", name: "Serie A", country: "Italy", fd: "SA" },
  "ger.1": { id: "ger.1", name: "Bundesliga", country: "Germany", fd: "BL1" },
  "fra.1": { id: "fra.1", name: "Ligue 1", country: "France", fd: "FL1" },
  "uefa.champions": {
    id: "uefa.champions",
    name: "UEFA Champions League",
    country: "Europe",
    fd: "CL",
  },
  "uefa.europa": {
    id: "uefa.europa",
    name: "UEFA Europa League",
    country: "Europe",
    fd: "EL",
  },
  "uefa.europa.conf": {
    id: "uefa.europa.conf",
    name: "UEFA Conference League",
    country: "Europe",
    fd: null,
  },
};

export const LEAGUE_LIST: LeagueInfo[] = Object.values(LEAGUES);

export const DEFAULT_LEAGUE = "eng.1";

export function resolveLeague(value: string | null): string {
  return value && LEAGUES[value] ? value : DEFAULT_LEAGUE;
}

/**
 * ESPN league logo ids, verified against the live scoreboard API
 * (leagues[0].logos[0].href): https://a.espncdn.com/i/leaguelogos/soccer/500/<id>.png
 * eng.1=23, esp.1=15, ita.1=12, ger.1=10, fra.1=9,
 * uefa.champions=2, uefa.europa=2310, uefa.europa.conf=20296.
 */
export const LEAGUE_LOGO_IDS: Record<string, number> = {
  "eng.1": 23,
  "esp.1": 15,
  "ita.1": 12,
  "ger.1": 10,
  "fra.1": 9,
  "uefa.champions": 2,
  "uefa.europa": 2310,
  "uefa.europa.conf": 20296,
};

/** Logo URL for a league slug, or undefined when the league has none. */
export function leagueLogoUrl(leagueId: string): string | undefined {
  const n = LEAGUE_LOGO_IDS[leagueId];
  return n === undefined
    ? undefined
    : `https://a.espncdn.com/i/leaguelogos/soccer/500/${n}.png`;
}

/** The UI-facing League shape for one covered league. */
export function toLeague(info: LeagueInfo): League {
  return {
    id: info.id,
    name: info.name,
    country: info.country,
    code: info.id,
    logo: leagueLogoUrl(info.id),
  };
}

export function leagueList(): League[] {
  return LEAGUE_LIST.map(toLeague);
}
