// API client for Spark's proxy routes.
//
// Contract (endpoints do not exist yet — Spark owns app/api/*):
//   GET /api/leagues                 -> League[]
//   GET /api/scores                  -> Match[]   (?league=<id>&date=YYYY-MM-DD)
//   GET /api/standings?league=<id>   -> Standing[]
//   GET /api/match/<id>              -> MatchDetail
//
// All fetches use relative /api/* paths so they work as soon as the proxy
// routes exist. Until then, fetchLeagues/fetchScores/fetchStandings/
// fetchMatchDetail fall back to the clearly-labelled placeholder data in
// lib/mock.ts and report `isDemo: true` so the UI can show a "Demo data"
// badge instead of presenting mock data as real.

import type { League, Match, MatchDetail, Standing } from "./types";
import {
  MOCK_LEAGUES,
  MOCK_MATCHES,
  MOCK_STANDINGS,
  mockMatchDetail,
} from "./mock";

export interface ApiResult<T> {
  data: T;
  /** true when the data came from lib/mock.ts because the real endpoint is not up yet */
  isDemo: boolean;
  /** true when the real endpoint answered */
  fromApi: boolean;
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

async function tryFetch<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

function unwrap<T>(payload: unknown): T {
  // Accept either a bare array/object or { data: ... } envelope.
  if (payload && typeof payload === "object" && "data" in payload) {
    return (payload as { data: T }).data;
  }
  return payload as T;
}

export async function fetchLeagues(): Promise<ApiResult<League[]>> {
  const payload = await tryFetch<unknown>("/api/leagues");
  if (payload) return { data: unwrap<League[]>(payload), isDemo: false, fromApi: true };
  return { data: MOCK_LEAGUES, isDemo: true, fromApi: false };
}

export async function fetchScores(opts?: {
  leagueId?: string;
  date?: string;
}): Promise<ApiResult<Match[]>> {
  const q = new URLSearchParams();
  if (opts?.leagueId) q.set("league", opts.leagueId);
  if (opts?.date) q.set("date", opts.date);
  const url = `/api/scores${q.toString() ? `?${q}` : ""}`;
  const payload = await tryFetch<unknown>(url);
  if (payload) return { data: unwrap<Match[]>(payload), isDemo: false, fromApi: true };

  let data = MOCK_MATCHES;
  if (opts?.leagueId) data = data.filter((m) => m.leagueId === opts.leagueId);
  if (opts?.date) data = data.filter((m) => m.date === opts.date);
  return { data, isDemo: true, fromApi: false };
}

export async function fetchStandings(leagueId: string): Promise<ApiResult<Standing[]>> {
  const payload = await tryFetch<unknown>(
    `/api/standings?league=${encodeURIComponent(leagueId)}`,
  );
  if (payload) return { data: unwrap<Standing[]>(payload), isDemo: false, fromApi: true };
  return {
    data: MOCK_STANDINGS[leagueId] ?? MOCK_STANDINGS["uefa.champions"] ?? [],
    isDemo: true,
    fromApi: false,
  };
}

export async function fetchMatchDetail(id: string): Promise<ApiResult<MatchDetail | null>> {
  const payload = await tryFetch<unknown>(`/api/match/${encodeURIComponent(id)}`);
  if (payload) return { data: unwrap<MatchDetail>(payload), isDemo: false, fromApi: true };
  return { data: mockMatchDetail(id), isDemo: true, fromApi: false };
}

/** Today's date in YYYY-MM-DD, used as the default scores filter. */
export function getToday(): string {
  return todayISO();
}
