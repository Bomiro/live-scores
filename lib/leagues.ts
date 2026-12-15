// Competitions the site covers (Spark's part).
// ids are ESPN slugs; `fd` is the matching Football-Data.org code.
// `country` feeds the UI's League shape (Arch's contract).
// `category` lets the UI group tabs (leagues / cups / continental /
// national teams) instead of one flat list of 50+ competitions.
// `featured` = the competitions the home/matches fan-out polls every
// 30s (lib/api.ts fetchAllScores); the rest are fetched on demand
// (league page, tabs) so expanding coverage does not multiply the
// live poll by the full registry size.
//
// Every slug below was verified live against ESPN's scoreboard on
// 2026-12-15 (real name + events returned). Slugs ESPN answers 400
// for are NOT listed, even when famous: mar.1 (Botola), sau.1,
// alg.1, tun.1, egy.1, por.cup, sco.cup, tur.cup — ESPN simply has
// no feed for them, and we never invent a competition.
// Ended tournaments (uefa.euro 2024, conmebol.america 2024,
// fifa.cwc 2025) are also left out until their next edition exists.

import type { League, LeagueCategory } from "./types";

export interface LeagueInfo {
  /** ESPN slug, used as ?league= for /api/scores and /api/standings. */
  id: string;
  name: string;
  country: string;
  category: LeagueCategory;
  /** Polled by the home/matches live fan-out. */
  featured: boolean;
  /** Football-Data.org competition code, null when it has none. */
  fd: string | null;
}

function info(
  id: string,
  name: string,
  country: string,
  category: LeagueCategory,
  featured = false,
  fd: string | null = null,
): LeagueInfo {
  return { id, name, country, category, featured, fd };
}

export const LEAGUES: Record<string, LeagueInfo> = {
  // -- Featured leagues / Europe (the original 8) --
  "eng.1": info("eng.1", "Premier League", "England", "league", true, "PL"),
  "esp.1": info("esp.1", "La Liga", "Spain", "league", true, "PD"),
  "ita.1": info("ita.1", "Serie A", "Italy", "league", true, "SA"),
  "ger.1": info("ger.1", "Bundesliga", "Germany", "league", true, "BL1"),
  "fra.1": info("fra.1", "Ligue 1", "France", "league", true, "FL1"),
  "uefa.champions": info("uefa.champions", "UEFA Champions League", "Europe", "continental", true, "CL"),
  "uefa.europa": info("uefa.europa", "UEFA Europa League", "Europe", "continental", true, "EL"),
  "uefa.europa.conf": info("uefa.europa.conf", "UEFA Conference League", "Europe", "continental", true),

  // -- More famous leagues --
  "por.1": info("por.1", "Primeira Liga", "Portugal", "league"),
  "ned.1": info("ned.1", "Eredivisie", "Netherlands", "league"),
  "bel.1": info("bel.1", "Belgian Pro League", "Belgium", "league"),
  "sco.1": info("sco.1", "Scottish Premiership", "Scotland", "league"),
  "tur.1": info("tur.1", "Turkish Super Lig", "Turkey", "league"),
  "eng.2": info("eng.2", "Championship", "England", "league"),
  "esp.2": info("esp.2", "La Liga 2", "Spain", "league"),
  "ita.2": info("ita.2", "Serie B", "Italy", "league"),
  "ger.2": info("ger.2", "2. Bundesliga", "Germany", "league"),
  "fra.2": info("fra.2", "Ligue 2", "France", "league"),
  "rsa.1": info("rsa.1", "South African Premiership", "South Africa", "league"),
  "usa.1": info("usa.1", "MLS", "USA", "league"),
  "mex.1": info("mex.1", "Liga MX", "Mexico", "league"),
  "bra.1": info("bra.1", "Brazilian Serie A", "Brazil", "league"),
  "arg.1": info("arg.1", "Argentine Liga Profesional", "Argentina", "league"),

  // -- Domestic cups & super cups --
  "esp.copa_del_rey": info("esp.copa_del_rey", "Copa del Rey", "Spain", "cup"),
  "eng.fa": info("eng.fa", "FA Cup", "England", "cup"),
  "eng.league_cup": info("eng.league_cup", "Carabao Cup", "England", "cup"),
  "ita.coppa_italia": info("ita.coppa_italia", "Coppa Italia", "Italy", "cup"),
  "ger.dfb_pokal": info("ger.dfb_pokal", "DFB-Pokal", "Germany", "cup"),
  "fra.coupe_de_france": info("fra.coupe_de_france", "Coupe de France", "France", "cup"),
  "ned.cup": info("ned.cup", "KNVB Beker", "Netherlands", "cup"),
  "esp.super_cup": info("esp.super_cup", "Spanish Supercopa", "Spain", "cup"),
  "ita.super_cup": info("ita.super_cup", "Italian Supercoppa", "Italy", "cup"),
  "ger.super_cup": info("ger.super_cup", "German Supercup", "Germany", "cup"),
  "fra.super_cup": info("fra.super_cup", "Trophee des Champions", "France", "cup"),

  // -- Continental club competitions --
  "uefa.super_cup": info("uefa.super_cup", "UEFA Super Cup", "Europe", "continental"),
  "caf.champions": info("caf.champions", "CAF Champions League", "Africa", "continental"),
  "caf.confed": info("caf.confed", "CAF Confederation Cup", "Africa", "continental"),
  "afc.champions": info("afc.champions", "AFC Champions League Elite", "Asia", "continental"),
  "afc.cup": info("afc.cup", "AFC Champions League Two", "Asia", "continental"),
  "conmebol.libertadores": info("conmebol.libertadores", "Copa Libertadores", "South America", "continental"),
  "conmebol.sudamericana": info("conmebol.sudamericana", "Copa Sudamericana", "South America", "continental"),
  "concacaf.champions": info("concacaf.champions", "Concacaf Champions Cup", "North America", "continental"),

  // -- National teams: friendlies + official competitions --
  "fifa.friendly": info("fifa.friendly", "International Friendly", "World", "national"),
  "caf.nations": info("caf.nations", "Africa Cup of Nations", "Africa", "national"),
  "fifa.world": info("fifa.world", "FIFA World Cup", "World", "national"),
  "uefa.nations": info("uefa.nations", "UEFA Nations League", "Europe", "national"),
  "uefa.euroq": info("uefa.euroq", "Euro Qualifying", "Europe", "national"),
  "fifa.worldq.uefa": info("fifa.worldq.uefa", "World Cup Qualifying - UEFA", "Europe", "national"),
  "fifa.worldq.caf": info("fifa.worldq.caf", "World Cup Qualifying - CAF", "Africa", "national"),
  "fifa.worldq.conmebol": info("fifa.worldq.conmebol", "World Cup Qualifying - CONMEBOL", "South America", "national"),
  "fifa.worldq.concacaf": info("fifa.worldq.concacaf", "World Cup Qualifying - Concacaf", "North America", "national"),
  "fifa.worldq.afc": info("fifa.worldq.afc", "World Cup Qualifying - AFC", "Asia", "national"),
  "concacaf.gold": info("concacaf.gold", "Concacaf Gold Cup", "North America", "national"),
};

