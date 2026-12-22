import type { Gear, Save } from "./game";

// Each recipe leaves two independent marks on actual equipment. A captured
// pair works for its new owner even before they learn to reproduce it.
export const patterns = {
  wind: {
    name: "Windrunner",
    glyphs: ["Gale", "Dawn"],
    source: "Open a map chest",
    adventure: "Win a campaign battle",
    effect: "Start battle with Speed up for 2 turns.",
  },
  thorn: {
    name: "Thorncoil",
    glyphs: ["Briar", "Gale"],
    source: "Clear ruins or an underground guard",
    adventure: "Win campaign stage 5 or later",
    effect:
      "Each round, poison the first enemy who survives your direct hit for 2 turns.",
  },
  ember: {
    name: "Dragonfire",
    glyphs: ["Dawn", "Briar"],
    source: "Defeat a dragon at its lair",
    adventure: "Win a Dragon hunt",
    effect:
      "Each round, add one Burn to the first enemy who survives your direct hit.",
  },
  frost: {
    name: "Winterhold",
    glyphs: ["Gale", "Stone"],
    source: "Clear the Frozen Cathedral",
    adventure: "Clear the Frozen Cathedral",
    effect: "Start battle with a Shield worth 18% of max HP for 3 turns.",
  },
  grave: {
    name: "Second Spring",
    glyphs: ["Briar", "Stone"],
    source: "Clear the Necropolis",
    adventure: "Clear the Necropolis",
    effect:
      "Once per battle, survive a hit below half HP to gain Regeneration and Resistance up for 3 turns.",
  },
  anvil: {
    name: "Shatterbrand",
    glyphs: ["Stone", "Dawn"],
    source: "Clear the Ancient Forge",
    adventure: "Clear the Ancient Forge",
    effect:
      "Deal 15% more strike damage to enemies with Shield, Burn or Poison.",
  },
} as const;
export type Pattern = keyof typeof patterns;
export type Rune = { pattern: Pattern; half: 0 | 1 };
export const patternKeys = Object.keys(patterns) as Pattern[];
export const hallPattern = ["frost", "grave", "anvil"] as const;
export function learnPattern(s: Save, pattern: Pattern) {
  if (!patternKeys.includes(pattern) || s.runeBook?.includes(pattern)) return;
  (s.runeBook ??= []).push(pattern);
  return pattern;
}
export function learnAtRuins(s: Save) {
  // Some maps lack one or more gear halls. Ruins preserve a route to those recipes.
  const key = (["thorn", ...hallPattern] as const).find(
    (k) => !s.runeBook?.includes(k),
  );
  return key && learnPattern(s, key);
}
export function validBook(s: Save) {
  const b = s.runeBook;
  return (
    b === undefined ||
    (Array.isArray(b) &&
      b.length <= patternKeys.length &&
      new Set(b).size === b.length &&
      b.every((k) => patternKeys.includes(k)))
  );
}
export const gearForRunes = (g: Gear) =>
  Number.isInteger(g.slot) &&
  g.slot >= 0 &&
  g.slot <= 6 &&
  g.jewel === undefined &&
  g.treasure === undefined &&
  g.regalia === undefined;
export function validRune(g: Gear) {
  const r = g.rune;
  return (
    r === undefined ||
    (!!r &&
      gearForRunes(g) &&
      patternKeys.includes(r.pattern) &&
      (r.half === 0 || r.half === 1))
  );
}
export function links(worn: Gear[]) {
  const active = new Set<Pattern>();
  for (const g of worn) {
    const r = g.rune;
    if (
      r?.half === 0 &&
      worn.some(
        (t) =>
          t.slot !== g.slot &&
          t.owner === g.owner &&
          g.owner !== null &&
          t.rune?.pattern === r.pattern &&
          t.rune.half === 1,
      )
    )
      active.add(r.pattern);
  }
  return active;
}
export const activeOn = (s: Save, id: number) =>
  links(s.gear.filter((g) => g.owner === id));
export const canCut = (g: Gear) =>
  gearForRunes(g) && !g.locked && !g.corruption;
export const availableHalf = (g: Gear, pattern: Pattern, half: 0 | 1) =>
  g.rune ? g.rune.pattern === pattern && g.rune.half === half : canCut(g);
export function linkPlan(s: Save, key: Pattern, first: string, second: string) {
  const a = s.gear.find((g) => g.id === first),
    b = s.gear.find((g) => g.id === second);
  if (
    !a ||
    !b ||
    a.id === b.id ||
    a.slot === b.slot ||
    !patternKeys.includes(key) ||
    !s.runeBook?.includes(key) ||
    !availableHalf(a, key, 0) ||
    !availableHalf(b, key, 1)
  )
    return;
  const n = Number(!a.rune) + Number(!b.rune);
  return {
    a,
    b,
    ore: 3 * n,
    gold: 90 * n,
    owner: a.owner === b.owner ? a.owner : null,
  };
}
export function etch(s: Save, key: Pattern, first: string, second: string) {
  const plan = linkPlan(s, key, first, second);
  if (!plan || !plan.ore || plan.ore > (s.ore ?? 0) || s.gold < plan.gold)
    return false;
  const { a, b } = plan;
  s.gold -= plan.gold;
  s.ore = (s.ore ?? 0) - plan.ore;
  a.rune ??= { pattern: key, half: 0 };
  b.rune ??= { pattern: key, half: 1 };
  return true;
}
export function shiftRune(s: Save, from: string, to: string) {
  const a = s.gear.find((g) => g.id === from),
    b = s.gear.find((g) => g.id === to);
  if (!a?.rune || !b || b.rune || !canCut(a) || !canCut(b)) return false;
  b.rune = a.rune;
  delete a.rune;
  return true;
}
export function unmakeRune(s: Save, id: string) {
  const g = s.gear.find((t) => t.id === id);
  if (!g?.rune || !canCut(g) || !s.runeBook?.includes(g.rune.pattern))
    return false;
  delete g.rune;
  return true;
}

// A rival carves at most one pair per council. Preserve the building
// budget and enough ore to keep filling missing equipment slots.
export function carveForRival(s: Save, knights: number[], reserve: number) {
  if (!s.runeBook?.length || (s.ore ?? 0) < 15 || s.gold < reserve + 90) return;
  for (const id of knights) {
    const worn = s.gear.filter((g) => g.owner === id && gearForRunes(g));
    const active = links(worn);
    for (const key of s.runeBook) {
      if (active.has(key)) continue;
      const half = (n: 0 | 1) =>
        worn.find((g) => g.rune?.pattern === key && g.rune.half === n);
      const blank = worn.filter((g) => !g.rune && canCut(g));
      const a = half(0) ?? blank.shift();
      const b = half(1) ?? blank.shift();
      if (!a || !b) continue;
      const plan = linkPlan(s, key, a.id, b.id);
      if (
        plan &&
        s.gold - plan.gold >= reserve &&
        (s.ore ?? 0) - plan.ore >= 12 &&
        etch(s, key, a.id, b.id)
      )
        return key;
    }
  }
}
