// Exact beIN channel parser (Spark). Fixtures mirror the official
// MENA guide as verified live 2026-12-12: programmes listed under
// exact channel headings, e.g. "Liverpool vs Leeds United - English
// Premier League 2026/2027 - Week 15" under beIN SPORTS 1.
// Run: npx tsx test/bein-guide.test.ts

import { findBeinChannel } from "../lib/bein-guide";
import { getWhereToWatch } from "../lib/where-to-watch";

const GUIDE = `
<html><body>
<h2>beIN SPORTS 1</h2>
<div>Liverpool vs Leeds United - English Premier League 2026/2027 - Week 15</div>
<div>14:30 17:00</div>
<h2>beIN SPORTS 3</h2>
<div>Levante vs Alavés - Spanish LaLiga 2026/2027 - Week 16</div>
<div>Paris Saint-Germain vs Paris FC - French Ligue 1 2026/2027 - Week 14</div>
<h2>beIN SPORTS 4</h2>
<div>Málaga vs Barcelona - Spanish LaLiga 2026/2027 - Week 16</div>
<h2>beIN SPORTS XTRA 2</h2>
<div>Some Other vs Programme - Premier League</div>
</body></html>`;

let failures = 0;
const check = (name: string, ok: boolean, extra = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${extra}`);
  if (!ok) failures++;
};

check(
  "exact channel Liverpool-Leeds = beIN SPORTS 1",
  findBeinChannel(GUIDE, "Liverpool", "Leeds United")?.channel ===
    "beIN SPORTS 1",
);
check(
  "exact channel Malaga-Barcelona = beIN SPORTS 4 (accents)",
  findBeinChannel(GUIDE, "Málaga", "FC Barcelona")?.channel ===
    "beIN SPORTS 4",
);
check(
  "exact channel PSG-Paris FC = beIN SPORTS 3",
  findBeinChannel(GUIDE, "Paris Saint-Germain", "Paris FC")?.channel ===
    "beIN SPORTS 3",
);
check(
  "unlisted fixture = null, never guessed",
  findBeinChannel(GUIDE, "Arsenal", "Chelsea") === null,
);
check(
  "one team only = null",
  findBeinChannel(GUIDE, "Liverpool", "Chelsea") === null,
);

// Rights table still intact: generic name without a fixture.
const generic = getWhereToWatch("eng.1", "MA");
check(
  "generic rights holder unchanged",
  generic.broadcasters[0]?.name === "beIN SPORTS",
);

console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
