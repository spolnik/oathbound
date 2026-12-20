import { isHero } from "../game";
import { held, railCost, stations } from "./karth";
import type { World } from "./world";
import { home, seedKey } from "./realms";
import { left, stride, activeId } from "./armies";
import { randomFor } from "./land";
import { revealArmy } from "./warfare";

import {
  crossings,
  expanded,
  lineAt,
  mouths,
  readyRoad,
  roadGuards,
  roadTitle,
  rowStart,
  type Crossing,
  type Decision,
} from "./underroads";
export type Underground = {
  roads?: Partial<Record<Crossing, Decision>>;
  seen: number[];
  cleared: number[];
  party?: { id: number; node: number; entry: number };
  message?: string;
};
export const passageCost = 35;
export function passages(w: World) {
  if (w.karth) return stations(w.karth, w.map);
  const rng = randomFor(seedKey(w.seed) + w.chapter * 431 + 907);
  const exits = new Map<number, number>([[5, home[0]]]);
  for (const east of [false, true]) {
    const mines = w.map.flatMap((v, i) =>
      v.kind === "O" && (w.grand ? v.x > 7 : i % 9 > 4) === east ? [i] : [],
    );
    const pick = mines[Math.floor(rng() * mines.length)];
    if (pick !== undefined) exits.set(east ? 9 : 10, pick);
  }
  const chambers = Array.from({ length: 15 }, (_, id) => {
    const col = id % 5,
      row = Math.floor(id / 5);
    const surface = exits.get(id);
    const kind =
      surface !== undefined
        ? "exit"
        : col === 2 || id === 4 || id === 12
          ? "guard"
          : id === 14 || id === 0
            ? "treasury"
            : rng() < 0.5
              ? "crystal"
              : "ore";
    const name =
      surface !== undefined
        ? w.map[surface].name
        : kind === "guard"
          ? [
              "Hollow bastion",
              "The red watch",
              "Iron vault",
              "Sunless court",
              "The abyss",
            ][Math.floor(rng() * 5)]
          : kind === "treasury"
            ? "Lost treasury"
            : kind === "crystal"
              ? "Star crystal"
              : "Ore vein";
    return {
      id,
      surface,
      kind,
      name,
      links: [] as number[],
      x: 11 + 19 * col + (rng() - 0.5) * 5,
      y: 17 + row * 32 + (rng() - 0.5) * 9,
    };
  });
  function join(a: number, b: number) {
    chambers[a].links.push(b);
    chambers[b].links.push(a);
  }
  for (let i = 0; i < 15; i++) {
    if (i % 5 !== 4) join(i, i + 1);
    if (i < 10 && (i % 5 === 0 || i % 5 === 4 || rng() < 0.56)) join(i, i + 5);
  }
  if (expanded(w)) {
    // Append after the original draws so old saves retain every room and link.
    for (const c of chambers) c.y = 50 + (c.y - 49) * 0.62;
    for (const line of crossings) {
      const offset = rowStart(line),
        ends = mouths(w, line),
        north = line === "north";
      for (let col = 0; col < 5; col++) {
        const id = offset + col,
          surface = col === 0 ? ends[0] : col === 4 ? ends[1] : undefined;
        const kind =
          surface !== undefined
            ? "exit"
            : col === 2
              ? "guard"
              : (col === 1) === north
                ? "ore"
                : "crystal";
        const name =
          surface !== undefined
            ? w.map[surface].name
            : kind === "guard"
              ? roadTitle(w, line)
              : kind === "ore"
                ? "Ore vein"
                : "Star crystal";
        chambers.push({
          id,
          surface,
          kind,
          name,
          links: [],
          x: 11 + 19 * col + (rng() - 0.5) * 3,
          y: (north ? 10 : 90) + (rng() - 0.5) * 3,
        });
        if (col) join(id - 1, id);
        if (col !== 2) join(id, (north ? 0 : 10) + col);
      }
    }
  }
  return chambers;
}
export function entrance(w: World) {
  const p = w.sides[0];
  return passages(w).find(
    (c) => c.surface === p.position && w.map[p.position]?.owner === 0,
  );
}
function arrive(w: World, id: number) {
  const d = w.depths!,
    room = passages(w)[id],
    p = w.sides[0];
  d.party!.node = id;
  if (w.karth) w.karth.lost = w.karth.lost.filter((node) => node !== id);
  d.seen = [...new Set([...d.seen, id, ...room.links])];
  const first = !d.cleared.includes(id);
  if (first) d.cleared.push(id);
  d.message = room.name;
  if (!first) return;
  if (room.kind === "treasury") {
    p.save.gold += 280;
    d.message += " · +280 gold";
  }
  if (room.kind === "crystal") {
    p.save.shards += 65;
    d.message += " · +65 gems";
  }
  if (room.kind === "ore") {
    p.save.ore = (p.save.ore ?? 0) + 8;
    d.message += " · +8 ore";
  }
}
export function descend(w: World) {
  const p = w.sides[0],
    entry = entrance(w);
  if (!entry || w.pending || w.winner !== undefined || w.depths?.party)
    return false;
  const d: Underground = (w.depths ??= { seen: [], cleared: [] });
  d.party = { entry: p.position, node: entry.id, id: activeId(p) };
  delete p.destination;
  revealArmy(p);
  arrive(w, entry.id);
  return true;
}
export function costBelow(w: World, id: number) {
  return w.karth
    ? railCost(w, id)
    : expanded(w) && held(w, id)
      ? 15
      : passageCost;
}
export function travelBelow(w: World, id: number) {
  const p = w.sides[0],
    d = w.depths,
    a = d?.party;
  if (
    !d ||
    !a ||
    w.pending ||
    w.winner !== undefined ||
    activeId(p) !== a.id ||
    left(p) < costBelow(w, id)
  )
    return false;
  const rooms = passages(w);
  if (!rooms[a.node].links.includes(id)) return false;
  p.moves = (left(p) - costBelow(w, id)) / stride;
  if (rooms[id].kind === "guard" && !held(w, id)) {
    w.pending = { type: "neutral", attacker: 0, at: a.entry, underground: id };
  } else arrive(w, id);
  return true;
}
export function clearChamber(w: World, id: number, won: boolean) {
  if (!w.depths?.party) return;
  if (won) arrive(w, id);
  else delete w.depths.party;
}
export function sentries(id: number, w?: World) {
  if (w && expanded(w) && lineAt(id)) return roadGuards(w, id);
  return id === 7
    ? [14, 60, 64, 14]
    : id === 2
      ? [18, 13, 14, 12]
      : [14, 64, 13, 14];
}

