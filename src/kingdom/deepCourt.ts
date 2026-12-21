import type { World } from "./world";
import { type Side } from "./realms";
import { credit, landmarks, report } from "./renown";
import type { Land } from "./land";
import { makeTreasure } from "../game";

export const works = [
  {
    name: "Hearthhold",
    at: 3,
    cost: 5,
    effect: "Settle the vaults and open the next gallery",
  },
  {
    name: "Sunstone mine",
    at: 4,
    cost: 2,
    effect: "One amber and two ore each dawn",
  },
  {
    name: "Deep lift",
    at: 7,
    cost: 6,
    effect: "Unlock the royal crypts and the cross-river tunnel",
  },
  {
    name: "Basalt rampart",
    at: 9,
    cost: 8,
    effect: "20% more health below ground and 10% at your castle",
  },
];
export function construct(w: World, s: Side, i: number) {
  const r = w.renown?.[s],
    site = works[i];
  if (
    !r ||
    !site ||
    w.pending ||
    w.winner !== undefined ||
    r.cave < site.at ||
    r.amber < site.cost ||
    r.works.includes(i) ||
    (i > 0 && !r.works.includes(0))
  )
    return false;
  r.amber -= site.cost;
  r.works.push(i);
  if (i === 2) {
    const target = s ? 29 : 33;
    if (!w.sides[s].seen.includes(target)) w.sides[s].seen.push(target);
  }
  if (!i) credit(w, s, "settlement", 0, "Founded Hearthhold");
  else report(w, s, "Built " + site.name);
  return true;
}
export function amberForge(w: World, s: Side) {
  const r = w.renown?.[s];
  if (
    !r ||
    !r.works.includes(1) ||
    r.amber < 15 ||
    w.pending ||
    w.winner !== undefined
  )
    return false;
  r.amber -= 15;
  w.sides[s].save.gear.unshift(makeTreasure("sunderspark", 4));
  report(w, s, "Forged Sunderspark from deep amber");
  return true;
}
export function deepRoad(w: World, s: Side, b: Land) {
  if (!w.renown?.[s].works.includes(2)) return;
  const a = b.at(landmarks(s)[7]),
    z = b.at(s ? 29 : 33);
  return new Map([
    [a, { cell: z, cost: 45 }],
    [z, { cell: a, cost: 45 }],
  ]);
}
export function deepClaim(w: World, s: Side) {
  const r = w.renown?.[s];
  if (
    !r ||
    ![2, 4].includes(w.chapter) ||
    r.opened.length < 5 ||
    r.cave < 12 ||
    r.works.length < 4 ||
    r.amber < 20 ||
    r.influence < 10 ||
    w.pending ||
    w.winner !== undefined ||
    w.depths?.party
  )
    return false;
  r.amber -= 20;
  r.influence -= 10;
  r.deepVictory = true;
  w.winner = s;
  report(w, s, "The three clans swear fealty. Victory beneath the mountain.");
  return true;
}
export function courtDawn(w: World, s: Side) {
  const r = w.renown?.[s];
  if (!r) return;
  const save = w.sides[s].save;
  if (r.works.includes(1)) {
    r.amber++;
    save.ore = (save.ore ?? 0) + 2;
  }
  if (r.works.includes(0)) save.gold += 50;
  if (r.clans?.includes(0)) w.sides[s].stone += 2;
  if (r.clans?.includes(1)) save.ore = (save.ore ?? 0) + 3;
  if (w.day % 7 === 1) {
    const influence = Math.min(20, r.influence);
    save.shards += influence * 3;
    if (r.best < 100 && r.defended < Math.ceil(w.day / 7) - 1) {
      r.rank = Math.min(100, r.rank + 1);
      report(w, s, "Unanswered arena challenge · slipped to #" + r.rank);
    }
  }
}

export const clans = [
  ["Saltborn", "Two stone each dawn"],
  ["Bell Founders", "Three ore each dawn"],
  ["Obsidian Court", "Shield the company for two turns in field battles"],
];
export const chambers = [
  "Lamp stair",
  "Salt pits",
  "Hearthhold",
  "Salt throne",
  "Amber seam",
  "Buried cistern",
  "Lift shaft",
  "Bell foundry",
  "Basalt wall",
  "Obsidian road",
  "Star vault",
  "King’s tomb",
];
export function bargain(w: World, s: Side, i: number) {
  const r = w.renown?.[s];
  if (
    !r ||
    !clans[i] ||
    r.clans?.includes(i) ||
    r.cave < 4 * (i + 1) ||
    r.influence < 3 ||
    w.pending ||
    w.winner !== undefined
  )
    return false;
  r.influence -= 3;
  (r.clans ??= []).push(i);
  report(w, s, "Alliance with the " + clans[i][0]);
  return true;
}
