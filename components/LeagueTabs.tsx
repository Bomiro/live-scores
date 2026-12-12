"use client";

import type { League } from "@/lib/types";
import { useLang } from "@/lib/i18n";
import { LeagueLogo } from "./Logos";

interface LeagueTabsProps {
  leagues: League[];
  selectedId: string | null; // null = All
  onSelect: (id: string | null) => void;
  liveCounts?: Record<string, number>;
}

export default function LeagueTabs({ leagues, selectedId, onSelect, liveCounts }: LeagueTabsProps) {
  const { t } = useLang();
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
    <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {tab(null, t("allLeagues"))}
      {leagues.map((l) => tab(l.id, l.name, l.logo))}
    </div>
  );
}
