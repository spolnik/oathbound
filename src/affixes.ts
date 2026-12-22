import { validFinish } from "./antiquity";
import type { Gear } from "./game";

// Indexes stay paired with Gear.subs, the values used by combat. Even
// positions are prefixes, odd positions suffixes, up to three of each.
export type Affix = { tier: number; boosts: number };
const names = [
  ["Ironbound", "of the Rampart"],
  ["Serrated", "of Wrath"],
  ["Giant’s", "of the Oak"],
  ["Fleet", "of the Gale"],
  ["Keen", "of the Hawk"],
  ["Ruthless", "of Ruin"],
  ["Unerring", "of True Sight"],
  ["Resolute", "of Defiance"],
];
export const affixName = (stat: number, index: number) =>
  names[stat][index % 2];
export const bestTier = (stars: number) => Math.max(1, 6 - stars);
export const baseMin = (tier: number) => 6 - tier;
export const countOdds = [
  [],
  [],
  [50, 30, 15, 5], // Rare, 3 to 6
  [50, 35, 15],
  [65, 35],
  [100],
];
export const minCount = (rank: number) => 7 - countOdds[rank].length;
function rollCount(rank: number, chance: number) {
  let n = 100 * chance;
  for (const [j, weight] of countOdds[rank].entries()) {
    n -= weight;
    if (n < 0) return minCount(rank) + j;
  }
  return 6;
}

export function rollAffixes(item: Gear, random = Math.random) {
  const available = names.map((_, i) => i).filter((i) => i !== item.main);
  const count = rollCount(item.rank, random());
  const tiers = 6 - bestTier(item.tier);
  item.affixes = [];
  for (let i = 0; i < count; i++) {
    const [stat] = available.splice(Math.floor(random() * available.length), 1);
    // Favour modest rolls even on high-star equipment.
    const tier = 5 - Math.floor(tiers * random() ** 1.5);
    item.affixes.push({ tier, boosts: 0 });
    item.subs.push([stat, baseMin(tier) + (random() < 0.5 ? 0 : 1)]);
  }
}

export function validAffixes(g: Gear) {
  if (!validFinish(g) || !Array.isArray(g.subs)) return false;
  const a = g.affixes;
  if (a === undefined) return g.subs.length <= 4;
  if (
    !Array.isArray(a) ||
    a.length !== g.subs.length ||
    a.length > 6 ||
    !Number.isInteger(g.rank) ||
    g.rank < 2 ||
    g.rank > 5 ||
    a.length < minCount(g.rank) ||
    !Number.isInteger(g.tier) ||
    g.tier < 1 ||
    g.tier > 6 ||
    !Number.isInteger(g.plus) ||
    g.plus < 0 ||
    g.plus > 16 ||
    g.jewel !== undefined ||
    g.treasure !== undefined ||
    g.regalia !== undefined
  )
    return false;
  const used = new Set([g.main]);
  let total = 0;
  for (const [i, mod] of a.entries()) {
    const pair = g.subs[i];
    if (
      !Array.isArray(pair) ||
      pair.length !== 2 ||
      !Number.isInteger(pair[0]) ||
      !names[pair[0]] ||
      used.has(pair[0]) ||
      !mod ||
      !Number.isInteger(mod.tier) ||
      mod.tier < bestTier(g.tier) ||
      mod.tier > 5 ||
      !Number.isInteger(mod.boosts) ||
      mod.boosts < 0 ||
      !Number.isInteger(pair[1])
    )
      return false;
    used.add(pair[0]);
    const base = pair[1] - mod.boosts;
    if (base < baseMin(mod.tier) || base > baseMin(mod.tier) + 1) return false;
    total += mod.boosts;
  }
  return total === Math.floor(g.plus / 4);
}
