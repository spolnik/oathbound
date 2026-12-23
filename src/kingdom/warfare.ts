import { countermarch, planEffects, planTurns } from "./countermarch";
import { ashOrders } from "./cinder";
import { railOrders } from "./karth";
import { courtOrders } from "./emerald";
import { winterOrders } from "./winter";
import { bellOrders } from "./blackwood";
import { buildingLevel } from "./town";
import { lastWatch, siegeCamp, siegeSignals, signalTurns } from "./relief";
import { battleFavour } from "./letters";
import { rallyField } from "./rally";
import { localService } from "./valleys";
import { supplyLines } from "./supply";
import { hostile } from "./diplomacy";
import type { World, Lord, Challenge } from "./world";
import { armies, activeId, companyAt } from "./armies";
import { home, production, type Side } from "./realms";
import { boardFor, range, search } from "./land";
import { names, roles } from "../game";
import { effects, type Effect } from "../status";
import type { FieldOrder } from "../combat";

export type Convoy = {
  side: Side;
  source: number;
  position: number;
  road: number[];
};
export const cargo = { gold: 220, ore: 4 };
import { readSociety, realmOrders } from "./economy";
export const fortPrice = { gold: 180, wood: 3, stone: 3 };
export const fortCost = (w: World, s: number) =>
  readSociety(w, s).house === "goblin" ? fortPrice.gold / 2 : fortPrice.gold;
