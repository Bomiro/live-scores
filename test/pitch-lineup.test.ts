// Pitch formation parsing (Arch). Run: npx tsx test/pitch-lineup.test.ts
import { canDrawPitch, parseFormation } from "../lib/formation";

let failures = 0;
function check(name: string, ok: boolean) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}`);
  if (!ok) failures += 1;
}

check("4-3-2-1 parses", JSON.stringify(parseFormation("4-3-2-1")) === "[4,3,2,1]");
check("3-4-2-1 parses", JSON.stringify(parseFormation("3-4-2-1")) === "[3,4,2,1]");
check("4-4-2 parses", JSON.stringify(parseFormation("4-4-2")) === "[4,4,2]");
check("null rejected", parseFormation(null) === null);
check("empty rejected", parseFormation("") === null);
check("sum != 10 rejected", parseFormation("4-4-3") === null);
check("garbage rejected", parseFormation("four-four-two") === null);
check("single line rejected", parseFormation("10") === null);

const xi = Array.from({ length: 11 }, (_, i) => i);
check(
  "both XIs + formations draw",
  canDrawPitch({ xi, formation: "4-3-2-1" }, { xi, formation: "3-4-2-1" }),
);
check(
  "missing formation falls back to list",
  !canDrawPitch({ xi, formation: null }, { xi, formation: "3-4-2-1" }),
);
check(
  "short XI falls back to list",
  !canDrawPitch({ xi: xi.slice(0, 10), formation: "4-4-2" }, { xi, formation: "3-4-2-1" }),
);

console.log(failures === 0 ? "ALL GREEN" : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
