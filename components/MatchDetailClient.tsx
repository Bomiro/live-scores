"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { fetchMatchDetail } from "@/lib/api";
import type { LineupPlayer, MatchDetail } from "@/lib/types";
import LiveBadge from "@/components/LiveBadge";
import { LeagueLogo, TeamCrest } from "@/components/Logos";
import { EmptyState, ErrorState } from "@/components/States";
import { useLang } from "@/lib/i18n";
import WhereToWatch from "@/components/WhereToWatch";
import PitchLineup from "@/components/PitchLineup";
import { canDrawPitch } from "@/lib/formation";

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
  const { t, locale } = useLang();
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
        title={t("matchNotFound")}
        message={t("matchNotFoundMsg")}
      />
    );
  }

  const live = detail.status === "live" || detail.status === "halftime";
  const stats = detail.stats;

  return (
    <div className="space-y-6">
      <Link href="/" className="text-sm font-medium text-emerald-700 underline">
        {t("backToLive")}
      </Link>

      <div className="rounded-xl border border-zinc-200 bg-white p-5 text-center shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-2 flex items-center justify-center gap-2">
          <Link
            href={`/league/${detail.leagueId}`}
            className="flex items-center gap-2 hover:underline"
          >
            <LeagueLogo leagueId={detail.leagueId} name={detail.leagueName} size={22} />
            <span className="text-xs font-medium uppercase tracking-wide text-zinc-500">
              {detail.leagueName}
            </span>
          </Link>
        </div>
        <div className="flex items-center justify-center gap-4 sm:gap-8">
          <div className="flex flex-1 flex-col items-end gap-2">
            <Link href={`/team/${detail.homeTeam.id}?league=${encodeURIComponent(detail.leagueId)}`} className="flex flex-col items-end gap-2 hover:underline">
              <TeamCrest team={detail.homeTeam} size={56} />
              <p className="text-end text-lg font-extrabold sm:text-2xl">{detail.homeTeam.name}</p>
            </Link>
          </div>
          <div className="shrink-0">
            <p className="text-3xl font-extrabold tabular-nums sm:text-4xl">
              {detail.homeScore ?? "–"} : {detail.awayScore ?? "–"}
            </p>
            {live ? (
              <LiveBadge minute={detail.minute} />
            ) : detail.status !== "scheduled" ? (
              // Scheduled matches show their full date/time below;
              // the raw provider label can read "1/10 TBD" even when
              // the kickoff time is known.
              <p className="mt-1 text-sm font-semibold text-zinc-500">{detail.statusLabel}</p>
            ) : null}
          </div>
          <div className="flex flex-1 flex-col items-start gap-2">
            <Link href={`/team/${detail.awayTeam.id}?league=${encodeURIComponent(detail.leagueId)}`} className="flex flex-col items-start gap-2 hover:underline">
              <TeamCrest team={detail.awayTeam} size={56} />
              <p className="text-start text-lg font-extrabold sm:text-2xl">{detail.awayTeam.name}</p>
            </Link>
          </div>
        </div>
        <p className="mt-3 text-sm text-zinc-500">
          {new Date(detail.kickoff).toLocaleString(locale, {
            weekday: "short",
            month: "short",
            day: "numeric",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}
          {detail.venue ? ` · ${detail.venue}` : ""}
          {detail.referee ? ` · ${t("referee", { name: detail.referee })}` : ""}
        </p>
      </div>

      <WhereToWatch
        leagueId={detail.leagueId}
        homeTeam={detail.homeTeam.name}
        awayTeam={detail.awayTeam.name}
        kickoff={detail.kickoff}
      />

      <section>
        <h2 className="mb-3 text-lg font-bold">{t("events")}</h2>
        {detail.events.length === 0 ? (
          <p className="rounded-xl border border-dashed border-zinc-300 p-4 text-sm text-zinc-500">
            {t("noEvents")}
          </p>
        ) : (
          <ul className="space-y-2">
            {detail.events.map((ev) => {
              const isHome = ev.teamId === detail.homeTeam.id;
              const isAway = ev.teamId === detail.awayTeam.id;
              // Each event sits on its own team's side, matching the
              // header above: home events in the first column, away
              // events in the last, minute in the middle. Grid columns
              // follow the text direction, so this mirrors in RTL too.
              // An event whose team is unknown stays in the middle
              // rather than being shown on the wrong team's side.
              const content = (
                <>
                  <span aria-hidden>{eventIcon(ev.type)}</span>
                  <span className="min-w-0 break-words font-semibold">
                    {ev.player}
                  </span>
                  {ev.detail ? (
                    <span className="min-w-0 break-words text-zinc-500">
                      {ev.detail}
                    </span>
                  ) : null}
                  {isHome || isAway ? (
                    <span className="sr-only">
                      {isHome
                        ? detail.homeTeam.shortName
                        : detail.awayTeam.shortName}
                    </span>
                  ) : null}
                </>
              );
              if (!isHome && !isAway) {
                return (
                  <li
                    key={ev.id}
                    className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-center text-[13px] dark:border-zinc-800 dark:bg-zinc-900 sm:px-4 sm:text-sm"
                  >
                    <span className="font-bold tabular-nums">
                      {ev.minute}&apos;
                    </span>
                    {content}
                  </li>
                );
              }
              return (
                <li
                  key={ev.id}
                  className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-[13px] dark:border-zinc-800 dark:bg-zinc-900 sm:gap-3 sm:px-4 sm:text-sm"
                >
                  <span className="flex min-w-0 flex-wrap items-center justify-end gap-x-2 gap-y-0.5 text-end">
                    {isHome ? content : null}
                  </span>
                  <span className="w-10 shrink-0 text-center font-bold tabular-nums">
                    {ev.minute}&apos;
                  </span>
                  <span className="flex min-w-0 flex-wrap items-center justify-start gap-x-2 gap-y-0.5 text-start">
                    {isAway ? content : null}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-bold">{t("lineups")}</h2>
        {detail.lineupHome.length === 0 && detail.lineupAway.length === 0 ? (
          <p className="rounded-xl border border-dashed border-zinc-300 p-4 text-sm text-zinc-500">
            {t("noLineups")}
          </p>
        ) : (
          <>
            {canDrawPitch(
              { xi: detail.lineupHome, formation: detail.formationHome },
              { xi: detail.lineupAway, formation: detail.formationAway },
            ) ? (
              <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                <PitchLineup
                  home={{
                    team: detail.homeTeam,
                    xi: detail.lineupHome,
                    formation: detail.formationHome,
                    kitColor: detail.kitColorHome,
                  }}
                  away={{
                    team: detail.awayTeam,
                    xi: detail.lineupAway,
                    formation: detail.formationAway,
                    kitColor: detail.kitColorAway,
                  }}
                />
              </div>
            ) : null}
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {[
                {
                  team: detail.homeTeam,
                  xi: detail.lineupHome,
                  subs: detail.subsHome,
                  formation: detail.formationHome,
                },
                {
                  team: detail.awayTeam,
                  xi: detail.lineupAway,
                  subs: detail.subsAway,
                  formation: detail.formationAway,
                },
              ].map(({ team, xi, subs, formation }) => (
                <div
                  key={team.id}
                  className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <h3 className="mb-2 flex flex-wrap items-center gap-2 font-bold">
                    <Link href={`/team/${team.id}?league=${encodeURIComponent(detail.leagueId)}`} className="flex items-center gap-2 hover:underline">
                      <TeamCrest team={team} size={24} />
                      {team.name}
                    </Link>
                    {formation ? (
                      <span className="text-xs font-semibold tabular-nums text-zinc-500" dir="ltr">
                        {t("formation", { formation })}
                      </span>
                    ) : null}
                  </h3>
                  <LineupList title={t("startingXI")} players={xi} />
                  {subs.length > 0 && (
                    <LineupList title={t("substitutes")} players={subs} />
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-bold">{t("stats")}</h2>
        {!stats ? (
          <p className="rounded-xl border border-dashed border-zinc-300 p-4 text-sm text-zinc-500">
            {t("noStats")}
          </p>
        ) : (
          <div className="space-y-3 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
            <StatRow label={t("possession")} home={stats.possessionHome} away={stats.possessionAway} />
            <StatRow label={t("shots")} home={stats.shotsHome} away={stats.shotsAway} />
            <StatRow label={t("shotsOnTarget")} home={stats.shotsOnTargetHome} away={stats.shotsOnTargetAway} />
            <StatRow label={t("corners")} home={stats.cornersHome} away={stats.cornersAway} />
            <StatRow label={t("fouls")} home={stats.foulsHome} away={stats.foulsAway} />
            <StatRow label={t("offsides")} home={stats.offsidesHome} away={stats.offsidesAway} />
            <StatRow label={t("saves")} home={stats.savesHome} away={stats.savesAway} />
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-bold">{t("headToHead")}</h2>
        {!detail.headToHead ? (
          <p className="rounded-xl border border-dashed border-zinc-300 p-4 text-sm text-zinc-500">
            {t("noHeadToHead")}
          </p>
        ) : (
          <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
            {detail.headToHead.summary !== "" && (
              <p className="mb-1 text-sm font-semibold">
                {detail.headToHead.summary}
                {detail.headToHead.seriesScore
                  ? ` (${detail.headToHead.seriesScore})`
                  : ""}
              </p>
            )}
            <p className="mb-3 text-xs text-zinc-500">
              {t("lastMeetings", { n: detail.headToHead.matches.length })}
            </p>
            <ul className="space-y-2">
              {detail.headToHead.matches.map((m) => (
                <li key={m.id}>
                  <Link
                    href={`/match/${m.id}`}
                    className="flex items-center gap-3 rounded-lg px-2 py-2 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    <span className="w-24 shrink-0 text-xs text-zinc-500">
                      {new Date(`${m.date}T12:00:00Z`).toLocaleDateString(locale, {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-end font-semibold">
                      {m.homeTeam.shortName}
                    </span>
                    <span className="shrink-0 font-extrabold tabular-nums">
                      {m.homeScore ?? "–"} - {m.awayScore ?? "–"}
                    </span>
                    <span className="min-w-0 flex-1 truncate font-semibold">
                      {m.awayTeam.shortName}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}

function LineupList({ title, players }: { title: string; players: LineupPlayer[] }) {
  if (players.length === 0) return null;
  return (
    <div className="mt-3 first:mt-0">
      <h4 className="mb-1.5 text-xs font-bold uppercase tracking-wide text-zinc-500">
        {title}
      </h4>
      <ul className="space-y-1.5 text-sm">
        {players.map((p) => (
          <li key={p.name} className="flex justify-between gap-2">
            <span>
              {p.number ? <span className="me-2 text-zinc-400">{p.number}</span> : null}
              {p.name}
            </span>
            <span className="text-zinc-500">{p.position}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