export function canFortify(w: World, s: number, i: number) {
  const p = w.sides[s],
    v = w.map[i];
  return (
    !w.pending &&
    w.winner === undefined &&
    v?.owner === s &&
    !!production[v.kind] &&
    !v.fortified &&
    p.save.gold >= fortCost(w, s) &&
    p.wood >= fortPrice.wood &&
    p.stone >= fortPrice.stone
  );
}
export function fortify(w: World, s: number, i: number) {
  if (!canFortify(w, s, i)) return false;
  const p = w.sides[s];
  p.save.gold -= fortCost(w, s);
  p.wood -= fortPrice.wood;
  p.stone -= fortPrice.stone;
  w.map[i].fortified = true;
  return true;
}
export function woodland(w: World, id: number) {
  const b = boardFor(w),
    k = b.at(id);
  if (
    id < w.map.length ||
    b.extras.has(id) ||
    !["grass", "heath", "road"].includes(b.surface[k])
  )
    return false;
  const { cols } = b;
  return [-cols - 1, -cols, -cols + 1, -1, 1, cols - 1, cols, cols + 1].some(
    (d) => b.surface[k + d] === "wood",
  );
}
// Measure proximity on foot. A cliff face or a river is not a shortcut.
export function within(w: World, a: number, b: number, steps: number) {
  const board = boardFor(w),
    start = board.at(a),
    target = board.at(b);
  if (start === target) return true;
  if (range(start, target, board.cols) > steps * Math.SQRT2) return false;
  const visited = new Set([start]);
  let frontier = [start];
  for (let i = 0; i < steps; i++) {
    const next: number[] = [];
    for (const k of frontier)
      for (const edge of board.exits[k]) {
        if (edge.cell === target) return true;
        if (!visited.has(edge.cell)) {
          visited.add(edge.cell);
          next.push(edge.cell);
        }
      }
    frontier = next;
  }
  return false;
}
export const hidden = (p: Lord, id = activeId(p)) => !!p.ambushes?.includes(id);
export function revealArmy(p: Lord) {
  if (p.ambushes) p.ambushes = p.ambushes.filter((id) => id !== activeId(p));
}
export function conceal(w: World, s: Side) {
  const p = w.sides[s];
  if (
    w.pending ||
    w.winner !== undefined ||
    !p.moves ||
    hidden(p) ||
    !woodland(w, p.position)
  )
    return false;
  p.moves = 0;
  delete p.destination;
  (p.ambushes ??= []).push(activeId(p));
  return true;
}
// A field company controls each walkable edge around it, including diagonals.
// A capital has its own siege rules. Concealed companies use the ambush rules.
export function roadGuard(
  w: World,
  hostileSide: number,
  from: number,
  roads: Uint8Array,
  guarded?: Set<number>,
  visible?: ReadonlySet<number>,
) {
  if (!hostile(w, 0, hostileSide)) return;
  const b = boardFor(w);
  const k = b.at(from);
  if (!roads[k]) return;
  const p = w.sides[0];
  const defenders = armies(p).filter(
    (a) =>
      a.position !== home[0] &&
      !hidden(p, a.id) &&
      (!visible || visible.has(a.position)),
  );
  return (
    defenders.find((a) => a.position === from) ??
    defenders.find((a) => {
      const to = b.at(a.position);
      return (
        roads[to] &&
        b.exits[k].some((e) => e.cell === to) &&
        (b.region[k] === b.region[to] || !guarded?.has(b.region[k]))
      );
    })
  );
}
export function trap(w: World, s: Side, at: number) {
  const p = w.sides[s];
  if (!p.ambushes?.length) return;
  return armies(p).find(
    (a) =>
      hidden(p, a.id) &&
      within(w, a.position, at, readSociety(w, s).house === "elf" ? 4 : 2),
  );
}
export function support(w: World, s: Side, at: number) {
  const p = w.sides[s];
  return (p.companies ?? []).filter(
    (a) => !hidden(p, a.id) && within(w, a.position, at, 7),
  );
}
export function reinforcementOrders(
  w: World,
  s: Side,
  at: number,
  friendly: boolean,
): FieldOrder[] {
  return support(w, s, at).map(({ team }) => {
    const leader = team[0],
      effect = supportEffect(leader);
    return {
      friendly,
      effects: [effect],
      turns: 2,
      label: names[leader] + " reinforces · " + effects[effect][0],
      riders: { leader, friendly, effect, size: team.length },
    };
  });
}
export function supportEffect(id: number): Effect {
  switch (roles[id]) {
    case "Cleric":
      return "regen";
    case "Guardian":
      return "guard";
    case "Ranger":
      return "crit";
    default:
      return "might";
  }
}
export function watchAt(w: World, at: number): Side | undefined {
  if (!w.road) return;
  const b = boardFor(w);
  const x = w.map[b.region[b.at(at)]]?.x;
  const side = x <= 2 ? 0 : x >= 12 ? 1 : undefined;
  if (side !== undefined && lastWatch(w, side).length === 2) return side;
}
export function fieldOrders(w: World, q: Challenge, ally: Side, duel: boolean) {
  const orders: FieldOrder[] = w.cinder
    ? ashOrders(w, q, ally)
    : w.karth
      ? railOrders(w, q, ally)
      : w.emerald
        ? courtOrders(w, q, ally)
        : w.winter
          ? winterOrders(w, q, ally)
          : bellOrders(w, q);
  const estate = w.map[q.at];
  if (q.type === "neutral" && estate?.owner === null && estate.fortified)
    orders.push({
      friendly: false,
      effects: ["shield", "guard"],
      label: "Free town watch",
      turns: 2,
    });
  const favour = battleFavour(w, q);
  if (favour)
    orders.push({
      friendly: ally === 0,
      label: favour.e.title,
      effects: favour.g.buffs,
      turns: 2,
    });
  if (q.type === "field" && w.road) {
    const side = watchAt(w, q.at);
    if (side !== undefined)
      orders.push({
        friendly: side === ally,
        label: "Home guard",
        effects: ["guard", "counter"],
        turns: 2,
      });
  }
  if (q.type === "last") {
    const defender = q.attacker ? 0 : 1;
    if (w.road && buildingLevel(w.sides[q.attacker], 3) === 3) {
      const camp = siegeCamp(w, q.attacker);
      orders.push({
        friendly: ally === q.attacker,
        label: "Siege vanguard",
        effects: camp === undefined ? ["haste"] : ["haste", "might", "crit"],
        turns: 2,
      });
    }
    for (const watch of lastWatch(w, defender)) {
      orders.push({
        friendly: ally === defender,
        label: w.map[watch.at].name + " watch",
        effects: [...watch.effects],
        turns: 1,
      });
    }
  }
  if (q.type === "field" && localService(w, "moor")) {
    const b = boardFor(w);
    if (b.at(q.at) % b.cols >= b.cols / 2)
      orders.push({
        friendly: ally === 0,
        effects: ["haste"],
        label: "Beacon watch",
        turns: 2,
      });
  }
  for (const s of [0, 1] as const) {
    const friendly = s === ally;
    if (q.type === "field") {
      const order = rallyField(w, s, friendly);
      if (order) orders.push(order);
    }
    if (s !== q.attacker && q.ambush)
      orders.push({
        friendly,
        effects: ["haste", "might"],
        label: "Forest ambush",
        turns: 2,
      });
    if (w.map[q.at]?.fortified && w.map[q.at].owner === s)
      orders.push({
        friendly,
        effects: ["shield", "guard"],
        label: "Fortified estate",
        turns: 2,
      });
    if (!duel && s !== q.attacker && w.map[q.at]?.owner !== s) continue;
    orders.push(...realmOrders(w, s, q.at, friendly));
    orders.push(...reinforcementOrders(w, s, q.at, friendly));
  }
  if (q.type === "field") {
    const plan = countermarch(w, q.at);
    if (plan)
      orders.push({
        friendly: plan.victor === ally,
        label: "Countermarch",
        effects: [...planEffects],
        turns: planTurns,
      });
  }
  if (w.road && (q.type === "last" || q.type === "gate")) {
    const defender = q.attacker === 1 ? 0 : 1;
    const signal = siegeSignals(w, defender);
    if (signal.sappers || (q.type === "last" && signal.beacon))
      orders.push({
        friendly: ally === (signal.sappers ? defender : q.attacker),
        label: signal.sappers ? "Sappers" : "Storm beacons",
        effects: signal.penalties,
        turns: signalTurns,
      });
  }
  return orders;
}

