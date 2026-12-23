import { companyStop } from "./rowan";
import { localService } from "./valleys";
import type { World } from "./world";
import { activeId, armies, left } from "./armies";
import type { Side } from "./realms";
import type { Land, Passage } from "./land";

export type Opening = {
  abbey: number;
  camp: number;
  payroll: number;
  mill: number;
  docks: [number, number];
  shadow?: boolean;
  purse?: "seized" | "escort" | "delivered" | "lost";
  escort?: number;
  millChoice?: "ferry" | "lumber";
  report?: { day: number; at: number };
};
export type Decision = "trail" | "seize" | "escort" | "repair" | "lumber";
export const ferryFare = 90;
export const ferryTimber = 6;

function tell(w: World, line: string) {
  w.log.unshift("Day " + w.day + " · " + line);
  w.log.length = Math.min(60, w.log.length);
}
function discover(w: World, s: Side, ...ids: number[]) {
  const p = w.sides[s];
  p.seen = [...new Set([...p.seen, ...ids])];
}
export function startRoad(w: World) {
  if (!w.road || !w.hall) return;
  const at = (x: number, z: number) =>
    w.map.findIndex((v) => v.x === x && v.z === z);
  const abbey = at(0, 3),
    mill = at(0, 5),
    payroll = at(1, 4),
    camp = at(1, 3);
  w.opening = { abbey, mill, payroll, camp, docks: [at(7, 5), at(8, 5)] };
  w.hall.rescueAt = abbey;
  discover(w, 0, abbey, mill, payroll);
}
export function holdingPrisoners(w: World, id: number) {
  return (
    !!w.opening?.shadow &&
    w.opening.camp === id &&
    !w.hall?.freed &&
    w.hall?.rescued === undefined
  );
}
export function chooseRoad(w: World, choice: Decision) {
  const o = w.opening,
    p = w.sides[0],
    h = w.hall;
  if (
    !o ||
    !h ||
    !w.road ||
    w.pending ||
    w.depths?.party ||
    w.winner !== undefined
  )
    return false;
  if (choice === "trail") {
    if (
      o.shadow ||
      h.rescued !== undefined ||
      h.freed ||
      w.day > 6 ||
      w.map[o.abbey].next ||
      w.map[o.camp].next ||
      w.map[o.camp].owner !== null ||
      p.position === o.camp
    )
      return false;
    o.shadow = true;
    h.rescueAt = o.camp;
    discover(w, 0, o.camp);
    tell(
      w,
      "Rowan followed the wagons to " +
        w.map[o.camp].name +
        ". Their paymaster is with them.",
    );
  } else if (choice === "seize" || choice === "escort") {
    if (
      o.purse ||
      w.day > 7 ||
      p.position !== o.payroll ||
      w.map[o.payroll].owner !== 0
    )
      return false;
    if (choice === "seize") {
      o.purse = "seized";
      p.save.gold += 520;
      tell(
        w,
        "You broke the seal on the payroll. The treasury gains 520 gold.",
      );
    } else {
      o.purse = "escort";
      o.escort = activeId(p);
      tell(
        w,
        "The ferrymen are waiting. Bring the payroll to " +
          w.map[w.road.seats[0]].name +
          " by the end of day 14.",
      );
    }
  } else {
    if (o.millChoice || p.position !== o.mill || w.map[o.mill].owner !== 0)
      return false;
    if (choice === "repair") {
      if (p.wood < ferryTimber) return false;
      p.wood -= ferryTimber;
      o.millChoice = "ferry";
      for (const side of [0, 1] as const) discover(w, side, ...o.docks);
      tell(
        w,
        "Millhands repaired the cable ferry. Both armies can sail on even days.",
      );
    } else {
      p.wood += 4;
      o.millChoice = "lumber";
      tell(
        w,
        "Four loads of oak reached Ironhold. The landing has been dismantled for the season.",
      );
    }
  }
  return true;
}
export function roadArrival(w: World, s: Side, id: number) {
  const o = w.opening,
    p = w.sides[0],
    c = w.road;
  if (!o || !c) return;
  if (
    !s &&
    id === c.seats[0] &&
    c.charters?.[1]?.at !== id &&
    o.purse === "escort" &&
    o.escort === activeId(p) &&
    w.map[id].owner === 0 &&
    w.day <= 14
  ) {
    o.purse = "delivered";
    if (!c.pledges[0].includes(id)) c.pledges[0].push(id);
    outriders(w);
    tell(
      w,
      "The ferrymen have their wages. They scout each week and ferry their own vote through blockades.",
    );
  }
}
function outriders(w: World) {
  const o = w.opening!;
  const at = armies(w.sides[1])[0].position;
  o.report = { day: w.day, at };
  if (w.map[at]) discover(w, 0, at);
}
export function roadDawn(w: World) {
  const o = w.opening;
  if (!o) return;
  if ((!o.purse && w.day >= 8) || (o.purse === "escort" && w.day >= 15)) {
    o.purse = "lost";
    w.sides[1].save.gold += 520;
    tell(w, "The paymaster reclaimed the train. Darius received 520 gold.");
  }
  if (w.day % 7 === 1 && o.purse === "delivered") outriders(w);
}
export function ferryStatus(w: World, s: Side) {
  const o = w.opening;
  const pilots = s === 0 && localService(w, "river");
  if (!o || (!pilots && o.millChoice !== "ferry")) return;
  if (
    w.sides.some(
      (p, i) =>
        i !== s &&
        !p.court?.fallen &&
        armies(p).some((a) => o.docks.includes(a.position)),
    )
  )
    return "An enemy company holds the landing";
  if (!pilots && w.day % 2) return "Next sailing · Day " + (w.day + 1);
  if (left(w.sides[s]) < ferryFare) return "Need " + ferryFare + " MP to cross";
  return "Sailing today";
}
// Restrict temporary shortcuts to a crossing the army can actually take today.
// The ordinary guard, fog and stop rules still apply to both banks.
export function ferryPassage(w: World, s: Side, b: Land): Passage | undefined {
  if (ferryStatus(w, s) !== "Sailing today") return;
  const [a, z] = w.opening!.docks.map(b.at);
  return { a, z, cost: ferryFare, budget: left(w.sides[s]) };
}
export function roadBadge(w: World, id: number) {
  const o = w.opening;
  if (!o) return;
  if (id === companyStop(w)) return w.oak?.road?.lantern ? "Elara" : "Rowan";
  if (w.oak?.state === "hospital" && id === w.road?.seats[0]) return "Hospital";
  if (id === o.payroll && !o.purse) return "Payroll";
  if (o.purse === "escort" && id === w.road?.seats[0]) return "Deliver";
  if (id === o.mill && w.oak?.state === "pledge") return "Seal";
  if (id === o.mill && w.oak?.cache?.length) return "Cache";
  if (id === o.mill && !o.millChoice) return "Mill";
  if (
    o.docks.includes(id) &&
    (o.millChoice === "ferry" || localService(w, "river"))
  )
    return "Ferry";
}
