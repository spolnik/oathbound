import type { FieldOrder } from "../combat";
import { names, relicArms, weaponNames } from "../game";
import type { Effect } from "../status";
import { chronicles } from "./chronicles";
import { heirlooms, type Heirloom } from "./heirlooms";
import { choices, promises, tales } from "./warStories";
import type { World } from "./world";
import type { Side } from "./realms";

export const books = [
  "The Fallen Order",
  "The Hollow Hunt",
  "The Last Legion",
  "Heart of Winter",
  "The Ashen Covenant",
];

// Existing players keep any book they already started, even if they saved
// on the battle screen before the first victory. Untouched slots go local.
function started(w: World, s: Side, k: number) {
  return (
    w.renown![s].chapters[k] > 0 ||
    (w.pending?.attacker === s && w.pending.trial?.venue === k + 2)
  );
}
export function identifyBooks(w: World, s: Side) {
  w.renown![s].inherited ??= books.flatMap((_, k) =>
    started(w, s, k) ? [k] : [],
  );
}
export function inherited(w: World, s: Side, k: number) {
  return w.renown![s].inherited?.includes(k) ?? started(w, s, k);
}
function realmFor(w: World, s: Side, k: number) {
  return inherited(w, s, k) ? 0 : w.chapter;
}
export function storyTitle(w: World, s: Side, k: number) {
  return chronicles[realmFor(w, s, k) - 1]?.[k].title ?? books[k];
}

// Battlefield, boss opening, and the two possible company boons at stage 12.
type Boon = Extract<
  Effect,
  | "guard"
  | "might"
  | "haste"
  | "counter"
  | "regen"
  | "crit"
  | "focus"
  | "ward"
  | "shield"
>;
type Tactic = [number, Boon, Boon, Boon, Boon];
const tactics: Tactic[][] = [
  [
    [9, "regen", "ward", "regen", "focus"],
    [1, "counter", "guard", "crit", "shield"],
    [7, "might", "ward", "might", "ward"],
    [6, "shield", "focus", "haste", "regen"],
    [5, "might", "counter", "guard", "crit"],
  ],
  [
    [7, "guard", "counter", "ward", "might"],
    [1, "crit", "haste", "focus", "guard"],
    [9, "counter", "crit", "haste", "ward"],
    [2, "shield", "might", "regen", "crit"],
    [7, "regen", "counter", "shield", "might"],
  ],
  [
    [4, "guard", "ward", "shield", "haste"],
    [6, "focus", "crit", "crit", "guard"],
    [9, "regen", "shield", "might", "focus"],
    [6, "haste", "focus", "ward", "haste"],
    [2, "crit", "focus", "guard", "might"],
  ],
  [
    [1, "counter", "haste", "haste", "shield"],
    [3, "haste", "might", "regen", "crit"],
    [9, "regen", "focus", "might", "ward"],
    [3, "crit", "ward", "focus", "guard"],
    [9, "guard", "regen", "regen", "haste"],
  ],
  [
    [4, "might", "crit", "shield", "crit"],
    [2, "guard", "shield", "ward", "might"],
    [7, "ward", "shield", "regen", "haste"],
    [8, "counter", "might", "guard", "focus"],
    [4, "might", "regen", "might", "shield"],
  ],
  [
    [1, "haste", "ward", "crit", "regen"],
    [5, "shield", "counter", "guard", "might"],
    [7, "regen", "crit", "ward", "haste"],
    [8, "focus", "might", "focus", "shield"],
    [5, "guard", "might", "haste", "guard"],
  ],
];
// Front line, archers and healers local to the court.
const guards = [
  [14, 13, 12, 6, 0, 2, 4, 3],
  [14, 13, 12, 18, 0, 7, 4, 6],
  [52, 13, 30, 32, 14, 31, 34, 6],
  [20, 22, 19, 21, 23, 25, 24, 26],
  [29, 31, 30, 32, 52, 33, 34, 36],
  [42, 40, 39, 41, 45, 44, 43, 46],
];
const captains = [
  [7, 25, 54, 61, 60],
  [8, 56, 9, 18, 7],
  [33, 52, 35, 34, 61],
  [24, 26, 25, 28, 50],
  [34, 36, 35, 53, 54],
  [43, 46, 45, 57, 58],
];
export type Adventure = {
  title: string;
  boss: number;
  lines: readonly string[];
  choices: readonly string[];
  promise: string;
  ground: number;
  opening: Boon[];
  boons: Boon[];
  guards: number[];
  captain: number;
  relic?: Heirloom;
  recruit?: number;
};
export function relicKind(key: Heirloom[1]) {
  const arm = relicArms[key];
  return arm ? weaponNames[arm.weapon] : key === "signet" ? "Ring" : "Amulet";
}
export function adventure(w: World, s: Side, k: number): Adventure {
  const ch = realmFor(w, s, k);
  const story = chronicles[ch - 1]?.[k];
  const relic = inherited(w, s, k) ? undefined : heirlooms[ch * 5 + k];
  const recruit =
    k === 0
      ? [11, 10, 37, 27, 38, 47][ch]
      : k === 2
        ? [7, 9, 36, 26, 35, 46][ch]
        : undefined;
  const [ground, a, b, left, right] = tactics[ch][k];
  const boss = story?.boss ?? [18, 51, 66, 65, 67][k];
  return {
    title: story?.title ?? books[k],
    boss,
    lines: story?.lines ?? tales[k],
    choices: story?.choices ?? choices[k],
    ground,
    opening: [a, b],
    boons: [left, right],
    guards: guards[ch].filter((id) => id !== boss),
    captain: captains[ch][k],
    relic,
    recruit,
    promise: relic
      ? [
          relic[0],
          relicKind(relic[1]),
          recruit !== undefined
            ? recruit === 7
              ? "Corvin · Legion Commander"
              : names[recruit] + " joins"
            : k === 4
              ? "25% Flamus"
              : "",
        ]
          .filter(Boolean)
          .join(" · ")
      : promises[k],
  };
}

export function storyFoes(a: Adventure, k: number, step: number, path: number) {
  const pool = a.guards;
  const pick = (n: number) => pool[n % pool.length];
  const offset = k + step - 1;
  const route = step >= 5 && path === 1 ? 1 : 0;
  if (step === 12) return [pick(k), a.boss, pick(k + 3 + route)];
  const band = [
    pick(offset),
    pick(offset + 1 + route),
    pick(offset + 3 + route),
  ];
  if (step >= 4) band.push(pick(offset + 5));
  if (step === 4 || step === 8) {
    const slot = band.indexOf(a.captain);
    if (slot >= 0) band[slot] = band[1];
    band[1] = a.captain;
  }
  return band;
}
export function finaleOrders(a: Adventure, path: number): FieldOrder[] {
  const orders: FieldOrder[] = [
    {
      unit: a.boss,
      label: names[a.boss] + " · " + a.title,
      friendly: false,
      effects: a.opening,
      turns: 2,
    },
  ];
  if (path === 0 || path === 1)
    orders.push({
      friendly: true,
      label: a.choices[path],
      effects: [a.boons[path]],
      turns: 2,
    });
  return orders;
}