export function cargoAt(w: World, s: Side, i: number) {
  return w.convoys?.find((c) => c.side === s && c.position === i);
}
export function payCargo(w: World, c: Convoy, s: Side) {
  if (!w.convoys?.includes(c)) return;
  w.convoys = w.convoys.filter((x) => x !== c);
  if (!s && !c.side && c.position === home[0] && c.road.length === 0)
    w.delivery = { day: w.day, source: c.source };
  const p = w.sides[s];
  p.save.gold += cargo.gold;
  p.save.ore = (p.save.ore ?? 0) + cargo.ore;
  return (
    (s ? "The rival" : "Your company") +
    (c.side === s ? " delivered" : " seized") +
    " the " +
    w.map[c.source].name +
    " caravan · +" +
    cargo.gold +
    " gold · +" +
    cargo.ore +
    " ore."
  );
}
export function escort(w: World, c: Convoy) {
  return armies(w.sides[c.side]).find(
    (a) =>
      !hidden(w.sides[c.side], a.id) && within(w, a.position, c.position, 3),
  );
}
export const convoyPace = 6;
export function trade(
  w: World,
  blocked: (s: Side, id: number) => boolean,
  note: (text: string) => void,
) {
  const b = boardFor(w);
  for (const c of [...(w.convoys ?? [])]) {
    const rival = c.side ? 0 : 1;
    for (let n = 0; n < convoyPace && c.road.length; n++) {
      const next = c.road[0];
      if (blocked(c.side, b.region[b.at(next)])) break;
      if (hostile(w, 0, 1) && companyAt(w.sides[rival], next)) {
        if (!escort(w, c)) note(payCargo(w, c, rival)!);
        break;
      }
      c.position = c.road.shift()!;
    }
    if (!c.road.length) note(payCargo(w, c, c.side)!);
  }
  if (w.day % 7 !== 1) return;
  for (const s of [0, 1] as const) {
    if (w.convoys?.some((c) => c.side === s)) continue;
    const lines = supplyLines(w, s, (i) => blocked(s, i));
    const estates = w.map.flatMap((v, i) =>
      v.owner === s && production[v.kind] && (!w.grand || lines.linked.has(i))
        ? [i]
        : [],
    );
    if (!estates.length) continue;
    const allowed = new Uint8Array(b.ids.length).fill(1);
    const closed = new Set(
      [...w.map.keys(), ...b.extras.keys()].filter((id) => blocked(s, id)),
    );
    const routes = search(
      b,
      home[s],
      allowed,
      new Set(),
      home[s ? 0 : 1],
      closed,
    );
    const paths = estates
      .map((source) => ({
        source,
        path: routes.course(source, Infinity, Infinity),
      }))
      .filter((a) => a.path?.steps.length)
      .sort((a, b) => b.path!.cost - a.path!.cost);
    if (!paths.length) continue;
    const { source, path } = paths[0];
    const road = [home[s], ...path!.steps.slice(0, -1)].reverse();
    (w.convoys ??= []).push({ source, side: s, position: source, road });
    if (!s)
      note(
        "A supply caravan left " +
          w.map[source].name +
          ". Escort it home for " +
          cargo.gold +
          " gold and " +
          cargo.ore +
          " ore.",
      );
  }
}
