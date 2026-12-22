import type { World, Lord, Challenge } from "./world";
import { keepTier, buildingLevel } from "./town";
import { home, type Side } from "./realms";
import { localService } from "./valleys";
import type { Siege } from "../combat";

// Existing village identifiers still count towards chapter objectives and production.
const seats = [
  [28, 15],
  [27, 16],
  [29, 25],
  [29, 17],
  [27, 24],
  [29, 15],
];
export function castleTown(chapter: number, id: number) {
  return seats[chapter]?.includes(id) ?? false;
}
export function strongholds(w: World, s: Side) {
  return [home[s], ...seats[w.chapter].filter((i) => w.map[i].owner === s)];
}

export const charters = [
  {
    id: 0,
    paths: [
      ["Royal mint", "+100 daily gold"],
      ["Jewellers", "+20 daily gems"],
    ],
  },
  {
    id: 3,
    paths: [
      ["Siege foundry", "+30 gate damage per strike"],
      ["Steelworks", "+6 daily ore"],
    ],
  },
  {
    id: 6,
    paths: [
      ["Bastion", "+80 gate strength"],
      ["Fire arrows", "+6% tower damage"],
    ],
  },
] as const;
export type Branch = (typeof charters)[number]["paths"][number][0];
export const hasBranch = (p: Lord, b: Branch) =>
  Object.values(p.branches ?? {}).includes(b);
export function specializeTown(w: World, s: Side, id: number, branch: Branch) {
  const p = w.sides[s];
  if (
    w.pending ||
    w.winner !== undefined ||
    buildingLevel(p, id) < 2 ||
    p.branches?.[id] ||
    !charters
      .find((c) => c.id === id)
      ?.paths.some(([label]) => label === branch)
  )
    return false;
  (p.branches ??= {})[id] = branch;
  return true;
}
export const mantletCost = { wood: 12, ore: 16 };
export const mantletCover = 8;
export function canPrepareCover(w: World, s: Side) {
  const lord = w.sides[s];
  return (
    !!w.road &&
    !w.pending &&
    !w.depths?.party &&
    w.winner === undefined &&
    !w.road.mantlets?.[s] &&
    lord.wood >= mantletCost.wood &&
    (lord.save.ore ?? 0) >= mantletCost.ore
  );
}
// A kingdom owns one train of mobile shields. Supply it to the next
// capital assault regardless of which company or engine makes the attack.
export function prepareCover(w: World, s: Side) {
  if (!w.road || !canPrepareCover(w, s)) return false;
  const p = w.sides[s];
  p.wood -= mantletCost.wood;
  p.save.ore = (p.save.ore ?? 0) - mantletCost.ore;
  (w.road.mantlets ??= {})[s] = true;
  return true;
}
export function siegePlan(
  w: World,
  q: Challenge,
  ally: Side,
): Siege | undefined {
  const { attacker, at, type } = q;
  if (
    type !== "gate" &&
    !(
      (type === "neutral" || type === "field") &&
      castleTown(w.chapter, at) &&
      w.map[at].owner !== attacker
    )
  )
    return;
  return gateStats(w, attacker, ally, at, type === "gate");
}
export const baseForce = (engine: Siege["engine"]) =>
  engine === "Ram" ? 100 : 47;
export function gateStats(
  w: World,
  attacker: number,
  ally: number,
  at: number,
  capital: boolean,
): Siege {
  const lord = w.sides[attacker],
    owner = w.map[at].owner,
    d = owner === null ? undefined : w.sides[owner];
  const rank = capital && d ? keepTier(d) : 1;
  const roads =
    capital && w.bells && at === home[0]
      ? Math.min(2, w.bells.rescued.length)
      : capital && w.road && owner !== null && owner < 2
        ? w.road.supply[owner].filter((i) => w.map[i].owner !== attacker).length
        : 0;
  const max =
    (capital ? 120 : 85) +
    (rank - 1) * 35 +
    roads * 95 +
    (d && hasBranch(d, "Bastion") ? 80 : 0) -
    (capital && !attacker && at === home[1] && localService(w, "gate")
      ? 70
      : 0);
  const covered =
    capital &&
    (attacker === 0 || attacker === 1) &&
    !!w.road?.mantlets?.[attacker];
  const engine = lord.engine ?? "Ram";
  return {
    friendly: attacker === ally,
    engine,
    gate: max,
    max,
    force:
      baseForce(engine) +
      (hasBranch(lord, "Siege foundry") ? 30 : 0) +
      (capital && attacker === 0 && w.karth?.cannon ? 90 : 0),
    archers: 1 + roads,
    ...(roads ? { reserves: roads } : {}),
    ...(covered ? { covered } : {}),
    tower:
      w.portents?.index === 7
        ? 0
        : Math.max(
            0,
            6 +
              rank * 2 +
              roads * 5 +
              (d && hasBranch(d, "Fire arrows") ? 6 : 0) -
              (covered ? mantletCover : 0),
          ),
  };
}

// Permanent damage belongs to the fortress, independent of which company defends it.
export const siegeHealth = (w: World, defender: Side) =>
  100 -
  (w.karth ? 15 : 25) *
    ((w.karth ?? w.cinder ?? w.winter)?.cracks?.[defender] ?? 0);
export function crackKeep(w: World, defender: Side) {
  const siege = w.karth ?? w.cinder ?? w.winter;
  if (!siege) return;
  const counts = (siege.cracks ??= [0, 0]);
  if (counts[defender] >= 3) return;
  counts[defender]++;
  w.log.unshift(
    "Day " +
      w.day +
      " · " +
      w.map[home[defender]].name +
      " cracked under bombardment. Its defenders start the next siege at " +
      siegeHealth(w, defender) +
      "% HP.",
  );
  w.log.length = Math.min(60, w.log.length);
}
