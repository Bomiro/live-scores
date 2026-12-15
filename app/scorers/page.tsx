"use client";

// Top scorers + assists page (Arch's frontend, Spark's /api/scorers).
// League picker like Standings; goals/assists tabs; team crest links
// to the team page. Names stay as the data feed returns them.

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  fetchLeagues,
  fetchScorers,
  type PlayerLeader,
  type ScorersPayload,
} from "@/lib/api";
import { LEAGUES } from "@/lib/leagues";
import type { League } from "@/lib/types";
import { LeagueLogo, TeamCrest } from "@/components/Logos";
import { EmptyState, ErrorState } from "@/components/States";
import { useLang } from "@/lib/i18n";
import { COMPETITION_CATEGORIES } from "@/components/LeagueTabs";

type Tab = "goals" | "assists";

export default function ScorersPage() {
  const { t } = useLang();
  const [leagues, setLeagues] = useState<League[]>([]);
  const [leagueId, setLeagueId] = useState<string>("eng.1");
  const [tab, setTab] = useState<Tab>("goals");
  const [payload, setPayload] = useState<ScorersPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("league");
    if (param && LEAGUES[param]) setLeagueId(param);
    let cancelled = false;
    void fetchLeagues()
      .then((res) => {
        if (!cancelled) setLeagues(res);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const load = useCallback(async (id: string) => {
    setLoading(true);
    try {
      const res = await fetchScorers(id, 20);
      setPayload(res);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load scorers");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(leagueId);
  }, [leagueId, load]);

  const selected = leagues.find((l) => l.id === leagueId);
  const rows: PlayerLeader[] =
    tab === "goals" ? payload?.scorers ?? [] : payload?.assists ?? [];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">
          ⚽ {t("scorers")}
        </h1>
        <p className="mt-1 text-sm text-zinc-500">{t("scorersIntro")}</p>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label
            htmlFor="scorers-league-picker"
            className="mb-1 block text-sm font-medium text-zinc-600"
          >
            {t("league")}
          </label>
          <select
            id="scorers-league-picker"
            value={leagueId}
            onChange={(e) => {
              setLeagueId(e.target.value);
              window.history.replaceState(
                null,
                "",
                `/scorers?league=${encodeURIComponent(e.target.value)}`,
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
        <div
          className="flex overflow-hidden rounded-full border border-zinc-300 text-sm font-semibold dark:border-zinc-700"
          role="group"
          aria-label={`${t("goals")} / ${t("assists")}`}
        >
          {(["goals", "assists"] as const).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => setTab(code)}
              aria-pressed={tab === code}
              className={`px-4 py-2 ${
                tab === code
                  ? "bg-emerald-700 text-white"
                  : "bg-white text-zinc-600 hover:bg-zinc-100 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
              }`}
            >
              {t(code)}
            </button>
          ))}
        </div>
      </div>

      {selected && (
        <h2 className="flex flex-wrap items-center gap-2.5 text-lg font-bold">
          <Link
            href={`/league/${selected.id}`}
            className="flex items-center gap-2.5 hover:underline"
          >
            <LeagueLogo
              leagueId={selected.id}
              logo={selected.logo}
              name={selected.name}
              size={30}
            />
            {selected.name}
          </Link>
          {payload?.season ? (
            <span className="text-sm font-normal text-zinc-500">
              · {payload.season}
            </span>
          ) : null}
        </h2>
      )}

      {loading && (
        <div className="animate-pulse space-y-2 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-6 rounded bg-zinc-200 dark:bg-zinc-800"
            />
          ))}
        </div>
      )}
      {error && !loading && (
        <ErrorState message={error} onRetry={() => void load(leagueId)} />
      )}
      {!loading && !error && rows.length === 0 && (
        <EmptyState title={t("noScorers")} message={t("noScorersMsg")} />
      )}
      {!loading && !error && rows.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500 dark:border-zinc-800">
                <th className="px-3 py-2.5 text-start font-semibold">#</th>
                <th className="px-3 py-2.5 text-start font-semibold">
                  {t("player")}
                </th>
                <th className="px-3 py-2.5 text-start font-semibold">
                  {t("team")}
                </th>
                <th className="px-3 py-2.5 text-center font-semibold">
                  {t("appearancesShort")}
                </th>
                <th
                  className={`px-3 py-2.5 text-center font-semibold ${
                    tab === "goals" ? "text-emerald-700 dark:text-emerald-400" : ""
                  }`}
                >
                  {t("goals")}
                </th>
                <th
                  className={`px-3 py-2.5 text-center font-semibold ${
                    tab === "assists"
                      ? "text-emerald-700 dark:text-emerald-400"
                      : ""
                  }`}
                >
                  {t("assists")}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={`${row.playerId}-${row.rank}`}
                  className="border-b border-zinc-100 last:border-0 hover:bg-zinc-50 dark:border-zinc-800/60 dark:hover:bg-zinc-800/50"
                >
                  <td className="px-3 py-2.5 font-bold tabular-nums text-zinc-500">
                    {row.rank}
                  </td>
                  <td className="px-3 py-2.5 font-semibold">
                    {row.name}
                    {row.jersey != null ? (
                      <span className="ms-2 text-xs font-normal text-zinc-400">
                        #{row.jersey}
                      </span>
                    ) : null}
                  </td>
                  <td className="px-3 py-2.5">
                    <Link
                      href={`/team/${row.team.id}?league=${encodeURIComponent(leagueId)}`}
                      className="flex items-center gap-2 hover:underline"
                    >
                      <TeamCrest team={row.team} size={24} />
                      <span className="truncate">{row.team.name}</span>
                    </Link>
                  </td>
                  <td className="px-3 py-2.5 text-center tabular-nums text-zinc-500">
                    {row.appearances ?? "–"}
                  </td>
                  <td
                    className={`px-3 py-2.5 text-center tabular-nums ${
                      tab === "goals"
                        ? "text-base font-extrabold text-emerald-700 dark:text-emerald-400"
                        : "font-semibold"
                    }`}
                  >
                    {row.goals}
                  </td>
                  <td
                    className={`px-3 py-2.5 text-center tabular-nums ${
                      tab === "assists"
                        ? "text-base font-extrabold text-emerald-700 dark:text-emerald-400"
                        : "font-semibold"
                    }`}
                  >
                    {row.assists}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
