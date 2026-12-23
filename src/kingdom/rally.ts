import { rearmCompany } from "./rearm";
import { heal } from "./injuries";
import type { World } from "./world";
import type { Side } from "./realms";
import type { FieldOrder } from "../combat";
import { activeId, armies, left, stride } from "./armies";
import { strongholds } from "./citadels";
import { effects } from "../status";

export const treatments = {
  drill: {
    label: "Rally the watch",
    mp: 125,
    gold: 0,
    ore: 0,
    effects: ["shield", "might"],
  },
  surgeons: {
    label: "Hire surgeons",
    mp: 0,
    gold: 240,
    ore: 4,
    effects: ["haste", "regen"],
  },
} as const;
export type Treatment = keyof typeof treatments;
export type Retreat = {
  at: number;
  until: number;
  squad: number[];
  lost?: {
    day: number;
    against: number;
    captain: number;
    post?: { at: number; squad: number[] };
    rearmed?: { count: number; gold: number; ore?: number };
    field?: { allies: number; remaining: number };
  };
  order?: Treatment;
};
export const duration = 5;
export const rallyBenefits = (key: Treatment) =>
  treatments[key].effects.map((id) => effects[id][0]).join(" + ");
export const priceOf = (key: Treatment) => {
  const t = treatments[key];
  return t.mp ? t.mp + " MP" : t.gold + " gold · " + t.ore + " ore";
};

// Every chartered war risks equipment on both sides. Unchartered
// campaigns keep their original chapter rules.
export const allowsRally = (w: World) =>
  !!(w.renown || w.road || w.winter || w.cinder);

// Held by the company that actually lost the battle. Switching commands,
// filing a save or swapping a wounded knight never grants a second offer.
export function recordRetreat(
  w: World,
  s: Side,
  field?: NonNullable<Retreat["lost"]>["field"],
) {
  if ((!w.grand && !w.renown) || w.winner !== undefined) return;
  const p = w.sides[s];
  const rival = w.sides[1 - s];
  const lost = {
    day: w.day,
    against: activeId(rival),
    captain: rival.save.team[0],
    ...(field ? { field } : {}),
  };
  // Only courts with a rally order create a time-limited treatment offer.
  if (!allowsRally(w)) {
    (p.fieldLosses ??= {})[activeId(p)] = {
      ...lost,
      post: { at: p.position, squad: [...p.save.team] },
    };
    return;
  }
  (p.retreats ??= {})[activeId(p)] = {
    lost,
    at: p.position,
    until: w.day + 2,
    squad: [...p.save.team],
  };
}
export function rallyOrder(w: World, s: Side, company = activeId(w.sides[s])) {
  const p = w.sides[s],
    r = p.retreats?.[company];
  if (!allowsRally(w) || !r?.order || r.until < w.day) return;
  const a = armies(p).find((a) => a.id === company);
  if (!a?.team.some((id) => r.squad.includes(id))) return;
  return { order: r.order, until: r.until };
}
export function rallyOptions(w: World, s: Side, company: number) {
  const p = w.sides[s],
    r = p.retreats?.[company];
  if (
    !allowsRally(w) ||
    !r ||
    r.order ||
    w.pending ||
    w.winner !== undefined ||
    w.depths?.party ||
    w.day > r.until
  )
    return;
  const a = armies(p).find((a) => a.id === company);
  if (!a || a.position !== r.at || !strongholds(w, s).includes(r.at)) return;
  const squad = a.team.filter((id) => r.squad.includes(id));
  if (!squad.length) return;
  const available = Math.max(w.day, p.nextRally ?? 0);
  const wounded = squad.filter((id) => (p.hurt[id] ?? 0) > w.day);
  const can = (order: Treatment) => {
    const t = treatments[order];
    return (
      available === w.day &&
      !!t &&
      left(a) >= t.mp &&
      p.save.gold >= t.gold &&
      (p.save.ore ?? 0) >= t.ore
    );
  };
  return { a, at: r.at, until: r.until, available, wounded, can };
}
export function rally(w: World, s: Side, company: number, order: Treatment) {
  const options = rallyOptions(w, s, company);
  if (!options?.can(order)) return false;
  const p = w.sides[s],
    a = options.a,
    t = treatments[order];
  // One retinue of volunteers serves the whole kingdom per campaign week.
  p.nextRally = w.day + 7 - ((w.day - 1) % 7);
  p.save.gold -= t.gold;
  if (t.ore) p.save.ore = (p.save.ore ?? 0) - t.ore;
  if (t.mp) {
    if (company === activeId(p)) p.moves -= t.mp / stride;
    else a.moves -= t.mp / stride;
  }
  for (const id of options.wounded) heal(p, id);
  const r = p.retreats![company]!;
  r.order = order;
  r.until = w.day + duration - 1;
  return true;
}
export function rallyField(
  w: World,
  s: Side,
  friendly: boolean,
): FieldOrder | undefined {
  const deal = rallyOrder(w, s);
  if (!deal) return;
  const t = treatments[deal.order];
  return { friendly, label: t.label, effects: [...t.effects], turns: 2 };
}
export function planRecovery(w: World, s: Side) {
  const p = w.sides[s];
  if (!p.retreats && !p.fieldLosses) return;
  for (const a of armies(p)) {
    const o = rallyOptions(w, s, a.id);
    if (!o) continue;
    const c = w.road;
    const emergency = c
      ? c.ceremony?.side === 1 - s ||
        c.supply[s].some((at) => w.map[at].owner === 1 - s)
      : !!w.cinder?.rally || o.wounded.length >= 3;
    if (emergency && o.can("surgeons")) rally(w, s, a.id, "surgeons");
    else if (o.can("drill")) rally(w, s, a.id, "drill");
  }
  for (const a of armies(p)) rearmCompany(w, s, a.id);
}
