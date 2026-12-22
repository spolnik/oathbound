import type { Skill } from "./abilities";
import { roles, veyr } from "./game";
import type { Status } from "./status";
import { distance, neighbors, type Vault } from "./vault";

export const reactions = {
  storm: [
    "Storm chain",
    "Lightning arcs through connected water for 45% of ATK.",
  ],
  oil: [
    "Oil fire",
    "Ignite this oil once. The target and adjacent foes take 55% of ATK.",
  ],
  venom: [
    "Venom flare",
    "Spend Poison for 40% of ATK per stack on the victim and half as much on adjacent foes.",
  ],
  ice: ["Shatter", "Break Freeze for an extra 100% of ATK. The victim thaws."],
} as const;
export type Reaction = {
  kind: keyof typeof reactions;
  origin: number;
  hits: { unit: number; power: number }[];
};

// Start at the struck hex. Two pools separated by dry ground never conduct.
function pool(water: number[], at: number) {
  const wet = new Set([at]);
  for (const cell of wet)
    for (const next of neighbors[cell]) if (water.includes(next)) wet.add(next);
  return wet;
}
// Preview, Auto and damage resolution share this calculation. No dice are
// consumed, and effects applied by this very hit cannot detonate themselves.
export function forecastReactions(
  board: Vault,
  actor: number,
  id: number,
  skill: Skill,
  targets: number[],
  foes: number[],
  statuses: Status[][],
): Reaction[] {
  if (skill.healing || !targets.length) return [];
  const { positions: p, line } = board;
  const fire = !!(
    skill.burn ||
    skill.ignite ||
    id === veyr ||
    id === 16 ||
    skill.name === "Mortuary flame"
  );
  const heavy = roles[id] === "Reaver" || id === 67 || skill.taunt;
  const bolt =
    id === 63 || skill.effect === "shock" || line?.storm.includes(p[actor]);
  const events: Reaction[] = [];
  for (const origin of targets) {
    const cell = p[origin],
      s = statuses[origin];
    const splash = (power: number, falloff = 1) =>
      foes
        .filter((i) => distance(cell, p[i]) <= 1)
        .map((unit) => ({
          unit,
          power: unit === origin ? power : power * falloff,
        }));
    if (heavy && s.some((x) => x.kind === "freeze"))
      events.push({
        kind: "ice",
        origin,
        hits: [{ unit: origin, power: 100 }],
      });
    if (fire) {
      const n = s.filter((x) => x.kind === "poison").length;
      if (n) events.push({ kind: "venom", origin, hits: splash(40 * n, 0.5) });
      // Ashwing already has a separately forecast oil blast. Never expand
      // her red area after a player has moved to safety.
      if (line && board.oil.includes(cell))
        events.push({ kind: "oil", origin, hits: splash(55) });
    }
    if (bolt && line?.water.includes(cell)) {
      const cells = pool(line.water, cell);
      const hits = foes
        .filter((i) => i !== origin && cells.has(p[i]))
        .map((unit) => ({ unit, power: 45 }));
      if (hits.length) events.push({ kind: "storm", origin, hits });
    }
  }
  return events;
}

// Overlapping splashes of one kind hit each knight once at the strongest
// power. A poisoned enemy standing in oil can still trigger both reactions.
export function extraPower(events: Reaction[]) {
  const totals = new Map<number, number>();
  const strongest = new Map<string, number>();
  for (const { kind, hits } of events)
    for (const { unit, power } of hits) {
      const key = kind + unit,
        prev = strongest.get(key) ?? 0;
      if (power <= prev) continue;
      totals.set(unit, (totals.get(unit) ?? 0) + power - prev);
      strongest.set(key, power);
    }
  return totals;
}
