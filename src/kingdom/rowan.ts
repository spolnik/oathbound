import { createBattle, type LiveBattle } from "../combat";
import { randomFor } from "./land";
import { home } from "./realms";
import { awardPartyXp, equip, type Gear, names } from "../game";
import { armies, fieldTeam, limitMarch, reserves } from "./armies";
import { injure, hpLoss } from "./injuries";
import { society, limit } from "./economy";
import { fought } from "./legacy";
import type { World } from "./world";

import type { OakEnding as Outcome } from "./rowanLines";
type State =
  "pledge" | "writ" | "broken" | "march" | "return" | "battle" | Outcome;
export type Oak = {
  state: State;
  start: number;
  signed: boolean;
  companion: boolean;
  acknowledged?: boolean;
  cache?: Gear[];
  recovered?: number;
  road?: {
    departed: number;
    won?: boolean;
    // Only present while the company is away.
    convoy?: { gear: Gear[]; posts: { command: number; slot: number }[] };
  };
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
  w.oak?.state === "return" ||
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
  if (oath?.state === "march") {
    advanceCompany(w);
    return;
  }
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
  | "march"
  | "accord"
  | "deliver"
  | "pledge"
  | "writ"
  | "peace"
  | "battle"
  | "acknowledge";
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
    oath.state !== "march" &&
    oath.state !== "pledge" &&
    !oath.acknowledged
  ) {
    oath.acknowledged = true;
    return true;
  }
  if (oath.state === "march" && choice === "accord") {
    if (!canRebuild(w)) return false;
    p.wood -= beamCost(w);
    returnCompany(w);
    outcome(w, "accord", 8);
    tell(
      w,
      "The green company helped raise three roofs. +8 loyalty. The riders returned with their gear.",
    );
    return true;
  }
  if (
    oath.state !== "broken" &&
    oath.state !== "writ" &&
    oath.state !== "return"
  )
    return false;
  if (choice === "march" && canDepart(w)) {
    depart(w);
    return true;
  }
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
    company: {
      ...s,
      team: foes,
      gear: w.oak?.road?.convoy?.gear ?? s.gear.filter(taken),
    },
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
  if (o === undefined) return w.sides[0].save.away === undefined;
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
      "march",
      "accord",
      "return",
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
      (o.acknowledged !== true ||
        blockade(w) ||
        o.state === "pledge" ||
        o.state === "march")) ||
    (o.state === "writ" && !o.signed) ||
    (["saved", "pledge", "broken"].includes(o.state) && o.signed) ||
    (o.state === "pledge" && w.day > oakDue(w)) ||
    (!o.signed &&
      o.state !== "saved" &&
      o.state !== "pledge" &&
      w.day <= oakDue(w))
  )
    return false;
  if (!validCompany(w)) return false;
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

// The watch escorts the riders to the abbey on the first dawn. They spend
// two nights at the mill before coming back to the gate on the fourth dawn.
export const returnDay = (w: World) => (w.oak?.road?.departed ?? w.day) + 4;
export const companyStop = (w: World) => {
  if (w.oak?.state !== "march") return;
  const left = returnDay(w) - w.day;
  return left === 4 ? home[0] : left === 3 ? w.opening!.abbey : w.opening!.mill;
};
export const beamCost = (w: World) => (w.oak?.road?.won ? 6 : 10);
export const meetCompany = (w: World) =>
  !!w.opening &&
  companyStop(w) === w.opening.mill &&
  w.map[w.opening.mill].owner === 0 &&
  armies(w.sides[0]).some((a) => a.position === w.opening!.mill);
export const canRebuild = (w: World) =>
  meetCompany(w) && w.sides[0].wood >= beamCost(w);
