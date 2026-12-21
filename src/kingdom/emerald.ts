import { dominionNeed } from "./dominion";
import type { World, Challenge } from "./world";
import type { Place, Side } from "./realms";
import type { Land } from "./land";
import type { FieldOrder } from "../combat";
import { companyAt } from "./armies";
import { names } from "../game";
import { welcomeRecruit } from "./tavern";

export const houses = [
  {
    name: "Hart",
    seat: 9,
    price: 8,
    currency: "wood",
    color: "#f8bf69",
    demand:
      "Eight loads of timber will put roofs over the orchard families before the rain.",
  },
  {
    name: "Heron",
    seat: 29,
    price: 6,
    currency: "stone",
    color: "#78e5e3",
    demand:
      "Our crossing washed away. Give us six blocks of stone for the new footings.",
  },
  {
    name: "Moth",
    seat: 33,
    price: 300,
    currency: "gold",
    color: "#d4a9ff",
    demand:
      "The king keeps our lantern makers in debt. Three hundred gold will buy their release.",
  },
] as const;
export type Road = {
  spring: number;
  oath: "Free" | "Pledged" | "Royal" | "Cut";
  until?: number;
  boughtTime?: boolean;
};
export type Emerald = {
  tree: number;
  roads: Road[];
  envoy?: number;
  asylum?: number;
  decree?: { house: number; until: number };
  gathering?: number;
  ending?: "Concord" | "Conquest";
};
export const roadFare = 50;
export function createEmerald(map: Place[]): Emerald {
  const springs = map.flatMap((v, i) => (v.kind === "H" ? [i] : []));
  function spring(x: number, z: number) {
    const cost = (i: number) =>
      Math.abs(map[i].x - x) +
      Math.abs(map[i].z - z) +
      (map[i].x > 7 !== x > 7 ? 50 : 0);
    springs.sort((a, b) => cost(a) - cost(b) || a - b);
    return springs.shift()!;
  }
  const tree = spring(6, 4);
  return {
    tree,
    roads: [spring(7, 0), spring(7, 7), spring(10, 0)].map((spring) => ({
      spring,
      oath: "Free",
    })),
  };
}
export function validEmerald(w: World) {
  const e = w.emerald;
  if (
    !e ||
    !w.grand ||
    w.chapter !== 3 ||
    !Array.isArray(e.roads) ||
    e.roads.length !== 3
  )
    return false;
  const layout = createEmerald(w.map);
  const date = (n: number) =>
    Number.isSafeInteger(n) && n >= 1 && n <= w.day + 6;
  return (
    (e.asylum === undefined ||
      (Number.isInteger(e.asylum) &&
        !!houses[e.asylum] &&
        e.roads[e.asylum]?.oath === "Pledged" &&
        e.roads[e.asylum].until === undefined)) &&
    (e.decree === undefined ||
      (!!e.decree &&
        Number.isInteger(e.decree.house) &&
        !!houses[e.decree.house] &&
        date(e.decree.until))) &&
    e.tree === layout.tree &&
    e.roads.every(
      (r, i) =>
        r &&
        r.spring === layout.roads[i].spring &&
        ["Free", "Pledged", "Royal", "Cut"].includes(r.oath) &&
        (r.until === undefined || (r.oath === "Pledged" && date(r.until))) &&
        (r.boughtTime === undefined ||
          (r.boughtTime === true && r.until !== undefined)),
    ) &&
    (e.gathering === undefined || date(e.gathering)) &&
    (e.envoy === undefined || [-1, 27, 28].includes(e.envoy)) &&
    (e.ending === undefined ||
      (w.winner === 0 && ["Concord", "Conquest"].includes(e.ending)))
  );
}
export const seatIndex = (w: World, id: number) =>
  w.emerald?.roads.findIndex(
    (r, i) => r.spring === id || houses[i].seat === id,
  ) ?? -1;
export const cuts = (w: World) =>
  w.emerald?.roads.filter((r) => r.oath === "Cut").length ?? 0;
export const pledged = (w: World) =>
  w.emerald?.roads.filter((r) => r.oath === "Pledged").length ?? 0;
export const hasFoothold = (w: World) =>
  houses.slice(0, 2).some((h) => w.map[h.seat].owner === 1);
export const palaceAccess = (w: World, s: Side) =>
  !w.emerald ||
  (s === 0
    ? cuts(w) >= 2 && w.emerald.roads[2].oath === "Cut"
    : hasFoothold(w));