// Karth can cross supply caches. Elsewhere only cleared rooms permit transit.
// Recompute on confirmation so a stale quote cannot skip a fight.
export function railRoute(w: World, id: number) {
  const origin = w.depths?.party?.node;
  if (origin === undefined || (!w.karth && !expanded(w))) return;
  const list = passages(w);
  const best = new Map([[origin, 0]]);
  const queue = [{ node: origin, spent: 0, steps: [] as number[] }];
  while (queue.length) {
    queue.sort((a, b) => a.spent - b.spent);
    const v = queue.shift()!;
    if (v.node === id) return v;
    if (
      v.spent !== best.get(v.node) ||
      ((!w.karth || list[v.node].kind === "guard") && !held(w, v.node))
    )
      continue;
    for (const node of list[v.node].links) {
      const spent = v.spent + costBelow(w, node);
      if (spent >= (best.get(node) ?? Infinity)) continue;
      best.set(node, spent);
      queue.push({ node, spent, steps: [...v.steps, node] });
    }
  }
}
export function rideRail(w: World, id: number) {
  const route = railRoute(w, id);
  if (!route?.steps.length || route.spent > left(w.sides[0])) return false;
  return route.steps.every((next) => travelBelow(w, next));
}

export function validDepths(w: World) {
  const d = w.depths,
    fight = w.pending?.underground;
  if (d === undefined) return fight === undefined;
  if (!d) return false;
  const rooms = passages(w);
  const valid = (ids: number[]) =>
    Array.isArray(ids) &&
    new Set(ids).size === ids.length &&
    ids.every((id) => Number.isInteger(id) && !!rooms[id]);
  if (
    !valid(d.seen) ||
    !valid(d.cleared) ||
    !d.cleared.every((id) => d.seen.includes(id))
  )
    return false;
  if (d.roads !== undefined) {
    if (
      !expanded(w) ||
      !d.roads ||
      typeof d.roads !== "object" ||
      Array.isArray(d.roads)
    )
      return false;
    for (const [key, r] of Object.entries(d.roads)) {
      if ((key !== "north" && key !== "south") || !readyRoad(w, key) || !r)
        return false;
      if (
        r.choice !== "trade" &&
        !(
          r.choice === "salvage" &&
          typeof r.item === "string" &&
          r.item &&
          Number.isInteger(r.captain) &&
          isHero(r.captain)
        )
      )
        return false;
    }
  }
  const a = d.party;
  if (!a) return fight === undefined && a === undefined;
  const p = w.sides[0];
  if (
    !p ||
    a.id !== activeId(p) ||
    !d.cleared.includes(a.node) ||
    a.entry !== p.position ||
    !rooms.some((v) => v.surface === a.entry)
  )
    return false;
  return (
    !w.pending ||
    (fight !== undefined &&
      w.pending.type === "neutral" &&
      w.pending.attacker === 0 &&
      w.pending.at === a.entry &&
      rooms[a.node].links.includes(fight) &&
      rooms[fight].kind === "guard" &&
      !d.cleared.includes(fight))
  );
}
