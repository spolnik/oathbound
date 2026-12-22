import type { World, Lord, Challenge } from "./world";
import { home, production, type Side } from "./realms";
import { armies } from "./armies";
import { castleTown } from "./citadels";
import { society, readSociety } from "./economy";
import { names } from "../game";
import type { FieldOrder } from "../combat";

export const seasons = [
  ["First light", "Scout the banks. Two independent orders seek a patron."],
  [
    "Blood moon",
    "Undead armies gain Attack up. Neutral armies gain Regeneration.",
  ],
  ["Lantern fair", "Each victory yields 100 extra gold and 6 extra ore."],
  ["Eclipse", "Magic surges. Both lines gain Accuracy up and Resistance down."],
  [
    "Ashfall",
    "Both armies start with Burn. The wandering dragon moves every dawn.",
  ],
  [
    "Days of dissent",
    "Villages rebel where loyalty falls below 50. Win 5 loyalty for each victory.",
  ],
  ["Starfall", "Each realm gains 25 knowledge. Victories yield 60 more XP."],
  [
    "Long frost",
    "Slow affects both lines for the first two turns. Towers go dark.",
  ],
] as const;
export type Portents = {
  week: number;
  index: number;
  boss?: { id: number; at: number };
  deadUntil?: number;
};
export type Contract = {
  order: 0 | 1;
  route: "arms" | "aid";
  start: number;
  stage: "pledge" | "choice" | "map" | "done";
  reward?: "coin" | "alliance";
  target?: number;
};
export const orders = [
  {
    name: "The Candle Court",
    goal: "Restore the lost library",
    benefit: "+6 knowledge each dawn",
    kind: "H",
  },
  {
    name: "The Iron Choir",
    goal: "Reclaim the bell foundry",
    benefit: "+4 ore each dawn",
    kind: "R",
  },
] as const;
export const season = (w: World) => seasons[w.portents?.index ?? 0];
export function siteBoss(w: World, at: number) {
  const b = w.portents?.boss;
  return b?.at === at ? b.id : undefined;
}
export const hunting = (w: World, q: Challenge) =>
  q.type === "neutral" ? siteBoss(w, q.at) : undefined;
