import type { Lord, World } from "./world";
import type { Side } from "./realms";
import { buildings, buildingLevel, keepId } from "./town";

const exposedPlots = [8, 7, 2, 3, 0, 5, 4, 1];

export function repairDays(lord: Lord, day: number, id: number) {
  const remaining = (lord.repairUntil?.[id] ?? 0) - day;
  return remaining >= 2 ? 2 : remaining === 1 ? 1 : 0;
}

// A repair concerns the fabric of the capital. It neither consumes the
// construction queue nor erases the campaign's permanent siege penalties.
export function repairCapital(w: World, defender: Side) {
  const lord = w.sides[defender];
  const wall = buildingLevel(lord, 6) ? 6 : keepId;
  // Shots land behind the gate first. On consecutive attacks, spread
  // damage to standing buildings before hitting the same target again.
  const exposed = exposedPlots.filter((id) => buildingLevel(lord, id));
  const district =
    exposed.find((id) => !repairDays(lord, w.day, id)) ?? exposed[0];
  const until = w.day + 2;
  const repairs = (lord.repairUntil ??= {});
  repairs[wall] = until;
  if (district !== undefined) repairs[district] = until;
  return repairReport(lord, w.day);
}

export function repairReport(lord: Lord, day: number) {
  const groups = [];
  for (const days of [1, 2]) {
    const names = [keepId, 6, ...exposedPlots]
      .filter((id) => repairDays(lord, day, id) === days)
      .map((id) => (id === keepId ? "Keep gate" : buildings[id][0]));
    if (names.length) groups.push(names.join(", ") + " by day " + (day + days));
  }
  return groups.length ? "Repairs · " + groups.join(" · ") : "";
}

export const repairHint = (days: number) =>
  (days === 2 ? "Siege damage · 2 days" : "Rebuilding · 1 day") +
  " to repair. Services continue.";
