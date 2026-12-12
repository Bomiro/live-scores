"use client";

import Link from "next/link";
import { formLetter, useLang } from "@/lib/i18n";
import type { Standing } from "@/lib/types";
import { TeamCrest } from "./Logos";

const FORM_COLOR: Record<string, string> = {
  W: "bg-emerald-500 text-white",
  D: "bg-zinc-400 text-white",
  L: "bg-red-500 text-white",
};

export default function StandingsTable({
  standings,
  leagueId,
}: {
  standings: Standing[];
  /** Competition the table is for — passed through to team links. */
  leagueId?: string;
}) {
  const { lang, t } = useLang();
  if (standings.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-zinc-300 p-6 text-center text-sm text-zinc-500">
        {t("noStandingsLeague")}
      </p>
    );
  }
  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
      <table className="w-full min-w-[640px] text-sm">
        <thead>
          <tr className="border-b border-zinc-200 text-start text-xs uppercase tracking-wide text-zinc-500 dark:border-zinc-800">
            <th className="px-3 py-3 font-medium">#</th>
            <th className="px-3 py-3 font-medium">{t("team")}</th>
            <th className="px-2 py-3 text-center font-medium">{t("playedShort")}</th>
            <th className="px-2 py-3 text-center font-medium">{t("wonShort")}</th>
            <th className="px-2 py-3 text-center font-medium">{t("drawnShort")}</th>
            <th className="px-2 py-3 text-center font-medium">{t("lostShort")}</th>
            <th className="px-2 py-3 text-center font-medium">{t("gfShort")}</th>
            <th className="px-2 py-3 text-center font-medium">{t("gaShort")}</th>
            <th className="px-2 py-3 text-center font-medium">{t("gdShort")}</th>
            <th className="px-2 py-3 text-center font-medium">{t("ptsShort")}</th>
            <th className="hidden px-3 py-3 text-center font-medium md:table-cell">{t("form")}</th>
          </tr>
        </thead>
        <tbody>
          {standings.map((row) => (
            <tr
              key={row.team.id}
              className="border-b border-zinc-100 last:border-0 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800/50"
            >
              <td className="px-3 py-2.5 font-semibold tabular-nums">{row.position}</td>
              <td className="px-3 py-2.5">
                <Link
                  href={
                    leagueId
                      ? `/team/${row.team.id}?league=${encodeURIComponent(leagueId)}`
                      : `/team/${row.team.id}`
                  }
                  className="flex items-center gap-2.5 font-semibold hover:underline"
                >
                  <TeamCrest team={row.team} size={28} />
                  <span className="min-w-0 truncate">{row.team.name}</span>
                </Link>
              </td>
              <td className="px-2 py-2.5 text-center tabular-nums">{row.played}</td>
              <td className="px-2 py-2.5 text-center tabular-nums">{row.won}</td>
              <td className="px-2 py-2.5 text-center tabular-nums">{row.drawn}</td>
              <td className="px-2 py-2.5 text-center tabular-nums">{row.lost}</td>
              <td className="px-2 py-2.5 text-center tabular-nums">{row.goalsFor}</td>
              <td className="px-2 py-2.5 text-center tabular-nums">{row.goalsAgainst}</td>
              <td className="px-2 py-2.5 text-center tabular-nums">{row.goalDifference}</td>
              <td className="px-2 py-2.5 text-center font-bold tabular-nums">{row.points}</td>
              <td className="hidden px-3 py-2.5 md:table-cell">
                <span className="flex justify-center gap-1">
                  {(row.form ?? []).map((f, i) => (
                    <span
                      key={i}
                      className={`flex h-5 w-5 items-center justify-center rounded text-[10px] font-bold ${FORM_COLOR[f] ?? "bg-zinc-300"}`}
                    >
                      {formLetter(lang, f)}
                    </span>
                  ))}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