export function accept(
  w: World,
  s: Side,
  order: 0 | 1,
  route: Contract["route"],
) {
  const p = w.sides[s];
  if (p.contract || w.pending || w.winner !== undefined || !orders[order])
    return false;
  p.contract = { order, route, start: p.wins, stage: "pledge" };
  return true;
}
export function readyToClaim(p: Lord) {
  const c = p.contract;
  return (
    c?.stage === "pledge" &&
    (c.route === "arms" ? p.wins - c.start >= 2 : p.wood >= 5 && p.stone >= 5)
  );
}
export function earnMap(w: World, s: Side) {
  const p = w.sides[s],
    c = p.contract;
  if (!c || !readyToClaim(p) || w.pending || w.winner !== undefined)
    return false;
  if (c.route === "aid") {
    p.wood -= 5;
    p.stone -= 5;
  }
  c.stage = "choice";
  return true;
}
export function conclude(w: World, s: Side, reward: "coin" | "alliance") {
  const p = w.sides[s],
    c = p.contract;
  if (!c || c.stage !== "choice" || w.pending || w.winner !== undefined)
    return false;
  const sites = w.map.flatMap((v, i) =>
    v.kind === orders[c.order].kind ? [i] : [],
  );
  const distance = (i: number) =>
    w.grand
      ? Math.abs(w.map[i].x - w.map[home[s]].x) + Math.abs(w.map[i].z - 4)
      : Math.abs((i % 9) - (home[s] % 9)) + Math.abs(Math.floor(i / 9) - 2);
  const target =
    sites
      .sort((a, b) => distance(a) - distance(b))
      .find((i) => !armies(p).some((a) => a.position === i)) ?? sites[0];
  if (target === undefined) return false;
  c.reward = reward;
  c.stage = "map";
  c.target = target;
  if (reward === "coin") p.save.gold += 480;
  if (!p.seen.includes(target)) p.seen.push(target);
  return true;
}
export function envoyDawn(w: World, s: Side) {
  const p = w.sides[s],
    c = p.contract;
  if (c?.reward !== "alliance") return;
  if (c.order === 0) society(w, s).science += 6;
  else p.save.ore = (p.save.ore ?? 0) + 4;
}
export function aiContract(w: World, s: Side) {
  const p = w.sides[s];
  if (!p.contract) accept(w, s, ((w.chapter + 1) % 2) as 0 | 1, "arms");
  if (readyToClaim(p)) earnMap(w, s);
  if (p.contract?.stage === "choice") conclude(w, s, "alliance");
}
export function auguries(
  w: World,
  announce: (t: string) => void,
  random = Math.random,
) {
  const week = Math.ceil(w.day / 7);
  if (week === 1) return;
  if (w.portents?.week !== week) {
    const old = w.portents;
    let index = 1 + Math.floor(random() * (seasons.length - 1));
    if (old?.index === index) index = (index % (seasons.length - 1)) + 1;
    w.portents = { ...old, week, index };
    patronage(w, announce);
    announce("Week " + week + " · " + season(w)[0] + ". " + season(w)[1]);
    if (index === 6)
      for (const s of [0, 1] as const) society(w, s).science += 25;
    if (index === 5)
      for (const s of [0, 1] as const) {
        if (readSociety(w, s).loyalty >= 50) continue;
        const town = w.map.find(
          (v, i) =>
            v.owner === s &&
            v.kind === "V" &&
            !v.fortified &&
            !armies(w.sides[s]).some((a) => a.position === i),
        );
        if (town) {
          town.owner = null;
          w.patrols.push(w.map.indexOf(town));
          announce(town.name + " rebelled against the crown.");
        }
      }
  }
  const e = w.portents;
  const safe = (i: number) =>
    !["C", "F", "D", "T"].includes(w.map[i].kind) &&
    !castleTown(w.chapter, i) &&
    (w.map[i].owner ?? 0) < 2 &&
    !w.map[i].fortified &&
    !w.sides.some((p) => armies(p).some((a) => a.position === i));
  if (!e.boss) {
    if ((e.deadUntil ?? 0) > w.day) return;
    const lairs = w.map.flatMap((v, i) =>
      safe(i) && v.kind === "B" ? [i] : [],
    );
    if (!lairs.length) return;
    e.boss = {
      id: e.index === 4 || week === 2 ? 16 : [65, 66, 67][week % 3],
      at: lairs[(week + w.chapter) % lairs.length],
    };
    announce(names[e.boss.id] + " roams near " + w.map[e.boss.at].name + ".");
  } else if (w.day % 2 === 0 || e.index === 4) {
    const b = e.boss;
    const pool = w.map[b.at].links.filter(safe);
    const nearby = pool.filter((i) => w.map[i].owner !== null);
    const next = nearby.length ? nearby : pool;
    if (next.length) b.at = next[Math.floor(random() * next.length)];
    const site = w.map[b.at];
    if (site.owner !== null && production[site.kind]) {
      const p = w.sides[site.owner];
      const loss = Math.min(75, p.save.gold);
      p.save.gold -= loss;
      site.repairsUntil = w.day + 2;
      if (b.id === 16) site.scorchedOn = w.day;
      announce(
        names[b.id] + " raided " + site.name + " for " + loss + " gold.",
      );
    }
  }
  // Rumours mark the lair. Unexplored roads still need scouting.
  for (const p of w.sides)
    if (!p.seen.includes(e.boss.at)) p.seen.push(e.boss.at);
}
export function seasonOrders(w: World, ally: number, enemy?: number) {
  const result: FieldOrder[] = [];
  for (const friendly of [true, false]) {
    const s = friendly ? ally : enemy;
    const effects: FieldOrder["effects"] = [];
    switch (w.portents?.index) {
      case 1:
        if (s === undefined) effects.push("regen");
        else if (
          (s < 2 ? readSociety(w, s as Side) : w.sides[s].society)?.house ===
          "undead"
        )
          effects.push("might");
        break;
      case 3:
        effects.push("focus", "frail");
        break;
      case 4:
        effects.push("burn");
        break;
      case 7:
        effects.push("slow");
        break;
    }
    if (effects.length)
      result.push({ friendly, effects, turns: 2, label: season(w)[0] });
  }
  return result;
}

export function influence(w: World, i: number, s: Side) {
  const c = w.sides[s].contract;
  return (
    w.map.filter((v) => v.owner === s && v.kind === (i ? "O" : "T")).length +
    (c?.order === i && c.reward === "alliance" ? 2 : 0)
  );
}
// Patronage follows control of the estates. Tribute is paid weekly.
export function patron(w: World, i: number) {
  const a = influence(w, i, 0),
    b = influence(w, i, 1);
  return a === b ? undefined : a > b ? 0 : 1;
}
export function patronage(w: World, announce: (t: string) => void) {
  for (const [i, o] of orders.entries()) {
    const s = patron(w, i);
    if (s === undefined) continue;
    const p = w.sides[s];
    if (i === 0) p.save.shards += 65;
    else p.save.trainingXp = (p.save.trainingXp ?? 0) + 100;
    announce(
      o.name +
        " backed " +
        (s ? "the rival" : "your realm") +
        " with " +
        (i ? "100 training XP." : "65 gems."),
    );
  }
}
