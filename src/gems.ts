import type { Gear, Save } from "./game";

// The casting fixes the main stat. Two independently valued cuts occupy
// ordinary substat slots, so comparisons and combat use the same numbers.
export const castings = {
  adder: { name: "Twin Adders", slot: 7, main: 3 },
  polaris: { name: "North Star", slot: 7, main: 4 },
  solstice: { name: "Solstice", slot: 7, main: 1 },
  lunette: { name: "Veiled Moon", slot: 9, main: 5 },
  vigil: { name: "Last Vigil", slot: 9, main: 0 },
  laurel: { name: "Laurel Heart", slot: 9, main: 2 },
} as const;
export type Casting = keyof typeof castings;
export const designs = Object.keys(castings) as Casting[];
export type GoldsmithTrack = { wins: number; target?: Casting };
export function validGoldsmith(track?: GoldsmithTrack) {
  return (
    track === undefined ||
    (!!track &&
      Number.isSafeInteger(track.wins) &&
      track.wins >= 0 &&
      (track.target === undefined || designs.includes(track.target)))
  );
}
export const interval = 4;
export const remaining = (s: Save) =>
  interval - ((s.goldsmith?.wins ?? 0) % interval);
export function nextJewel(s: Save) {
  return (
    s.goldsmith?.target ??
    designs.find((k) => !s.gear.some((g) => g.jewel === k)) ??
    designs[Math.floor((s.goldsmith?.wins ?? 0) / interval) % designs.length]
  );
}
export const groups = [
  "Guard",
  "Force",
  "Guard",
  "Tempo",
  "Tempo",
  "Force",
  "Will",
  "Will",
];
const limits = [
  [3, 9],
  [3, 9],
  [3, 9],
  [1, 5],
  [2, 7],
  [5, 14],
  [6, 16],
  [6, 16],
];
export function cutRange(plus: number, stat: number) {
  return limits[stat].map((v) => v + Math.floor(plus / 4));
}
export function conflict(main: number, stat: number, kept?: number) {
  if (stat === main) return "Main stat";
  if (kept !== undefined && groups[kept] === groups[stat])
    return groups[stat] + " already used";
  return "";
}
export function validJewel(g: Gear) {
  if (
    !g.jewel ||
    !designs.includes(g.jewel) ||
    g.treasure !== undefined ||
    g.roll !== undefined ||
    g.inscription !== undefined ||
    g.weapon !== undefined ||
    !Number.isInteger(g.plus) ||
    g.plus < 0 ||
    g.plus > 16 ||
    !Number.isInteger(g.tier) ||
    g.tier < 2 ||
    g.tier > 4 ||
    g.rank !== 2 ||
    g.set !== -1 ||
    !Array.isArray(g.subs) ||
    g.subs.length !== 2
  )
    return false;
  const { slot, main } = castings[g.jewel];
  return (
    main === g.main &&
    (g.slot === slot || (slot === 7 && g.slot === 8)) &&
    g.subs.every((pair, i) => {
      if (
        !Array.isArray(pair) ||
        pair.length !== 2 ||
        !Number.isInteger(pair[1]) ||
        !Number.isInteger(pair[0]) ||
        !limits[pair[0]]
      )
        return false;
      const [k, v] = pair,
        [lo, hi] = cutRange(g.plus, k);
      return !conflict(main, k, g.subs[1 - i]?.[0]) && v >= lo && v <= hi;
    })
  );
}
export function rollCut(
  plus: number,
  stat: number,
  random: () => number,
): [number, number] {
  const [lo, hi] = cutRange(plus, stat);
  return [stat, lo + Math.floor(random() * (hi - lo + 1))];
}
export function makeJewel(
  key: Casting,
  tier: number,
  random = Math.random,
): Gear {
  const { slot, main } = castings[key];
  const subs: Gear["subs"] = [];
  for (let i = 0; i < 2; i++) {
    const options = groups
      .map((_, k) => k)
      .filter((k) => !conflict(main, k, subs[0]?.[0]));
    subs.push(
      rollCut(0, options[Math.floor(random() * options.length)], random),
    );
  }
  return {
    id: crypto.randomUUID(),
    jewel: key,
    main,
    slot,
    owner: null,
    set: -1,
    tier,
    rank: 2,
    plus: 0,
    subs,
  };
}
// Always insert behind a simultaneous named drop. The ordinary item is
// subsequently prepended by the mode that owns the fight.
export function awardJewel(
  s: Save,
  tier: number,
  treasure?: string,
  random = Math.random,
) {
  const key = nextJewel(s);
  const track = (s.goldsmith ??= { wins: 0 });
  if (++track.wins % interval) return;
  const g = makeJewel(key, tier, random);
  s.gear.splice(treasure ? 1 : 0, 0, g);
  return g.id;
}
export const recutPrice = { ore: 8, gold: 200 };

export function jewelProgress(s: Save) {
  const n = remaining(s);
  return (
    castings[nextJewel(s)].name +
    " · " +
    (n === 1 ? "next victory" : n + " wins left")
  );
}
