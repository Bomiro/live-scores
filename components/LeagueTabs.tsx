"use client";

// Competition picker: a category row (All / Leagues / Cups /
// Continental / National teams) over the competition chips, so the
// 53 covered competitions stay browsable on a phone instead of one
// endless flat scroll. Labels are EN/AR via i18n; competition names
// stay as the data feed returns them.

import { useState } from "react";
import type { League, LeagueCategory } from "@/lib/types";
import { useLang, type TranslationKey } from "@/lib/i18n";
import { LeagueLogo } from "./Logos";

export const COMPETITION_CATEGORIES: {
  id: LeagueCategory;
  labelKey: TranslationKey;
}[] = [
  { id: "league", labelKey: "catLeague" },
  { id: "cup", labelKey: "catCup" },
  { id: "continental", labelKey: "catContinental" },
  { id: "national", labelKey: "catNational" },
];

export function CategoryTabs({
  leagues,
  category,
  onSelect,
}: {
  leagues: League[];
  category: LeagueCategory | null;
  onSelect: (category: LeagueCategory | null) => void;
}) {
  const { t } = useLang();
  const tab = (id: LeagueCategory | null, label: string, count: number) => {
    const active = category === id;
    return (
      <button
        key={id ?? "all"}
        type="button"
        onClick={() => onSelect(id)}
        aria-pressed={active}
        className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors ${
          active
            ? "border-emerald-700 bg-emerald-700 text-white"
            : "border-zinc-300 bg-white text-zinc-700 hover:border-emerald-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
        }`}
      >
        {label}
        <span
          className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-nums ${
            active
              ? "bg-white/25 text-white"
              : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
          }`}
        >
          {count}
        </span>
      </button>
    );
  };

  return (
    <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {tab(null, t("allCompetitions"), leagues.length)}
      {COMPETITION_CATEGORIES.map(({ id, labelKey }) =>
        tab(
          id,
          t(labelKey),
          leagues.filter((l) => l.category === id).length,
        ),
      )}
    </div>
  );
}

interface LeagueTabsProps {
  leagues: League[];
  selectedId: string | null; // null = All
  onSelect: (id: string | null) => void;
  liveCounts?: Record<string, number>;
}

export default function LeagueTabs({ leagues, selectedId, onSelect, liveCounts }: LeagueTabsProps) {
  const { t } = useLang();
  const [category, setCategory] = useState<LeagueCategory | null>(null);
  const visible =
    category === null
      ? leagues
      : leagues.filter((l) => l.category === category);

  const pickCategory = (next: LeagueCategory | null) => {
    setCategory(next);
    // A selected competition outside the new category would filter
    // the list to a chip that is no longer visible — reset to All.
    if (
      next !== null &&
      selectedId !== null &&
      leagues.find((l) => l.id === selectedId)?.category !== next
    ) {
      onSelect(null);
    }
  };

  const tab = (id: string | null, label: string, logo?: string) => {
    const active = selectedId === id;
    const live = id ? liveCounts?.[id] ?? 0 : 0;
    return (
      <button
        key={id ?? "all"}
        type="button"
        onClick={() => onSelect(id)}
        aria-pressed={active}
        className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
          active
            ? "border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-900"
            : "border-zinc-300 bg-white text-zinc-700 hover:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
        }`}
      >
        {id && <LeagueLogo leagueId={id} logo={logo} name={label} size={18} />}
        {label}
        {live > 0 && (
          <span className="rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
            {live}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="space-y-2">
      <CategoryTabs leagues={leagues} category={category} onSelect={pickCategory} />
      <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {tab(null, t("allLeagues"))}
        {visible.map((l) => tab(l.id, l.name, l.logo))}
      </div>
    </div>
  );
}