export function canDepart(w: World) {
  const away = rebels(w);
  return (
    !w.oak?.road &&
    armies(w.sides[0]).every((a) => a.team.some((id) => !away.includes(id)))
  );
}
function posts(w: World) {
  const p = w.sides[0];
  return [...armies(p), { id: -1, team: p.garrison ?? [] }];
}
function depart(w: World) {
  const p = w.sides[0],
    s = p.save,
    units = posts(w);
  const { away, company, guard } = gateForces(w);
  const original = away.map((id) => {
    const unit = units.find((a) => a.team.includes(id));
    return { command: unit?.id ?? -2, slot: unit?.team.indexOf(id) ?? -1 };
  });
  for (const { team } of units) {
    for (let i = team.length - 1; i >= 0; i--)
      if (away.includes(team[i])) team.splice(i, 1);
  }
  s.away = away;
  s.gear = guard.gear;
  w.oak!.road = {
    departed: w.day,
    convoy: { gear: company.gear, posts: original },
  };
  w.oak!.state = "march";
  tell(
    w,
    away.map((id) => names[id]).join(" and ") +
      " left with the green company. Meet them at the mill on day " +
      (w.day + 2) +
      " or " +
      (w.day + 3) +
      ".",
  );
}
function returnCompany(w: World) {
  const p = w.sides[0],
    s = p.save,
    road = w.oak!.road!,
    convoy = road.convoy!;
  const units = posts(w);
  // Preserve changes made by the player. A full or disbanded command sends
  // its returning knights to the reserves, without evicting any new recruits.
  const orders = convoy.posts
    .map((post, i) => ({ ...post, id: s.away![i] }))
    .sort((a, b) => a.slot - b.slot);
  for (const { command, slot, id } of orders) {
    const team = units.find((a) => a.id === command)?.team;
    if (team && team.length < 4) team.splice(slot, 0, id);
  }
  s.gear.push(...convoy.gear);
  delete s.away;
  delete road.convoy;
  limitMarch(p);
}
function advanceCompany(w: World) {
  const o = w.oak!,
    road = o.road!,
    p = w.sides[0];
  if (w.day > road.departed && road.won === undefined) {
    const { company, away } = gateForces(w);
    // A roadside ambush, separate from the abbey's own standing defenders.
    const battle = createBattle(
      company,
      0,
      randomFor(9183 + road.departed),
      "Campaign",
      null,
      {
        foes: [12, 13, 12, 14],
        lv: 3,
        boss: false,
        skirmish: true,
        bonus: (id, ally) => ({
          health: ally ? 1 - hpLoss(p, id, w.day) / 100 : 1,
          attack: 1,
        }),
      },
    );
    while (battle.turn) battle.advance();
    road.won = battle.won;
    if (road.won) awardPartyXp({ ...company, team: away }, 120);
    tell(
      w,
      road.won
        ? "The green company beat the raiders at the abbey. Each rider earns 120 XP. Bring 6 wood to the mill."
        : "The green company lost its timber cart on the abbey road. Bring 10 wood to the mill.",
    );
  }
  if (w.day >= returnDay(w)) {
    returnCompany(w);
    o.state = "return";
    tell(w, "Rowan has returned to the west gate to demand a settlement.");
  } else if (w.day === road.departed + 2) {
    tell(
      w,
      "Rowan has reached the mill. Hold it and meet her with " +
        beamCost(w) +
        " wood by day " +
        (returnDay(w) - 1) +
        ".",
    );
  }
}

function validCompany(w: World) {
  const o = w.oak!,
    road = o.road,
    p = w.sides[0],
    s = p.save;
  if (o.state !== "march" && s.away !== undefined) return false;
  if (road === undefined)
    return o.state !== "march" && o.state !== "return" && o.state !== "accord";
  if (
    !road ||
    !Number.isInteger(road.departed) ||
    (o.signed ? road.departed !== o.start : road.departed <= oakDue(w)) ||
    road.departed > w.day ||
    (w.day === road.departed
      ? road.won !== undefined
      : typeof road.won !== "boolean")
  )
    return false;
  if (o.state !== "march") {
    return (
      road.convoy === undefined &&
      (o.state === "accord"
        ? w.day >= road.departed + 2
        : w.day >= returnDay(w) &&
          ["return", "peace", "battle", "defeat", "victory"].includes(o.state))
    );
  }
  const away = rebels(w),
    convoy = road.convoy;
  if (
    w.day >= returnDay(w) ||
    !convoy ||
    !Array.isArray(s.away) ||
    s.away.length !== away.length ||
    s.away.some((id, i) => id !== away[i]) ||
    posts(w).some((a) => a.team.some((id) => away.includes(id))) ||
    s.gear.some((g) => g.owner !== null && away.includes(g.owner)) ||
    !Array.isArray(convoy.posts) ||
    convoy.posts.length !== away.length ||
    convoy.posts.some(
      (r) =>
        !r ||
        !Number.isInteger(r.command) ||
        r.command < -2 ||
        r.command > 2 ||
        !Number.isInteger(r.slot) ||
        (r.command === -2 ? r.slot !== -1 : r.slot < 0 || r.slot > 3),
    ) ||
    !Array.isArray(convoy.gear) ||
    convoy.gear.length > away.length * 10
  )
    return false;
  const ids = new Set(s.gear.map((g) => g.id)),
    seats = new Set<string>();
  for (const g of convoy.gear) {
    if (
      !g ||
      g.owner === null ||
      !away.includes(g.owner) ||
      typeof g.id !== "string" ||
      !g.id ||
      ids.has(g.id) ||
      !Number.isInteger(g.slot) ||
      g.slot < 0 ||
      g.slot > 9 ||
      !Array.isArray(g.subs)
    )
      return false;
    const seat = g.owner + "." + g.slot;
    if (seats.has(seat)) return false;
    seats.add(seat);
    ids.add(g.id);
  }
  return true;
}
