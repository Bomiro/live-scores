// Lineup formation data + expanded competition registry (Spark).
// Fixture below mirrors the real ESPN summary roster shape verified
// live 2026-12-15 (eng.1 event 740747): formation on the roster
// block, position/formationPlace at entry level, athlete.position
// null. Run: npx tsx test/lineup-competitions.test.ts

import { espnLineup } from "../lib/espn";
import { FEATURED_LEAGUES, LEAGUES, LEAGUE_LIST } from "../lib/leagues";

let failures = 0;
const check = (name: string, ok: boolean, extra = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${extra}`);
  if (!ok) failures++;
};

const roster = {
  homeAway: "home",
  formation: "3-4-2-1",
  uniform: { type: "home", color: "0033FF" },
  roster: [
    {
      starter: true,
      jersey: "14",
      formationPlace: "9",
      position: { displayName: "Forward", abbreviation: "F" },
      athlete: { id: "1", displayName: "Jean-Philippe Mateta", shortName: "J. Mateta" },
    },
    {
      starter: true,
      jersey: "1",
      formationPlace: "1",
      position: { displayName: "Goalkeeper", abbreviation: "G" },
      athlete: {
        id: "234172",
        displayName: "Dean Henderson",
        shortName: "D. Henderson",
        jerseyImages: [{ href: "https://example.test/jersey.png" }],
      },
    },
    {
      starter: false,
      jersey: "9",
      formationPlace: "0",
      position: { displayName: "Substitute", abbreviation: "SUB" },
      athlete: { id: "2", displayName: "Eddie Nketiah" },
    },
  ],
};

const out = espnLineup(roster);
check("formation kept", out.formation === "3-4-2-1");
check("kit colour", out.kitColor === "#0033ff");
check("starters sorted by formationPlace", out.starters[0]?.name === "Dean Henderson" && out.starters[1]?.formationPlace === 9);
check("position from entry level", out.starters[0]?.position === "Goalkeeper" && out.starters[0]?.positionAbbr === "G");
check("shortName + jersey image", out.starters[0]?.shortName === "D. Henderson" && !!out.starters[0]?.jerseyImage);
check("sub has no formationPlace", out.subs.length === 1 && out.subs[0].formationPlace === undefined);
check("empty roster -> null formation, no invention", espnLineup(undefined).formation === null && espnLineup({ formation: "4-4-2", roster: [] }).formation === null);

// Registry: every competition Amine/Neo named, nothing ESPN 400s on.
for (const slug of [
  "esp.copa_del_rey", "eng.fa", "ita.coppa_italia", "ger.dfb_pokal",
  "fra.coupe_de_france", "caf.champions", "caf.confed", "caf.nations",
  "fifa.friendly", "fifa.world", "uefa.nations",
]) {
  check(`registry has ${slug}`, !!LEAGUES[slug]);
}
for (const slug of ["mar.1", "sau.1", "alg.1", "tun.1", "egy.1"]) {
  check(`registry excludes ESPN-400 ${slug}`, !LEAGUES[slug]);
}
check("53 competitions", LEAGUE_LIST.length === 53, `(${LEAGUE_LIST.length})`);
check("featured stays the original 8", FEATURED_LEAGUES.length === 8);
check(
  "every competition categorised",
  LEAGUE_LIST.every((l) => ["league", "cup", "continental", "national"].includes(l.category)),
);

console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
