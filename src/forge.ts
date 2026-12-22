import {
  ancientBase,
  fates,
  qualityCap,
  riteKeys,
  type Rite,
} from "./antiquity";
import { bestTier, validAffixes } from "./affixes";
import { conflict, cutRange, groups, rollCut, recutPrice } from "./gems";
import {
  type Gear,
  type Save,
  stats,
  sets,
  setBonus,
  slots,
  weaponSlot,
  obtainableWeapons,
  type Weapon,
  canEquip,
  rollEquipment,
  equip,
  isJewel,
  isRing,
} from "./game";
const description = [
  "20% chance to Freeze on a critical hit",
  "Cleanse yourself every third round",
  "Start with a shield",
  "Heal for 12% of strike damage",
  "Revive once at 20% HP",
  "25% chance to poison on hit",
  "25% chance to add Burn on hit",
  "Deal 15% more damage below half HP",
  "Start with Haste",
  "Deal 12% more damage against stronger foes (above 50% HP)",
];
export const setText = (i: number, n = 1) =>
  i < 8
    ? "+" + setBonus[i] * n + (i < 6 ? "% " : " ") + stats[i]
    : description[i - 8];
export const relic = (g: Gear) =>
  isJewel(g)
    ? ""
    : g.rank === 5
      ? "Everflame · +5% strike damage and +5% life steal"
      : g.rank === 4
        ? "Royal steel · +3% strike damage"
        : "";
export function powers(items: Gear[]) {
  items = items.filter((g) => !isJewel(g));
  const pairs = sets.map((_, i) =>
    Math.floor(items.filter((g) => g.set === i).length / 2),
  );
  const myth = items.filter((g) => g.rank === 5).length;
  const royal = items.filter((g) => g.rank === 4).length;
  return {
    pairs,
    damage: royal * 0.03 + myth * 0.05,
    drain: myth * 0.05 + (pairs[11] ? 0.12 : 0),
  };
}
export const oreValue = (item: Gear) =>
  2 + item.tier + item.rank * 2 + Math.floor(item.plus / 2);
export const recipes = [
  { rank: 2, tier: 3, ore: 12, gold: 200 },
  { rank: 3, tier: 4, ore: 30, gold: 600 },
  { rank: 4, tier: 5, ore: 70, gold: 1500 },
  { rank: 5, tier: 6, ore: 160, gold: 4000 },
];
function spend(s: Save, ore: number, gold: number) {
  if ((s.ore ?? 0) < ore || s.gold < gold) return false;
  s.ore = (s.ore ?? 0) - ore;
  s.gold -= gold;
  return true;
}
export function craft(
  s: Save,
  set: number,
  slot: number,
  recipe: number,
  weapon: Weapon = "sword",
) {
  if (slot === weaponSlot && !obtainableWeapons.includes(weapon)) return;
  const r = recipes[recipe];
  if (!r || !sets[set] || !slots[slot] || !spend(s, r.ore, r.gold)) return;
  const item = rollEquipment(slot, set, r.tier, r.rank, weapon);
  s.gear.unshift(item);
  return item;
}
export const protectedItem = (s: Save, g: Gear) =>
  g.locked === true ||
  g.owner !== null ||
  Object.values(s.loadouts ?? {}).some((p) =>
    Object.values(p).some((ids) => ids.includes(g.id)),
  );
export function sellGear(s: Save, id: string) {
  const g = s.gear.find((t) => t.id === id);
  if (!g || protectedItem(s, g)) return;
  s.gold += g.tier * 50;
  s.gear = s.gear.filter((t) => t !== g);
}
export function dismantle(s: Save, id: string) {
  const g = s.gear.find((x) => x.id === id);
  if (!g || protectedItem(s, g)) return;
  s.ore = (s.ore ?? 0) + oreValue(g);
  s.gear = s.gear.filter((x) => x !== g);
}
export function reroll(s: Save, id: string, index: number) {
  const g = s.gear.find((x) => x.id === id);
  if (
    !g ||
    g.locked ||
    g.corruption ||
    g.jewel ||
    !Number.isInteger(index) ||
    !g.subs[index] ||
    !spend(s, 4, 100)
  )
    return;
  const pool = stats
    .map((_, i) => i)
    .filter((i) => i !== g.main && !g.subs.some(([k]) => k === i));
  g.subs[index][0] = pool[Math.floor(Math.random() * pool.length)];
}
export function recut(
  s: Save,
  id: string,
  index: number,
  stat: number,
  random = Math.random,
) {
  const g = s.gear.find((t) => t.id === id);
  if (
    !g?.jewel ||
    !(index === 0 || index === 1) ||
    !Number.isInteger(stat) ||
    !groups[stat] ||
    conflict(g.main, stat, g.subs[1 - index][0])
  )
    return;
  const [current, value] = g.subs[index];
  if (current === stat && value >= cutRange(g.plus, stat)[1]) return;
  if (!spend(s, recutPrice.ore, recutPrice.gold)) return;
  const next = rollCut(g.plus, stat, random);
  if (current === stat) next[1] = Math.max(next[1], value + 1);
  g.subs[index] = next;
  return next;
}
export function storeKit(s: Save, id: number, name: string) {
  if (!s.roster.includes(id) || !["A", "B", "C"].includes(name)) return;
  const worn = s.gear.filter((g) => g.owner === id);
  if (!worn.length) return;
  const kits = (s.loadouts ??= {});
  (kits[id] ??= {})[name] = worn
    .sort((a, b) => a.slot - b.slot)
    .map((g) => g.id);
}
export function wearKit(s: Save, id: number, name: string) {
  const ids = s.loadouts?.[id]?.[name];
  if (!ids?.length || !s.roster.includes(id)) return;
  const items = ids.flatMap((key) => s.gear.filter((g) => g.id === key));
  if (
    items.length !== ids.length ||
    items.some((g) => !canEquip(g, id) || (g.owner !== null && g.owner !== id))
  )
    return;
  for (const g of s.gear) if (g.owner === id) equip(s, g, null);
  const pair = items.filter((g) => isRing(g.slot));
  for (const g of items)
    equip(
      s,
      g,
      id,
      pair.length === 2 && isRing(g.slot) ? 7 + pair.indexOf(g) : undefined,
    );
}