export const courtName = (i: number) => "House " + houses[i].name;
export function patron(w: World, i: number) {
  const r = w.emerald?.roads[i];
  if (!r || r.oath === "Cut" || w.emerald?.asylum === i) return;
  // A house holds its oath during the grace period, even under occupation.
  if (r.oath === "Pledged") return 0;
  if (r.oath === "Royal" || w.map[houses[i].seat].owner === 1) return 1;
}
export function greenRoads(w: World, s: Side, b: Land) {
  const links = new Map<number, number>();
  w.emerald?.roads.forEach((r, i) => {
    if (patron(w, i) !== s || sealed(w, i)) return;
    const a = b.at(houses[i].seat),
      z = b.at(r.spring);
    links.set(a, z);
    links.set(z, a);
  });
  return { links, cost: roadFare };
}
function note(w: World, s: string) {
  w.log.unshift("Day " + w.day + " · " + s);
  w.log.length = Math.min(60, w.log.length);
}
function idle(w: World) {
  return (
    !!w.emerald && w.winner === undefined && !w.pending && !w.depths?.party
  );
}
export const restored = (w: World, id: number) => w.sides[0].seals.includes(id);
export function funds(w: World, i: number) {
  const h = houses[i],
    p = w.sides[0];
  return h.currency === "gold" ? p.save.gold : p[h.currency];
}
export function terms(w: World, i: number) {
  const r = w.emerald?.roads[i];
  if (!r) return "No delegation";
  if (r.oath === "Pledged") return "Already pledged";
  if (r.oath === "Cut") return "Regrow the road first";
  const h = houses[i];
  if (w.map[h.seat].owner !== 0) return "Take " + w.map[h.seat].name;
  if (!restored(w, r.spring)) return "Restore " + w.map[r.spring].name;
  if (funds(w, i) < h.price)
    return "Need " + (h.price - funds(w, i)) + " more " + h.currency;
}
export function sign(w: World, i: number) {
  if (!idle(w) || terms(w, i)) return false;
  const h = houses[i],
    p = w.sides[0];
  if (h.currency === "gold") p.save.gold -= h.price;
  else p[h.currency] -= h.price;
  w.emerald!.roads[i].oath = "Pledged";
  note(w, courtName(i) + " pledged its riders. The living road is yours.");
  return true;
}
export function roadWorks(w: World, i: number) {
  const r = w.emerald?.roads[i],
    p = w.sides[0];
  if (
    !idle(w) ||
    !r ||
    w.emerald!.gathering ||
    !restored(w, r.spring) ||
    !companyAt(p, r.spring)
  )
    return false;
  if (r.oath === "Cut") {
    if (p.wood < 10 || p.stone < 5) return false;
    p.wood -= 10;
    p.stone -= 5;
    r.oath = "Free";
    note(
      w,
      courtName(i) + " replanted the road. They will hear your offer again.",
    );
  } else {
    if (w.emerald!.decree?.house === i) delete w.emerald!.decree;
    if (w.emerald!.asylum === i) delete w.emerald!.asylum;
    r.oath = "Cut";
    delete r.until;
    delete r.boughtTime;
    note(
      w,
      courtName(i) + " watched the roots fall. Neither army can use that road.",
    );
  }
  return true;
}
export function protection(w: World) {
  const e = w.emerald;
  if (!e) return;
  e.roads.forEach((r, i) => {
    if (r.oath !== "Pledged") return;
    if (w.map[houses[i].seat].owner === 0) {
      if (e.asylum === i) delete e.asylum;
      if (r.until) note(w, courtName(i) + " is safe again.");
      delete r.until;
      delete r.boughtTime;
    } else if (e.asylum === i) return;
    else if (!r.until) {
      r.until = w.day + 3;
      note(
        w,
        courtName(i) +
          " seeks protection. Retake " +
          w.map[houses[i].seat].name +
          " before day " +
          r.until +
          ".",
      );
    } else if (w.day >= r.until) {
      r.oath = "Royal";
      delete r.until;
      delete r.boughtTime;
      note(
        w,
        courtName(i) + " turned to Aurelion. He now controls their road.",
      );
    }
  });
}
export function asylum(w: World, i: number) {
  const e = w.emerald,
    p = w.sides[0],
    r = e?.roads[i];
  if (
    !idle(w) ||
    !e ||
    !r?.until ||
    r.until <= w.day ||
    e.asylum !== undefined ||
    p.save.gold < 400 ||
    p.wood < 6
  )
    return false;
  p.save.gold -= 400;
  p.wood -= 6;
  e.asylum = i;
  delete r.until;
  delete r.boughtTime;
  if (e.decree?.house === i) delete e.decree;
  note(
    w,
    courtName(i) +
      " found shelter in Starfall. Its vote stands but the living road has closed.",
  );
  return true;
}
export function buyTime(w: World, i: number) {
  const r = w.emerald?.roads[i],
    p = w.sides[0];
  if (
    !idle(w) ||
    !r?.until ||
    r.until <= w.day ||
    r.boughtTime ||
    p.save.gold < 200
  )
    return false;
  p.save.gold -= 200;
  r.until += 3;
  r.boughtTime = true;
  note(w, courtName(i) + " will wait until day " + r.until + ".");
  return true;
}
export const defenders = (w: World) =>
  w.emerald ? companyAt(w.sides[0], w.emerald.tree) : undefined;
