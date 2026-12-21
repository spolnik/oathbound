import { dominionNeed } from "./dominion";
import {
  cutImports,
  updateBreakout,
  imported,
  reliefAtRisk,
  type Grain,
  type Settlement,
} from "./relief";
import { orders, patron } from "./tales";
import { armies, companyAt } from "./armies";
import { note, supplies, type World } from "./world";
import type { Side, Place } from "./realms";
import { buildingLevel } from "./town";

export type Claim = "Coronation" | "Surrender" | "Conquest";
export type Succession = {
  seats: number[];
  supply: [number[], number[]];
  pledges: [number[], number[]];
  ceremony?: { side: Side; dawn: number };
  intention: Claim;
  escorts?: Partial<Record<Order, { side: Side; at: number }>>;
  ending?: Claim;
  appeals?: Partial<
    Record<Side, { from: number; against: number; until: number }>
  >;
  charters?: Partial<Record<Side, { at: number; day: number }>>;
  breakoutDay?: number;
  repulses?: [number, number];
  mantlets?: Partial<Record<Side, boolean>>;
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
// A petition uses one delegate from each side. The entry stays after the
// hearing so that retaking a seat or reloading never restores a spent appeal.
export const appealFee = 400;
export const hearingDays = 7;
export function hearingAt(w: World, at: number) {
  return Object.values(w.road?.appeals ?? {}).find(
    (h) => h.until > w.day && (h.from === at || h.against === at),
  );
}
export function appealOptions(w: World, side: Side) {
  const c = w.road,
    other = side ? 0 : 1;
  if (
    !c ||
    w.pending ||
    w.winner !== undefined ||
    c.appeals?.[side] ||
    c.ceremony?.side !== other ||
    c.ceremony.dawn <= w.day
  )
    return;
  const from = delegates(w, side);
  const votes = delegates(w, other);
  const targets = votes.filter((at) => !escortAt(w, other, at));
  return {
    from,
    targets,
    votes: votes.length,
    funded: w.sides[side].save.gold >= appealFee,
  };
}
export function appeal(w: World, side: Side, from: number, against: number) {
  const c = w.road,
    options = appealOptions(w, side);
  if (
    !c ||
    !options?.funded ||
    !options.from.includes(from) ||
    !options.targets.includes(against) ||
    options.votes !== 3
  )
    return false;
  w.sides[side].save.gold -= appealFee;
  (c.appeals ??= {})[side] = { from, against, until: w.day + hearingDays };
  delete c.ceremony;
  return true;
}
export const escortFee = 250;
export const guilds = [0, 1] as const;
type Order = (typeof guilds)[number];

// Escorts secure individual votes only. They never restore income to a cut town.
export function escortAt(w: World, s: Side, at: number) {
  const c = w.road;
  if (!c?.pledges[s].includes(at) || w.map[at]?.owner !== s) return;
  if (!s && at === c.seats[0] && w.opening?.purse === "delivered")
    return "Ferrymen";
  for (const i of guilds) {
    const guard = c.escorts?.[i];
    if (guard?.side === s && guard.at === at && patron(w, i) === s)
      return orders[i].name;
  }
}
export function hireEscort(w: World, s: Side, i: Order, at: number) {
  const c = w.road,
    save = w.sides[s].save;
  if (
    !c ||
    w.pending ||
    w.winner !== undefined ||
    !guilds.includes(i) ||
    c.escorts?.[i] ||
    patron(w, i) !== s ||
    save.gold < escortFee ||
    !seatsHeld(w, s).includes(at) ||
    hearingAt(w, at) ||
    !!escortAt(w, s, at) ||
    delegates(w, s).includes(at)
  )
    return false;
  save.gold -= escortFee;
  (c.escorts ??= {})[i] = { side: s, at };
  return true;
}
export function recallEscort(w: World, s: Side, i: Order) {
  const guards = w.road?.escorts;
  if (!guards || guards[i]?.side !== s || w.pending || w.winner !== undefined)
    return false;
  delete guards[i];
  return true;
}
// Only spend if the available orders can complete a majority.
export function secureMajority(w: World, s: Side) {
  const c = w.road;
  if (!c || c.ceremony || seatsHeld(w, s).length < 3) return;
  const present = delegates(w, s),
    needed = 3 - present.length;
  if (needed <= 0 || w.sides[s].save.gold < needed * escortFee) return;
  const available = guilds.filter((i) => !c.escorts?.[i] && patron(w, i) === s);
  if (available.length < needed) return;
  const cut = seatsHeld(w, s).filter(
    (id) => !present.includes(id) && !hearingAt(w, id),
  );
  if (cut.length < needed) return;
  for (let i = 0; i < needed; i++) hireEscort(w, s, available[i], cut[i]);
}
export function delegates(w: World, s: Side) {
  const held = seatsHeld(w, s).filter((at) => !hearingAt(w, at));
  if (!held.length) return [];
  const lines = supplies(w, s);
  return held.filter(
    (id) =>
      lines.linked.has(id) || companyAt(w.sides[s], id) || escortAt(w, s, id),
  );
}
// A commander can carry the third vote personally without spending guild gold.
export function escortTargets(w: World, s: Side) {
  if (!w.road || w.road.ceremony || seatsHeld(w, s).length < 3) return [];
  const present = delegates(w, s);
  if (present.length !== 2) return [];
  return seatsHeld(w, s).filter(
    (id) => !present.includes(id) && !hearingAt(w, id),
  );
}
// A company can be the sole reason that a third delegate can attend.
export function carryingVote(w: World, s: Side, beforeProclamation = false) {
  const c = w.road,
    at = w.sides[s].position;
  return (
    c &&
    (c.ceremony ? c.ceremony.side === s : beforeProclamation) &&
    c.pledges[s].includes(at) &&
    !hearingAt(w, at) &&
    w.map[at].owner === s &&
    !escortAt(w, s, at) &&
    !supplies(w, s).linked.has(at) &&
    delegates(w, s).length === 3
  );
}
export const severed = (w: World, s: Side) =>
  w.road?.supply[1 - s].filter((i) => w.map[i].owner === s).length ?? 0;
export function siegeRight(w: World, s: Side) {
  return (
    buildingLevel(w.sides[s], 3) >= 2 ||
    w.map.some((v) => v.kind === "O" && v.owner === s)
  );
}
export function refusesVote(w: World, s: Side, at: number) {
  return w.road?.charters?.[s ? 0 : 1]?.at === at;
}

export function promiseSeat(w: World, s: Side, at: number, pay = true) {
  const road = w.road,
    lord = w.sides[s];
  if (
    !road ||
    w.pending ||
    w.winner !== undefined ||
    w.map[at]?.owner !== s ||
    road.pledges[s].includes(at) ||
    refusesVote(w, s, at)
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
    dominionNeed(w, s) ||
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
  updateBreakout(w, log);
  for (const s of [0, 1] as const) {
    const hearing = road.appeals?.[s];
    if (
      hearing &&
      hearing.until > w.day &&
      (w.map[hearing.from].owner !== s ||
        w.map[hearing.against].owner !== 1 - s)
    ) {
      hearing.until = w.day;
      log("The hearing ended when a council town changed hands.");
    }
  }
  for (const i of guilds) {
    const guard = road.escorts?.[i];
    if (
      guard &&
      (patron(w, i) !== guard.side ||
        !seatsHeld(w, guard.side).includes(guard.at))
    ) {
      delete road.escorts![i];
      log(
        orders[i].name +
          " withdrew its escort from " +
          w.map[guard.at].name +
          ".",
      );
    }
  }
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
// A council seat can declare independence once the rival calls a vote.
// Its petition is public. No scout or hidden army details go to the council.
export const charterCost = 800;
export function openSeats(w: World, claimant: Side) {
  return delegates(w, claimant).filter(
    (at) =>
      w.road?.charters?.[claimant]?.at !== at &&
      !w.map[at].fortified &&
      !escortAt(w, claimant, at) &&
      !companyAt(w.sides[claimant], at),
  );
}

export function charterTargets(w: World, s: Side) {
  const c = w.road,
    claimant = s ? 0 : 1;
  if (
    !c ||
    w.pending ||
    w.winner !== undefined ||
    c.charters?.[s] ||
    c.ceremony?.side !== claimant ||
    c.ceremony.dawn <= w.day ||
    delegates(w, claimant).length !== 3
  )
    return [];
  return openSeats(w, claimant);
}

export function grantCharter(
  w: World,
  s: Side,
  at: number,
  log: (t: string) => void = (t) => note(w, t),
) {
  const save = w.sides[s].save;
  if (save.gold < charterCost || !charterTargets(w, s).includes(at))
    return false;
  const town = w.map[at];
  save.gold -= charterCost;
  (w.road!.charters ??= {})[s] = { at, day: w.day };
  town.owner = null;
  town.fortified = true;
  delete town.trap;
  delete town.repairsUntil;
  delete w.road!.ceremony;
  reconcile(w, log);
  log(
    (s ? "Darius" : "You") +
      " paid " +
      charterCost +
      " gold for " +
      town.name +
      "’s independence. The coronation is off. Defeat the watch to claim the town.",
  );
  return true;
}

export function successionDawn(w: World, log: (t: string) => void) {
  const road = w.road;
  if (!road || w.winner !== undefined || w.pending) return;
  reconcile(w, log);
  const called = road.ceremony?.side;
  if (road.ceremony && delegates(w, road.ceremony.side).length < 3) {
    delete road.ceremony;
    log(
      "The delegation was cut off at dawn. The coronation is called off, but the towns keep their pledges.",
    );
  }
  // Give the player two turns to secure a fourth delegate or cut off the petitioner.
  if (road.ceremony?.side === 0 && road.ceremony.dawn === w.day + 1) {
    const option = appealOptions(w, 1);
    if (
      option?.from.length &&
      option.targets.length &&
      appeal(w, 1, option.from[0], option.targets[0])
    ) {
      log(
        "Darius challenged " +
          w.map[option.targets[0]].name +
          ". The coronation is off. Both votes return on day " +
          (w.day + hearingDays) +
          ".",
      );
    } else {
      const [target] = charterTargets(w, 1);
      if (target !== undefined) grantCharter(w, 1, target, log);
    }
  }
  for (const entry of Object.values(road.appeals ?? {}))
    if (entry.until === w.day)
      log("The hearing is over. Delegates can vote again.");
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
  // Give the other ruler a turn to exploit a broken ceremony.
  if (called !== undefined && !road.ceremony) return;
  secureMajority(w, 1);
  if (proclaim(w, 1))
    log(
      "Darius has called the council. Take a pledged town before day " +
        (w.day + 3) +
        ".",
    );
}
// Once a town refuses Darius, his third company gets a public mission.
// Rank the seats by their public allegiance and distance west, never by
// undiscovered guards or the player's position.
export function replacementSeat(w: World) {
  const c = w.road;
  if (
    !c?.charters?.[0] ||
    c.ceremony ||
    w.winner !== undefined ||
    !armies(w.sides[1]).some((a) => a.id === 2)
  )
    return;
  const votes = delegates(w, 1);
  if (votes.length >= 3) return;
  const score = (at: number) =>
    w.map[at].x +
    (w.map[at].owner === 1 ? 40 : w.map[at].owner === null ? 20 : 0);
  return c.seats
    .filter(
      (at) =>
        !refusesVote(w, 1, at) &&
        !hearingAt(w, at) &&
        !votes.includes(at) &&
        (w.map[at].owner !== 1 ||
          (votes.length === 2 && c.pledges[1].includes(at))),
    )
    .sort((a, b) => score(b) - score(a))[0];
}
export function crownPriority(w: World, at: number) {
  const road = w.road;
  if (!road || w.map[at]?.owner === 1) return 0;
  if (imported(w, 0)?.at === at) return 240;
  if (road.pledges[0].includes(at)) return road.ceremony?.side === 0 ? 300 : 55;
  if (
    road.ceremony?.side === 0 &&
    w.map[at]?.owner === 0 &&
    guilds.some(
      (i) =>
        road.escorts?.[i]?.side === 0 && w.map[at].kind === (i ? "O" : "T"),
    )
  )
    return 135;
  if (road.supply[1].includes(at) && w.map[at].owner === 0) return 196;
  if (road.intention === "Surrender" && road.supply[0].includes(at)) return 78;
  if (road.seats.includes(at) && !refusesVote(w, 1, at))
    return road.intention === "Coronation" ? 64 : 28;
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
    dominionNeed(w, s) ||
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
