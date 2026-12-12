"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { fetchTeamDetail } from "@/lib/api";
import type { Match, TeamPayload } from "@/lib/types";
import { isLive } from "@/lib/types";
import MatchCard from "@/components/MatchCard";
import { LeagueLogo, TeamCrest } from "@/components/Logos";
import { EmptyState, ErrorState } from "@/components/States";
import { formLetter, useLang } from "@/lib/i18n";

function MatchGrid({ matches }: { matches: Match[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {matches.map((m) => (
        <MatchCard key={m.id} match={m} />
      ))}
    </div>
  );
}

export default function TeamClient({
  id,
  leagueId,
}: {
  id: string;
  /** Competition the user clicked from; omitted, the API uses the team's default league. */
  leagueId?: string;
}) {
  const { lang, t } = useLang();
  const [detail, setDetail] = useState<TeamPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetchTeamDetail(id, leagueId);
        if (cancelled) return;
        setDetail(res);
      } catch (e) {
        if (!cancelled)
          setError(e instanceof Error ? e.message : "Failed to load team");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, leagueId]);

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
        title={t("teamNotFound")}
        message={t("teamNotFoundMsg")}
      />
    );
  }

  const { team, league, standing, results } = detail;
  // A match being played now is not "upcoming" (same split as the
  // league page).
  const liveNow = detail.upcoming.filter(isLive);
  const upcoming = detail.upcoming.filter((m) => !isLive(m));

  return (
    <div className="space-y-6">
      <Link href="/" className="text-sm font-medium text-emerald-700 underline">
        {t("backToLive")}
      </Link>

      <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-center gap-4">
          <TeamCrest team={team} size={72} />
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              {team.name}
            </h1>
            {team.nickname && (
              <p className="text-sm text-zinc-500">
                {team.nickname}
                {team.location ? ` · ${team.location}` : ""}
              </p>
            )}
            <p className="mt-1">
              <Link
                href={`/league/${league.id}`}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:underline"
              >
                <LeagueLogo leagueId={league.id} logo={league.logo} name={league.name} size={20} />
                {league.name} · {league.country}
              </Link>
            </p>
            <p className="mt-1 text-sm text-zinc-500">
              {standing
                ? t("positionLine", {
                    position:
                      lang === "ar"
                        ? standing.position
                        : `${standing.position}${ordinalSuffix(standing.position)}`,
                    points: standing.points,
                    played: standing.played,
                  })
                : (team.standingSummary ?? "")}
            </p>
          </div>
        </div>
        {standing?.form && standing.form.length > 0 && (
          <p className="mt-4 flex items-center gap-1.5 text-sm">
            <span className="font-semibold text-zinc-500">{t("form")}</span>
            {standing.form.map((f, i) => (
              <span
                key={i}
                className={`flex h-6 w-6 items-center justify-center rounded text-xs font-bold text-white ${
                  f === "W"
                    ? "bg-emerald-500"
                    : f === "D"
                      ? "bg-zinc-400"
                      : "bg-red-500"
                }`}
              >
                {formLetter(lang, f)}
              </span>
            ))}
          </p>
        )}
      </div>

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
            {t("noUpcoming")}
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
            {t("noResultsTeam")}
          </p>
        ) : (
          <MatchGrid matches={results} />
        )}
      </section>
    </div>
  );
}

function ordinalSuffix(n: number): string {
  if (n % 100 >= 11 && n % 100 <= 13) return "th";
  switch (n % 10) {
    case 1:
      return "st";
    case 2:
      return "nd";
    case 3:
      return "rd";
    default:
      return "th";
  }
}
