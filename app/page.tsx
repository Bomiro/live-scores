"use client";

import { useCallback, useMemo, useState } from "react";
import { fetchLeagues, fetchScores, getToday } from "@/lib/api";
import type { ApiResult } from "@/lib/api";
import type { League, Match } from "@/lib/types";
import { isLive } from "@/lib/types";
import { useLivePoll } from "@/lib/useLivePoll";
import MatchCard from "@/components/MatchCard";
import LeagueTabs from "@/components/LeagueTabs";
import LiveBadge from "@/components/LiveBadge";
import { DemoDataBadge, EmptyState, ErrorState, SkeletonGrid } from "@/components/States";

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
  const [leaguesDemo, setLeaguesDemo] = useState(false);

  const fetcher = useCallback(async (): Promise<ApiResult<Match[]>> => {
    const [scores, leaguesRes] = await Promise.all([
      fetchScores({ date: getToday() }),
      fetchLeagues(),
    ]);
    setLeagues(leaguesRes.data);
    setLeaguesDemo(leaguesRes.isDemo);
    return scores;
  }, []);

  const { data, lastUpdated, loading, error } = useLivePoll(
    fetcher,
    (res) => (res?.data ?? []).some(isLive),
  );

  const matches = data?.data ?? [];
  const isDemo = data?.isDemo ?? false;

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

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight">Live Results</h1>
        {liveCount > 0 && <LiveBadge />}
        {isDemo && <DemoDataBadge />}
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
      {leaguesDemo && leagues.length === 0 && (
        <p className="text-xs text-amber-700">League list is demo data.</p>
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
      {!loading && !error && sorted.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {sorted.map((m) => (
            <MatchCard key={m.id} match={m} />
          ))}
        </div>
      )}
    </div>
  );
}
