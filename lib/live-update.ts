// lib/live-update — client-side live update (Spark's part).
// The UI (Arch) calls startLiveUpdates() and renders what onData delivers.
// No fake data: if the proxy is down we report the error and keep the last
// good snapshot on screen with its timestamp.
//
// Polling rhythm (approved by Neo):
//   - a live match is on screen  -> every 30s
//   - no live match              -> every 60s
//   - tab hidden                 -> paused, one refresh on return
// Each payload carries the fetch time so the UI can show "آخر تحديث".

import type { Match, ScoresPayload } from "./types";

export const LIVE_INTERVAL_MS = 30 * 1000;
export const IDLE_INTERVAL_MS = 60 * 1000;

export type LivePayload = ScoresPayload & { fetchedAt: string };

export interface LiveUpdateOptions {
  league?: string;
  date?: string;
  onData: (payload: LivePayload) => void;
  onError?: (err: Error, lastGood: LivePayload | null) => void;
}

export interface LiveUpdater {
  stop(): void;
  getLastGood(): LivePayload | null;
}

export function hasLiveMatch(payload: { matches?: Match[] } | null): boolean {
  const list = (payload && payload.matches) || [];
  return list.some((m) => m && m.status === "live");
}

export function startLiveUpdates(options: LiveUpdateOptions): LiveUpdater {
  const { league, date, onData, onError } = options;
  if (typeof onData !== "function") {
    throw new Error("live-update: onData callback is required");
  }

  let timer: ReturnType<typeof setTimeout> | null = null;
  let stopped = false;
  let lastGood: LivePayload | null = null;

  async function tick() {
    if (stopped || document.hidden) return;
    const params = new URLSearchParams();
    if (league) params.set("league", league);
    if (date) params.set("date", date);
    try {
      const res = await fetch(`/api/scores?${params.toString()}`);
      if (!res.ok) throw new Error(`proxy HTTP ${res.status}`);
      const payload = (await res.json()) as ScoresPayload;
      lastGood = { ...payload, fetchedAt: new Date().toISOString() };
      onData(lastGood);
    } catch (err) {
      if (typeof onError === "function") {
        onError(err as Error, lastGood);
      }
    }
    schedule();
  }

  function schedule() {
    if (timer) clearTimeout(timer);
    if (stopped) return;
    const delay = hasLiveMatch(lastGood) ? LIVE_INTERVAL_MS : IDLE_INTERVAL_MS;
    timer = setTimeout(tick, delay);
  }

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && !stopped) void tick();
  });

  void tick(); // first fetch immediately

  return {
    stop() {
      stopped = true;
      if (timer) clearTimeout(timer);
    },
    getLastGood() {
      return lastGood;
    },
  };
}
