import { names, roles, ranks, isHero } from "../game";
import { readSociety, society, type House, type Society } from "./economy";
import type { World } from "./world";
import type { Side } from "./realms";
import { buildingLevel } from "./town";
import { traditions } from "./traditions";
import { welcomeRecruit } from "./tavern";

// Knight IDs and tier numbers are persisted. Orders can include sworn allies.
export const orders: Record<
  House,
  { name: string; vow: string; company: number[][] }
> = {
  human: {
    name: "The Gilded Mantle",
    vow: "We hold the breach until the last pilgrim passes.",
    company: [
      [0, 3, 6],
      [8, 7, 9],
      [10, 11],
    ],
  },
  elf: {
    name: "The Silver Bough",
    vow: "Where the old roots reach, our watch never ends.",
    company: [
      [23, 24],
      [25, 26],
      [27, 28],
    ],
  },
  dwarf: {
    name: "The Anvil Guard",
    vow: "Let the mountain fall before the gate does.",
    company: [
      [33, 34],
      [35, 36],
      [37, 38],
    ],
  },
  goblin: {
    name: "The Fuse Guild",
    vow: "One spark for the lock. Two for the treasury.",
    company: [
      [43, 34],
      [46, 25],
      [47, 37],
    ],
  },
  hobgoblin: {
    name: "The Red Lances",
    vow: "Ride first through the gate. Leave it open behind you.",
    company: [
      [44, 23],
      [45, 7],
      [48, 28],
    ],
  },
  undead: {
    name: "The Last Vigil",
    vow: "We keep the names of those the living have forgotten.",
    company: [
      [6, 33],
      [7, 26],
      [11, 48],
    ],
  },
  elemental: {
    name: "The Storm Choir",
    vow: "When the sky breaks, we answer in thunder.",
    company: [
      [24, 3],
      [9, 36],
      [38, 27],
    ],
  },
};
export const hallTiers = [1, 2, 3] as const;
export type HallTier = (typeof hallTiers)[number];
export function validCalls(e: Society | undefined) {
  if (e?.calls === undefined) return true;
  const calls = e.calls;
  return (
    !!calls &&
    typeof calls === "object" &&
    !Array.isArray(calls) &&
    Object.entries(calls).every(([key, id]) =>
      hallTiers.some(
        (t) =>
          String(t) === key &&
          isHero(id) &&
          ranks[id] === t + 1 &&
          orders[e.house].company[t - 1].includes(id),
      ),
    )
  );
}
export function callPlan(w: World, side: Side, tier: HallTier) {
  const p = w.sides[side],
    e = readSociety(w, side),
    order = orders[e.house],
    school = traditions[e.house],
    company = order.company[tier - 1],
    pool = company.filter((id) => !p.save.roster.includes(id)),
    signed = e.calls?.[tier],
    locked = buildingLevel(p, 1) < tier,
    cost = 4 * tier,
    fee = pool.length === 1 ? cost : 6 * tier;
  return {
    order,
    school,
    charge: e.charge,
    company,
    pool,
    signed,
    locked,
    cost,
    fee,
    available:
      !locked &&
      signed === undefined &&
      !!pool.length &&
      !w.pending &&
      w.winner === undefined,
  };
}
export function callKnight(
  w: World,
  side: Side,
  tier: HallTier,
  preferred?: number,
) {
  if (!hallTiers.includes(tier)) return;
  const plan = callPlan(w, side, tier);
  const cost = preferred === undefined ? plan.cost : plan.fee;
  if (
    !plan.available ||
    plan.charge < cost ||
    (preferred !== undefined && !plan.pool.includes(preferred))
  )
    return;
  const id =
    preferred ?? plan.pool[Math.floor(Math.random() * plan.pool.length)];
  const p = w.sides[side],
    e = society(w, side),
    save = p.save;
  e.charge -= cost;
  (e.calls ??= {})[tier] = id;
  const before = [...save.roster];
  save.roster.push(id);
  welcomeRecruit(p, before, w, "order");
  w.log.unshift(
    "Day " +
      w.day +
      " · " +
      names[id] +
      " joined " +
      (side ? "your rival" : "you") +
      " through " +
      plan.order.name +
      ".",
  );
  w.log.length = Math.min(60, w.log.length);
  return id;
}
export function councilCall(w: World, side: Side, spendable: number) {
  const p = w.sides[side];
  for (const tier of [3, 2, 1] as const) {
    const q = callPlan(w, side, tier);
    if (!q.available) continue;
    if (q.cost > spendable) return;
    // Pay for a specific knight only to fill a missing role or improve the field team.
    const gain = (id: number) =>
      ranks[id] -
      Math.max(
        -1,
        ...p.save.team
          .filter((i) => roles[i] === roles[id])
          .map((i) => ranks[i]),
      );
    const best = [...q.pool].sort((a, b) => gain(b) - gain(a))[0];
    if (gain(best) <= 0 && p.save.roster.length >= 8) continue;
    return callKnight(
      w,
      side,
      tier,
      spendable >= q.fee && gain(best) > 0 ? best : undefined,
    );
  }
}
