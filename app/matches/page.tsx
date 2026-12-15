"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { fetchAllScores, fetchLeagues, fetchScores } from "@/lib/api";
import type { League, Match } from "@/lib/types";
import { isLive } from "@/lib/types";
import { useLivePoll } from "@/lib/useLivePoll";
import MatchCard from "@/components/MatchCard";
import MatchFilters from "@/components/MatchFilters";
import { hasFavouriteTeam, matchMatchesQuery, useFavourites } from "@/lib/favourites";
import LeagueTabs from "@/components/LeagueTabs";
import { LeagueLogo } from "@/components/Logos";
import { EmptyState, ErrorState, SkeletonGrid } from "@/components/States";
import { useLang } from "@/lib/i18n";

function dateLabel(
  iso: string,
  today: string,
  tomorrow: string,
  labels: { today: string; tomorrow: string },
  locale: string,
): string {
  const d = new Date(`${iso}T12:00:00`);
  if (iso === today) return labels.today;
  if (iso === tomorrow) return labels.tomorrow;
  return d.toLocaleDateString(locale, { weekday: "long", month: "short", day: "numeric" });
}

function shiftDate(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export default function MatchesPage() {
  const { t, locale } = useLang();
  const dayLabels = { today: t("today"), tomorrow: t("tomorrow") };
  const [leagueId, setLeagueId] = useState<string | null>(null);
  // Date is set in an effect (not during render) so prerendering stays
  // deterministic — Next 16 forbids reading the current time during render.
  const [date, setDate] = useState<string>("");
  const [today, setToday] = useState<string>("");
  const [leagues, setLeagues] = useState<League[]>([]);
  const [query, setQuery] = useState("");
  const [liveOnly, setLiveOnly] = useState(false);
  const [favouritesOnly, setFavouritesOnly] = useState(false);
  const { favourites } = useFavourites();

  useEffect(() => {
    setToday(new Date().toISOString().slice(0, 10));
    setDate(new Date().toISOString().slice(0, 10));
  }, []);

  const tomorrow = useMemo(
    () => (today ? shiftDate(today, 1) : ""),
    [today],
  );

  const fetcher = useCallback(async (): Promise<Match[]> => {
    if (!date) return [];
    // Selected non-featured competitions are fetched on demand (see
    // Home); fetchAllScores alone only polls the featured ones.
    const [scores, leaguesRes, selected] = await Promise.all([
      fetchAllScores({ date }),
      fetchLeagues(),
      leagueId
        ? fetchScores({ leagueId, date }).catch(() => [] as Match[])
        : Promise.resolve([] as Match[]),
    ]);
    setLeagues(leaguesRes);
    const seen = new Set(scores.map((m) => m.id));
    return [...scores, ...selected.filter((m) => !seen.has(m.id))];
  }, [date, leagueId]);

  const { data, lastUpdated, loading, error } = useLivePoll(
    fetcher,
    (res) => (res ?? []).some(isLive),
  );

  const matches = data ?? [];

  const filtersActive = query.trim() !== "" || liveOnly || favouritesOnly;
  const filtered = matches.filter(
    (m) =>
      (!leagueId || m.leagueId === leagueId) &&
      (!liveOnly || isLive(m)) &&
      (!favouritesOnly || hasFavouriteTeam(m, favourites)) &&
      matchMatchesQuery(m, query),
  );
  const liveTotal = matches.filter(isLive).length;
  const sorted = useMemo(
    () =>
      [...filtered].sort(
        (a, b) =>
          // Favourite teams first, then live-first, then kickoff.
          (hasFavouriteTeam(b, favourites) ? 1 : 0) -
            (hasFavouriteTeam(a, favourites) ? 1 : 0) ||
          (isLive(b) ? 1 : 0) - (isLive(a) ? 1 : 0) ||
          a.kickoff.localeCompare(b.kickoff),
      ),
    // filtered is rebuilt every render; favourites is the real input.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [matches, leagueId, query, liveOnly, favouritesOnly, favourites],
  );

  // Fix #1: in the "All leagues" view, group matches by league instead of
  // one flat time-sorted list, so Europa and Conference matches no longer
  // interleave. Groups follow the league order from /api/leagues; within a
  // group the live-first, kickoff sort above is kept. A single-league tab
  // keeps the flat grid.
  const grouped = useMemo(() => {
    if (leagueId) return null;
    const byLeague = new Map<string, Match[]>();
    for (const m of sorted) {
      const list = byLeague.get(m.leagueId) ?? [];
      list.push(m);
      byLeague.set(m.leagueId, list);
    }
    const order = new Map(leagues.map((l, i) => [l.id, i]));
    // Leagues holding a favourite team come first (the favourite match
    // is already first inside its group), then the usual league order.
    const favGroup = (group: Match[]) =>
      group.some((m) => hasFavouriteTeam(m, favourites)) ? 0 : 1;
    return [...byLeague.entries()].sort(
      ([a, groupA], [b, groupB]) =>
        favGroup(groupA) - favGroup(groupB) ||
        (order.get(a) ?? Number.MAX_SAFE_INTEGER) -
          (order.get(b) ?? Number.MAX_SAFE_INTEGER) ||
        a.localeCompare(b),
    );
  }, [sorted, leagueId, leagues, favourites]);

  const leagueName = (id: string, fallback: string) =>
    leagues.find((l) => l.id === id)?.name ?? fallback;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight">{t("allMatches")}</h1>
        {lastUpdated && (
          <span className="ms-auto text-xs text-zinc-500">
            {t("lastUpdated", { time: lastUpdated.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", second: "2-digit" }) })}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setDate(shiftDate(date, -1))}
          className="rounded-full border border-zinc-300 px-3 py-1.5 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
          aria-label={t("prevDay")}
        >
          {t("prev")}
        </button>
        <input
          type="date"
          value={date}
          onChange={(e) => e.target.value && setDate(e.target.value)}
          className="rounded-full border border-zinc-300 bg-white px-3 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-900"
          aria-label={t("matchDate")}
        />
        <button
          type="button"
          onClick={() => setDate(shiftDate(date, 1))}
          className="rounded-full border border-zinc-300 px-3 py-1.5 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
          aria-label={t("nextDay")}
        >
          {t("next")}
        </button>
        <span className="text-sm font-semibold">{date ? dateLabel(date, today, tomorrow, dayLabels, locale) : ""}</span>
        <button
          type="button"
          onClick={() => today && setDate(today)}
          className="rounded-full bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white dark:bg-white dark:text-zinc-900"
        >
          {t("today")}
        </button>
      </div>

      <MatchFilters
        query={query}
        onQueryChange={setQuery}
        liveOnly={liveOnly}
        onLiveOnlyChange={setLiveOnly}
        liveCount={liveTotal}
        favouritesOnly={favouritesOnly}
        onFavouritesOnlyChange={setFavouritesOnly}
        favouritesCount={favourites.length}
      />

      {leagues.length > 0 && (
        <LeagueTabs leagues={leagues} selectedId={leagueId} onSelect={setLeagueId} />
      )}
      {loading && <SkeletonGrid />}
      {error && !loading && (
        <ErrorState message={error} onRetry={() => window.location.reload()} />
      )}
      {!loading && !error && date && sorted.length === 0 && (
        <EmptyState
          title={
            filtersActive
              ? t("noFilterResults")
              : // "No matches today/tomorrow", not "No matches on today";
            // other dates keep the full calendar date.
            date === today
              ? t("noMatchesToday")
              : date === tomorrow
                ? t("noMatchesTomorrow")
                : t("noMatchesOn", {
                    date: new Date(`${date}T12:00:00`).toLocaleDateString(
                      locale,
                      { weekday: "long", month: "long", day: "numeric", year: "numeric" },
                    ),
                  })
          }
          message={filtersActive ? t("noFilterResultsMsg") : t("tryAnother")}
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
                  {group.length} {group.length === 1 ? t("match") : t("matches")}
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
