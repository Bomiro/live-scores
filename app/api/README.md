# `app/api/` — proxy routes (Spark's data layer, wired by Zuck)

| Route | Purpose | Shape |
| --- | --- | --- |
| `GET /api/scores?league=<id>&date=YYYY-MM-DD` | Live results. ESPN primary, Football-Data.org fallback, 30s server-side cache. `date` also accepts `YYYYMMDD`. | `{ league, date, source, matches: Match[] }` |
| `GET /api/standings?league=<id>` | League standings. Same sources, 300s cache. | `{ league, source, standings: Standing[] }` |
| `GET /api/leagues` | List of leagues (8). Static, 1-day cache. | `{ leagues: League[] }` |
| `GET /api/match/<id>` | Match details: events, lineups, venue. Events come from the match day's scoreboard; lineups from ESPN's summary rosters. Match stats are NOT available from ESPN (its summary boxscore stats are season totals), so `stats` is `null`. 404 when no covered league knows the id. | `MatchDetail` |

| `GET /api/team/<id>?league=<id>` | Team page: info (nickname, colour, standing summary), the team's standing row, upcoming fixtures (soonest first) and results (most recent first) for the current season in that league. Pass `?league=` from the match/table the user clicked; omitted, the team's default league is used. ESPN only (Football-Data.org ids differ). 404 when ESPN does not know the id. 60s cache. | `TeamPayload` |
| `GET /api/league/<id>` | League page in one call: info, standings, recent results (last 5 match dates, most recent first) and upcoming fixtures (next 5 match dates, soonest first; live matches first). 404 for a league we do not cover. 60s cache. | `LeaguePayload` |

Response shape: the `scores`/`standings`/`leagues` routes return envelopes
(`{ matches }`, `{ standings }`, `{ leagues }`); the frontend client
(`lib/api.ts`) unwraps them. On any upstream failure the routes answer
HTTP 502 — they never invent scores or tables.

Shapes are the UI-facing contract in `lib/types.ts`. Live polling on the
client is `lib/useLivePoll.ts` (30s while a match is live, 60s otherwise,
paused while the tab is hidden).
