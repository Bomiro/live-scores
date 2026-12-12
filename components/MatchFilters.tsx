"use client";

// Search + Live-only + Favourites-only controls shared by Home and
// Matches. Pure frontend filtering over the matches already loaded.

import { useLang } from "@/lib/i18n";

export interface MatchFiltersProps {
  query: string;
  onQueryChange: (query: string) => void;
  liveOnly: boolean;
  onLiveOnlyChange: (liveOnly: boolean) => void;
  liveCount: number;
  favouritesOnly: boolean;
  onFavouritesOnlyChange: (favouritesOnly: boolean) => void;
  favouritesCount: number;
}

function toggleClass(active: boolean): string {
  return `inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors ${
    active
      ? "border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-900"
      : "border-zinc-300 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
  }`;
}

export default function MatchFilters({
  query,
  onQueryChange,
  liveOnly,
  onLiveOnlyChange,
  liveCount,
  favouritesOnly,
  onFavouritesOnlyChange,
  favouritesCount,
}: MatchFiltersProps) {
  const { t } = useLang();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative min-w-52 flex-1 sm:max-w-xs">
        <input
          type="search"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder={t("searchTeamPlaceholder")}
          aria-label={t("searchTeam")}
          className="w-full rounded-full border border-zinc-300 bg-white py-1.5 pe-8 ps-3 text-sm outline-none placeholder:text-zinc-400 focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:focus:border-zinc-400"
        />
        {query && (
          <button
            type="button"
            onClick={() => onQueryChange("")}
            aria-label={t("clearSearch")}
            className="absolute end-1 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            ×
          </button>
        )}
      </div>
      <button
        type="button"
        aria-pressed={liveOnly}
        onClick={() => onLiveOnlyChange(!liveOnly)}
        className={toggleClass(liveOnly)}
      >
        <span
          aria-hidden="true"
          className={`h-2 w-2 rounded-full ${liveCount > 0 ? "animate-pulse bg-red-500" : "bg-zinc-400"}`}
        />
        {t("liveOnly")}
        <span className="tabular-nums opacity-70">{liveCount}</span>
      </button>
      <button
        type="button"
        aria-pressed={favouritesOnly}
        onClick={() => onFavouritesOnlyChange(!favouritesOnly)}
        className={toggleClass(favouritesOnly)}
      >
        <span aria-hidden="true" className={favouritesOnly ? "" : "text-amber-500"}>
          ★
        </span>
        {t("favourites")}
        <span className="tabular-nums opacity-70">{favouritesCount}</span>
      </button>
    </div>
  );
}
