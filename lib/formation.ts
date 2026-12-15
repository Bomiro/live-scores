// Formation parsing for the pitch lineup view. ESPN reports the
// formation as e.g. "4-3-2-1" (defence -> attack lines, goalkeeper
// excluded). Anything that does not describe exactly 10 outfielders
// in 2-5 lines is rejected so the UI falls back to the plain list
// instead of inventing positions.

/** "4-3-2-1" -> [4, 3, 2, 1]; null unless it sums to 10 outfielders. */
export function parseFormation(formation: string | null): number[] | null {
  if (!formation) return null;
  const lines = formation.split("-").map((n) => Number(n.trim()));
  if (lines.length < 2 || lines.length > 5) return null;
  if (lines.some((n) => !Number.isInteger(n) || n < 1 || n > 6)) return null;
  if (lines.reduce((a, b) => a + b, 0) !== 10) return null;
  return lines;
}

/** True when both starting XIs can be drawn on the pitch honestly. */
export function canDrawPitch(
  home: { xi: unknown[]; formation: string | null },
  away: { xi: unknown[]; formation: string | null },
): boolean {
  return (
    parseFormation(home.formation) !== null &&
    parseFormation(away.formation) !== null &&
    home.xi.length === 11 &&
    away.xi.length === 11
  );
}
