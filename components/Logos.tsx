// Shared logo components: team crests (ESPN / Football-Data CDN URLs
// already carried on Team.crest) and league logos (ESPN league logo CDN,
// resolved from the league slug via lib/leagues.ts).
//
// Plain <img> on purpose: the logos live on remote CDNs, so next/image
// would need remote-pattern config; MatchCard already used this pattern.

import type { Team } from "@/lib/types";
import { leagueLogoUrl } from "@/lib/leagues";

function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

export function TeamCrest({
  team,
  size = 36,
}: {
  team: Team;
  size?: number;
}) {
  if (team.crest) {
    return (
      <img
        src={team.crest}
        alt={`${team.name} logo`}
        width={size}
        height={size}
        loading="lazy"
        style={{ width: size, height: size }}
        className="shrink-0 rounded-full bg-white object-contain p-0.5 ring-1 ring-zinc-200 dark:bg-zinc-800 dark:ring-zinc-700"
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: Math.max(9, size * 0.3) }}
      className="flex shrink-0 items-center justify-center rounded-full bg-zinc-200 font-bold text-zinc-600 ring-1 ring-zinc-300 dark:bg-zinc-700 dark:text-zinc-200 dark:ring-zinc-600"
    >
      {initials(team.shortName || team.name)}
    </span>
  );
}

export function LeagueLogo({
  leagueId,
  logo,
  name,
  size = 24,
}: {
  /** ESPN slug (e.g. "esp.1") — resolves the logo when `logo` is absent. */
  leagueId?: string;
  /** Direct logo URL when already known (e.g. from /api/leagues). */
  logo?: string;
  name: string;
  size?: number;
}) {
  const src = logo ?? (leagueId ? leagueLogoUrl(leagueId) : undefined);
  if (src) {
    return (
      <img
        src={src}
        alt={`${name} logo`}
        width={size}
        height={size}
        loading="lazy"
        style={{ width: size, height: size }}
        className="shrink-0 object-contain"
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: Math.max(9, size * 0.32) }}
      className="flex shrink-0 items-center justify-center rounded-full bg-emerald-600 font-bold text-white"
    >
      {initials(name)}
    </span>
  );
}