// Taking a modifier destroys the donor. Enhancement points stay on the
// receiving slot, so a chain of transfers can never multiply them.
export function previewTransfer(
  target: Gear,
  index: number,
  donor: Gear,
  from: number,
) {
  const dst = target.affixes?.[index],
    src = donor.affixes?.[from];
  if (
    !dst ||
    !src ||
    !Number.isInteger(index) ||
    !Number.isInteger(from) ||
    target.id === donor.id ||
    target.locked ||
    target.corruption ||
    donor.corruption ||
    donor.locked ||
    donor.owner !== null ||
    index % 2 !== from % 2 ||
    src.tier < bestTier(target.tier)
  )
    return;
  const [stat, roll] = donor.subs[from];
  if (
    target.main === stat ||
    target.subs.some(([k], i) => k === stat && i !== index)
  )
    return;
  const value = roll - src.boosts + dst.boosts;
  if (
    stat === target.subs[index][0] &&
    value <= target.subs[index][1] &&
    src.tier >= dst.tier
  )
    return;
  return { stat, value, tier: src.tier, boosts: dst.boosts };
}
export function transferAffix(
  save: Save,
  id: string,
  index: number,
  source: string,
  from: number,
) {
  const target = save.gear.find((g) => g.id === id);
  const donor = save.gear.find((g) => g.id === source);
  if (
    !target ||
    !donor ||
    protectedItem(save, donor) ||
    !validAffixes(target) ||
    !validAffixes(donor)
  )
    return;
  const result = previewTransfer(target, index, donor, from);
  if (!result) return;
  const { stat, value, tier, boosts } = result;
  target.affixes![index] = { tier, boosts };
  target.subs[index] = [stat, value];
  save.gear = save.gear.filter((g) => g !== donor);
  return result;
}

export const forgeCosts = {
  polish: { ore: 3, gold: 100 },
  fusion: { ore: 20, gold: 800 },
  corrupt: { ore: 10, gold: 300 },
};
export function polish(s: Save, id: string) {
  const g = s.gear.find((t) => t.id === id);
  const cost = forgeCosts.polish;
  if (
    !g?.affixes ||
    g.locked ||
    g.corruption ||
    !validAffixes(g) ||
    (g.quality ?? 0) >= qualityCap ||
    !spend(s, cost.ore, cost.gold)
  )
    return;
  return (g.quality = (g.quality ?? 0) + 5);
}
export function fusionPiece(s: Save, g: Gear) {
  return (
    g.rank === 4 &&
    !!g.affixes &&
    !g.ancient &&
    !g.corruption &&
    !protectedItem(s, g) &&
    !!ancientBase(g) &&
    validAffixes(g)
  );
}
export function fuse(s: Save, id: string, source: string) {
  const g = s.gear.find((t) => t.id === id);
  const donor = s.gear.find((t) => t.id === source);
  const cost = forgeCosts.fusion;
  if (
    !g ||
    !donor ||
    donor === g ||
    !fusionPiece(s, g) ||
    !fusionPiece(s, donor) ||
    !spend(s, cost.ore, cost.gold)
  )
    return;
  g.ancient = true;
  s.gear = s.gear.filter((t) => t !== donor);
  return g;
}
export function corruptGear(
  s: Save,
  id: string,
  rite: Rite,
  random = Math.random,
) {
  const g = s.gear.find((t) => t.id === id);
  const cost = forgeCosts.corrupt;
  if (
    !g?.affixes ||
    g.corruption ||
    !ancientBase(g) ||
    !riteKeys.includes(rite) ||
    protectedItem(s, g) ||
    !validAffixes(g) ||
    !spend(s, cost.ore, cost.gold)
  )
    return;
  let n = random() * 100;
  const fate = fates.find((f) => (n -= f.chance) < 0) ?? fates.at(-1)!;
  return (g.corruption = { rite, fate: fate.id });
}
