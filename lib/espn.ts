// ESPN — primary data source (free public API, no key, no signup).
// Scores: /apis/site/v2/sports/soccer/<league>/scoreboard?dates=YYYYMMDD
// Standings: /apis/v2/sports/soccer/<league>/standings
//   NOTE: the standings endpoint lives under /apis/v2/ —
//   /apis/site/v2/.../standings returns 404, do not use it.

import type { Match, StandingRow } from "./types";

async function fetchJson(url: string, headers: Record<string, string>) {
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

function espnStatus(type: { state?: string }): Match["status"] {
  if (type.state === "in") return "live";
  if (type.state === "post") return "finished";
  return "scheduled"; // "pre" and anything unknown
}

export function espnMatch(event: any): Match {
  const comp = (event.competitions && event.competitions[0]) || {};
  const status = comp.status || {};
  const type = status.type || {};
  const state = espnStatus(type);
  const list = Array.isArray(comp.competitors) ? comp.competitors : [];
  const home = list.find((c: any) => c.homeAway === "home") || {};
  const away = list.find((c: any) => c.homeAway === "away") || {};
  // Score is a string in ESPN's payload ("2"); null while scheduled.
  const score = (c: any): number | null =>
    c && c.score != null && c.score !== "" ? Number(c.score) : null;
  // Minute only makes sense while a match is in progress or finished.
  // displayClock is e.g. "67'"; type.detail is e.g. "FT" / "HT" / "15:00".
  let minute: string | null = null;
  if (state === "live") minute = status.displayClock || type.detail || null;
  else if (state === "finished") minute = type.detail || "FT";
  return {
    id: String(event.id),
    home: (home.team && home.team.displayName) || "",
    away: (away.team && away.team.displayName) || "",
    homeScore: state === "scheduled" ? null : score(home),
    awayScore: state === "scheduled" ? null : score(away),
    status: state,
    minute,
    detail: type.detail || status.displayClock || null,
    startTime: comp.date || event.date || null,
    homeLogo: (home.team && home.team.logo) || null,
    awayLogo: (away.team && away.team.logo) || null,
  };
}

export async function fetchScoresFromEspn(
  league: string,
  date: string,
): Promise<Match[]> {
  const url =
    `https://site.api.espn.com/apis/site/v2/sports/soccer/` +
    `${encodeURIComponent(league)}/scoreboard?dates=${date}`;
  const data = await fetchJson(url, { Accept: "application/json" });
  const events = Array.isArray(data.events) ? data.events : [];
  return events.map(espnMatch);
}

function statMap(entry: any): Record<string, any> {
  const map: Record<string, any> = {};
  const stats = Array.isArray(entry.stats) ? entry.stats : [];
  for (const stat of stats) {
    if (stat && stat.name != null) map[stat.name] = stat;
  }
  return map;
}

// Numeric value of a stat; falls back to parsing displayValue ("+10").
function statValue(
  map: Record<string, any>,
  name: string,
  fallbackName?: string,
): number {
  const stat = map[name] || (fallbackName ? map[fallbackName] : null);
  if (!stat) return 0;
  if (typeof stat.value === "number" && Number.isFinite(stat.value)) {
    return stat.value;
  }
  const parsed = Number.parseInt(String(stat.displayValue || ""), 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function espnRow(entry: any): StandingRow {
  const team = entry.team || {};
  const stats = statMap(entry);
  const logos = Array.isArray(team.logos) ? team.logos : [];
  const logo =
    ((logos.find((l: any) => l && l.href) || {}).href as string) ||
    team.logo ||
    null;
  // ESPN soccer standings use pointsFor/pointsAgainst for goals.
  // Accept goalsFor/goalsAgainst too, in case the naming ever changes.
  const gf = statValue(stats, "pointsFor", "goalsFor");
  const ga = statValue(stats, "pointsAgainst", "goalsAgainst");
  return {
    position: statValue(stats, "rank"),
    team: team.displayName || team.name || "",
    logo,
    played: statValue(stats, "gamesPlayed"),
    won: statValue(stats, "wins"),
    drawn: statValue(stats, "ties"),
    lost: statValue(stats, "losses"),
    gf,
    ga,
    gd: statValue(stats, "pointDifferential"),
    points: statValue(stats, "points"),
    form: team.form || entry.form || "",
  };
}

export async function fetchStandingsFromEspn(
  league: string,
): Promise<StandingRow[]> {
  const url =
    `https://site.api.espn.com/apis/v2/sports/soccer/` +
    `${encodeURIComponent(league)}/standings`;
  const data = await fetchJson(url, { Accept: "application/json" });
  const children = Array.isArray(data.children) ? data.children : [];
  const firstGroup =
    children.length > 0 && children[0].standings
      ? children[0].standings
      : null;
  const entries =
    firstGroup && Array.isArray(firstGroup.entries)
      ? firstGroup.entries
      : [];
  return entries.map(espnRow);
}
