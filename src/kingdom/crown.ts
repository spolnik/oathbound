import {
  cutImports,
  imported,
  reliefAtRisk,
  type Grain,
  type Settlement,
} from "./relief";
import { companyAt } from "./armies";
import { supplies, type World } from "./world";
import type { Side, Place } from "./realms";
import { buildingLevel } from "./town";

export type Claim = "Coronation" | "Surrender" | "Conquest";
export type Succession = {
  seats: number[];
  supply: [number[], number[]];
  pledges: [number[], number[]];
  ceremony?: { side: Side; dawn: number };
  intention: Claim;
  ending?: Claim;
  grain?: Partial<Record<Side, Grain>>;
  terms?: Settlement | "unsigned";
};
export const promises = [
  ["The ferrymen", "Rebuild the landing", "wood", 10],
  ["The millers", "Buy grain for winter", "gold", 420],
  ["The stonemasons", "Repair the abbey", "stone", 12],
  ["The guild", "Refit the city watch", "ore", 16],
  ["The archivists", "Redeem the royal seal", "gems", 180],
] as const;
// Public landmarks are determined by position so minor roads and treasure can vary.
export function charter(map: Place[]): Succession {
  function locate(x: number, z: number) {
    const id = map.findIndex((v) => v.x === x && v.z === z);
    if (id < 0) throw Error("Missing royal district");
    if (map[id].kind !== "V") throw Error("The council meets in towns");
    return id;
  }
  return {
    seats: [28, 15, locate(5, 1), locate(9, 7), locate(7, 5)],
    supply: [
      [locate(2, 3), locate(2, 5)],
      [locate(12, 3), locate(12, 5)],
    ],
    pledges: [[], []],
    intention: "Coronation",
  };
}
export const seatsHeld = (w: World, s: Side) =>
  w.road?.pledges[s].filter((i) => w.map[i].owner === s) ?? [];
// A paid pledge survives a blockade. A company can escort its delegate in person.
export function delegates(w: World, s: Side) {
  const held = seatsHeld(w, s);
  if (!held.length) return [];
  const lines = supplies(w, s);
  return held.filter((id) => lines.linked.has(id) || companyAt(w.sides[s], id));
}
export const severed = (w: World, s: Side) =>
  w.road?.supply[1 - s].filter((i) => w.map[i].owner === s).length ?? 0;
export function siegeRight(w: World, s: Side) {
  return (
    buildingLevel(w.sides[s], 3) >= 2 ||
    w.map.some((v) => v.kind === "O" && v.owner === s)
  );
}
export function promiseSeat(w: World, s: Side, at: number, pay = true) {
  const road = w.road,
    lord = w.sides[s];
  if (
    !road ||
    w.pending ||
    w.winner !== undefined ||
    w.map[at]?.owner !== s ||
    road.pledges[s].includes(at)
  )
    return false;
  const idx = road.seats.indexOf(at);
  if (idx < 0) return false;
  const [, , key, cost] = promises[idx];
  const save = lord.save;
  const amount =
    key === "gold"
      ? save.gold
      : key === "gems"
        ? save.shards
        : key === "ore"
          ? (save.ore ?? 0)
          : lord[key];
  if (amount < cost) return false;
  if (!pay) return true;
  if (key === "gold") save.gold -= cost;
  else if (key === "gems") save.shards -= cost;
  else if (key === "ore") save.ore = amount - cost;
  else lord[key] -= cost;
  road.pledges[s].push(at);
  return true;
}
export function proclaim(w: World, s: Side) {
  if (
    !w.road ||
    w.pending ||
    w.winner !== undefined ||
    w.road.ceremony ||
    delegates(w, s).length < 3
  )
    return false;
  w.road.ceremony = { side: s, dawn: w.day + 3 };
  return true;
}
export function reconcile(w: World, log: (t: string) => void) {
  const road = w.road;
  if (!road) return;
  cutImports(w, log);
  for (const s of [0, 1] as const) {
    const live = seatsHeld(w, s);
    if (live.length < road.pledges[s].length)
      log((s ? "Darius lost" : "You lost") + " the support of a council town.");
    road.pledges[s] = live;
    if (road.ceremony?.side === s && live.length < 3) {
      delete road.ceremony;
      log("The ceremony is cancelled. The council has withdrawn its blessing.");
    }
  }
}
export function successionDawn(w: World, log: (t: string) => void) {
  const road = w.road;
  if (!road || w.winner !== undefined || w.pending) return;
  reconcile(w, log);
  if (road.ceremony && delegates(w, road.ceremony.side).length < 3) {
    delete road.ceremony;
    log(
      "The delegation was cut off at dawn. The coronation is called off, but the towns keep their pledges.",
    );
  }
  if (road.ceremony && w.day >= road.ceremony.dawn) {
    w.winner = road.ceremony.side;
    road.ending = "Coronation";
    log(
      w.winner ? "Darius took the crown." : "The council crowned you at dawn.",
    );
    return;
  }
  if (w.day % 7 === 1) {
    road.intention =
      severed(w, 1) > 0
        ? "Surrender"
        : seatsHeld(w, 1).length >= 2
          ? "Coronation"
          : siegeRight(w, 1) && w.sides[1].wins >= 7
            ? "Conquest"
            : w.sides[1].save.gold < 300
              ? "Surrender"
              : "Coronation";
    log(
      "Darius has ordered his captains to pursue " +
        road.intention.toLowerCase() +
        ".",
    );
  }
  for (const i of road.seats)
    if (promiseSeat(w, 1, i))
      log("Darius won a vote at " + w.map[i].name + ".");
  if (proclaim(w, 1))
    log(
      "Darius has called the council. Take a pledged town before day " +
        (w.day + 3) +
        ".",
    );
}
export function crownPriority(w: World, at: number) {
  const road = w.road;
  if (!road || w.map[at]?.owner === 1) return 0;
  if (imported(w, 0)?.at === at) return 240;
  if (road.pledges[0].includes(at)) return road.ceremony?.side === 0 ? 300 : 55;
  if (road.supply[1].includes(at) && w.map[at].owner === 0) return 196;
  if (road.intention === "Surrender" && road.supply[0].includes(at)) return 78;
  if (road.seats.includes(at)) return road.intention === "Coronation" ? 64 : 28;
  if (
    road.intention === "Conquest" &&
    !siegeRight(w, 1) &&
    w.map[at]?.kind === "O"
  )
    return 60;
  return 0;
}
export function endFieldWar(w: World, s: Side, at?: number) {
  if (
    !w.road ||
    w.winner !== undefined ||
    at === undefined ||
    !reliefAtRisk(w, s === 1 ? 0 : 1, at)
  )
    return false;
  w.winner = s;
  w.road.ending = "Surrender";
  if (s === 0) w.road.terms = "unsigned";
  return true;
}
