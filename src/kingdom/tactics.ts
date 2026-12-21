import { roles } from "../game";
import { activeId } from "./armies";
import { boardFor } from "./land";
import { castleTown } from "./citadels";
import type { World } from "./world";

export const layouts = {
  "Shield wall": [1, 0, 2, 4],
  Spearhead: [1, 3, 4, 5],
  Flanks: [0, 3, 2, 5],
};
export const cells = [
  "Front left",
  "Front center",
  "Front right",
  "Rear left",
  "Rear center",
  "Rear right",
];
export const terrains = {
  "High ground": { cells: [3, 5], attack: true },
  "River crossing": { cells: [1, 4], attack: false },
  Battlements: { cells: [0, 2], attack: false },
  "Forest edge": { cells: [0, 5], attack: true },
  Caverns: { cells: [2, 3], attack: false },
} as const;
export type Terrain = keyof typeof terrains;
export type Tactics = {
  terrain: Terrain;
  slots: number[];
  opponent?: number[];
};
export type Goal = {
  type: "Hold" | "Break";
  target: number;
  status: "Open" | "Won" | "Lost";
};
export function ground(w: World, at: number, below = false): Terrain {
  const b = boardFor(w),
    kind = (w.map[at] ?? b.extras.get(at))?.kind;
  if (below || kind === "D" || kind === "F" || kind === "O") return "Caverns";
  if (kind === "P" || b.surface[b.at(at)] === "bridge") return "River crossing";
  if (kind === "C" || castleTown(w.chapter, at) || w.map[at]?.fortified)
    return "Battlements";
  if (
    kind === "W" ||
    b.exits[b.at(at)]?.some((e) => b.surface[e.cell] === "heath") ||
    w.chapter === 3
  )
    return "Forest edge";
  return "High ground";
}
export const onGround = (terrain: Terrain, cell: number) =>
  (terrains[terrain].cells as readonly number[]).includes(cell);
export function valid(slots?: number[]): slots is number[] {
  return (
    Array.isArray(slots) &&
    slots.length === 4 &&
    new Set(slots).size === 4 &&
    slots.every((c) => Number.isInteger(c) && c >= 0 && c < 6)
  );
}
export function moveSlot(slots: number[], index: number, to: number) {
  const next = slots.slice(),
    other = slots.indexOf(to);
  if (other !== -1) next[other] = slots[index];
  next[index] = to;
  return next;
}
export function deploy(
  team: number[],
  layout: number[] = layouts["Shield wall"],
) {
  if (team.length === 1) return [1];
  const sorted = team
    .map((id, i) => ({
      i,
      priority:
        roles[id] === "Guardian"
          ? 0
          : roles[id] === "Reaver"
            ? 1
            : roles[id] === "Cleric"
              ? 3
              : 2,
    }))
    .sort((a, b) => a.priority - b.priority);
  const order =
    team.length === 3
      ? [1, 3, 5]
      : layout.slice().sort((a, b) => Number(a >= 3) - Number(b >= 3));
  const slots: number[] = [];
  sorted.forEach(({ i }, n) => (slots[i] = order[n]));
  return slots;
}
export function prepare(
  w: World,
  side: number,
  at: number,
  team: number[],
  below = false,
): Tactics {
  const terrain = ground(w, at, below),
    lord = w.sides[side];
  const saved = lord.formations?.[activeId(lord)];
  const preferred =
    terrain === "Caverns"
      ? layouts.Flanks
      : terrain === "High ground"
        ? layouts.Spearhead
        : layouts["Shield wall"];
  return {
    terrain,
    slots:
      side === 0 &&
      valid(saved) &&
      team.every((id, i) => lord.save.team[i] === id)
        ? saved.slice()
        : deploy(team, preferred),
  };
}
export function setup(tactics: Tactics, ids: number[]) {
  const slots = tactics.slots.slice();
  for (let i = 4; i < ids.length; i += 4)
    slots.push(
      ...deploy(
        ids.slice(i, i + 4),
        tactics.opponent ??
          (tactics.terrain === "High ground"
            ? layouts.Spearhead
            : layouts["Shield wall"]),
      ),
    );
  const hold =
    tactics.terrain === "River crossing" ||
    tactics.terrain === "Battlements" ||
    tactics.terrain === "Caverns";
  const goal: Goal = hold
    ? {
        type: "Hold",
        target: terrains[tactics.terrain].cells[0],
        status: "Open",
      }
    : {
        type: "Break",
        target: 4 + Math.max(0, slots.slice(4, 8).indexOf(1)),
        status: "Open",
      };
  return { slots, goal, terrain: tactics.terrain };
}
export function goalText(goal: Goal, names: string[]) {
  return goal.type === "Hold"
    ? "Hold " + cells[goal.target].toLowerCase() + " at end of R2"
    : "Defeat " + names[goal.target] + " by end of R2";
}
// Positions never replace combat indices. Damage, status sources and XP keep their original owners.
// Apply the screen to the living wave only, using the current formation.
export function inReach(id: number, enemies: number[], slots?: number[]) {
  if (!slots || !["Guardian", "Reaver"].includes(roles[id])) return enemies;
  const front = enemies.filter((i) => slots[i] < 3);
  return front.length ? front : enemies;
}
export function strikeFactor(
  terrain: Terrain,
  slots: number[],
  from: number,
  to: number,
  allies: number[],
) {
  const src = slots[from],
    dest = slots[to],
    attack = terrains[terrain].attack;
  const covered = dest >= 3 && allies.some((i) => slots[i] === dest - 3);
  return (
    (src < 3 ? 1.06 : 1) *
    (covered ? 0.8 : 1) *
    (attack && onGround(terrain, src) ? 1.12 : 1) *
    (!attack && onGround(terrain, dest) ? 0.85 : 1)
  );
}