export const LEAGUE_LIST: LeagueInfo[] = Object.values(LEAGUES);

/** Competitions polled by the home/matches live fan-out. */
export const FEATURED_LEAGUES: LeagueInfo[] = LEAGUE_LIST.filter(
  (l) => l.featured,
);

export const DEFAULT_LEAGUE = "eng.1";

export function resolveLeague(value: string | null): string {
  return value && LEAGUES[value] ? value : DEFAULT_LEAGUE;
}

/**
 * ESPN league logo ids, verified against the live scoreboard API
 * (leagues[0].logos[0].href) on 2026-12-15:
 * https://a.espncdn.com/i/leaguelogos/soccer/500/<id>.png
 * Competitions whose logo is ESPN's generic default-team placeholder
 * (ita.super_cup, ger.super_cup, fra.super_cup, caf.confed, rsa.1)
 * are omitted on purpose — no logo beats a wrong one.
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
  "por.1": 14,
  "ned.1": 11,
  "bel.1": 6,
  "sco.1": 45,
  "tur.1": 18,
  "eng.2": 24,
  "esp.2": 107,
  "ita.2": 99,
  "ger.2": 97,
  "fra.2": 96,
  "usa.1": 19,
  "mex.1": 22,
  "bra.1": 85,
  "arg.1": 1,
  "esp.copa_del_rey": 80,
  "eng.fa": 40,
  "eng.league_cup": 41,
  "ita.coppa_italia": 2192,
  "ger.dfb_pokal": 2061,
  "fra.coupe_de_france": 182,
  "ned.cup": 2196,
  "esp.super_cup": 431,
  "uefa.super_cup": 1272,
  "caf.champions": 2391,
  "afc.champions": 2200,
  "afc.cup": 2243,
  "conmebol.libertadores": 58,
  "conmebol.sudamericana": 1208,
  "concacaf.champions": 2298,
  "fifa.friendly": 53,
  "caf.nations": 76,
  "fifa.world": 4,
  "uefa.nations": 2395,
  "uefa.euroq": 56,
  "fifa.worldq.uefa": 67,
  "fifa.worldq.caf": 63,
  "fifa.worldq.conmebol": 65,
  "fifa.worldq.concacaf": 64,
  "fifa.worldq.afc": 62,
  "concacaf.gold": 59,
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
    category: info.category,
    featured: info.featured,
  };
}

export function leagueList(): League[] {
  return LEAGUE_LIST.map(toLeague);
}
