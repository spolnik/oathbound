import { campaignFor } from "./counterclaim";
import type { World, Lord } from "./world";
import { production, campaign, home, type Side } from "./realms";
import { found, type House } from "./economy";
import { castleTown } from "./citadels";
import { companyAt } from "./armies";
import type { FieldOrder } from "../combat";

import { key, pact, type Treaty, type Pact } from "./pacts";
export { pact, type Treaty, type Pact } from "./pacts";
export type Council = { pacts: Record<string, Pact>; queue?: number[] };
export type Court = {
  seat: number;
  name: string;
  color: string;
  fallen?: boolean;
  lostWorks?: { at: number; day: number }[];
};
export const heraldry: [string, House, string][] = [
  ["The Golden Hart", "human", "#f7c253"],
  ["The Ashen Bell", "undead", "#c197ef"],
  ["Alder Court", "elf", "#74da86"],
  ["The Copper League", "dwarf", "#ff8747"],
  ["Cloudspire", "elemental", "#7de6e7"],
  ["The Wolf Banner", "goblin", "#f485b6"],
];
// Explicit sworn enemies, in the same order as the six banners.
const rivals = [1, 0, 3, 2, 5, 4] as const;
export const otherCourt = (banner: number) => rivals[banner];
export const swornTeam = (banner: number) =>
  campaign[[0, 1, 3, 4, 2, 5][banner]].team;
