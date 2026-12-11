"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { fetchAllScores, fetchLeagues, getToday } from "@/lib/api";
import type { League, Match } from "@/lib/types";
import { isLive } from "@/lib/types";
import { useLivePoll } from "@/lib/useLivePoll";
import MatchCard from "@/components/MatchCard";
import LeagueTabs from "@/components/LeagueTabs";
import LiveBadge from "@/components/LiveBadge";
import { LeagueLogo } from "@/components/Logos";
import { EmptyState, ErrorState, SkeletonGrid } from "@/components/States";

function sortMatches(matches: Match[]): Match[] {
  const rank = (m: Match) =>
    m.status === "live" ? 0 : m.status === "halftime" ? 1 : m.status === "scheduled" ? 2 : 3;
  return [...matches].sort(
    (a, b) => rank(a) - rank(b) || a.kickoff.localeCompare(b.kickoff),
  );
}

export default function Home() {
  const [leagueId, setLeagueId] = useState<string | null>(null);
  const [leagues, setLeagues] = useState<League[]>([]);

  const fetcher = useCallback(async (): Promise<Match[]> => {
    const [scores, leaguesRes] = await Promise.all([
      fetchAllScores({ date: getToday() }),
      fetchLeagues(),
    ]);
    setLeagues(leaguesRes);
    return scores;
  }, []);

  const { data, lastUpdated, loading, error } = useLivePoll(
    fetcher,
    (res) => (res ?? []).some(isLive),
  );

  const matches = data ?? [];

  const liveCount = matches.filter(isLive).length;
  const filtered = leagueId ? matches.filter((m) => m.leagueId === leagueId) : matches;
  const sorted = sortMatches(filtered);

  const liveCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const m of matches) {
      if (isLive(m)) counts[m.leagueId] = (counts[m.leagueId] ?? 0) + 1;
    }
    return counts;
  }, [matches]);

  // Same grouping as Matches (Fix #1): in the "All leagues" view, group
  // matches by league instead of one flat list. Groups follow the league
  // order from /api/leagues; within a group the live-first, kickoff sort
  // above is kept. A single-league tab keeps the flat grid.
  const grouped = useMemo(() => {
    if (leagueId) return null;
    const byLeague = new Map<string, Match[]>();
    for (const m of sorted) {
      const list = byLeague.get(m.leagueId) ?? [];
      list.push(m);
      byLeague.set(m.leagueId, list);
    }
    const order = new Map(leagues.map((l, i) => [l.id, i]));
    return [...byLeague.entries()].sort(
      ([a], [b]) =>
        (order.get(a) ?? Number.MAX_SAFE_INTEGER) -
          (order.get(b) ?? Number.MAX_SAFE_INTEGER) || a.localeCompare(b),
    );
  }, [sorted, leagueId, leagues]);

  const leagueName = (id: string, fallback: string) =>
    leagues.find((l) => l.id === id)?.name ?? fallback;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight">Live Results</h1>
        {liveCount > 0 && <LiveBadge />}
        {lastUpdated && (
          <span className="ml-auto text-xs text-zinc-500">
            Last updated{" "}
            {lastUpdated.toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            })}
          </span>
        )}
      </div>

      <p className="text-sm text-zinc-500">
        Today&apos;s matches — live games first. Refreshes every 30s while a
        match is live, 60s otherwise.
      </p>

      {leagues.length > 0 && (
        <LeagueTabs
          leagues={leagues}
          selectedId={leagueId}
          onSelect={setLeagueId}
          liveCounts={liveCounts}
        />
      )}

      {loading && <SkeletonGrid />}
      {error && !loading && (
        <ErrorState message={error} onRetry={() => window.location.reload()} />
      )}
      {!loading && !error && sorted.length === 0 && (
        <EmptyState
          title="No matches today"
          message={
            leagueId
              ? "No matches in this league today. Try another league."
              : "There are no matches scheduled for today."
          }
        />
      )}
      {!loading && !error && sorted.length > 0 && leagueId && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {sorted.map((m) => (
            <MatchCard key={m.id} match={m} />
          ))}
        </div>
      )}
      {!loading && !error && sorted.length > 0 && !leagueId && grouped && (
        <div className="space-y-6">
          {grouped.map(([id, group]) => (
            <section key={id} aria-label={leagueName(id, group[0].leagueName)}>
              <div className="mb-3 flex items-center gap-2 border-b border-zinc-200 pb-2 dark:border-zinc-800">
                <Link
                  href={`/league/${id}`}
                  className="flex min-w-0 items-center gap-2 hover:underline"
                >
                  <LeagueLogo leagueId={id} logo={leagues.find((l) => l.id === id)?.logo} name={leagueName(id, group[0].leagueName)} size={26} />
                  <h2 className="text-lg font-bold tracking-tight">
                    {leagueName(id, group[0].leagueName)}
                  </h2>
                </Link>
                <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                  {group.length} {group.length === 1 ? "match" : "matches"}
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {group.map((m) => (
                  <MatchCard key={m.id} match={m} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
