"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { fetchLeagues, fetchScores } from "@/lib/api";
import type { League, Match } from "@/lib/types";
import { isLive } from "@/lib/types";
import MatchCard from "@/components/MatchCard";
import { LeagueLogo } from "@/components/Logos";
import { EmptyState, ErrorState, SkeletonGrid } from "@/components/States";

export default function LeaguesPage() {
  const [leagues, setLeagues] = useState<League[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [leaguesRes, scoresRes] = await Promise.all([
          fetchLeagues(),
          fetchScores(),
        ]);
        if (cancelled) return;
        setLeagues(leaguesRes);
        setMatches(scoresRes);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load leagues");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const selected = leagues.find((l) => l.id === selectedId) ?? null;
  const selectedMatches = selected
    ? matches.filter((m) => m.leagueId === selected.id)
    : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight">Leagues</h1>
      </div>
      <p className="text-sm text-zinc-500">
        8 leagues covered. Pick a league to see its matches.
      </p>

      {loading && <SkeletonGrid count={8} />}
      {error && !loading && (
        <ErrorState message={error} onRetry={() => window.location.reload()} />
      )}
      {!loading && !error && leagues.length === 0 && (
        <EmptyState title="No leagues" message="The league list could not be loaded." />
      )}

      {!loading && !error && leagues.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {leagues.map((league) => {
            const live = matches.filter((m) => m.leagueId === league.id && isLive(m)).length;
            const total = matches.filter((m) => m.leagueId === league.id).length;
            const active = selectedId === league.id;
            return (
              <button
                key={league.id}
                type="button"
                onClick={() => setSelectedId(active ? null : league.id)}
                aria-pressed={active}
                className={`rounded-xl border p-4 text-left shadow-sm transition-colors ${
                  active
                    ? "border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40"
                    : "border-zinc-200 bg-white hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900"
                }`}
              >
                <p className="flex items-center gap-2.5 font-bold">
                  <LeagueLogo leagueId={league.id} logo={league.logo} name={league.name} size={36} />
                  {league.name}
                </p>
                <p className="text-sm text-zinc-500">{league.country}</p>
                <p className="mt-2 text-xs text-zinc-500">
                  {total} match{total === 1 ? "" : "es"} today
                  {live > 0 && <span className="ml-2 font-bold text-red-600">{live} live</span>}
                </p>
              </button>
            );
          })}
        </div>
      )}

      {selected && (
        <section className="space-y-3">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-bold">{selected.name} — matches</h2>
            <Link href="/standings" className="text-sm font-medium text-emerald-700 underline">
              View standings
            </Link>
          </div>
          {selectedMatches.length === 0 ? (
            <EmptyState
              title="No matches in this league"
              message="There are no matches for this league in the current data."
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {selectedMatches.map((m) => (
                <MatchCard key={m.id} match={m} />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
