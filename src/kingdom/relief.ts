import type { Effect } from "../status";
import { localService } from "./valleys";
import { activeId } from "./armies";
import { pact } from "./diplomacy";
import { boardFor, range } from "./land";
import { type Side, home } from "./realms";
import type { World } from "./world";

export type Grain = { at: number; until: number; intercepted?: boolean };
export const grainCost = 450;
export const grainDays = 4;
export const cutRoads = (w: World, defender: Side) =>
  w.road?.supply[defender].filter((id) => w.map[id].owner === 1 - defender) ??
  [];
export const campHealing = 30;
export function siegeCamp(w: World, attacker: Side) {
  return cutRoads(w, attacker === 0 ? 1 : 0).find((id) => w.map[id].fortified);
}
export function merchants(w: World, defender: Side) {
  return (
    w.road?.seats.filter((id) => {
      const owner = w.map[id].owner;
      return (
        owner === null ||
        (owner >= 2 &&
          !w.sides[owner].court?.fallen &&
          pact(w, owner, defender).status !== "War")
      );
    }) ?? []
  );
}
export function imported(w: World, defender: Side) {
  if (defender === 1 && localService(w, "estates")) return;
  const order = w.road?.grain?.[defender];
  if (
    order &&
    !order.intercepted &&
    order.until > w.day &&
    w.map[order.at]?.owner !== 1 - defender
  )
    return order;
}
// A cornered Darius will eventually risk the royal banner. Only his
// orders change. A surrender still requires a won field battle by the road.
export const siegeStores = 5;
export function breakout(w: World) {
  if (cutRoads(w, 1).length !== 2 || imported(w, 1)) return;
  return w.road?.breakoutDay;
}
export function updateBreakout(w: World, log: (text: string) => void) {
  const c = w.road;
  if (!c || w.winner !== undefined) return;
  if (cutRoads(w, 1).length !== 2 || imported(w, 1)) {
    delete c.breakoutDay;
  } else if (c.breakoutDay === undefined) {
    c.breakoutDay = w.day + siegeStores;
    log(
      "Highcastle has five days of grain. Darius will risk his banner on day " +
        c.breakoutDay +
        " if the roads stay cut.",
    );
  }
}
export function buyGrain(w: World, defender: Side, at: number) {
  const road = w.road,
    treasury = w.sides[defender].save;
  if (
    !road ||
    (defender === 1 && localService(w, "estates")) ||
    w.pending ||
    w.winner !== undefined ||
    road.grain?.[defender] ||
    !cutRoads(w, defender).length ||
    treasury.gold < grainCost ||
    !merchants(w, defender).includes(at)
  )
    return false;
  treasury.gold -= grainCost;
  const owner = w.map[at].owner;
  if (owner !== null) w.sides[owner].save.gold += grainCost;
  const until = w.day + grainDays;
  (road.grain ??= {})[defender] = { at, until };
  if (defender === 1) delete road.breakoutDay;
  w.log.unshift(
    "Day " +
      w.day +
      " · " +
      w.map[at].name +
      " will supply " +
      w.map[home[defender]].name +
      " until dawn on day " +
      until +
      ".",
  );
  return true;
}
export function cutImports(w: World, log: (message: string) => void) {
  for (const defender of [0, 1] as const) {
    const route = w.road?.grain?.[defender];
    if (
      !route ||
      route.intercepted ||
      w.day >= route.until ||
      w.map[route.at].owner !== 1 - defender
    )
      continue;
    route.intercepted = true;
    log("The grain shipments from " + w.map[route.at].name + " have stopped.");
  }
}
// A field battle must take place at a supply village or its gates. The first
// company carries the royal banner and cannot be disbanded.
export function atBlockade(w: World, defender: Side, at: number) {
  const b = boardFor(w);
  return !!w.road?.supply[defender].some(
    (i) => b.region[b.at(at)] === i || range(b.at(at), b.at(i), b.cols) <= 10,
  );
}
export function reliefAtRisk(
  w: World,
  defender: Side,
  at: number,
  company = activeId(w.sides[defender]),
) {
  return (
    !!w.road &&
    company === 0 &&
    cutRoads(w, defender).length === 2 &&
    !imported(w, defender) &&
    atBlockade(w, defender, at)
  );
}
// An invader meets local watchmen even if the village has never been visited.
export function villageWatch(w: World, attacker: Side, at: number) {
  return (
    !!w.road?.supply[1 - attacker].includes(at) &&
    w.map[at].owner !== attacker &&
    (w.map[at].owner === null || w.map[at].owner === 1 - attacker)
  );
}
export type Settlement = "wardens" | "freeTowns";
export const treaties = {
  wardens: {
    label: "Keep Darius as warden",
    honour: "Two seals",
    id: 8,
    terms:
      "His house keeps Highcastle under oath. Darius must ride with the next expedition into Blackwood.",
  },
  freeTowns: {
    label: "Grant the towns their charter",
    honour: "Free towns",
    id: 1,
    terms:
      "Darius yields his lands and leaves by river. The ferrymen send Rowan to scout the ruins of Blackwood.",
  },
} as const;
export function signTerms(w: World, choice: Settlement) {
  if (
    w.winner !== 0 ||
    w.road?.ending !== "Surrender" ||
    w.road.terms !== "unsigned" ||
    !Object.hasOwn(treaties, choice)
  )
    return false;
  w.road.terms = choice;
  w.log.unshift("Day " + w.day + " · " + treaties[choice].terms);
  return true;
}
import { signRoll } from "./roll";
export function inherit(w: World, choice: Settlement) {
  const p = w.sides[0];
  if (
    w.chapter !== 1 ||
    !w.grand ||
    w.day !== 1 ||
    w.inheritance ||
    !Object.hasOwn(treaties, choice) ||
    w.winner !== undefined ||
    w.pending
  )
    return false;
  const { id } = treaties[choice];
  if (p.save.roster.includes(id)) return false;
  w.inheritance = choice;
  p.save.roster.push(id);
  signRoll(w, id, "inheritance");
  if (choice === "freeTowns") {
    const b = boardFor(w, true);
    const d = (i: number) => range(b.at(home[0]), b.at(i), b.cols);
    const ruins = w.map
      .flatMap((v, i) => (v.kind === "R" && !p.seen.includes(i) ? [i] : []))
      .sort((a, b) => d(a) - d(b))
      .slice(0, 2);
    p.seen.push(...ruins);
    (p.scouted ??= []).push(...ruins.map(b.at));
  }
  w.log.unshift(
    choice === "wardens"
      ? "Darius arrived from Highcastle to honour his oath. He is in reserve."
      : "Rowan joined your reserves. Scouts marked two ruins on the map.",
  );
  return true;
}

// A court spends its beacons on the first assault, even if the gate
// holds. The attackers need a camp to exploit what they learned.
export const signalTurns = 2;
export function siegeSignals(w: World, defender: Side) {
  const repulses = w.road?.repulses?.[defender] ?? 0;
  const camp = siegeCamp(w, defender === 0 ? 1 : 0);
  const lights = repulses
    ? []
    : lastWatch(w, defender).map((watch) => watch.tower);
  const beacon = lights.length;
  const sappers = repulses >= 2 && camp !== undefined;
  const penalties: Effect[] = [];
  if (beacon || sappers) penalties.push("shock");
  if (beacon) penalties.push("slow");
  if (beacon === 2 || sappers) penalties.push("rend");
  return {
    repulses,
    beacon,
    lights,
    camp,
    sappers,
    penalties,
  };
}

export function lastWatch(w: World, defender: Side) {
  if (!w.road) return [];
  return w.road.supply[defender].flatMap((at, i) => {
    if (w.map[at].owner === 1 - defender) return [];
    return [
      {
        at,
        tower: i,
        effects:
          i === 0
            ? (["guard", "regen"] as const)
            : (["haste", "counter"] as const),
      },
    ];
  });
}
