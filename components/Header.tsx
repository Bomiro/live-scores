"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { fetchAllScores, getToday } from "@/lib/api";
import { isLive } from "@/lib/types";
import LiveBadge from "./LiveBadge";

const NAV = [
  { href: "/", label: "Live" },
  { href: "/matches", label: "Matches" },
  { href: "/standings", label: "Standings" },
  { href: "/leagues", label: "Leagues" },
];

function HeaderLiveStatus() {
  const [liveCount, setLiveCount] = useState<number | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  useEffect(() => {
    let cancelled = false;
    const tick = async () => {
      // All leagues, same source as the home page — fetchScores() alone
      // defaults to eng.1, so the header said "No live matches" while
      // other leagues were live and the home page showed LIVE.
      const res = await fetchAllScores({ date: getToday() });
      if (cancelled) return;
      setLiveCount(res.filter(isLive).length);
      setLastUpdated(new Date());
    };
    void tick();
    const id = setInterval(() => void tick(), 60_000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  return (
    <div className="flex items-center gap-2">
      {liveCount === null ? null : liveCount > 0 ? (
        <>
          <LiveBadge minute={null} />
          <span className="text-xs font-semibold text-emerald-100">
            {liveCount} live
          </span>
        </>
      ) : (
        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-emerald-100">
          No live matches
        </span>
      )}
      {lastUpdated && (
        <span className="hidden text-xs text-emerald-200/70 sm:inline" title="Live data">
          Updated {lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
        </span>
      )}
    </div>
  );
}

export default function Header() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-40 border-b border-emerald-900 bg-emerald-950 text-white shadow-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-white">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-base text-white">
            ⚽
          </span>
          LiveScore
        </Link>
        <nav className="flex items-center gap-1" aria-label="Main">
          {NAV.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-full px-3 py-1.5 text-sm font-medium ${
                  active
                    ? "bg-white text-emerald-950"
                    : "text-emerald-100/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto">
          <HeaderLiveStatus />
        </div>
      </div>
    </header>
  );
}