export function nameOf(w: World, i: number) {
  return (
    w.sides[i]?.court?.name ??
    (i ? campaignFor(w).citadel : campaignFor(w).homeland)
  );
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
  const ally = w.reign?.ally;
  const banners = heraldry.map((_, i) => i);
  const order =
    ally === undefined
      ? banners
      : [
          ally,
          otherCourt(ally),
          ...banners.filter((i) => i !== ally && i !== otherCourt(ally)),
        ];
  for (let k = 0; k < count - 2; k++) {
    const banner = order[k];
    const [name, house, color] = heraldry[banner];
    const distance = (i: number, j: number) =>
      w.grand
        ? Math.abs(w.map[i].x - w.map[j].x) + Math.abs(w.map[i].z - w.map[j].z)
        : Math.abs((i % 9) - (j % 9)) +
          Math.abs(Math.floor(i / 9) - Math.floor(j / 9));
    const score = (i: number) =>
      Math.min(...w.sides.map((_, j) => distance(i, seatOf(w, j)))) +
      ((w.grand ? w.map[i].x > 7 : i % 9 > 4) === !!(k % 2) ? 1 : 0);
    const seat = w.map
      .flatMap((v, i) =>
        v.owner === null &&
        production[v.kind] &&
        !castleTown(w.chapter, i) &&
        !(
          w.road &&
          ((v.x < 2 && v.z >= 3 && v.z <= 5) || (v.x === 8 && v.z === 5))
        ) &&
        !(w.emerald && [9, 29, 33].includes(i)) &&
        !w.winter?.lanes.some(
          (l) => l.village === i || l.beacons.includes(i),
        ) &&
        !w.mandate?.sites.includes(i) &&
        !w.marches?.sites.includes(i) &&
        !w.road?.seats.includes(i) &&
        !w.road?.supply.flat().includes(i) &&
        i !== 19 &&
        i !== 25
          ? [i]
          : [],
      )
      .sort((a, b) => score(b) - score(a))[0];
    if (seat === undefined) break;
    const p = create(),
      team = [
        ...(ally === undefined
          ? campaign[(banner + 3) % 6].team
          : swornTeam(banner)),
      ];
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
  if (ally !== undefined && w.sides.length >= 4) {
    for (const s of [0, 1] as const) {
      sign(w, s, s + 2, "Alliance");
      sign(w, s, 3 - s, "War");
      shareScouts(w, s, s + 2);
    }
    sign(w, 2, 3, "War");
  }
}
function shareScouts(w: World, s: Side, i: number) {
  const at = w.sides[i].position;
  for (const id of [at, ...w.map[at].links])
    if (!w.sides[s].seen.includes(id)) w.sides[s].seen.push(id);
}
export function sign(w: World, a: number, b: number, status: Treaty) {
  w.council!.pacts[key(a, b)] = {
    status,
    since: w.day,
    ...(status === "Truce" ? { expires: w.day + 7 } : {}),
  };
}
// Aurelion cannot besiege Starfall if every western seat belongs to a friend.
// Respect the full term of a truce and never start a second war if a seat is free.
export function pressClaim(
  w: World,
  seats: number[],
  note: (text: string) => void,
) {
  if (
    !w.council ||
    !w.emerald ||
    w.renown?.[1].opened.length !== 5 ||
    seats.some((at) => !protectedSite(w, 1, at))
  )
    return;
  challengeBorder(w, seats, note, true);
}

// A blocked frontier is grounds to challenge a neutral court. Only the
// Emerald throne dispute can also break an established alliance.
export function challengeBorder(
  w: World,
  sites: number[],
  note: (text: string) => void,
  breakAlliance = false,
) {
  if (!w.council) return;
  for (const at of sites) {
    const k = flag(w, at);
    if (k === undefined) continue;
    const treaty = pact(w, 1, k);
    if (
      (!breakAlliance && treaty.status === "Alliance") ||
      treaty.status === "Truce" ||
      treaty.status === "War" ||
      w.day < treaty.since + 7
    )
      continue;
    sign(w, 1, k, "War");
    note(
      nameOf(w, 1) +
        (treaty.status === "Alliance"
          ? " broke the alliance with "
          : " declared war on ") +
        nameOf(w, k) +
        " over " +
        w.map[at].name +
        ".",
    );
    return true;
  }
}
// A bid for the crown ends neutrality. Neither ruler can buy a
// ceasefire during the race, and existing peace agreements bar a bid.
export function canChallengeCrowns(w: World, i: number) {
  return (
    !!w.council &&
    i >= 2 &&
    [0, 1].every((s) => {
      const status = pact(w, s, i).status;
      return status === "Neutral" || status === "War";
    })
  );
}
export function challengeCrowns(w: World, i: number) {
  if (!canChallengeCrowns(w, i)) return false;
  for (const s of [0, 1]) sign(w, s, i, "War");
  return true;
}

// A losing story rival may buy a ceasefire from another computer ruler.
export function seekPeace(
  w: World,
  winner: number,
  loser: number,
  note: (text: string) => void,
) {
  if (loser !== 1 || winner < 2 || !w.council || w.wonder?.side === winner)
    return;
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
export function envoy(w: World, i: number) {
  const pair = pact(w, 0, i);
  if (!w.sides[i]?.court?.fallen && pair.offer && pair.offer.until > w.day)
    return pair.offer;
}
export function decline(w: World, i: number) {
  if (w.pending || w.winner !== undefined || !envoy(w, i)) return;
  delete pact(w, 0, i).offer;
}
export function fee(w: World, i: number, status: Treaty) {
  return envoy(w, i)?.status === status ? 0 : prices[status];
}
export function allowed(w: World, i: number, status: Treaty) {
  const old = pact(w, 0, i);
  if (
    !w.council ||
    w.pending ||
    w.winner !== undefined ||
    !w.sides[i] ||
    (i >= 2 && w.wonder?.side === i) ||
    i === 0 ||
    w.sides[i].court?.fallen ||
    old.status === status ||
    w.sides[0].save.gold < fee(w, i, status)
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
  const payment = fee(w, i, status);
  w.sides[0].save.gold -= payment;
  w.sides[i].save.gold += payment;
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
      shareScouts(w, 0, i);
    }
    if (
      w.reign?.ally !== undefined &&
      i === 3 &&
      pact(w, 1, i).status === "Alliance"
    ) {
      p.save.gold += 35;
      w.sides[1].save.gold += 35;
      shareScouts(w, 1, i);
    }
    if (treaty.status === "War" && treaty.since === w.day)
      note("Truce expired · " + nameOf(w, i) + " is at war with you.");
    if (i === 1 || w.day % 7 !== 1 || w.wonder?.side === i) continue;
    const adjacent = (j: number) =>
      w.map.some(
        (v, k) =>
          v.owner === i && w.map[k].links.some((n) => w.map[n].owner === j),
      );
    const pressure = w.sides.some(
      (other, j) =>
        j > 0 &&
        j !== i &&
        !other.court?.fallen &&
        hostile(w, i, j) &&
        adjacent(j) &&
        hostile(w, 0, j),
    );
    const needPeace =
      treaty.status === "War" &&
      treaty.since + 6 <= w.day &&
      p.wins + 3 <= w.sides[0].wins;
    const seekAlly = treaty.status === "Neutral" && pressure;
    if ((needPeace || seekAlly) && (treaty.approached ?? -14) <= w.day - 14) {
      const offer = {
        status: needPeace ? ("Truce" as const) : ("Alliance" as const),
        until: w.day + 3,
      };
      w.council.pacts[key(0, i)] = { ...treaty, offer, approached: w.day };
      note(
        nameOf(w, i) +
          (needPeace
            ? " requests a ceasefire after heavy losses."
            : " seeks an alliance against a shared enemy.") +
          " Review Diplomacy within three days.",
      );
    } else if (treaty.status === "Neutral" && adjacent(0) && w.day >= 15) {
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
        const commonEnemy = w.sides.some(
          (k, n) =>
            n !== i &&
            n !== j &&
            !k.court?.fallen &&
            hostile(w, i, n) &&
            hostile(w, j, n),
        );
        const status =
          commonEnemy || Math.abs(p.wins - w.sides[j].wins) >= 4
            ? "Alliance"
            : "War";
        sign(w, i, j, status);
        note(nameOf(w, i) + " and " + nameOf(w, j) + " · " + status + ".");
      }
    }
  }
}
