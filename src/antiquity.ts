import type { Gear, Weapon } from "./game";

// A base keeps its bonus even if an affix with the same stat is changed.
type Base = readonly [title: string, stat: number, amount: number];
const armour: Base[] = [
  ["Crown of the Watch", 7, 8],
  ["Rampart Mantle", 0, 5],
  ["Heartwood Cuirass", 2, 6],
  ["Duelist’s Grasp", 4, 3],
  ["Marchwarden Plate", 6, 8],
  ["Windstep Treads", 3, 4],
];
const arms: Record<Weapon, Base> = {
  sword: ["Dawnsteel", 1, 5],
  bow: ["Nightstring", 4, 4],
  axe: ["Kingsplitter", 5, 9],
  shield: ["Winter Bastion", 0, 6],
  clericStaff: ["Saint’s Crook", 2, 7],
  mageStaff: ["Starfall", 6, 10],
};
export const ancientBase = (g: Gear): Base | undefined =>
  g.slot === 6
    ? g.weapon && Object.hasOwn(arms, g.weapon)
      ? arms[g.weapon]
      : undefined
    : armour[g.slot];
export const ancientChance = (hard: boolean) => (hard ? 12 : 8);
export function rollAncient(g: Gear, hard: boolean, random = Math.random) {
  if (
    g.affixes &&
    !g.corruption &&
    !g.ancient &&
    ancientBase(g) &&
    random() * 100 < ancientChance(hard)
  )
    g.ancient = true;
  return g;
}

export const rites = {
  flame: ["Flame", 1, 6],
  iron: ["Iron", 0, 7],
  gale: ["Gale", 3, 4],
} as const;
export type Rite = keyof typeof rites;
export const riteKeys = Object.keys(rites) as Rite[];
export const fates = [
  { id: "exalted", name: "Exalted", chance: 15, multiplier: 2 },
  { id: "blessed", name: "Blessed", chance: 45, multiplier: 1 },
  { id: "sealed", name: "Sealed", chance: 25, multiplier: 0 },
  { id: "fractured", name: "Fractured", chance: 15, multiplier: 0 },
] as const;
export type Corruption = { rite: Rite; fate: (typeof fates)[number]["id"] };
export const fateOf = (g: Gear) =>
  fates.find((f) => f.id === g.corruption?.fate);
export const qualityCap = 20;
export const mainScale = (g: Gear) =>
  ((100 + (g.quality ?? 0)) / 100) *
  (g.corruption?.fate === "fractured" ? 0.75 : 1);

export function riteBonus(mark: Corruption): [number, number] {
  const [, stat, n] = rites[mark.rite];
  const power = fates.find((f) => f.id === mark.fate)!.multiplier;
  return [stat, n * power];
}
export function extraStats(g: Gear) {
  const mods: [number, number][] = [];
  const base = g.ancient && ancientBase(g);
  if (base) mods.push([base[1], base[2]]);
  if (g.corruption) mods.push(riteBonus(g.corruption));
  return mods;
}

export function validFinish(g: Gear) {
  if (
    g.ancient === undefined &&
    g.quality === undefined &&
    g.corruption === undefined
  )
    return true;
  if (
    !g.affixes ||
    !Number.isInteger(g.slot) ||
    !ancientBase(g) ||
    !Number.isInteger(g.main) ||
    g.main < 0 ||
    g.main > 5 ||
    (g.ancient !== undefined && g.ancient !== true) ||
    (g.quality !== undefined &&
      (!Number.isInteger(g.quality) ||
        g.quality < 0 ||
        g.quality > qualityCap ||
        g.quality % 5 !== 0))
  )
    return false;
  const c = g.corruption;
  return c === undefined || (!!c && riteKeys.includes(c.rite) && !!fateOf(g));
}
