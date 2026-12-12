// Scorers + where-to-watch (Spark). Hits real ESPN statistics.
// Run: npx tsx test/scorers-where-to-watch.test.ts
// (Kept separate from test/data.test.ts so this branch touches no
// existing file.)

import { GET as scorersGET } from "../app/api/scorers/route";
import { GET as whereGET } from "../app/api/where-to-watch/route";
import { LEAGUE_LIST } from "../lib/leagues";

async function readJson(res: Response) {
  return { status: res.status, body: (await res.json()) as any };
}

(async () => {
  let failures = 0;
  const check = (name: string, ok: boolean, extra = "") => {
    console.log(`${ok ? "PASS" : "FAIL"} ${name} ${extra}`);
    if (!ok) failures++;
  };

  // scorers: every covered league, real ESPN data, sorted desc
  for (const league of LEAGUE_LIST) {
    const r = await readJson(
      await scorersGET(
        new Request(`http://localhost/api/scorers?league=${league.id}&limit=5`),
      ),
    );
    const s = r.body.scorers;
    check(
      `scorers ${league.id} 200 + 5 + sorted`,
      r.status === 200 &&
        Array.isArray(s) &&
        s.length === 5 &&
        s.every((p: any, i: number) => i === 0 || s[i - 1].goals >= p.goals) &&
        s[0].name.length > 0 &&
        s[0].team.name.length > 0,
      s?.[0] ? `(${s[0].name} ${s[0].goals}g, ${r.body.season})` : "",
    );
    check(
      `assists ${league.id} present`,
      Array.isArray(r.body.assists) && r.body.assists.length === 5,
    );
  }

  // limit clamping + default league
  const clamped = await readJson(
    await scorersGET(new Request("http://localhost/api/scorers?limit=999")),
  );
  check(
    "scorers limit clamped to 50, default league eng.1",
    clamped.body.league === "eng.1" && clamped.body.scorers.length <= 50,
    `(${clamped.body.scorers.length})`,
  );

  // where-to-watch: Morocco covered for every league, official only
  for (const league of LEAGUE_LIST) {
    const r = await readJson(
      await whereGET(
        new Request(
          `http://localhost/api/where-to-watch?league=${league.id}&country=MA`,
        ),
      ),
    );
    check(
      `where-to-watch ${league.id} MA`,
      r.status === 200 &&
        r.body.broadcasters.length >= 1 &&
        r.body.broadcasters[0].sourceUrl.startsWith("https://"),
      `(${r.body.broadcasters[0]?.name})`,
    );
  }

  // Serie A / Bundesliga in MENA are NOT beIN (verified 2026-12-12)
  const serieA = await readJson(
    await whereGET(
      new Request("http://localhost/api/where-to-watch?league=ita.1&country=MA"),
    ),
  );
  check("Serie A MA = STARZPLAY", serieA.body.broadcasters[0]?.name === "STARZPLAY");
  const bundes = await readJson(
    await whereGET(
      new Request("http://localhost/api/where-to-watch?league=ger.1&country=MA"),
    ),
  );
  check("Bundesliga MA = MBC Group", bundes.body.broadcasters[0]?.name === "MBC Group");

  // unknown country: empty, never guessed
  const unknown = await readJson(
    await whereGET(
      new Request("http://localhost/api/where-to-watch?league=eng.1&country=ZZ"),
    ),
  );
  check(
    "where-to-watch unknown country empty",
    unknown.body.broadcasters.length === 0 && unknown.body.region === null,
  );

  console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
  process.exit(failures === 0 ? 0 : 1);
})();
