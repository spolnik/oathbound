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
  makeGear,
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
  const item = makeGear(slot, set, r.tier, r.rank, weapon);
  s.gear.unshift(item);
  return item;
}
export const protectedItem = (s: Save, g: Gear) =>
  g.locked === true ||
  g.owner !== null ||
  Object.values(s.loadouts ?? {}).some((p) =>
    Object.values(p).some((ids) => ids.includes(g.id)),
  );
export function dismantle(s: Save, id: string) {
  const g = s.gear.find((x) => x.id === id);
  if (!g || protectedItem(s, g)) return;
  s.ore = (s.ore ?? 0) + oreValue(g);
  s.gear = s.gear.filter((x) => x !== g);
}
export function reroll(s: Save, id: string, index: number) {
  const g = s.gear.find((x) => x.id === id);
  if (!g || g.jewel || !g.subs[index] || !spend(s, 4, 100)) return;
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
