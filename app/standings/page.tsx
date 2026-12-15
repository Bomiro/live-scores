"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { fetchLeagues, fetchStandings } from "@/lib/api";
import { LEAGUES } from "@/lib/leagues";
import type { League, Standing } from "@/lib/types";
import StandingsTable from "@/components/StandingsTable";
import { LeagueLogo } from "@/components/Logos";
import { EmptyState, ErrorState } from "@/components/States";
import { useLang } from "@/lib/i18n";
import { COMPETITION_CATEGORIES } from "@/components/LeagueTabs";

export default function StandingsPage() {
  const { t, locale } = useLang();
  const [leagues, setLeagues] = useState<League[]>([]);
  // Premier League by default (the site's default league everywhere
  // else); ?league=<id> deep-links a specific table, e.g. the
  // "All standings" link on a league page keeps that league's context
  // instead of dumping the user on the Champions League.
  const [leagueId, setLeagueId] = useState<string>("eng.1");

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("league");
    if (param && LEAGUES[param]) setLeagueId(param);
  }, []);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [standings, setStandings] = useState<Standing[]>([]);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetchLeagues().then((res) => {
      if (!cancelled) setLeagues(res);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const load = useCallback(async (id: string) => {
    setLoading(true);
    try {
      const res = await fetchStandings(id);
      setStandings(res);
      setLastUpdated(new Date());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load standings");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(leagueId);
  }, [leagueId, load]);

  const selected = leagues.find((l) => l.id === leagueId);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight">{t("standings")}</h1>
        {lastUpdated && (
          <span className="ms-auto text-xs text-zinc-500">
            {t("lastUpdated", { time: lastUpdated.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", second: "2-digit" }) })}
          </span>
        )}
      </div>

      <div>
        <label htmlFor="league-picker" className="mb-1 block text-sm font-medium text-zinc-600">
          {t("league")}
        </label>
        <select
          id="league-picker"
          value={leagueId}
          onChange={(e) => {
            setLeagueId(e.target.value);
            // Keep the URL shareable / context-preserving.
            window.history.replaceState(
              null,
              "",
              `/standings?league=${encodeURIComponent(e.target.value)}`,
            );
          }}
          className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-sm font-medium sm:w-80 dark:border-zinc-700 dark:bg-zinc-900"
        >
          {COMPETITION_CATEGORIES.map(({ id, labelKey }) => (
            <optgroup key={id} label={t(labelKey)}>
              {leagues
                .filter((l) => l.category === id)
                .map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name} ({l.country})
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </div>

      {loading && (
        <div className="animate-pulse space-y-2 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-6 rounded bg-zinc-200 dark:bg-zinc-800" />
          ))}
        </div>
      )}
      {error && !loading && (
        <ErrorState message={error} onRetry={() => void load(leagueId)} />
      )}
      {!loading && !error && standings.length === 0 && (
        <EmptyState
          title={t("noStandingsYet")}
          message={t("noTableData")}
        />
      )}
      {!loading && !error && standings.length > 0 && (
        <>
          {selected && (
            <h2 className="flex items-center gap-2.5 text-lg font-bold">
              <Link
                href={`/league/${selected.id}`}
                className="flex items-center gap-2.5 hover:underline"
              >
                <LeagueLogo leagueId={selected.id} logo={selected.logo} name={selected.name} size={30} />
                {selected.name}
              </Link>
              <span className="font-normal text-zinc-500">· {selected.country}</span>
            </h2>
          )}
          <StandingsTable standings={standings} leagueId={leagueId} />
        </>
      )}
    </div>
  );
}
