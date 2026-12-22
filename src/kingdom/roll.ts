import { ranks, type Gear, canEquip, equip } from "../game";
import { protectedItem } from "../forge";
import { armies, muster, reserves } from "./armies";
import type { World } from "./world";

export const origins = {
  tavern: "Tavern",
  rescue: "Prison wagon",
  oath: "Legendary oath",
  summon: "Summon",
  order: "Faction order",
  parley: "Rival captain",
  inheritance: "Ironhold treaty",
  blackwood: "Survivors’ oath",
  winter: "Mountain guides",
  emerald: "Exiles",
  karth: "Copperhall guilds",
  cinder: "Emberfen clans",
};
export type Origin = keyof typeof origins;
type Entry = {
  origin: Origin;
  joined: number;
  first?: number;
  battles: number;
  victories: number;
};
export type Roll = { since: number; knights: Partial<Record<number, Entry>> };

// Starting companies and optional veterans are already sworn on day one.
// An old campaign starts keeping records at its next new recruit.
export function signRoll(w: World, id: number, origin: Origin) {
  if (!w.grand || !w.sides[0].save.roster.includes(id)) return;
  const roll = (w.roll ??= { since: w.day, knights: {} });
  roll.knights[id] ??= { origin, joined: w.day, battles: 0, victories: 0 };
}

export function recordBattle(w: World, ids: number[], won: boolean) {
  if (!w.roll) return;
  for (const id of new Set(ids.slice(0, 4))) {
    const entry = w.roll.knights[id];
    if (!entry) continue;
    entry.first ??= w.day;
    entry.battles++;
    if (won) entry.victories++;
  }
}

export function validRoll(w: World) {
  const roll = w.roll;
  if (roll === undefined) return true;
  if (
    !roll ||
    !w.grand ||
    !Number.isSafeInteger(roll.since) ||
    roll.since < 1 ||
    roll.since > w.day ||
    !roll.knights ||
    typeof roll.knights !== "object" ||
    Array.isArray(roll.knights)
  )
    return false;
  return Object.entries(roll.knights).every(
    ([key, e]) =>
      String(+key) === key &&
      w.sides[0].save.roster.includes(+key) &&
      e &&
      typeof e.origin === "string" &&
      Object.hasOwn(origins, e.origin) &&
      Number.isSafeInteger(e.joined) &&
      e.joined >= roll.since &&
      e.joined <= w.day &&
      Number.isSafeInteger(e.battles) &&
      e.battles >= 0 &&
      Number.isSafeInteger(e.victories) &&
      e.victories >= 0 &&
      e.victories <= e.battles &&
      (e.first === undefined
        ? e.battles === 0
        : e.battles > 0 &&
          Number.isSafeInteger(e.first) &&
          e.first >= e.joined &&
          e.first <= w.day),
  );
}

export function musterRoll(w: World) {
  const entries = w.sides[0].save.roster
    .flatMap((id) => {
      const e = w.roll?.knights[id];
      return e ? [{ id, ...e }] : [];
    })
    .sort((a, b) => a.joined - b.joined);
  return {
    entries,
    fielded: entries.filter((e) => e.first !== undefined).length,
    epic: entries.find((e) => ranks[e.id] >= 3),
    legend: entries.find((e) => ranks[e.id] >= 4),
  };
}

// A spare kit fills gaps only. Preserve assigned pieces and saved loadouts.
export function spareKit(w: World, id: number) {
  const save = w.sides[0].save;
  const occupied = new Set(
    save.gear.filter((g) => g.owner === id).map((g) => g.slot),
  );
  const spare = new Map<number, Gear>();
  for (const g of save.gear) {
    if (occupied.has(g.slot) || protectedItem(save, g) || !canEquip(g, id))
      continue;
    const prev = spare.get(g.slot);
    if (
      !prev ||
      g.tier > prev.tier ||
      (g.tier === prev.tier &&
        (g.rank > prev.rank || (g.rank === prev.rank && g.plus > prev.plus)))
    )
      spare.set(g.slot, g);
  }
  return [...spare.values()].sort((a, b) => a.slot - b.slot);
}

export function assignRecruit(
  w: World,
  id: number,
  company: number,
  slot: number,
  kit = false,
) {
  const p = w.sides[0],
    army = armies(p).find((a) => a.id === company);
  if (
    !w.grand ||
    w.depths?.party ||
    !army ||
    !reserves(p).includes(id) ||
    !Number.isInteger(slot) ||
    slot < 0 ||
    slot > army.team.length ||
    slot >= 4
  )
    return false;
  const team = [...army.team];
  team[slot] = id;
  if (!muster(w, 0, team, company)) return false;
  if (kit) for (const item of spareKit(w, id)) equip(p.save, item, id);
  return true;
}
