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

## Run it (Zuck's pages, wired to Spark's real API)

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
npm start        # serve the production build
npm test         # hits real ESPN through the route handlers
```

Pages: `/` live results, `/matches`, `/standings`, `/leagues`, `/match/[id]`.
All pages fetch real data from the relative `/api/*` proxy routes — there is
no mock fallback. When an upstream is down the UI shows an error state, not
fake data. `FOOTBALL_DATA_KEY` (optional) enables the Football-Data.org
fallback when ESPN fails.
