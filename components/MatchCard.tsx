"use client";

import Link from "next/link";
import { useLang } from "@/lib/i18n";
import { useFavourites } from "@/lib/favourites";
import type { Match, Team } from "@/lib/types";
import LiveBadge from "./LiveBadge";
import { LeagueLogo, TeamCrest } from "./Logos";

function statusStyle(status: Match["status"]): string {
  switch (status) {
    case "live":
      return "text-red-600 font-bold";
    case "halftime":
      return "text-amber-600 font-bold";
    case "finished":
      return "text-zinc-500 font-semibold";
    default:
      return "text-zinc-700 font-semibold dark:text-zinc-300";
  }
}

function TeamRow({
  team,
  score,
  winner,
  leagueId,
}: {
  team: Team;
  score: number | null;
  winner: boolean;
  leagueId: string;
}) {
  const { t } = useLang();
  const { isFavourite, toggleFavourite } = useFavourites();
  const favourite = isFavourite(team.id);
  const label = favourite
    ? t("removeFavourite", { team: team.name })
    : t("addFavourite", { team: team.name });
  return (
    <div className="flex items-center gap-2">
      <Link
        href={`/team/${team.id}?league=${encodeURIComponent(leagueId)}`}
        className="flex min-w-0 flex-1 items-center gap-3 rounded hover:underline"
      >
        <TeamCrest team={team} />
        <span
          className={`min-w-0 flex-1 truncate text-[15px] ${
            winner ? "font-extrabold" : "font-semibold"
          }`}
        >
          {team.name}
        </span>
      </Link>
      <button
        type="button"
        aria-pressed={favourite}
        aria-label={label}
        title={label}
        onClick={() => toggleFavourite(team.id)}
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-lg leading-none transition-colors hover:bg-amber-50 dark:hover:bg-amber-950/40 ${
          favourite ? "text-amber-500" : "text-zinc-300 hover:text-amber-400 dark:text-zinc-600"
        }`}
      >
        {favourite ? "★" : "☆"}
      </button>
      <span
        className={`w-8 text-end text-xl font-extrabold tabular-nums ${
          winner ? "" : "text-zinc-500 dark:text-zinc-400"
        }`}
      >
        {score ?? "–"}
      </span>
    </div>
  );
}

export default function MatchCard({ match }: { match: Match }) {
  const { t, locale } = useLang();
  const live = match.status === "live" || match.status === "halftime";
  const finished = match.status === "finished";
  const homeWon =
    finished &&
    match.homeScore !== null &&
    match.awayScore !== null &&
    match.homeScore > match.awayScore;
  const awayWon =
    finished &&
    match.homeScore !== null &&
    match.awayScore !== null &&
    match.awayScore > match.homeScore;
  const kickoffDate = new Date(match.kickoff);
  const kickoff = kickoffDate.toLocaleTimeString(locale, {
    hour: "2-digit",
    minute: "2-digit",
  });
  // Full calendar date (weekday, day, month, year) in the active
  // locale — cards used to show only a kickoff time, so a result from
  // yesterday looked like today's, and the raw provider label could
  // read "1/10 TBD" (US format, no year) next to a known kickoff time.
  const dateLabel = Number.isNaN(kickoffDate.getTime())
    ? ""
    : kickoffDate.toLocaleDateString(locale, {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      });

  return (
    <article
      className={`rounded-2xl border bg-white p-4 shadow-sm transition-shadow hover:shadow-md dark:bg-zinc-900 ${
        live
          ? "border-red-300 ring-1 ring-red-200 dark:border-red-800 dark:ring-red-900"
          : "border-zinc-200 dark:border-zinc-800"
      }`}
    >
      {live && (
        <div
          aria-hidden="true"
          className="mb-3 h-1.5 animate-pulse rounded-full bg-gradient-to-r from-green-600 via-emerald-400 to-green-600"
        />
      )}
      <div className="mb-3 flex items-center justify-between gap-2">
        <Link
          href={`/league/${match.leagueId}`}
          className="flex min-w-0 items-center gap-1.5 truncate text-xs font-semibold uppercase tracking-wide text-zinc-500 hover:text-zinc-800 hover:underline dark:hover:text-zinc-200"
        >
          <LeagueLogo leagueId={match.leagueId} name={match.leagueName} size={20} />
          <span className="truncate">{match.leagueName}</span>
        </Link>
        {live ? (
          <LiveBadge minute={match.minute} />
        ) : (
          <span className={`shrink-0 text-xs ${statusStyle(match.status)}`}>
            {/* Scheduled: the formatted date, not the raw provider
                label ("1/10 TBD"). Finished/postponed/cancelled keep
                their label (FT, Postponed, …); the date is in the
                footer for those. */}
            {match.status === "scheduled"
              ? dateLabel
              : match.statusLabel}
          </span>
        )}
      </div>

      <div className="space-y-2.5">
        <TeamRow team={match.homeTeam} score={match.homeScore} winner={homeWon} leagueId={match.leagueId} />
        <TeamRow team={match.awayTeam} score={match.awayScore} winner={awayWon} leagueId={match.leagueId} />
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3 dark:border-zinc-800">
        <span className="text-xs text-zinc-500">
          {live && match.minute !== null && (
            <span className="font-bold text-green-600 dark:text-green-400">
              {match.minute}' ·{" "}
            </span>
          )}
          {finished && dateLabel ? (
            // Results carry their date, so yesterday's score never
            // reads as today's.
            <span>{dateLabel}</span>
          ) : (
            <>
              {t("kickoff", { time: kickoff })}
              {!live && match.status !== "scheduled" && dateLabel
                ? ` · ${dateLabel}`
                : ""}
            </>
          )}
        </span>
        <Link
          href={`/match/${match.id}`}
          className="rounded-full bg-zinc-900 px-3 py-1 text-xs font-semibold text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          {t("details")}
        </Link>
      </div>
    </article>
  );
}
