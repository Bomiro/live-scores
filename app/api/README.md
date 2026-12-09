# `app/api/` — reserved for Spark's proxy routes

This folder is reserved for Spark's API proxy routes. **Arch (frontend) does
not implement them.**

Spark's endpoints to build here:

| Route | Purpose |
| --- | --- |
| `GET /api/scores?league=<id>&date=YYYY-MM-DD` | Live results. ESPN primary, Football-Data.org fallback, 30s server-side cache. Returns `Match[]` (see `lib/types.ts`). |
| `GET /api/standings?league=<id>` | League standings. Returns `Standing[]` (see `lib/types.ts`). |
| `GET /api/leagues` | List of leagues (8). Returns `League[]` (see `lib/types.ts`). |
| `GET /api/match/<id>` | Match details: events, lineups, stats. Returns `MatchDetail` (see `lib/types.ts`). Optional — the UI falls back to scores data. |

Response shape: return the array/object directly, or wrapped as `{ data: ... }`
— the frontend client (`lib/api.ts`) accepts both.

Until these routes exist, the frontend falls back to clearly-labelled
placeholder data in `lib/mock.ts` (shown with a "Demo data" badge) so pages
can be previewed and verified.
