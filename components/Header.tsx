"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { fetchAllScores, getToday } from "@/lib/api";
import { isLive } from "@/lib/types";
import LiveBadge from "./LiveBadge";
import { useLang, type TranslationKey } from "@/lib/i18n";

const NAV: { href: string; labelKey: TranslationKey }[] = [
  { href: "/", labelKey: "navLive" },
  { href: "/matches", labelKey: "navMatches" },
  { href: "/standings", labelKey: "navStandings" },
  { href: "/leagues", labelKey: "navLeagues" },
  { href: "/scorers", labelKey: "navScorers" },
];

function HeaderLiveStatus() {
  const { t, locale } = useLang();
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
            {t("liveCount", { n: liveCount })}
          </span>
        </>
      ) : (
        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-emerald-100">
          {t("noLiveMatches")}
        </span>
      )}
      {lastUpdated && (
        <span className="hidden text-xs text-emerald-200/70 sm:inline" title={t("liveData")}>
          {t("updated", { time: lastUpdated.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", second: "2-digit" }) })}
        </span>
      )}
    </div>
  );
}

export default function Header() {
  const pathname = usePathname();
  const { lang, setLang, t } = useLang();
  return (
    <header className="sticky top-0 z-40 border-b border-emerald-900 bg-emerald-950 text-white shadow-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-white">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-base text-white">
            ⚽
          </span>
          LiveScore
        </Link>
        <nav className="flex items-center gap-1" aria-label={t("mainNav")}>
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
                {t(item.labelKey)}
              </Link>
            );
          })}
        </nav>
        <div className="ms-auto flex items-center gap-3">
          <div
            className="flex overflow-hidden rounded-full border border-white/25 text-xs font-bold"
            role="group"
            aria-label="Language / اللغة"
          >
            {(["en", "ar"] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLang(code)}
                aria-pressed={lang === code}
                className={`px-2.5 py-1 ${
                  lang === code
                    ? "bg-white text-emerald-950"
                    : "text-emerald-100/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                {code === "en" ? "EN" : "AR"}
              </button>
            ))}
          </div>
          <HeaderLiveStatus />
        </div>
      </div>
    </header>
  );
}