export function councilNeed(w: World) {
  const e = w.emerald!;
  if (pledged(w) !== 3) return "Secure all three pledges";
  if (!restored(w, e.tree)) return "Restore the Council Oak";
  if (!defenders(w)) return "Station a company at the oak";
  return dominionNeed(w);
}
export function assemble(w: World) {
  if (
    !idle(w) ||
    w.emerald!.gathering ||
    councilNeed(w) ||
    w.emerald!.roads.some((r) => r.until)
  )
    return false;
  w.emerald!.gathering = w.day + 3;
  note(
    w,
    "The three delegations set out. Keep a company at the Council Oak for three nights.",
  );
  return true;
}
export function sealed(w: World, i: number) {
  const d = w.emerald?.decree;
  return d?.house === i && d.until > w.day;
}
export function breakSeal(w: World, i: number) {
  const p = w.sides[0];
  if (!idle(w) || !sealed(w, i) || patron(w, i) !== 0 || p.wood < 5)
    return false;
  p.wood -= 5;
  delete w.emerald!.decree;
  note(w, courtName(i) + " reopened its road through the brambles.");
  return true;
}
export function emeraldDawn(w: World) {
  const e = w.emerald;
  if (!e || w.winner !== undefined) return;
  protection(w);
  if (e.decree && e.decree.until <= w.day) delete e.decree;
  if (w.day > 1 && w.day % 7 === 1) {
    const i = e.roads
      .map((_, i) => i)
      .filter((i) => patron(w, i) === 0)
      .sort(
        (a, b) =>
          Number(!!e.roads[b].until) - Number(!!e.roads[a].until) || b - a,
      )[0];
    if (i !== undefined) {
      e.decree = { house: i, until: w.day + 3 };
      note(
        w,
        "Aurelion sealed the road of " +
          courtName(i) +
          " until day " +
          (w.day + 3) +
          ". Its wardens can clear it for 5 wood.",
      );
    }
  }
  if (!e.gathering) return;
  if (councilNeed(w)) {
    delete e.gathering;
    note(
      w,
      "The council scattered. Restore the pledges and call them back to the oak.",
    );
  } else if (w.day >= e.gathering) {
    // An unanswered appeal must be resolved even if the three nights are over.
    if (e.roads.some((r) => r.until)) return;
    w.winner = 0;
    e.ending = "Concord";
    delete e.gathering;
    note(
      w,
      "The three houses signed beneath the Council Oak. The exiles can come home.",
    );
  }
}
export function envoys(w: World) {
  const e = w.emerald;
  if (!idle(w) || !e || e.envoy !== undefined || pledged(w) + cuts(w) < 2)
    return [];
  const group = [27, 28].filter((id) => !w.sides[0].save.roster.includes(id));
  return group.length ? group : [-1];
}
export function welcome(w: World, id: number) {
  if (!envoys(w).includes(id)) return false;
  w.emerald!.envoy = id;
  const p = w.sides[0];
  if (id === -1) p.save.trainingXp = (p.save.trainingXp ?? 0) + 800;
  else {
    const before = [...p.save.roster];
    p.save.roster.push(id);
    welcomeRecruit(p, before, w, "emerald");
  }
  note(
    w,
    id === -1
      ? "The exiles shared 800 training XP."
      : names[id] + " joined the exiles at Starfall.",
  );
  return true;
}
export function courtOrders(w: World, q: Challenge, ally: Side): FieldOrder[] {
  const orders: FieldOrder[] = [];
  if (
    !w.emerald ||
    q.replay ||
    q.underground !== undefined ||
    q.type === "border"
  )
    return orders;
  const i = seatIndex(w, q.at);
  if (i >= 0) {
    const s = patron(w, i);
    if (s !== undefined && (q.type === "field" || s === q.attacker))
      orders.push({
        friendly: ally === s,
        label: courtName(i),
        effects: [(["guard", "regen", "haste"] as const)[i]],
        turns: 2,
      });
  }
  if (
    q.attacker === 0 &&
    (q.type === "gate" || q.type === "last") &&
    cuts(w) >= 2
  )
    orders.push({
      friendly: ally === 0,
      label: "Severed roots",
      effects: cuts(w) === 3 ? ["might", "haste"] : ["might"],
      turns: 2,
    });
  return orders;
}
export function courtPriority(w: World, at: number) {
  const e = w.emerald;
  if (!e) return 0;
  if (at === e.tree && e.gathering) return 175;
  const i = houses.findIndex((h) => h.seat === at);
  if (i < 0 || w.map[at].owner === 1) return 0;
  if (e.roads[i].oath === "Pledged") return e.gathering ? 125 : 42;
  if (w.sides[1].wins >= 14 && i !== 2 && !hasFoothold(w)) return 78;
  return 8;
}
