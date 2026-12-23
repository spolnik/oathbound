import {
  canEquip,
  equip,
  gearSlots,
  isRing,
  weaponFor,
  weaponSlot,
  type Gear,
  type Save,
} from "../game";
import { craft, recipes } from "../forge";
import type { House } from "./economy";

// These are orders from the regular forge catalogue. A matched pair uses the
// existing combat effect and survives a change of wearer or a capture.
export const houseSets: Record<House, number> = {
  human: 10, // Aegis
  elf: 13, // Viper
  dwarf: 0, // Vanguard
  goblin: 14, // Inferno
  hobgoblin: 1, // Marauder
  undead: 11, // Bloodmoon
  elemental: 8, // Hoarfrost
};
const priority = [2, 0, 3, 1, 4, 5, weaponSlot];

export function smithOffer(save: Save, id: number, house: House) {
  if (save.away?.includes(id) || !save.roster.includes(id)) return;
  const set = houseSets[house],
    worn = save.gear.filter((g) => g.owner === id);
  const existing = worn.filter(
    (g) => g.slot <= weaponSlot && g.set === set,
  ).length;
  const slots = priority
    .filter(
      (slot) =>
        (slot !== weaponSlot || weaponFor(id)) &&
        !worn.some((g) => g.slot === slot),
    )
    .slice(0, existing % 2 ? 1 : 2);
  return slots.length ? { id, house, slots, existing } : undefined;
}

export type SmithOrder = { id: number; house: House; slots: number[] };
export function smithPrice(slots: number[]) {
  const { gold, ore } = recipes[0];
  return { gold: gold * slots.length, ore: ore * slots.length };
}

// Verify the exact empty slots at confirmation. Browsing does not roll gear.
export function issueGear(save: Save, order: SmithOrder) {
  const { id, house, slots } = order;
  const offer = smithOffer(save, id, house);
  if (
    !offer ||
    !slots.length ||
    !slots.every((slot, i) => slot === offer.slots[i])
  )
    return false;
  const { ore, gold } = smithPrice(slots);
  if ((save.ore ?? 0) < ore || save.gold < gold) return false;
  for (const slot of slots) {
    const piece = craft(save, houseSets[house], slot, 0, weaponFor(id));
    if (!piece) return false;
    equip(save, piece, id);
  }
  return true;
}

// The governor can reassign idle reserves' equipment, but never takes
// another deployed knight's gear. Keep ring seats interchangeable.
export function armyStores(save: Save, duty: number[]) {
  const serving = new Set(duty);
  const bySlot = gearSlots.map(() => [] as Gear[]);
  const fixed = new Map<number, Set<number>>();
  for (const g of save.gear) {
    if (g.locked || g.corruption) {
      if (g.owner !== null) {
        const seats = fixed.get(g.owner) ?? new Set<number>();
        seats.add(g.slot);
        fixed.set(g.owner, seats);
      }
      continue;
    }
    bySlot[isRing(g.slot) ? 7 : g.slot]?.push(g);
  }
  for (const pool of bySlot)
    pool.sort((a, b) => b.rank + b.tier + b.plus - a.rank - a.tier - a.plus);
  return (id: number, house: House) => {
    if (save.away?.includes(id) || !save.roster.includes(id)) return;
    let ring: Gear | undefined;
    for (const slot of bySlot.keys()) {
      if (fixed.get(id)?.has(slot)) continue;
      const best = bySlot[isRing(slot) ? 7 : slot].find(
        (g) =>
          g !== ring &&
          (g.owner === id || g.owner === null || !serving.has(g.owner)) &&
          canEquip(g, id),
      );
      if (!best) continue;
      if (best.owner !== id || best.slot !== slot) equip(save, best, id, slot);
      if (slot === 7) ring = best;
    }
    if ((save.ore ?? 0) < recipes[0].ore || save.gold < recipes[0].gold + 400)
      return;
    const offer = smithOffer(save, id, house);
    if (offer) issueGear(save, { id, house, slots: offer.slots.slice(0, 1) });
  };
}
