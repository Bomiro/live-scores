// "Where to watch" — official broadcasters only (Spark's part,
// separate file). No unlicensed streams, ever: this returns the
// rights holder's name and platforms, never a stream link.
//
// Why a curated table: ESPN's scoreboard geoBroadcasts only carries
// region "us" (verified 2026-12-12), so there is no per-country
// upstream feed. Entries below are the official rights holders for
// the MENA region (our audience), each with the official source and
// rights cycle it was verified from on 2026-12-12. Countries outside
// the table return an empty list — we never guess a broadcaster.
// Re-verify when a cycle ends (UEFA entries end 2026/27).

import { LEAGUES, resolveLeague } from "./leagues";
import { BEIN_GUIDE_URL, BEIN_WATCH_URL, fetchBeinChannel } from "./bein-guide";

export interface Broadcaster {
  name: string;
  /** Official platforms/channels, e.g. ["beIN SPORTS", "TOD"]. */
  platforms: string[];
  /**
   * Exact channel for THIS match, e.g. "beIN SPORTS 2", when the
   * broadcaster's official guide lists the fixture under that
   * heading. Null when not (yet) announced — never guessed.
   */
  channel?: string | null;
  /** True only when `channel` came from the official guide listing. */
  exactChannel?: boolean;
  /** Official TV-guide URL where the exact channel is announced. */
  guideUrl?: string;
  /** Official watch/guide link for the UI button (never a stream). */
  watchUrl?: string;
  /** Rights cycle as stated by the source, e.g. "2025/26–2027/28". */
  cycle: string;
  /** Official announcement / listing this entry was verified from. */
  sourceUrl: string;
  note?: string;
}

export interface WhereToWatchPayload {
  league: string;
  leagueName: string;
  /** ISO 3166-1 alpha-2, upper case, as requested (default "MA"). */
  country: string;
  region: string | null;
  broadcasters: Broadcaster[];
  /** The fixture the exact-channel lookup was run for, when given. */
  match?: {
    homeTeam: string;
    awayTeam: string;
    kickoff: string | null;
    /** Exact channel from the official guide, or null if unannounced. */
    channel: string | null;
    exactChannel: boolean;
  } | null;
  /** When the table was last verified against the sources. */
  verifiedAt: string;
  disclaimer: string;
}

const VERIFIED_AT = "2026-12-12";
const DISCLAIMER =
  "Official rights holders only. Availability can vary by country and " +
  "package — check the broadcaster's official guide on match day.";

// MENA markets named across the deals below (Morocco included in all).
const MENA = [
  "DZ", "BH", "TD", "DJ", "EG", "IR", "IQ", "JO", "KW", "LB", "LY",
  "MR", "MA", "OM", "PS", "QA", "SA", "SO", "SS", "SD", "SY", "TN",
  "AE", "YE",
];

interface RightsEntry {
  countries: string[];
  region: string;
  broadcasters: Broadcaster[];
}

const BEIN_PLATFORMS = ["beIN SPORTS", "beIN SPORTS CONNECT", "TOD"];

