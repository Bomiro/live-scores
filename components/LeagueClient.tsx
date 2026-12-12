"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { fetchLeagueDetail } from "@/lib/api";
import type { LeaguePayload, Match } from "@/lib/types";
import { isLive } from "@/lib/types";
import MatchCard from "@/components/MatchCard";
import StandingsTable from "@/components/StandingsTable";
import { LeagueLogo } from "@/components/Logos";
import { EmptyState, ErrorState } from "@/components/States";
import { useLang } from "@/lib/i18n";

function MatchGrid({ matches }: { matches: Match[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {matches.map((m) => (
        <MatchCard key={m.id} match={m} />
      ))}
    </div>
  );
}

export default function LeagueClient({ id }: { id: string }) {
  const { t } = useLang();
  const [detail, setDetail] = useState<LeaguePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetchLeagueDetail(id);
        if (cancelled) return;
        setDetail(res);
      } catch (e) {
        if (!cancelled)
          setError(e instanceof Error ? e.message : "Failed to load league");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-8 w-48 rounded bg-zinc-200 dark:bg-zinc-800" />
        <div className="h-40 rounded-xl bg-zinc-200 dark:bg-zinc-800" />
        <div className="h-32 rounded-xl bg-zinc-200 dark:bg-zinc-800" />
      </div>
    );
  }

  if (error) {
    return (
      <ErrorState message={error} onRetry={() => window.location.reload()} />
    );
  }

  if (!detail) {
    return (
      <EmptyState
        title={t("leagueNotFound")}
        message={t("leagueNotFoundMsg")}
      />
    );
  }

  const { league, standings, results } = detail;
  // The API's `upcoming` includes live matches (they kicked off
  // earliest); a match being played now is not "upcoming", so it gets
  // its own section instead of sitting under Upcoming fixtures.
  const liveNow = detail.upcoming.filter(isLive);
  const upcoming = detail.upcoming.filter((m) => !isLive(m));

  return (
    <div className="space-y-6">
      <Link href="/" className="text-sm font-medium text-emerald-700 underline">
        {t("backToLive")}
      </Link>

      <div className="flex flex-wrap items-center gap-4">
        <LeagueLogo leagueId={league.id} logo={league.logo} name={league.name} size={64} />
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            {league.name}
          </h1>
          <p className="mt-1 text-sm text-zinc-500">{league.country}</p>
        </div>
        <Link
          href={`/standings?league=${encodeURIComponent(league.id)}`}
          className="ms-auto text-sm font-medium text-emerald-700 underline"
        >
          {t("allStandings")}
        </Link>
      </div>

      <section>
        <h2 className="mb-3 text-lg font-bold">{t("standings")}</h2>
        <StandingsTable standings={standings} leagueId={league.id} />
      </section>

      {liveNow.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-bold">
            {t("liveNow")}{" "}
            <span className="text-sm font-semibold text-red-600">
              ({liveNow.length})
            </span>
          </h2>
          <MatchGrid matches={liveNow} />
        </section>
      )}

      <section>
        <h2 className="mb-3 text-lg font-bold">
          {t("upcomingFixtures")}{" "}
          <span className="text-sm font-semibold text-zinc-500">
            ({upcoming.length})
          </span>
        </h2>
        {upcoming.length === 0 ? (
          <p className="rounded-xl border border-dashed border-zinc-300 p-4 text-sm text-zinc-500">
            {t("noFixturesLeague")}
          </p>
        ) : (
          <MatchGrid matches={upcoming} />
        )}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-bold">
          {t("results")}{" "}
          <span className="text-sm font-semibold text-zinc-500">
            ({results.length})
          </span>
        </h2>
        {results.length === 0 ? (
          <p className="rounded-xl border border-dashed border-zinc-300 p-4 text-sm text-zinc-500">
            {t("noResultsLeague")}
          </p>
        ) : (
          <MatchGrid matches={results} />
        )}
      </section>
    </div>
  );
}
