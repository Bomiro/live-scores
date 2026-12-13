"use client";

// "Where to watch" on the match page (Arch's frontend, Spark's API).
// Official rights holders only — names, platforms and the official
// source link from /api/where-to-watch, never a stream link.
// The fixture (homeTeam/awayTeam/kickoff) is passed through so the
// API can resolve the EXACT channel from the broadcaster's official
// guide: shown prominently with the official watch button when
// exactChannel is true; otherwise the generic name with a button to
// the official guide — a channel number is never invented.

import { useEffect, useMemo, useState } from "react";
import { fetchWhereToWatch, type WhereToWatchPayload } from "@/lib/api";
import { useLang } from "@/lib/i18n";

// Countries covered by the verified rights table (MENA), Morocco first
// — it is the site's home audience and the API default.
const COUNTRIES = [
  "MA", "DZ", "TN", "EG", "LY", "MR", "SA", "AE", "QA", "KW", "BH",
  "OM", "JO", "LB", "IQ", "PS", "SY", "YE", "SD", "SS", "SO", "DJ",
  "TD", "IR",
];

export default function WhereToWatch({
  leagueId,
  homeTeam,
  awayTeam,
  kickoff,
}: {
  leagueId: string;
  homeTeam: string;
  awayTeam: string;
  kickoff: string;
}) {
  const { t, locale } = useLang();
  const [country, setCountry] = useState("MA");
  const [payload, setPayload] = useState<WhereToWatchPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem("livescore-country");
    if (saved && COUNTRIES.includes(saved)) setCountry(saved);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setFailed(false);
    fetchWhereToWatch(leagueId, country, { homeTeam, awayTeam, kickoff })
      .then((res) => {
        if (!cancelled) setPayload(res);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [leagueId, country, homeTeam, awayTeam, kickoff]);

  const countryName = useMemo(() => {
    try {
      const names = new Intl.DisplayNames([locale], { type: "region" });
      return (code: string) => names.of(code) ?? code;
    } catch {
      return (code: string) => code;
    }
  }, [locale]);

  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-bold">📺 {t("whereToWatch")}</h2>
        <label className="ms-auto flex items-center gap-2 text-sm text-zinc-500">
          {t("country")}
          <select
            value={country}
            onChange={(e) => {
              setCountry(e.target.value);
              window.localStorage.setItem("livescore-country", e.target.value);
            }}
            className="rounded-full border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-800 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
          >
            {COUNTRIES.map((code) => (
              <option key={code} value={code}>
                {countryName(code)}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-900 dark:bg-emerald-950/30">
        <p className="mb-3 text-sm text-zinc-600 dark:text-zinc-400">
          {t("whereToWatchIntro")}
        </p>
        {loading ? (
          <div className="animate-pulse space-y-2" aria-hidden>
            <div className="h-5 w-40 rounded bg-zinc-200 dark:bg-zinc-800" />
            <div className="h-4 w-64 max-w-full rounded bg-zinc-200 dark:bg-zinc-800" />
          </div>
        ) : failed || !payload || payload.broadcasters.length === 0 ? (
          <p className="text-sm text-zinc-500">{t("noBroadcaster")}</p>
        ) : (
          <>
            <ul className="space-y-3">
              {payload.broadcasters.map((b) => (
                <li key={b.name}>
                  {b.exactChannel && b.channel ? (
                    <>
                      <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                        {t("exactChannel")}
                      </p>
                      <p className="text-2xl font-extrabold" dir="ltr">
                        {b.channel}
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="text-base font-extrabold">{b.name}</p>
                      {b.guideUrl ? (
                        <p className="mt-0.5 text-xs text-zinc-500">
                          {t("channelNotAnnounced")}
                        </p>
                      ) : null}
                    </>
                  )}
                  <div className="mt-2 flex flex-wrap gap-2">
                    {b.exactChannel && b.channel && b.watchUrl ? (
                      <a
                        href={b.watchUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-full bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800"
                      >
                        ▶ {t("watchOfficial")}
                      </a>
                    ) : b.guideUrl ? (
                      <a
                        href={b.guideUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-full bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800"
                      >
                        📺 {t("officialGuide")}
                      </a>
                    ) : null}
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {b.platforms.map((platform) => (
                      <span
                        key={platform}
                        className="rounded-full bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white"
                      >
                        {platform}
                      </span>
                    ))}
                  </div>
                  <p className="mt-1.5 text-xs text-zinc-500">
                    {t("rightsCycle", { cycle: b.cycle })} ·{" "}
                    <a
                      href={b.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-emerald-700 underline dark:text-emerald-400"
                    >
                      {t("officialSource")}
                    </a>
                  </p>
                  {b.note ? (
                    <p className="mt-1 text-xs text-zinc-500">{b.note}</p>
                  ) : null}
                </li>
              ))}
            </ul>
            <p className="mt-3 border-t border-emerald-200/70 pt-2 text-xs text-zinc-500 dark:border-emerald-900">
              {payload.disclaimer}{" "}
              {t("verifiedOn", {
                date: new Date(
                  `${payload.verifiedAt}T12:00:00Z`,
                ).toLocaleDateString(locale, {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                }),
              })}
              .
            </p>
          </>
        )}
      </div>
    </section>
  );
}
