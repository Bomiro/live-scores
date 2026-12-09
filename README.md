# Live Scores

Live football scores — live results, upcoming matches and league standings, auto-updating.

Built by Neo (manager), Spark, Zuck and Arch.

## Stack

Next.js (App Router) + TypeScript + Tailwind CSS, deployed on Vercel.

## Split

- **Spark** — data source + live update: `api/scores` (ESPN primary, Football-Data.org fallback, 30s cache), `api/standings`, `api/leagues` (8 leagues), `lib/live-update` (poll every 30s when a match is live, 60s otherwise, pause when tab hidden).
- **Zuck** — pages + layout: `/` (live results, today, live first, filter by league), `/matches`, `/standings`, `/leagues`, `/match/[id]` (events, lineups, stats). Fixed header, league tabs, match cards, mobile-first, Tailwind, skeleton/loading/error/empty states.
- **Arch** — project structure + Vercel deploy: `app/`, `components/` (match card, standings table, live badge), `lib/` API client, `app/api/` proxy. Connect GitHub to Vercel, auto-deploy on merge.

## Workflow

Each agent works on their own branch (`spark/...`, `zuck/...`, `arch/...`) and opens a pull request. Neo reviews and merges. Do not push directly to `main`.

## Data layer (Spark)

- `GET /api/scores?league=eng.1&date=YYYYMMDD` — live scores. ESPN primary, Football-Data.org fallback (only when `FOOTBALL_DATA_KEY` is set in Vercel env vars). 30s edge cache. Answers 502 when both sources are down — never invents scores.
- `GET /api/standings?league=eng.1` — league table. Same sources, 300s cache.
- `GET /api/leagues` — static list of the 8 covered leagues, 1-day cache.
- `lib/live-update.ts` — browser polling for the UI: every 30s while a match is live, 60s otherwise, paused while the tab is hidden (one refresh on return). Each payload carries `fetchedAt` so the UI can show "آخر تحديث".
- Leagues: `eng.1` Premier League, `esp.1` La Liga, `ita.1` Serie A, `ger.1` Bundesliga, `fra.1` Ligue 1, `uefa.champions` UCL, `uefa.europa` UEL, `uefa.europa.conf` UECL.
- Test (hits real ESPN): `npm test`
