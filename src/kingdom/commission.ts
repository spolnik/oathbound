import {
  canEquip,
  hoardGuarantee,
  nextTreasure,
  roles,
  trackFor,
  weaponFor,
  weaponSlot,
  type Save,
  type Gear,
} from "../game";
import { remaining, cutRange, nextJewel } from "../gems";
import { bestMarks, inscriptions, type Glyph } from "./treasure";

export type Commission =
  { kind: "weapon"; knight: number; mark: Glyph } | { kind: "jewel" };
export const huntMarks: Record<number, readonly Glyph[]> = {
  [-1]: ["cinder", "hunter"],
  0: ["ward", "mercy"],
  1: ["briar", "hunter"],
  2: ["axe", "ward"],
};
export function validCommission(s: Save, hall: number, order: Commission) {
  if (!order || !huntMarks[hall]) return false;
  if (order.kind === "jewel") return remaining(s) === 1;
  return (
    order.kind === "weapon" &&
    s.roster.includes(order.knight) &&
    !!weaponFor(order.knight) &&
    huntMarks[hall].includes(order.mark)
  );
}
export function perfectCuts(g: Gear) {
  if (!g.jewel) return;
  for (const pair of g.subs) pair[1] = cutRange(g.plus, pair[0])[1];
}

// Compare the active mark after replacing only the weapon. Other slots can
// preserve a stronger value. Identical marks never add together in combat.
export function markForecast(s: Save, knight: number, mark: Glyph) {
  const worn = s.gear.filter((g) => g.owner === knight);
  const old = worn.find((g) => g.slot === weaponSlot);
  const current = Math.round(bestMarks(worn)[mark] * 100);
  const retained = bestMarks(worn.filter((g) => g !== old));
  const floor = Math.round(retained[mark] * 100);
  const [, low, high] = inscriptions[mark];
  const replaced = old?.inscription;
  const lost =
    replaced &&
    replaced.key !== mark &&
    replaced.value > Math.round(retained[replaced.key] * 100)
      ? {
          key: replaced.key,
          value: replaced.value,
          after: Math.round(retained[replaced.key] * 100),
        }
      : undefined;
  return {
    current,
    low: Math.max(low, floor),
    high: Math.max(high, floor),
    chance: Math.round(
      (100 * Math.max(0, high - Math.max(low - 1, current))) / (high - low + 1),
    ),
    lost,
  };
}

// A focused victory advances both tracks once. A second ordinary victory
// can reach a guarantee today that would otherwise move to tomorrow.
export function huntTrade(s: Save, hall: number, ap: number) {
  const track = trackFor(s, hall);
  return {
    jewel: ap >= 2 && remaining(s) === ap ? nextJewel(s) : undefined,
    treasure:
      ap >= 2 && track?.wins && hoardGuarantee(hall) - track.misses === ap
        ? nextTreasure(s, hall)
        : undefined,
  };
}

export function planCommission(
  s: Save,
  hall: number,
  ap: number,
): Commission | undefined {
  const marks = huntMarks[hall];
  if (ap < 2 || !marks) return;
  const trade = huntTrade(s, hall, ap);
  if (trade.treasure || trade.jewel) return;
  // Save the second point for perfect cuts after a regular victory.
  if (ap === 3 && remaining(s) === 2 && s.goldsmith?.target) return;
  const stores = s.gear.filter(
    (g) =>
      g.slot === weaponSlot && g.owner === null && !g.locked && !g.corruption,
  );
  // Allocate typed spares first, then any unbound weapons from old saves.
  stores.sort((a, b) => Number(!!b.weapon) - Number(!!a.weapon));
  for (const knight of s.team) {
    if (
      !s.roster.includes(knight) ||
      !weaponFor(knight) ||
      s.away?.includes(knight) ||
      s.gear.some((g) => g.owner === knight && g.slot === weaponSlot)
    )
      continue;
    const spare = stores.findIndex((g) => canEquip(g, knight));
    if (spare >= 0) {
      stores.splice(spare, 1);
      continue;
    }
    const worn = bestMarks(s.gear.filter((g) => g.owner === knight));
    const prefer: Glyph =
      hall === 0
        ? roles[knight] === "Cleric"
          ? "mercy"
          : "ward"
        : hall === 2
          ? roles[knight] === "Guardian"
            ? "ward"
            : "axe"
          : worn.briar || worn.cinder
            ? "hunter"
            : marks[0];
    const other = marks.find((m) => m !== prefer)!;
    const mark =
      markForecast(s, knight, prefer).chance === 0 &&
      (other !== "mercy" || roles[knight] === "Cleric")
        ? other
        : prefer;
    return { kind: "weapon", knight, mark };
  }
  if (
    remaining(s) === 1 &&
    s.goldsmith?.target &&
    !s.gear.some(
      (g) =>
        g.jewel === s.goldsmith?.target &&
        g.subs.every(([stat, value]) => value === cutRange(g.plus, stat)[1]),
    )
  )
    return { kind: "jewel" };
}