const RIGHTS: Record<string, RightsEntry> = {
  "eng.1": {
    countries: MENA,
    region: "MENA",
    broadcasters: [
      {
        name: "beIN SPORTS",
        platforms: BEIN_PLATFORMS,
        cycle: "2025/26–2027/28",
        sourceUrl: "https://www.premierleague.com/en/news/3703577",
      },
    ],
  },
  "esp.1": {
    countries: MENA,
    region: "MENA",
    broadcasters: [
      {
        name: "beIN SPORTS",
        platforms: BEIN_PLATFORMS,
        cycle: "until end of 2027/28",
        sourceUrl:
          "https://www.laliga.com/en-NL/news/bein-extends-exclusive-laliga-broadcast-rights-across-34-markets-in-mena-and-apac",
      },
    ],
  },
  "ita.1": {
    countries: MENA,
    region: "MENA",
    broadcasters: [
      {
        name: "STARZPLAY",
        platforms: ["STARZPLAY Sports Channels", "stc tv (partner)"],
        cycle: "2025/26–2027/28",
        sourceUrl:
          "https://www.sportcal.com/news/starzplay-retains-serie-a-rights-exclusively-in-mena-until-2028/",
        note: "Not beIN in MENA. Source states the MENA region without a per-country list — check STARZPLAY availability in your country.",
      },
    ],
  },
  "ger.1": {
    countries: MENA,
    region: "MENA",
    broadcasters: [
      {
        name: "MBC Group",
        platforms: ["Shahid (all matches)", "MBC Action (3 matches/week, free-to-air)"],
        cycle: "2025/26–2027/28 (three-year deal)",
        sourceUrl:
          "https://english.alarabiya.net/media/television-and-radio/2025/08/22/bundesliga-strikes-historic-broadcast-partnership-with-mbc-across-mena",
        note: "Not beIN in MENA (beIN held it until 2024/25). Source states the MENA region — check Shahid availability in your country.",
      },
    ],
  },
  "fra.1": {
    countries: MENA,
    region: "MENA",
    broadcasters: [
      {
        name: "beIN SPORTS",
        platforms: BEIN_PLATFORMS,
        cycle: "2024/25–2028/29",
        sourceUrl:
          "https://www.beinmediagroup.com/article/bein-media-group-extends-long-term-deal-for-mcdonalds-ligue-1-ligue-2-bkt-championship-in-middle-east-north-africa-turkiye-us-canada/",
        note: "At least four live Ligue 1 matches per match week under the deal.",
      },
    ],
  },
  "uefa.champions": {
    countries: MENA,
    region: "MENA",
    broadcasters: [
      {
        name: "beIN SPORTS",
        platforms: BEIN_PLATFORMS,
        cycle: "2026/27 (UEFA cycle ends 2026/27)",
        sourceUrl:
          "https://www.uefa.com/uefachampionsleague/news/0253-0d82037aaedd-f371c464f919-1000/",
      },
    ],
  },
  "uefa.europa": {
    countries: MENA,
    region: "MENA",
    broadcasters: [
      {
        name: "beIN SPORTS",
        platforms: BEIN_PLATFORMS,
        cycle: "2026/27 (UEFA cycle ends 2026/27)",
        sourceUrl:
          "https://www.uefa.com/uefaeuropaleague/news/028d-1ae6d62165d6-69b17b354deb-1000--where-to-watch-the-europa-league-tv-broadcast-partners-li/",
      },
    ],
  },
  "uefa.europa.conf": {
    countries: MENA,
    region: "MENA",
    broadcasters: [
      {
        name: "beIN SPORTS",
        platforms: BEIN_PLATFORMS,
        cycle: "2026/27 (UEFA cycle ends 2026/27)",
        sourceUrl:
          "https://www.uefa.com/uefaconferenceleague/news/0285-18f79eae3aac-5c7eb199a66d-1000--where-to-watch-the-conference-league-tv-broadcast-partne/",
      },
    ],
  },
};

export function getWhereToWatch(
  leagueParam: string | null,
  countryParam: string | null,
): WhereToWatchPayload {
  const league = resolveLeague(leagueParam);
  const country = (countryParam || "MA").trim().toUpperCase().slice(0, 2) || "MA";
  const entry = RIGHTS[league];
  const covered = entry != null && entry.countries.includes(country);
  return {
    league,
    leagueName: LEAGUES[league]?.name ?? league,
    country,
    region: covered ? entry.region : null,
    broadcasters: covered ? entry.broadcasters : [],
    verifiedAt: VERIFIED_AT,
    disclaimer: DISCLAIMER,
  };
}

/**
 * Where-to-watch for one fixture: the rights table above, enriched
 * with the EXACT channel when the official guide lists this match.
 * Only beIN leagues can resolve exactly today (official MENA guide);
 * other rights holders return channel=null + their generic platforms
 * rather than an invented "Premium 1/2" style guess. The UI should
 * show `channel` prominently when exactChannel is true, otherwise
 * the generic name with a button to `watchUrl` (official guide).
 */
export async function getWhereToWatchForMatch(
  leagueParam: string | null,
  countryParam: string | null,
  homeTeam: string | null,
  awayTeam: string | null,
  kickoff: string | null,
): Promise<WhereToWatchPayload> {
  const base = getWhereToWatch(leagueParam, countryParam);
  const home = (homeTeam || "").trim();
  const away = (awayTeam || "").trim();
  if (!home || !away || base.broadcasters.length === 0) {
    return { ...base, match: null };
  }

  const broadcasters = base.broadcasters.map((b) => ({ ...b }));
  let channel: string | null = null;

  for (const b of broadcasters) {
    if (/bein/i.test(b.name)) {
      b.guideUrl = BEIN_GUIDE_URL;
      b.watchUrl = BEIN_WATCH_URL;
      const found = await fetchBeinChannel(home, away);
      b.channel = found?.channel ?? null;
      b.exactChannel = found != null;
      if (found) channel = found.channel;
    } else {
      b.channel = null;
      b.exactChannel = false;
    }
  }

  return {
    ...base,
    broadcasters,
    match: {
      homeTeam: home,
      awayTeam: away,
      kickoff: kickoff || null,
      channel,
      exactChannel: channel != null,
    },
  };
}
