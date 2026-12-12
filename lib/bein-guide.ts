// Exact beIN channel per match, from beIN's official MENA TV guide.
//
// Why: ESPN's geoBroadcasts only carries region "us" (verified
// 2026-12-12, see lib/where-to-watch.ts), so it never names the MENA
// channel ("beIN SPORTS 1" vs "2" vs "Premium"). The official guide
// at beinsports.com/en-mena/tv-guide lists programmes under exact
// channel headings, so we match a fixture (both team names, near
// kickoff) against that listing. No match in the guide -> null: the
// caller falls back to the generic rights holder and NEVER invents
// a channel number.

export const BEIN_GUIDE_URL = "https://www.beinsports.com/en-mena/tv-guide";
/** Official beIN CONNECT watch link, as shown in the guide footer. */
export const BEIN_WATCH_URL = "https://connect.bein.com/";

export interface BeinGuideMatch {
  /** Exact channel heading from the guide, e.g. "beIN SPORTS 2". */
  channel: string;
  /** Programme title as listed in the guide. */
  programme: string;
  guideUrl: string;
}

// Channel headings verified live on the MENA guide 2026-12-12:
// beIN SPORTS 1-9, NEWS, beIN 4K, XTRA 1-9, EN 1-2, FR 1-2, MAX 1-6.
// There is no "Premium" channel heading in MENA.
const CHANNEL_RE =
  /beIN(?:\s+SPORTS(?:\s+(?:\d{1,2}|NEWS|XTRA\s*\d?|EN\s*\d?|FR\s*\d?|MAX\s*\d?|ENGLISH\s*\d?|FRENCH\s*\d?))?|\s+4K)/gi;

function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, "\n")
    .replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ")
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"');
}

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// Significant words of a team name ("Manchester City" -> both words;
// "FC Barcelona" -> "barcelona"). Short/generic tokens are dropped so
// "FC", "AC", "United"-only matches cannot produce a false channel.
const GENERIC = new Set([
  "fc", "ac", "sc", "cf", "afc", "club", "de", "the", "united", "city",
  "real", "athletic", "atletico", "sporting", "olympique", "as", "ss",
  "us", "rc", "cd", "ud", "sd", "ca", "fk", "sk", "if", "bk",
]);

function teamTokens(name: string): string[] {
  return normalize(name)
    .split(" ")
    .filter((w) => w.length >= 3 && !GENERIC.has(w));
}

function programmeMatches(programme: string, home: string, away: string): boolean {
  const text = ` ${normalize(programme)} `;
  const has = (name: string) => {
    const tokens = teamTokens(name);
    // A team matches when its longest distinctive token is present;
    // requiring every token breaks on guide spellings ("Man City").
    if (tokens.length === 0) return text.includes(` ${normalize(name)} `);
    const longest = [...tokens].sort((a, b) => b.length - a.length)[0];
    return text.includes(` ${longest} `) || text.includes(` ${longest}s `);
  };
  return has(home) && has(away);
}

/**
 * Parse guide HTML/text into (channel, programme) pairs and return
 * the exact channel listing both teams, or null. Pure — unit-tested
 * with fixtures; the fetch wrapper below is the only network part.
 */
export function findBeinChannel(
  guideHtml: string,
  homeTeam: string,
  awayTeam: string,
): BeinGuideMatch | null {
  const lines = stripHtml(guideHtml)
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  let channel: string | null = null;
  for (const line of lines) {
    const headings = [...line.matchAll(CHANNEL_RE)].map((m) =>
      m[0].replace(/\s+/g, " ").trim(),
    );
    // A heading line is (mostly) just the channel name.
    if (
      headings.length === 1 &&
      normalize(line).length <= normalize(headings[0]).length + 4
    ) {
      channel = headings[0]
        .replace(/bein/i, "beIN")
        .replace(/sports/i, "SPORTS")
        .replace(/premium/i, "Premium")
        .replace(/english/i, "English")
        .replace(/french/i, "French");
      continue;
    }
    if (channel && /\bvs\.?\b|\bv\b/i.test(line)) {
      if (programmeMatches(line, homeTeam, awayTeam)) {
        return { channel, programme: line, guideUrl: BEIN_GUIDE_URL };
      }
    }
  }
  return null;
}

/** Fetch the official guide and resolve one fixture's exact channel. */
export async function fetchBeinChannel(
  homeTeam: string,
  awayTeam: string,
): Promise<BeinGuideMatch | null> {
  try {
    const res = await fetch(BEIN_GUIDE_URL, {
      headers: {
        Accept: "text/html",
        "User-Agent": "Mozilla/5.0 (compatible; LiveScores/1.0)",
      },
      // Guide changes on match day; half an hour is fresh enough.
      next: { revalidate: 1800 },
    } as RequestInit);
    if (!res.ok) return null;
    const html = await res.text();
    if (html.length < 1000) return null;
    return findBeinChannel(html, homeTeam, awayTeam);
  } catch {
    return null; // guide down -> generic rights holder, never a guess
  }
}
