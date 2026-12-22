import { rollEquipment, names, weaponFor, weaponSlot } from "../game";
import { activeId } from "./armies";
import type { Land } from "./land";
import { campaign, type Side } from "./realms";
import { inscribe } from "./treasure";
import type { World } from "./world";

export const crossings = ["north", "south"] as const;
export type Crossing = (typeof crossings)[number];
export type Decision =
  { choice: "trade" } | { choice: "salvage"; item: string; captain: number };
export const tunnelFare = 55;
export const toll = 45;
export const expanded = (w: World) => !!w.grand && w.chapter !== 4 && !w.karth;
export const rowStart = (line: Crossing) => (line === "north" ? 15 : 20);
export const lineAt = (node: number) =>
  node < 15 || node >= 25 ? undefined : node < 20 ? "north" : "south";
export const lineRooms = (line: Crossing) =>
  Array.from({ length: 5 }, (_, i) => rowStart(line) + i);
export function roadTitle(w: World, line: Crossing) {
  return [
    ["Abbey Run", "The Smugglers’ Cut"],
    ["Pallbearers’ Way", "The Last Procession"],
    ["Glacier Run", "The Ember Flue"],
    ["Moonroot Walk", "The Thorn Gallery"],
    ["", ""],
    ["The Ash Vein", "Wyrmfall"],
  ][w.chapter][line === "north" ? 0 : 1];
}
export const guardLevel = (w: World, node: number) =>
  (node === 17 ? 7 : node === 22 ? 11 : 5) + w.chapter + (w.veteran ? 4 : 0);
export const roadStars = (line: Crossing) => (line === "north" ? 3 : 4);

// Choose permanent economic sites beyond either bank. Keep the two original
// iron mine lifts separate. Ownership, armies and current guards never move a shaft.
export function mouths(w: World, line: Crossing) {
  const z = line === "north" ? 1 : 7;
  return [4, 10].map((x, i) => {
    const score = (n: number) =>
      Math.abs(w.map[n].x - x) + Math.abs(w.map[n].z - z) * 2;
    const options = w.map.flatMap((v, n) =>
      (i === 0 ? v.x < 7 : v.x > 8) &&
      (line === "north" ? v.z <= 3 : v.z >= 5) &&
      ["G", "W", "S", "T"].includes(v.kind)
        ? [n]
        : [],
    );
    // The corner dungeons are fixed even on maps with no producers in this quadrant.
    return (
      options.sort((a, b) => score(a) - score(b) || a - b)[0] ??
      w.map.findIndex((v) => v.x === (i === 0 ? 3 : 11) && v.z === z)
    );
  });
}
export function readyRoad(w: World, line: Crossing) {
  return (
    expanded(w) && lineRooms(line).every((id) => w.depths?.cleared.includes(id))
  );
}
export function chooseRoadwork(
  w: World,
  line: Crossing,
  choice: Decision["choice"],
) {
  const d = w.depths,
    p = w.sides[0];
  if (
    !d?.party ||
    w.pending ||
    w.winner !== undefined ||
    activeId(p) !== d.party.id ||
    lineAt(d.party.node) !== line ||
    !readyRoad(w, line) ||
    d.roads?.[line]
  )
    return false;
  const title = roadTitle(w, line);
  let decision: Decision;
  if (choice === "trade") {
    const endpoints = mouths(w, line);
    for (const army of w.sides.slice(0, 2))
      army.seen = [...new Set([...army.seen, ...endpoints])];
    decision = { choice };
    d.message = title + " opened to both kingdoms.";
  } else if (choice === "salvage") {
    const captain = p.save.team[0],
      weapon = weaponFor(captain);
    if (!weapon) return false;
    const item = rollEquipment(
      weaponSlot,
      line === "north" ? 0 : 1,
      roadStars(line),
      3,
      weapon,
    );
    inscribe(item, line === "north" ? "F" : "D", title, true);
    p.save.gear.unshift(item);
    decision = { choice, item: item.id, captain };
    d.message = title + " · Forged a weapon for " + names[captain] + ".";
  } else return false;
  (d.roads ??= {})[line] = decision;
  w.log.unshift("Day " + w.day + " · " + d.message);
  w.log.length = Math.min(60, w.log.length);
  return true;
}
export function tradeRoutes(w: World) {
  if (!w.depths?.roads) return [];
  return crossings.flatMap((line) => {
    if (w.depths?.roads?.[line]?.choice !== "trade" || !readyRoad(w, line))
      return [];
    const [west, east] = mouths(w, line);
    return [{ line, west, east }];
  });
}
export function tolls(w: World, side: Side) {
  return (
    tradeRoutes(w).filter(
      ({ west, east }) =>
        w.map[west].owner === side && w.map[east].owner === side,
    ).length * toll
  );
}
export function tunnelLinks(w: World, b: Land) {
  if (!w.depths?.roads) return;
  const links = new Map<number, { cell: number; cost: number }>();
  for (const { west, east } of tradeRoutes(w)) {
    const a = b.at(west),
      z = b.at(east);
    links.set(a, { cell: z, cost: tunnelFare });
    links.set(z, { cell: a, cost: tunnelFare });
  }
  return links;
}

export function roadGuards(w: World, id: number) {
  const [a, b, c, d] = campaign[w.chapter].guards;
  return id === 17 ? [a, b, 14, c] : [a, c, d, 18];
}
