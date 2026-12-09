import Link from "next/link";
import type { Match, Team } from "@/lib/types";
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
      return "text-zinc-700 font-semibold dark:text-zinc-300";
  }
}

function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

function TeamCrest({ team }: { team: Team }) {
  if (team.crest) {
    return (
      // Plain <img>: crests come from ESPN / Football-Data CDNs, no next/image remote config needed.
      <img
        src={team.crest}
        alt={`${team.name} logo`}
        width={36}
        height={36}
        loading="lazy"
        className="h-9 w-9 shrink-0 rounded-full bg-white object-contain p-0.5 ring-1 ring-zinc-200 dark:bg-zinc-800 dark:ring-zinc-700"
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-zinc-200 text-[11px] font-bold text-zinc-600 ring-1 ring-zinc-300 dark:bg-zinc-700 dark:text-zinc-200 dark:ring-zinc-600"
    >
      {initials(team.shortName || team.name)}
    </span>
  );
}

function TeamRow({
  team,
  score,
  winner,
}: {
  team: Team;
  score: number | null;
  winner: boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      <TeamCrest team={team} />
      <span
        className={`min-w-0 flex-1 truncate text-[15px] ${
          winner ? "font-extrabold" : "font-semibold"
        }`}
      >
        {team.name}
      </span>
      <span
        className={`w-8 text-right text-xl font-extrabold tabular-nums ${
          winner ? "" : "text-zinc-500 dark:text-zinc-400"
        }`}
      >
        {score ?? "–"}
      </span>
    </div>
  );
}

export default function MatchCard({ match }: { match: Match }) {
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
  const kickoff = new Date(match.kickoff).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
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
        <span className="truncate text-xs font-semibold uppercase tracking-wide text-zinc-500">
          {match.leagueName}
        </span>
        {live ? (
          <LiveBadge minute={match.minute} />
        ) : (
          <span className={`shrink-0 text-xs ${statusStyle(match.status)}`}>
            {match.statusLabel}
          </span>
        )}
      </div>

      <div className="space-y-2.5">
        <TeamRow team={match.homeTeam} score={match.homeScore} winner={homeWon} />
        <TeamRow team={match.awayTeam} score={match.awayScore} winner={awayWon} />
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3 dark:border-zinc-800">
        <span className="text-xs text-zinc-500">
          {live && match.minute !== null && (
            <span className="font-bold text-green-600 dark:text-green-400">
              {match.minute}' ·{" "}
            </span>
          )}
          Kickoff {kickoff}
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
