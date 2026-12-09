# `app/api/` — proxy routes (Spark's data layer, wired by Zuck)

| Route | Purpose | Shape |
| --- | --- | --- |
| `GET /api/scores?league=<id>&date=YYYY-MM-DD` | Live results. ESPN primary, Football-Data.org fallback, 30s server-side cache. `date` also accepts `YYYYMMDD`. | `{ league, date, source, matches: Match[] }` |
| `GET /api/standings?league=<id>` | League standings. Same sources, 300s cache. | `{ league, source, standings: Standing[] }` |
| `GET /api/leagues` | List of leagues (8). Static, 1-day cache. | `{ leagues: League[] }` |
| `GET /api/match/<id>` | Match details: events, lineups, venue. Events come from the match day's scoreboard; lineups from ESPN's summary rosters. Match stats are NOT available from ESPN (its summary boxscore stats are season totals), so `stats` is `null`. 404 when no covered league knows the id. | `MatchDetail` |

Response shape: the `scores`/`standings`/`leagues` routes return envelopes
(`{ matches }`, `{ standings }`, `{ leagues }`); the frontend client
(`lib/api.ts`) unwraps them. On any upstream failure the routes answer
HTTP 502 — they never invent scores or tables.

Shapes are the UI-facing contract in `lib/types.ts`. Live polling on the
client is `lib/useLivePoll.ts` (30s while a match is live, 60s otherwise,
paused while the tab is hidden).
