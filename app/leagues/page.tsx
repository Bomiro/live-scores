"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { fetchAllScores, fetchLeagues } from "@/lib/api";
import type { League, LeagueCategory, Match } from "@/lib/types";
import { CategoryTabs } from "@/components/LeagueTabs";
import { isLive } from "@/lib/types";
import { LeagueLogo } from "@/components/Logos";
import { EmptyState, ErrorState, SkeletonGrid } from "@/components/States";
import { useLang } from "@/lib/i18n";

export default function LeaguesPage() {
  const { t } = useLang();
  const [leagues, setLeagues] = useState<League[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState<LeagueCategory | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        // fetchAllScores, not fetchScores: the latter defaults to the
        // Premier League only, so every other league showed 0 matches
        // today even on days it had games.
        const [leaguesRes, scoresRes] = await Promise.all([
          fetchLeagues(),
          fetchAllScores(),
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

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight">{t("navLeagues")}</h1>
      </div>
      <p className="text-sm text-zinc-500">
        {t("leaguesIntro", { n: leagues.length || 53 })}
      </p>

      {leagues.length > 0 && (
        <CategoryTabs leagues={leagues} category={category} onSelect={setCategory} />
      )}

      {loading && <SkeletonGrid count={8} />}
      {error && !loading && (
        <ErrorState message={error} onRetry={() => window.location.reload()} />
      )}
      {!loading && !error && leagues.length === 0 && (
        <EmptyState title={t("noLeagues")} message={t("leagueListFailed")} />
      )}

      {!loading && !error && leagues.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {leagues
            .filter((league) => category === null || league.category === category)
            .map((league) => {
            const live = matches.filter((m) => m.leagueId === league.id && isLive(m)).length;
            const total = matches.filter((m) => m.leagueId === league.id).length;
            return (
              <Link
                key={league.id}
                href={`/league/${league.id}`}
                className="rounded-xl border border-zinc-200 bg-white p-4 text-start shadow-sm transition-colors hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <p className="flex items-center gap-2.5 font-bold">
                  <LeagueLogo leagueId={league.id} logo={league.logo} name={league.name} size={36} />
                  {league.name}
                </p>
                <p className="text-sm text-zinc-500">{league.country}</p>
                <p className="mt-2 text-xs text-zinc-500">
                  {t(total === 1 ? "matchToday" : "matchesToday", { n: total })}
                  {live > 0 && (
                    <span className="ms-2 font-bold text-red-600">
                      {t("liveCount", { n: live })}
                    </span>
                  )}
                </p>
              </Link>
            );
            })}
        </div>
      )}
    </div>
  );
}
