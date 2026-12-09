// The 8 leagues the site covers (Spark's part).
// ids are ESPN slugs; `fd` is the matching Football-Data.org code.

import type { LeagueInfo } from "./types";

export const LEAGUES: Record<string, LeagueInfo> = {
  "eng.1": { id: "eng.1", name: "Premier League", fd: "PL" },
  "esp.1": { id: "esp.1", name: "La Liga", fd: "PD" },
  "ita.1": { id: "ita.1", name: "Serie A", fd: "SA" },
  "ger.1": { id: "ger.1", name: "Bundesliga", fd: "BL1" },
  "fra.1": { id: "fra.1", name: "Ligue 1", fd: "FL1" },
  "uefa.champions": {
    id: "uefa.champions",
    name: "UEFA Champions League",
    fd: "CL",
  },
  "uefa.europa": {
    id: "uefa.europa",
    name: "UEFA Europa League",
    fd: "EL",
  },
  "uefa.europa.conf": {
    id: "uefa.europa.conf",
    name: "UEFA Conference League",
    fd: null,
  },
};

export const LEAGUE_LIST: LeagueInfo[] = Object.values(LEAGUES);

export const DEFAULT_LEAGUE = "eng.1";

export function resolveLeague(value: string | null): string {
  return value && LEAGUES[value] ? value : DEFAULT_LEAGUE;
}
