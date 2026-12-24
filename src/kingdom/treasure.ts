import type { Gear, Save } from "../game";

export const inscriptions = {
  cinder: [
    "Cinderwake",
    12,
    24,
    "chance to inflict Burn on strike before resistance",
  ],
  briar: [
    "Thornkiss",
    12,
    24,
    "chance to inflict Poison on strike before resistance",
  ],
  hunter: [
    "Hound of Winter",
    8,
    18,
    "more strike damage against burning or poisoned enemies",
  ],
  mercy: ["Saint’s Promise", 7, 18, "more healing given"],
  axe: [
    "Headsman",
    9,
    21,
    "more strike damage against enemies below half health",
  ],
  ward: ["Iron Vigil", 5, 12, "less strike damage while above half health"],
} as const;
export type Glyph = keyof typeof inscriptions;
export type Inscription = { key: Glyph; value: number; source: string };
export function describeMark(mark: Inscription) {
  const [name, min, max, effect] = inscriptions[mark.key];
  return { name, min, max, effect: mark.value + "% " + effect };
}
export function inscribe(
  g: Gear,
  kind: string,
  source: string,
  first: boolean,
  random = Math.random,
) {
  const pool: Glyph[] =
    kind === "D"
      ? ["cinder", "hunter"]
      : kind === "F"
        ? ["axe", "ward"]
        : kind === "R"
          ? ["briar", "hunter"]
          : kind === "H"
            ? ["mercy", "ward"]
            : ["ward", "hunter", "axe", "mercy", "briar", "cinder"];
  if (
    !first &&
    random() >= (kind === "D" || kind === "F" ? 0.65 : 0.14 + 0.05 * g.rank)
  )
    return;
  const key = pool[Math.floor(random() * pool.length)];
  stamp(g, key, source, random);
}
export function stamp(
  g: Gear,
  key: Glyph,
  source: string,
  random = Math.random,
) {
  const [, min, max] = inscriptions[key];
  g.inscription = {
    key,
    value: min + Math.floor(random() * (max - min + 1)),
    source,
  };
}
export function bestMarks(gear: Gear[]) {
  const out = { cinder: 0, briar: 0, hunter: 0, mercy: 0, axe: 0, ward: 0 };
  for (const { inscription: m } of gear)
    if (m) out[m.key] = Math.max(out[m.key], m.value / 100);
  return out;
}
export function temper(s: Save, id: string) {
  const gear = s.gear.find((g) => g.id === id);
  if (gear?.corruption || gear?.locked) return;
  const mark = gear?.inscription;
  if (!mark || mark.value >= inscriptions[mark.key][2] || (s.ore ?? 0) < 8)
    return;
  s.ore = (s.ore ?? 0) - 8;
  mark.value++;
}
