"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { fetchMatchDetail } from "@/lib/api";
import type { MatchDetail } from "@/lib/types";
import LiveBadge from "@/components/LiveBadge";
import { LeagueLogo, TeamCrest } from "@/components/Logos";
import { EmptyState, ErrorState } from "@/components/States";

function eventIcon(type: string): string {
  switch (type) {
    case "goal":
      return "⚽";
    case "card-yellow":
      return "🟨";
    case "card-red":
      return "🟥";
    case "substitution":
      return "🔄";
    case "penalty":
      return "🎯";
    default:
      return "•";
  }
}

function StatRow({ label, home, away }: { label: string; home: number | null; away: number | null }) {
  const total = (home ?? 0) + (away ?? 0);
  const homePct = total > 0 ? Math.round(((home ?? 0) / total) * 100) : 50;
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-sm">
        <span className="font-bold tabular-nums">{home ?? "–"}</span>
        <span className="text-zinc-500">{label}</span>
        <span className="font-bold tabular-nums">{away ?? "–"}</span>
      </div>
      <div className="flex h-2 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
        <div className="bg-emerald-600" style={{ width: `${homePct}%` }} />
        <div className="flex-1 bg-zinc-400" />
      </div>
    </div>
  );
}

export default function MatchDetailClient({ id }: { id: string }) {
  const [detail, setDetail] = useState<MatchDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetchMatchDetail(id);
        if (cancelled) return;
        setDetail(res);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load match");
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
    return <ErrorState message={error} onRetry={() => window.location.reload()} />;
  }

  if (!detail) {
    return (
      <EmptyState
        title="Match not found"
        message="This match id does not exist in the current data."
      />
    );
  }

  const live = detail.status === "live" || detail.status === "halftime";
  const stats = detail.stats;

  return (
    <div className="space-y-6">
      <Link href="/" className="text-sm font-medium text-emerald-700 underline">
        ← Back to live results
      </Link>

      <div className="rounded-xl border border-zinc-200 bg-white p-5 text-center shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-2 flex items-center justify-center gap-2">
          <LeagueLogo leagueId={detail.leagueId} name={detail.leagueName} size={22} />
          <span className="text-xs font-medium uppercase tracking-wide text-zinc-500">
            {detail.leagueName}
          </span>
        </div>
        <div className="flex items-center justify-center gap-4 sm:gap-8">
          <div className="flex flex-1 flex-col items-end gap-2">
            <TeamCrest team={detail.homeTeam} size={56} />
            <p className="text-right text-lg font-extrabold sm:text-2xl">{detail.homeTeam.name}</p>
          </div>
          <div className="shrink-0">
            <p className="text-3xl font-extrabold tabular-nums sm:text-4xl">
              {detail.homeScore ?? "–"} : {detail.awayScore ?? "–"}
            </p>
            {live ? (
              <LiveBadge minute={detail.minute} />
            ) : (
              <p className="mt-1 text-sm font-semibold text-zinc-500">{detail.statusLabel}</p>
            )}
          </div>
          <div className="flex flex-1 flex-col items-start gap-2">
            <TeamCrest team={detail.awayTeam} size={56} />
            <p className="text-left text-lg font-extrabold sm:text-2xl">{detail.awayTeam.name}</p>
          </div>
        </div>
        <p className="mt-3 text-sm text-zinc-500">
          {new Date(detail.kickoff).toLocaleString([], {
            weekday: "short",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}
          {detail.venue ? ` · ${detail.venue}` : ""}
          {detail.referee ? ` · Ref: ${detail.referee}` : ""}
        </p>
      </div>

      <section>
        <h2 className="mb-3 text-lg font-bold">Events</h2>
        {detail.events.length === 0 ? (
          <p className="rounded-xl border border-dashed border-zinc-300 p-4 text-sm text-zinc-500">
            No events recorded for this match yet.
          </p>
        ) : (
          <ul className="space-y-2">
            {detail.events.map((ev) => {
              const isHome = ev.teamId === detail.homeTeam.id;
              return (
                <li
                  key={ev.id}
                  className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <span className="w-10 shrink-0 font-bold tabular-nums">{ev.minute}&apos;</span>
                  <span aria-hidden>{eventIcon(ev.type)}</span>
                  <span className="font-semibold">{ev.player}</span>
                  <span className="text-zinc-500">{ev.detail ?? ""}</span>
                  <span className="ml-auto shrink-0 text-xs font-semibold text-zinc-500">
                    {isHome ? detail.homeTeam.shortName : detail.awayTeam.shortName}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-bold">Lineups</h2>
        {detail.lineupHome.length === 0 && detail.lineupAway.length === 0 ? (
          <p className="rounded-xl border border-dashed border-zinc-300 p-4 text-sm text-zinc-500">
            Lineups are not available for this match yet.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { team: detail.homeTeam, players: detail.lineupHome },
              { team: detail.awayTeam, players: detail.lineupAway },
            ].map(({ team, players }) => (
              <div
                key={team.id}
                className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <h3 className="mb-2 flex items-center gap-2 font-bold">
                  <TeamCrest team={team} size={24} />
                  {team.name}
                </h3>
                <ul className="space-y-1.5 text-sm">
                  {players.map((p) => (
                    <li key={p.name} className="flex justify-between gap-2">
                      <span>
                        {p.number ? <span className="mr-2 text-zinc-400">{p.number}</span> : null}
                        {p.name}
                      </span>
                      <span className="text-zinc-500">{p.position}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-bold">Stats</h2>
        {!stats ? (
          <p className="rounded-xl border border-dashed border-zinc-300 p-4 text-sm text-zinc-500">
            Match stats are not available for this match yet.
          </p>
        ) : (
          <div className="space-y-3 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
            <StatRow label="Possession %" home={stats.possessionHome} away={stats.possessionAway} />
            <StatRow label="Shots" home={stats.shotsHome} away={stats.shotsAway} />
            <StatRow label="Shots on target" home={stats.shotsOnTargetHome} away={stats.shotsOnTargetAway} />
            <StatRow label="Corners" home={stats.cornersHome} away={stats.cornersAway} />
            <StatRow label="Fouls" home={stats.foulsHome} away={stats.foulsAway} />
          </div>
        )}
      </section>
    </div>
  );
}
