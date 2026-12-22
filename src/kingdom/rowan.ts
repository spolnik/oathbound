import { createBattle, type LiveBattle } from "../combat";
import { equip, type Gear, names } from "../game";
import { armies, fieldTeam, limitMarch, reserves } from "./armies";
import { injure, hpLoss } from "./injuries";
import { society, limit } from "./economy";
import { fought } from "./legacy";
import type { World } from "./world";

import type { OakEnding as Outcome } from "./rowanLines";
type State = "pledge" | "writ" | "broken" | "battle" | Outcome;
export type Oak = {
  state: State;
  start: number;
  signed: boolean;
  companion: boolean;
  acknowledged?: boolean;
  cache?: Gear[];
  recovered?: number;
};
export const damages = 280;
export const oakDue = (w: World) => (w.oak?.start ?? w.day) + 3;
export const oakAvailable = (w: World) =>
  !!(
    w.grand &&
    w.chapter === 0 &&
    w.opening &&
    Number.isInteger(w.opening.mill) &&
    w.map[w.opening.mill]?.kind === "W" &&
    w.day >= 2 &&
    w.sides[0].save.roster.includes(1)
  );
export const standsWithRowan = (w: World) =>
  w.oak && w.oak.state !== "pledge" ? w.oak.companion : standsWithRowanNow(w);
export const rebels = (w: World) => (standsWithRowan(w) ? [1, 3] : [1]);
export const atMill = (w: World) =>
  !!w.opening &&
  w.map[w.opening.mill].owner === 0 &&
  armies(w.sides[0]).some(
    (a) => a.position === w.opening!.mill && a.team.includes(1),
  );
export const blockade = (w: World) =>
  w.oak?.state === "broken" ||
  w.oak?.state === "writ" ||
  w.oak?.state === "battle";
export const oakIncome = (w: World) =>
  w.oak && w.opening && w.map[w.opening.mill].owner === 0
    ? w.oak.state === "saved"
      ? 1
      : w.oak.state === "defeat"
        ? -1
        : 0
    : 0;
const available = (w: World) =>
  oakAvailable(w) && !w.pending && !w.depths?.party && w.winner === undefined;
function tell(w: World, line: string) {
  w.log.unshift("Day " + w.day + " · " + line);
  if (w.log.length > 60) w.log.length = 60;
}
function outcome(w: World, state: Outcome, loyalty: number) {
  const e = society(w, 0);
  e.loyalty = limit(e.loyalty + loyalty);
  w.oak!.state = state;
  delete w.oak!.acknowledged;
}
export function oakDawn(w: World) {
  const oath = w.oak;
  if (oath?.state !== "pledge" || w.day <= oakDue(w)) return;
  oath.state = "broken";
  oath.companion = standsWithRowanNow(w);
  tell(
    w,
    "The oak fell. " +
      rebels(w)
        .map((i) => names[i])
        .join(" and ") +
      " returned under a flag of truce.",
  );
}
function standsWithRowanNow(w: World) {
  return w.sides[0].save.roster.includes(3) && fought(w.sides[0], 1, 3) >= 3;
}
export function oakArrival(w: World) {
  if (!atMill(w)) return;
  const oath = w.oak;
  if (oath?.state === "pledge" && w.day <= oakDue(w)) {
    outcome(w, "saved", 12);
    tell(
      w,
      "Rowan stayed the axes. +12 loyalty and one extra wood each day you hold the mill.",
    );
  } else if (oath?.state === "defeat" && oath.cache?.length) {
    oath.recovered = oath.cache.length;
    w.sides[0].save.gear.push(...oath.cache);
    delete oath.cache;
    tell(
      w,
      "Rowan recovered " +
        oath.recovered +
        " pieces of equipment from the mill.",
    );
  }
}
export type OakChoice =
  "deliver" | "pledge" | "writ" | "peace" | "battle" | "acknowledge";
export function decideOak(w: World, choice: OakChoice) {
  if (!available(w)) return false;
  const p = w.sides[0],
    oath = w.oak;
  if (!oath) {
    if (choice !== "pledge" && choice !== "writ") return false;
    w.oak = {
      state: choice,
      start: w.day,
      signed: choice === "writ",
      companion: standsWithRowanNow(w),
    };
    const mill = w.opening!.mill;
    if (!p.seen.includes(mill)) p.seen.push(mill);
    if (choice === "writ") {
      p.wood += 6;
      tell(
        w,
        "The royal cutters paid six wood. Rowan has barred the west gate.",
      );
    } else {
      tell(
        w,
        "Bring Rowan to " +
          w.map[mill].name +
          " and hold it by the end of day " +
          oakDue(w) +
          ".",
      );
      oakArrival(w);
    }
    return true;
  }
  if (
    choice === "deliver" &&
    atMill(w) &&
    (oath.state === "pledge" || oath.cache?.length)
  ) {
    oakArrival(w);
    return true;
  }
  if (
    choice === "acknowledge" &&
    !blockade(w) &&
    oath.state !== "pledge" &&
    !oath.acknowledged
  ) {
    oath.acknowledged = true;
    return true;
  }
  if (oath.state !== "broken" && oath.state !== "writ") return false;
  if (choice === "peace") {
    if (p.save.gold < damages) return false;
    p.save.gold -= damages;
    outcome(w, "peace", 4);
    tell(w, "Reparations paid. Rowan returned with her equipment. +4 loyalty.");
    return true;
  }
  if (choice !== "battle") return false;
  oath.state = "battle";
  return true;
}

