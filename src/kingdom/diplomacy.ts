import type { World, Lord } from "./world";
import { production, campaign, home, type Side } from "./realms";
import { found, type House } from "./economy";
import { castleTown } from "./citadels";
import { companyAt } from "./armies";
import type { FieldOrder } from "../combat";

export type Treaty = "War" | "Neutral" | "Truce" | "Alliance";
export type Pact = {
  status: Treaty;
  expires?: number;
  since: number;
  lastDefeat?: number;
};
export type Council = { pacts: Record<string, Pact>; queue?: number[] };
export type Court = {
  seat: number;
  name: string;
  color: string;
  fallen?: boolean;
};
const heraldry: [string, House, string][] = [
  ["The Golden Hart", "human", "#f7c253"],
  ["The Ashen Bell", "undead", "#c197ef"],
  ["Alder Court", "elf", "#74da86"],
  ["The Copper League", "dwarf", "#ff8747"],
  ["Cloudspire", "elemental", "#7de6e7"],
  ["The Wolf Banner", "goblin", "#f485b6"],
];
const key = (a: number, b: number) => Math.min(a, b) + "-" + Math.max(a, b);
export function nameOf(w: World, i: number) {
  return (
    w.sides[i]?.court?.name ??
    (i ? campaign[w.chapter].citadel : campaign[w.chapter].homeland)
  );
}
export function pact(w: World, a: number, b: number): Pact {
  const existing = w.council?.pacts[key(a, b)];
  if (existing && (!existing.expires || existing.expires > w.day))
    return existing;
  return {
    status:
      a === b
        ? "Alliance"
        : a < 2 && b < 2
          ? "War"
          : existing?.expires
            ? "War"
            : "Neutral",
    since: existing?.expires ?? 1,
  };
}
export const hostile = (w: World, a: number, b: number) =>
  pact(w, a, b).status === "War";
