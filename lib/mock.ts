// PLACEHOLDER / DEV-ONLY MOCK DATA
//
// This file exists so the UI can be previewed and verified before Spark's
// real proxy routes (GET /api/scores, /api/standings, /api/leagues) exist.
// It is NOT real data. The UI labels any screen using it with a visible
// "Demo data" badge, and lib/api.ts only falls back to it when the real
// endpoint is unreachable (404 / network error).
// Delete this file once the real endpoints are live.

import type { League, Match, MatchDetail, Standing } from "./types";

export const MOCK_LEAGUES: League[] = [
  { id: "eng.1", name: "Premier League", country: "England", code: "eng.1" },
  { id: "esp.1", name: "La Liga", country: "Spain", code: "esp.1" },
  { id: "ita.1", name: "Serie A", country: "Italy", code: "ita.1" },
  { id: "ger.1", name: "Bundesliga", country: "Germany", code: "ger.1" },
  { id: "fra.1", name: "Ligue 1", country: "France", code: "fra.1" },
  { id: "uefa.champions", name: "UEFA Champions League", country: "Europe", code: "uefa.champions" },
  { id: "uefa.europa", name: "UEFA Europa League", country: "Europe", code: "uefa.europa" },
  { id: "ned.1", name: "Eredivisie", country: "Netherlands", code: "ned.1" },
];

