import Link from "next/link";
import type { Match } from "@/lib/types";
import LiveBadge from "./LiveBadge";

function statusStyle(status: Match["status"]): string {
  switch (status) {
    case "live":
      return "text-red-600 font-bold";
    case "halftime":
      return "text-amber-600 font-bold";
    case "finished":
      return "text-zinc-500 font-semibold";
    default:
      return "text-zinc-700 font-semibold";
  }
}

export default function MatchCard({ match }: { match: Match }) {
  const live = match.status === "live" || match.status === "halftime";
  const score =
    match.homeScore !== null && match.awayScore !== null
      ? `${match.homeScore} - ${match.awayScore}`
      : "vs";

  return (
    <article className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="truncate text-xs font-medium uppercase tracking-wide text-zinc-500">
          {match.leagueName}
        </span>
        {live ? (
          <LiveBadge minute={match.minute} />
        ) : (
          <span className={`text-xs ${statusStyle(match.status)}`}>{match.statusLabel}</span>
        )}
      </div>

      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-sm font-semibold">{match.homeTeam.name}</span>
            <span className="text-base font-bold tabular-nums">
              {match.homeScore ?? "–"}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-sm font-semibold">{match.awayTeam.name}</span>
            <span className="text-base font-bold tabular-nums">
              {match.awayScore ?? "–"}
            </span>
          </div>
        </div>
        <div className="hidden text-center text-xs text-zinc-500 sm:block">
          <div className="font-semibold text-zinc-700 dark:text-zinc-300">{score}</div>
          <div>{new Date(match.kickoff).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</div>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between">
        <span className="text-xs text-zinc-500">
          {new Date(match.kickoff).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </span>
        <Link
          href={`/match/${match.id}`}
          className="rounded-full bg-zinc-900 px-3 py-1 text-xs font-semibold text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          Details
        </Link>
      </div>
    </article>
  );
}