export function seatOf(w: World, i: number) {
  return i < 2 ? home[i] : w.sides[i].court!.seat;
}
export function flying(w: World, id: number) {
  return w.sides.findIndex(
    (p, i) => i >= 2 && !p.court?.fallen && p.position === id,
  );
}
export function flag(w: World, id: number) {
  const rider = flying(w, id);
  if (rider >= 2) return rider;
  const owner = w.map[id]?.owner;
  return owner != null && owner >= 2 ? owner : undefined;
}
export function alliedRoad(w: World, s: Side, i: number) {
  const k = flag(w, i);
  return k !== undefined && pact(w, s, k).status === "Alliance";
}
export function protectedSite(w: World, s: Side, i: number) {
  if (!w.council) return false;
  const owner = w.map[i]?.owner;
  if (owner != null && owner !== s && !hostile(w, s, owner)) return true;
  const k = flying(w, i);
  if (k >= 2 && !hostile(w, s, k)) return true;
  return !!companyAt(w.sides[1 - s], i) && !hostile(w, 0, 1);
}
export function foundCouncil(w: World, count: number, create: () => Lord) {
  if (!Number.isInteger(count) || count <= 2 || count > 8) return;
  w.council = { pacts: {} };
  for (let k = 0; k < count - 2; k++) {
    const [name, house, color] = heraldry[k];
    const distance = (i: number, j: number) =>
      Math.abs((i % 9) - (j % 9)) +
      Math.abs(Math.floor(i / 9) - Math.floor(j / 9));
    const score = (i: number) =>
      Math.min(...w.sides.map((_, j) => distance(i, seatOf(w, j)))) +
      (i % 9 > 4 === !!(k % 2) ? 1 : 0);
    const seat = w.map
      .flatMap((v, i) =>
        v.owner === null &&
        production[v.kind] &&
        !castleTown(w.chapter, i) &&
        i !== 19 &&
        i !== 25
          ? [i]
          : [],
      )
      .sort((a, b) => score(b) - score(a))[0];
    if (seat === undefined) break;
    const p = create(),
      team = [...campaign[(k + 3) % 6].team];
    p.position = seat;
    p.court = { seat, name, color };
    p.society = found(house);
    p.save.team = team;
    p.save.roster = [...team];
    p.seen = [seat];
    w.map[seat].owner = w.sides.length;
    w.sides.push(p);
    for (const s of w.sides.slice(0, 2))
      if (!s.seen.includes(seat)) s.seen.push(seat);
  }
  for (let i = 2; i < w.sides.length; i++)
    for (let j = 1; j < i; j++) if ((i + j) % 3 !== 0) sign(w, i, j, "War");
}
function sign(w: World, a: number, b: number, status: Treaty) {
  w.council!.pacts[key(a, b)] = {
    status,
    since: w.day,
    ...(status === "Truce" ? { expires: w.day + 7 } : {}),
  };
}
// A losing story rival may buy a ceasefire from another computer ruler.
export function seekPeace(
  w: World,
  winner: number,
  loser: number,
  note: (text: string) => void,
) {
  if (loser !== 1 || winner < 2 || !w.council) return;
  const pair = key(1, winner),
    previous = pact(w, 1, winner);
  if (previous.status !== "War") return;
  const treasury = w.sides[1].save;
  if (
    previous.lastDefeat !== undefined &&
    previous.lastDefeat >= w.day - 6 &&
    treasury.gold >= prices.Truce
  ) {
    treasury.gold -= prices.Truce;
    w.sides[winner].save.gold += prices.Truce;
    sign(w, 1, winner, "Truce");
    note(
      nameOf(w, 1) + " bought a week of peace from " + nameOf(w, winner) + ".",
    );
  } else w.council.pacts[pair] = { ...previous, lastDefeat: w.day };
}
export const prices = { Truce: 150, Alliance: 350, War: 0, Neutral: 0 };
export function allowed(w: World, i: number, status: Treaty) {
  const old = pact(w, 0, i);
  if (
    !w.council ||
    w.pending ||
    w.winner !== undefined ||
    !w.sides[i] ||
    i === 0 ||
    w.sides[i].court?.fallen ||
    old.status === status ||
    w.sides[0].save.gold < prices[status]
  )
    return false;
  switch (status) {
    case "Alliance":
      return i !== 1 && old.status !== "War";
    case "War":
      return old.status === "Neutral";
    case "Truce":
      return old.status === "War" || old.status === "Alliance";
    default:
      return false;
  }
}
export function negotiate(w: World, i: number, status: Treaty) {
  if (!allowed(w, i, status)) return false;
  w.sides[0].save.gold -= prices[status];
  w.sides[i].save.gold += prices[status];
  sign(w, 0, i, status);
  w.log.unshift(
    "Day " + w.day + " · " + status + " with " + nameOf(w, i) + ".",
  );
  return true;
}
export function foreignAid(
  w: World,
  s: number,
  at: number,
  friendly: boolean,
): FieldOrder[] {
  const orders: FieldOrder[] = [];
  for (let i = 1; i < w.sides.length; i++) {
    const a = w.sides[i];
    if (i === s || a.court?.fallen || pact(w, s, i).status !== "Alliance")
      continue;
    if (
      a.position === at ||
      w.map[at]?.links.includes(a.position) ||
      w.map[at]?.links.some((j) => w.map[j].owner === i)
    )
      orders.push({
        friendly,
        effects: ["guard", "regen"],
        turns: 2,
        label: nameOf(w, i) + " · Allied support",
      });
  }
  return orders;
}
export function summit(w: World, note: (text: string) => void) {
  if (!w.council) return;
  for (let i = 1; i < w.sides.length; i++) {
    const p = w.sides[i];
    if (p.court?.fallen) continue;
    const treaty = pact(w, 0, i);
    if (treaty.status === "Alliance") {
      p.save.gold += 35;
      w.sides[0].save.gold += 35;
      for (const j of [p.position, ...w.map[p.position].links])
        if (!w.sides[0].seen.includes(j)) w.sides[0].seen.push(j);
    }
    if (treaty.status === "War" && treaty.since === w.day)
      note("Truce expired · " + nameOf(w, i) + " is at war with you.");
    if (i === 1 || w.day % 7 !== 1) continue;
    const adjacent = (j: number) =>
      w.map.some(
        (v, k) =>
          v.owner === i && w.map[k].links.some((n) => w.map[n].owner === j),
      );
    if (treaty.status === "Neutral" && adjacent(0) && w.day >= 15) {
      sign(w, 0, i, "War");
      note(nameOf(w, i) + " declared war over a shared border.");
    }
    for (let j = 1; j < i; j++) {
      if (w.sides[j].court?.fallen) continue;
      const old = pact(w, j, i);
      if (
        old.status === "War" &&
        old.since + 13 <= w.day &&
        p.wins < w.sides[j].wins
      ) {
        sign(w, i, j, "Truce");
        note(nameOf(w, i) + " signed a truce with " + nameOf(w, j) + ".");
      } else if (old.status === "Neutral" && adjacent(j)) {
        const status = (i + j + w.chapter) % 2 ? "War" : "Alliance";
        sign(w, i, j, status);
        note(nameOf(w, i) + " and " + nameOf(w, j) + " · " + status + ".");
      }
    }
  }
}