const t = (name: string, short: string): { id: string; name: string; shortName: string } => ({
  id: short.toLowerCase(),
  name,
  shortName: short,
});

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}
function tomorrowISO(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

function kickoffToday(hour: number, minute = 0): string {
  const d = new Date();
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

export const MOCK_MATCHES: Match[] = [
  {
    id: "m1", leagueId: "uefa.champions", leagueName: "UEFA Champions League",
    homeTeam: t("Arsenal", "ARS"), awayTeam: t("Real Madrid", "RMA"),
    homeScore: 2, awayScore: 1, kickoff: kickoffToday(20, 0), minute: 67,
    status: "live", statusLabel: "67'", date: todayISO(),
  },
  {
    id: "m2", leagueId: "uefa.champions", leagueName: "UEFA Champions League",
    homeTeam: t("Bayern Munich", "BAY"), awayTeam: t("Paris Saint-Germain", "PSG"),
    homeScore: 1, awayScore: 1, kickoff: kickoffToday(20, 0), minute: 63,
    status: "live", statusLabel: "63'", date: todayISO(),
  },
  {
    id: "m3", leagueId: "uefa.champions", leagueName: "UEFA Champions League",
    homeTeam: t("Inter", "INT"), awayTeam: t("Barcelona", "BAR"),
    homeScore: 0, awayScore: 0, kickoff: kickoffToday(20, 0), minute: 45,
    status: "halftime", statusLabel: "HT", date: todayISO(),
  },
  {
    id: "m4", leagueId: "eng.1", leagueName: "Premier League",
    homeTeam: t("Liverpool", "LIV"), awayTeam: t("Chelsea", "CHE"),
    homeScore: 3, awayScore: 1, kickoff: kickoffToday(17, 30), minute: null,
    status: "finished", statusLabel: "FT", date: todayISO(),
  },
  {
    id: "m5", leagueId: "eng.1", leagueName: "Premier League",
    homeTeam: t("Manchester City", "MCI"), awayTeam: t("Tottenham Hotspur", "TOT"),
    homeScore: null, awayScore: null, kickoff: kickoffToday(21, 0), minute: null,
    status: "scheduled", statusLabel: "21:00", date: todayISO(),
  },
  {
    id: "m6", leagueId: "esp.1", leagueName: "La Liga",
    homeTeam: t("Real Sociedad", "RSO"), awayTeam: t("Sevilla", "SEV"),
    homeScore: 2, awayScore: 0, kickoff: kickoffToday(19, 0), minute: null,
    status: "finished", statusLabel: "FT", date: todayISO(),
  },
  {
    id: "m7", leagueId: "ita.1", leagueName: "Serie A",
    homeTeam: t("Napoli", "NAP"), awayTeam: t("Juventus", "JUV"),
    homeScore: null, awayScore: null, kickoff: kickoffToday(20, 45), minute: null,
    status: "scheduled", statusLabel: "20:45", date: todayISO(),
  },
  {
    id: "m8", leagueId: "ger.1", leagueName: "Bundesliga",
    homeTeam: t("Borussia Dortmund", "BVB"), awayTeam: t("RB Leipzig", "RBL"),
    homeScore: 1, awayScore: 2, kickoff: kickoffToday(18, 30), minute: null,
    status: "finished", statusLabel: "FT", date: todayISO(),
  },
  {
    id: "m9", leagueId: "fra.1", leagueName: "Ligue 1",
    homeTeam: t("Marseille", "OM"), awayTeam: t("Lyon", "OL"),
    homeScore: null, awayScore: null, kickoff: kickoffToday(20, 45), minute: null,
    status: "scheduled", statusLabel: "20:45", date: todayISO(),
  },
  {
    id: "m10", leagueId: "eng.1", leagueName: "Premier League",
    homeTeam: t("Newcastle United", "NEW"), awayTeam: t("Aston Villa", "AVL"),
    homeScore: null, awayScore: null, kickoff: kickoffToday(20, 0), minute: null,
    status: "scheduled", statusLabel: "20:00", date: tomorrowISO(),
  },
  {
    id: "m11", leagueId: "esp.1", leagueName: "La Liga",
    homeTeam: t("Atlético Madrid", "ATM"), awayTeam: t("Valencia", "VAL"),
    homeScore: null, awayScore: null, kickoff: kickoffToday(19, 0), minute: null,
    status: "scheduled", statusLabel: "19:00", date: tomorrowISO(),
  },
  {
    id: "m12", leagueId: "uefa.champions", leagueName: "UEFA Champions League",
    homeTeam: t("Manchester United", "MUN"), awayTeam: t("AC Milan", "MIL"),
    homeScore: null, awayScore: null, kickoff: kickoffToday(20, 0), minute: null,
    status: "scheduled", statusLabel: "20:00", date: tomorrowISO(),
  },
];

export const MOCK_STANDINGS: Record<string, Standing[]> = {
  "uefa.champions": [
    { position: 1, team: t("Arsenal", "ARS"), played: 6, won: 5, drawn: 1, lost: 0, goalsFor: 14, goalsAgainst: 4, goalDifference: 10, points: 16, form: ["W", "W", "D", "W", "W"] },
    { position: 2, team: t("Real Madrid", "RMA"), played: 6, won: 4, drawn: 1, lost: 1, goalsFor: 12, goalsAgainst: 6, goalDifference: 6, points: 13, form: ["W", "W", "W", "L", "D"] },
    { position: 3, team: t("Bayern Munich", "BAY"), played: 6, won: 4, drawn: 0, lost: 2, goalsFor: 11, goalsAgainst: 7, goalDifference: 4, points: 12, form: ["W", "L", "W", "W", "L"] },
    { position: 4, team: t("Paris Saint-Germain", "PSG"), played: 6, won: 3, drawn: 2, lost: 1, goalsFor: 10, goalsAgainst: 6, goalDifference: 4, points: 11, form: ["D", "W", "D", "W", "W"] },
    { position: 5, team: t("Barcelona", "BAR"), played: 6, won: 3, drawn: 1, lost: 2, goalsFor: 13, goalsAgainst: 9, goalDifference: 4, points: 10, form: ["W", "L", "W", "D", "L"] },
    { position: 6, team: t("Inter", "INT"), played: 6, won: 3, drawn: 1, lost: 2, goalsFor: 8, goalsAgainst: 6, goalDifference: 2, points: 10, form: ["W", "W", "L", "D", "W"] },
    { position: 7, team: t("Manchester City", "MCI"), played: 6, won: 3, drawn: 0, lost: 3, goalsFor: 12, goalsAgainst: 9, goalDifference: 3, points: 9, form: ["L", "W", "L", "W", "W"] },
    { position: 8, team: t("Liverpool", "LIV"), played: 6, won: 2, drawn: 2, lost: 2, goalsFor: 9, goalsAgainst: 8, goalDifference: 1, points: 8, form: ["D", "W", "D", "L", "W"] },
  ],
  "eng.1": [
    { position: 1, team: t("Arsenal", "ARS"), played: 15, won: 11, drawn: 3, lost: 1, goalsFor: 28, goalsAgainst: 9, goalDifference: 19, points: 36, form: ["W", "W", "D", "W", "W"] },
    { position: 2, team: t("Manchester City", "MCI"), played: 15, won: 10, drawn: 2, lost: 3, goalsFor: 30, goalsAgainst: 14, goalDifference: 16, points: 32, form: ["W", "W", "W", "L", "W"] },
    { position: 3, team: t("Liverpool", "LIV"), played: 15, won: 9, drawn: 3, lost: 3, goalsFor: 27, goalsAgainst: 16, goalDifference: 11, points: 30, form: ["W", "D", "W", "W", "L"] },
    { position: 4, team: t("Chelsea", "CHE"), played: 15, won: 8, drawn: 4, lost: 3, goalsFor: 24, goalsAgainst: 15, goalDifference: 9, points: 28, form: ["L", "W", "D", "W", "W"] },
    { position: 5, team: t("Tottenham Hotspur", "TOT"), played: 15, won: 8, drawn: 2, lost: 5, goalsFor: 25, goalsAgainst: 19, goalDifference: 6, points: 26, form: ["W", "L", "W", "L", "W"] },
    { position: 6, team: t("Aston Villa", "AVL"), played: 15, won: 7, drawn: 4, lost: 4, goalsFor: 21, goalsAgainst: 17, goalDifference: 4, points: 25, form: ["D", "W", "W", "D", "L"] },
  ],
};

export function mockMatchDetail(id: string): MatchDetail | null {
  const base = MOCK_MATCHES.find((m) => m.id === id);
  if (!base) return null;
  return {
    ...base,
    venue: "Emirates Stadium",
    referee: "Demo referee",
    events: [
      { id: "e1", minute: 12, type: "goal", teamId: base.homeTeam.id, player: "B. Saka", detail: "Right footed shot" },
      { id: "e2", minute: 34, type: "card-yellow", teamId: base.awayTeam.id, player: "J. Bellingham", detail: "Foul" },
      { id: "e3", minute: 52, type: "goal", teamId: base.awayTeam.id, player: "V. Júnior", detail: "Header" },
      { id: "e4", minute: 61, type: "goal", teamId: base.homeTeam.id, player: "M. Ødegaard", detail: "Penalty" },
    ],
    lineupHome: [
      { name: "D. Raya", position: "GK", number: 22 },
      { name: "W. Saliba", position: "DF", number: 2 },
      { name: "Gabriel", position: "DF", number: 6 },
      { name: "M. Ødegaard", position: "MF", number: 8 },
      { name: "B. Saka", position: "FW", number: 7 },
    ],
    lineupAway: [
      { name: "T. Courtois", position: "GK", number: 1 },
      { name: "D. Carvajal", position: "DF", number: 2 },
      { name: "J. Bellingham", position: "MF", number: 5 },
      { name: "V. Júnior", position: "FW", number: 7 },
    ],
    stats: {
      possessionHome: 54, possessionAway: 46,
      shotsHome: 14, shotsAway: 9,
      shotsOnTargetHome: 6, shotsOnTargetAway: 3,
      cornersHome: 7, cornersAway: 4,
      foulsHome: 11, foulsAway: 13,
    },
  };
}