// Keep one canonical owner per piece through reloads. Split the real inventories
// for the encounter, including enhancements and runes. Never field a rebel twice.
export function gateForces(w: World) {
  const p = w.sides[0],
    s = p.save,
    away = rebels(w);
  const loyal = [
    ...s.team,
    ...reserves(p),
    ...(p.garrison ?? []),
    ...(p.companies ?? []).flatMap((a) => a.team),
  ]
    .filter((id) => !away.includes(id))
    .slice(0, 4);
  const taken = (item: Gear) =>
    item.owner !== null && away.includes(item.owner);
  const team = fieldTeam(loyal),
    foes = fieldTeam(away);
  return {
    loyal,
    away,
    guard: { ...s, team, gear: s.gear.filter((g) => !taken(g)) },
    company: { ...s, team: foes, gear: s.gear.filter(taken) },
  };
}
export function gateFight(w: World, random = Math.random) {
  if (!available(w) || w.oak?.state !== "battle")
    throw Error("No uprising at the west gate");
  const { guard, company } = gateForces(w);
  return createBattle(guard, 0, random, "Campaign", null, {
    rival: company,
    foes: company.team,
    lv: 1,
    boss: false,
    skirmish: true,
    tactics: { terrain: "High ground", slots: [1, 3, 2, 5] },
    bonus: (id) => ({
      health: 1 - hpLoss(w.sides[0], id, w.day) / 100,
      attack: 1,
    }),
  });
}
export function finishGate(w: World, fight: LiveBattle) {
  if (!available(w) || w.oak?.state !== "battle" || fight.turn) return false;
  const { loyal, away, guard, company } = gateForces(w);
  const ids = [...guard.team, ...company.team];
  if (
    fight.ids.length !== ids.length ||
    fight.ids.some((id, i) => ids[i] !== id)
  )
    return false;
  const p = w.sides[0];
  for (const id of fight.won ? away : loyal) injure(p, id, w.day, true, false);
  limitMarch(p);
  for (const g of company.gear) equip(p.save, g, null);
  if (fight.won) {
    outcome(w, "victory", -10);
    tell(
      w,
      "The west gate fell. The company surrendered its equipment. −10 loyalty.",
    );
  } else {
    outcome(w, "defeat", -5);
    // Locked gear is protected even on defeat.
    const cache = company.gear.filter((g) => !g.locked);
    if (cache.length) {
      w.oak.cache = cache;
      const lost = new Set(cache);
      p.save.gear = p.save.gear.filter((item) => !lost.has(item));
    }
    tell(
      w,
      "The villages won the charter. −5 loyalty. " +
        cache.length +
        " pieces held at the mill.",
    );
  }
  return true;
}

export function validOak(w: World) {
  const o = w.oak;
  if (o === undefined) return true;
  if (
    !o ||
    !oakAvailable(w) ||
    !Number.isInteger(o.start) ||
    o.start < 2 ||
    o.start > w.day ||
    typeof o.signed !== "boolean" ||
    typeof o.companion !== "boolean" ||
    (o.companion && !w.sides[0].save.roster.includes(3)) ||
    ![
      "pledge",
      "writ",
      "broken",
      "battle",
      "saved",
      "peace",
      "victory",
      "defeat",
    ].includes(o.state) ||
    (o.acknowledged !== undefined &&
      (o.acknowledged !== true || blockade(w) || o.state === "pledge")) ||
    (o.state === "writ" && !o.signed) ||
    (["saved", "pledge", "broken"].includes(o.state) && o.signed) ||
    (o.state === "pledge" && w.day > oakDue(w)) ||
    (!o.signed &&
      o.state !== "saved" &&
      o.state !== "pledge" &&
      w.day <= oakDue(w))
  )
    return false;
  if (
    o.recovered !== undefined &&
    (o.state !== "defeat" ||
      !Number.isInteger(o.recovered) ||
      o.recovered < 1 ||
      o.recovered > 20 ||
      o.cache !== undefined)
  )
    return false;
  if (o.cache === undefined) return true;
  if (
    o.state !== "defeat" ||
    !Array.isArray(o.cache) ||
    !o.cache.length ||
    o.cache.length > 20
  )
    return false;
  const ids = new Set(w.sides[0].save.gear.map((g) => g.id));
  return o.cache.every((g) => {
    if (
      !g ||
      g.owner !== null ||
      g.locked ||
      !g.id ||
      typeof g.id !== "string" ||
      ids.has(g.id) ||
      !Number.isInteger(g.slot) ||
      g.slot < 0 ||
      g.slot > 9 ||
      !Array.isArray(g.subs)
    )
      return false;
    ids.add(g.id);
    return true;
  });
}
