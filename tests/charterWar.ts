import { production } from "../src/kingdom/realms";
import { land } from "../src/kingdom/land";
import { startWorld } from "../src/kingdom/world";
import { charterCost } from "../src/kingdom/crown";

export function charterWar(claimant: 0 | 1) {
  const w = startWorld(0, false, false, undefined, "River", 2, true);
  const c = w.road!;
  for (const v of w.map) {
    if (v.kind === "C") continue;
    if (production[v.kind]) v.owner = claimant;
    else v.next = 18;
  }
  w.clearedSites = Object.fromEntries(
    [...land(w.chapter, w.seed, true).extras]
      .filter(([, v]) => v.kind === "P")
      .map(([i]) => [i, 1]),
  );
  c.pledges[claimant] = c.seats.slice(0, 3);
  w.sides[claimant].position = c.seats[2];
  w.sides[claimant ? 0 : 1].save.gold = charterCost;
  c.ceremony = { side: claimant, dawn: 4 };
  return w;
}
