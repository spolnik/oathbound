import { campaignFor } from "./counterclaim";
import { heroes, roles, ranks, names } from "../game";
import { seedKey, type Side } from "./realms";
import type { World, Lord } from "./world";

import { signRoll, type Origin } from "./roll";
export type Hall = {
  board?: { week: number; ids: number[]; pin?: number };
  rescueAt?: number;
  freed?: boolean;
  rescued?: number;
  oaths?: number[];
  sworn?: number;
};
export function welcomeRecruit(
  p: Lord,
  previous: number[],
  w?: World,
  origin: Origin = "summon",
) {
  const xp = p.save.team.map((id) => p.save.xp[id]).sort((a, b) => a - b);
  if (!xp.length) return;
  const median =
    (xp[Math.floor((xp.length - 1) / 2)] + xp[Math.floor(xp.length / 2)]) / 2;
  for (const id of p.save.roster)
    if (!previous.includes(id)) {
      p.save.xp[id] = Math.floor(median * 0.85);
      if (w && p === w.sides[0]) signRoll(w, id, origin);
    }
}
function options(
  w: World,
  rank: number[],
  salt: number,
  pin?: number,
  side: Side = 0,
) {
  const s = w.sides[side].save,
    eligible = heroes.filter(
      (id) => rank.includes(ranks[id]) && !s.roster.includes(id),
    );
  const pool = eligible.map(
    (_, i) =>
      eligible[
        (i + seedKey(w.seed + "-" + w.chapter + "-" + salt)) % eligible.length
      ],
  );
  const chosen: number[] = pin !== undefined && pool.includes(pin) ? [pin] : [];
  const missing = pool.find(
    (id) => !s.roster.some((member) => roles[member] === roles[id]),
  );
  if (missing !== undefined && !chosen.includes(missing)) chosen.push(missing);
  for (const id of pool)
    if (chosen.every((other) => roles[id] !== roles[other])) chosen.push(id);
  return [...new Set([...chosen, ...pool])].slice(0, 3);
}
export const price = (id: number) => [140, 240, 400, 850, 1800][ranks[id]];
export function refreshHall(w: World) {
  const h = (w.hall ??= {}),
    week = Math.ceil(w.day / 7);
  if (h.board?.week !== week) {
    const keep = h.board?.pin;
    h.board = { week, ids: options(w, [0, 1, 2], week, keep) };
  }
  // Lock the candidates to their particular contracts.
  if (w.day >= 8 && !h.oaths) h.oaths = options(w, [4], 197);
  if (
    (w.road || w.bells || w.winter || w.emerald || w.karth || w.cinder) &&
    w.day >= 8
  ) {
    const rival = (w.rivalHall ??= {});
    rival.oaths ??= options(w, [4], 197, undefined, 1);
  }
}
export function pin(w: World, id: number) {
  const board = w.hall?.board;
  if (!board || !board.ids.includes(id) || w.sides[0].save.roster.includes(id))
    return;
  board.pin = board.pin === id ? undefined : id;
}
export function rescue(w: World, side: Side = 0) {
  const h = side ? w.rivalHall : w.hall;
  if (h?.rescued !== undefined) return [];
  return options(w, [3], 71, undefined, side);
}
export function conditions(w: World, side: Side = 0) {
  const p = w.sides[side];
  return [
    [
      "The road below",
      "Clear Underkeep chambers",
      side ? 0 : (w.depths?.cleared.length ?? 0),
      3,
    ],
    [
      "A seat at the table",
      "Hold estates",
      w.map.filter((v) => v.owner === side && v.kind !== "C").length,
      7,
    ],
    ["The broken spear", "Win battles", p.wins, 10],
  ] as const;
}
export type Offer = "tavern" | "rescue" | "oath";
export function terms(w: World, kind: Offer, id: number, side: Side = 0) {
  const h = side ? w.rivalHall : w.hall,
    p = w.sides[side];
  if (
    !h ||
    w.winner !== undefined ||
    w.pending ||
    p.save.roster.includes(id) ||
    !heroes.includes(id)
  )
    return;
  if (kind === "tavern" && h.board?.ids.includes(id)) return price(id);
  if (kind === "rescue" && rescue(w, side).includes(id)) {
    if (h.freed) return 0;
    if (w.day >= 7 || (h.rescueAt !== undefined && w.map[h.rescueAt].next > 0))
      return 450;
  }
  if (kind === "oath" && h.sworn === undefined && w.day >= 21) {
    const q = conditions(w, side)[h.oaths?.indexOf(id) ?? -1];
    if (q && q[2] >= q[3]) return 0;
  }
}
export function enlist(w: World, kind: Offer, id: number, side: Side = 0) {
  const cost = terms(w, kind, id, side),
    p = w.sides[side],
    h = side ? w.rivalHall : w.hall;
  if (cost === undefined || !h || p.save.gold < cost) return false;
  const old = [...p.save.roster];
  p.save.gold -= cost;
  p.save.roster.push(id);
  welcomeRecruit(p, old, w, kind);
  if (kind === "oath") h.sworn = id;
  if (kind === "rescue") h.rescued = id;
  if (h.board?.pin === id) delete h.board.pin;
  w.log.unshift(
    "Day " +
      w.day +
      " · " +
      names[id] +
      (side
        ? kind === "oath"
          ? " swore a Legendary oath to " + names[campaignFor(w).enemy] + "."
          : " joined " + names[campaignFor(w).enemy] + " for 450 gold."
        : " joined your company."),
  );
  w.log.length = Math.min(60, w.log.length);
  return true;
}

// The rival can pay the same late ransom or fulfill one estate or battle oath.
// He cannot use the player's prisoners, dungeon progress or recruitment slots.
export function rivalContracts(w: World) {
  if (
    (!w.road && !w.bells && !w.winter && !w.emerald && !w.karth && !w.cinder) ||
    w.pending ||
    w.winner !== undefined ||
    w.day < 7
  )
    return false;
  const hall = (w.rivalHall ??= {});
  const save = w.sides[1].save;
  const match = (id: number) =>
    Number(save.team.some((member) => roles[member] === roles[id]));
  const preferred = (ids: number[]) =>
    [...ids].sort((a, b) => match(b) - match(a));
  if (w.day >= 21 && !hall.oaths)
    hall.oaths = options(w, [4], 197, undefined, 1);
  const oath = preferred(hall.oaths ?? []).some((id) =>
    enlist(w, "oath", id, 1),
  );
  const epic =
    save.gold >= 450 &&
    preferred(rescue(w, 1)).some((id) => enlist(w, "rescue", id, 1));
  return epic || oath;
}
