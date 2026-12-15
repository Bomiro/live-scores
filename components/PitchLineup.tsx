"use client";

// Pitch formation view for a match's lineups (Arch's frontend, Spark's
// data from PR #25): each starter is placed by combining ESPN's
// formation string ("4-3-2-1") with the player's formationPlace
// (1 = goalkeeper .. 11). Home occupies the top half, away the bottom
// half mirrored, like the reference formation graphic Si Amine asked
// for. When either formation is missing/unparseable the caller falls
// back to the plain list — positions are never invented.

import type { LineupPlayer, Team } from "@/lib/types";
import { TeamCrest } from "@/components/Logos";
import { useLang } from "@/lib/i18n";
import { parseFormation } from "@/lib/formation";

export interface PitchTeam {
  team: Team;
  xi: LineupPlayer[];
  formation: string | null;
  kitColor?: string;
}


interface Placed {
  player: LineupPlayer;
  /** Percent across the pitch, 0 (left) .. 100 (right). */
  x: number;
  /** Percent down the pitch, 0 (home goal) .. 100 (away goal). */
  y: number;
}

function placeTeam(side: PitchTeam, isHome: boolean): Placed[] {
  const lines = parseFormation(side.formation) ?? [];
  const xi = [...side.xi].sort(
    (a, b) => (a.formationPlace ?? 99) - (b.formationPlace ?? 99),
  );
  const placed: Placed[] = [];
  // Goalkeeper first, then each formation line from defence to attack.
  const rows: LineupPlayer[][] = [[xi[0]]];
  let cursor = 1;
  for (const count of lines) {
    rows.push(xi.slice(cursor, cursor + count));
    cursor += count;
  }
  rows.forEach((row, rowIndex) => {
    // Home rows run from its goal (top) towards halfway; the last
    // (attacking) row stays just inside its own half.
    const y =
      rowIndex === 0
        ? 6
        : 15 + ((rowIndex - 1) / Math.max(rows.length - 2, 1)) * 27;
    row.forEach((player, i) => {
      const x = ((i + 1) / (row.length + 1)) * 100;
      placed.push(
        isHome
          ? { player, x, y }
          : // Away mirrors both axes: its goal is at the bottom and
            // its left flank faces the home right flank.
            { player, x: 100 - x, y: 100 - y },
      );
    });
  });
  return placed;
}

function PlayerMarker({
  placed,
  kitColor,
  fallbackClass,
}: {
  placed: Placed;
  kitColor?: string;
  fallbackClass: string;
}) {
  const { player, x, y } = placed;
  return (
    <div
      className="absolute flex w-16 -translate-x-1/2 -translate-y-1/2 flex-col items-center sm:w-20"
      style={{ left: `${x}%`, top: `${y}%` }}
      title={`${player.name}${player.position ? ` · ${player.position}` : ""}`}
    >
      <span
        className={`flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border-2 border-white text-xs font-extrabold text-white shadow-md sm:h-10 sm:w-10 sm:text-sm ${kitColor ? "" : fallbackClass}`}
        style={kitColor ? { backgroundColor: kitColor } : undefined}
      >
        {player.headshot ? (
          // ESPN headshots are plain CDN images; next/image would need
          // remote-pattern config for a decorative 40px avatar.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={player.headshot}
            alt=""
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          (player.number ?? "")
        )}
      </span>
      <span className="mt-0.5 max-w-full truncate rounded bg-black/55 px-1 py-px text-center text-[9px] font-semibold leading-tight text-white sm:text-[11px]">
        {player.shortName ?? player.name}
        {player.number && player.headshot ? ` · ${player.number}` : ""}
      </span>
      {player.positionAbbr ? (
        <span className="text-[8px] font-bold uppercase leading-tight text-white/85 [text-shadow:0_1px_2px_rgba(0,0,0,0.7)] sm:text-[9px]">
          {player.positionAbbr}
        </span>
      ) : null}
    </div>
  );
}

export default function PitchLineup({
  home,
  away,
}: {
  home: PitchTeam;
  away: PitchTeam;
}) {
  const { t } = useLang();
  const header = (side: PitchTeam, alignEnd: boolean) => (
    <div
      className={`flex min-w-0 items-center gap-2 ${alignEnd ? "flex-row-reverse text-end" : ""}`}
    >
      <TeamCrest team={side.team} size={24} />
      <span className="min-w-0">
        <span className="block truncate text-sm font-bold">{side.team.name}</span>
        {side.formation ? (
          <span className="block text-xs font-semibold tabular-nums text-zinc-500" dir="ltr">
            {t("formation", { formation: side.formation })}
          </span>
        ) : null}
      </span>
    </div>
  );

  return (
    <div>
      <div className="mb-2 grid grid-cols-2 items-start gap-2">
        {header(home, false)}
        {header(away, true)}
      </div>
      {/* The pitch is a physical layout: keep it LTR even in Arabic so
          home/away sides never mirror with the text direction. */}
      <div
        dir="ltr"
        role="img"
        aria-label={`${home.team.name} ${home.formation ?? ""} – ${away.team.name} ${away.formation ?? ""}`}
        className="relative mx-auto aspect-[3/4] w-full max-w-xl overflow-hidden rounded-xl border border-emerald-900/40 bg-[repeating-linear-gradient(180deg,#15803d_0_64px,#16a34a_64px_128px)] shadow-inner sm:aspect-[4/5]"
      >
        {/* Pitch markings */}
        <div className="absolute inset-3 rounded-sm border-2 border-white/50" />
        <div className="absolute inset-x-3 top-1/2 border-t-2 border-white/50" />
        <div className="absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/50 sm:h-32 sm:w-32" />
        <div className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/70" />
        <div className="absolute left-1/2 top-3 h-[13%] w-[58%] -translate-x-1/2 border-2 border-t-0 border-white/50" />
        <div className="absolute left-1/2 top-3 h-[5.5%] w-[28%] -translate-x-1/2 border-2 border-t-0 border-white/50" />
        <div className="absolute bottom-3 left-1/2 h-[13%] w-[58%] -translate-x-1/2 border-2 border-b-0 border-white/50" />
        <div className="absolute bottom-3 left-1/2 h-[5.5%] w-[28%] -translate-x-1/2 border-2 border-b-0 border-white/50" />

        {placeTeam(home, true).map((placed) => (
          <PlayerMarker
            key={`home-${placed.player.id ?? placed.player.name}`}
            placed={placed}
            kitColor={home.kitColor}
            fallbackClass="bg-zinc-900"
          />
        ))}
        {placeTeam(away, false).map((placed) => (
          <PlayerMarker
            key={`away-${placed.player.id ?? placed.player.name}`}
            placed={placed}
            kitColor={away.kitColor}
            fallbackClass="bg-red-700"
          />
        ))}
      </div>
    </div>
  );
}
