import { rollEquipment, rarity, sets, slots } from "../game";
import { effects } from "../status";
import { inscriptions } from "./treasure";
import { held } from "./valleys";
import { production } from "./realms";
import type { World, Challenge } from "./world";

import {
  letters,
  type Letter,
  type Route,
  type Grant,
  type Battle,
} from "./letterStories";
export { letters, type Letter } from "./letterStories";
export type RoadLetter = {
  taken: number;
  delivered?: number;
  choice?: 0 | 1;
  item?: string;
  intercepted?: boolean;
  used?: number;
  receipt?: string;
  sequence?: number;
  memory?: string;
};
export type Postbag = Partial<Record<string, RoadLetter>>;
const supported = (w: World) => !!w.road && w.chapter === 0 && w.grand;
export function knownLetters(w: World) {
  if (!supported(w)) return [];
  const p = w.sides[0];
  return letters.filter(
    (e) =>
      w.letters?.[e.id] || p.seen.includes(e.from) || w.map[e.from].owner === 0,
  );
}
export function addresses(w: World, e: Letter) {
  const a = w.letters?.[e.id];
  if (!a) return [e.from];
  return a.choice === undefined ? e.paths.map((r) => r.at) : [];
}
const deliverable = (w: World, at: number) =>
  w.sides[0].position === at && held(w.map[at], w.day);
export function obstruction(w: World, e: Letter, path?: Route) {
  if (!supported(w) || w.winner !== undefined || w.pending || w.depths?.party)
    return "Orders unavailable";
  const a = w.letters?.[e.id];
  if (a?.choice !== undefined || !!a !== !!path) return "Letter unavailable";
  const at = path?.at ?? e.from;
  if (!deliverable(w, at))
    return "Bring a company to " + w.map[at].name + " and secure it";
  if (path?.needs === "fort" && !w.map[at].fortified)
    return "Fortify this holding in Field orders";
  if (path?.needs === "pledge" && w.road?.charters?.[1]?.at === at)
    return "This town refuses your pledge. Choose the other delivery.";
  if (path?.needs === "pledge" && !w.road?.pledges[0].includes(at))
    return "Win this seat’s pledge in the War council";
}
export function readyLetter(w: World) {
  return (
    !!w.letters &&
    knownLetters(w).some((e) => {
      const a = w.letters?.[e.id];
      return (
        a &&
        a.choice === undefined &&
        e.paths.some((r) => !obstruction(w, e, r))
      );
    })
  );
}
function record(w: World, text: string) {
  w.log.unshift("Day " + w.day + " · " + text);
  if (w.log.length > 60) w.log.length = 60;
}
export function royalPost(w: World) {
  const road = w.road;
  if (
    !road ||
    !supported(w) ||
    w.winner !== undefined ||
    w.pending ||
    w.depths?.party
  )
    return;
  const source =
    road.pledges[0].find(
      (id) =>
        road.seats.includes(id) && w.map[id].x > 8 && w.map[id].owner === 0,
    ) ?? road.supply[1].find((id) => w.map[id].owner === 0);
  if (source === undefined) return;
  const available = letters.filter(
    (e) => ["hart", "pie", "range"].includes(e.id) && !w.letters?.[e.id],
  );
  if (!available.length) return;
  const first = w.day - ((w.day - 1) % 7);
  const used = Object.values(w.letters ?? {}).some(
    (a) => a?.intercepted && a.taken >= first,
  );
  return { source, available, next: used ? first + 7 : undefined };
}
export function interceptLetter(w: World, id: string) {
  const post = royalPost(w),
    e = post?.available.find((e) => e.id === id);
  if (!post || post.next || !e) return false;
  return receive(w, e, true);
}
export function takeLetter(w: World, id: string) {
  const e = knownLetters(w).find((e) => e.id === id);
  if (!e || obstruction(w, e)) return false;
  return receive(w, e, false);
}
function receive(w: World, e: Letter, intercepted: boolean) {
  (w.letters ??= {})[e.id] = {
    taken: w.day,
    ...(intercepted ? { intercepted: true } : {}),
  };
  const p = w.sides[0];
  const [a, b] = e.paths.map((r) => r.at);
  for (const at of [a, b]) if (!p.seen.includes(at)) p.seen.push(at);
  record(
    w,
    (intercepted ? "Intercepted · " : "") +
      e.title +
      " · Deliver to " +
      w.map[a].name +
      " or " +
      w.map[b].name +
      ".",
  );
  return true;
}
export const battleNames: Record<Battle, string> = {
  field: "field battles",
  gate: "gate assaults",
  last: "last stands",
  dungeon: "dungeon battles",
  lair: "dragon battles",
};
export function grantText(g: Grant) {
  switch (g.kind) {
    case "stores":
      return Object.entries(g.goods)
        .map(([k, n]) => "+" + n + " " + k)
        .join(" · ");
    case "fort":
      return "Fortify this mine for free, or gain 180 gold if fortified";
    case "gear":
      return (
        rarity[3] +
        " " +
        sets[g.set] +
        " " +
        slots[g.slot] +
        " · " +
        g.tier +
        "★ · " +
        inscriptions[g.glyph][0]
      );
    case "orders":
      return (
        g.buffs.map((k) => effects[k][0]).join(" + ") +
        " for 2 turns · " +
        g.charges +
        " " +
        battleNames[g.battle]
      );
  }
}
// People who were helped (or crossed) in the opening surface again across
// the river. Resolve the same offer the player can inspect before riding.
export function memory(
  w: World,
  e: Letter,
  i: 0 | 1,
): { line: string; gold?: number; gems?: number; ore?: number } | undefined {
  const o = w.opening;
  if (e.id === "stag" && i === 1 && w.hall?.freed)
    return {
      line: "The captives you freed have kept the prison register. They recognise three of the names.",
      gems: 35,
    };
  if (e.id === "fiddle" && i === 0 && o?.purse === "delivered")
    return {
      line: "The ferrymen remember their wages. They have paid for the first performance.",
      gold: 190,
    };
  if (e.id === "steeple" && i === 1 && o?.millChoice === "ferry")
    return {
      line: "The ferry you repaired can tow the entire street in one trip. Roe sends you the tow money.",
      gold: 250,
    };
  if (e.id === "tempest" && i === 1 && o?.millChoice === "lumber")
    return {
      line: "The iron fittings from the old landing are still in your stores. Ash can salvage them.",
      ore: 9,
    };
  if (e.id === "masks" && i === 0 && o?.shadow && w.hall?.freed)
    return {
      line: "A prisoner rescued on Rowan’s trail knows the informers by voice. She points out their treasurer.",
      gold: 210,
    };
  if (e.id === "pie" && i === 0 && w.hall?.freed)
    return {
      line: "Two former captives from the Vale have volunteered to wait at the kitchen door.",
      gems: 80,
    };
  if (e.id === "range" && i === 1 && o?.purse === "seized")
    return {
      line: "The broken payroll seal proves the crown lost the wages. The pay clerk unlocks the arrears chest.",
      gold: 340,
    };
  if (e.id === "loaf" && i === 0 && o?.purse === "delivered")
    return {
      line: "The ferrymen you paid bring flour through the siege lines. Els sends her savings.",
      gems: 110,
    };
}
export function memoryReward(m: NonNullable<ReturnType<typeof memory>>) {
  return m.gold
    ? "+" + m.gold + " gold"
    : m.ore
      ? "+" + m.ore + " ore"
      : "+" + m.gems + " gems";
}
export function deliverLetter(w: World, id: string, choice: 0 | 1) {
  const e = letters.find((e) => e.id === id),
    a = w.letters?.[id],
    r = e?.paths[choice];
  if (!e || !a || !r || obstruction(w, e, r)) return false;
  const g = r.reward,
    p = w.sides[0],
    s = p.save;
  let receipt = grantText(g);
  if (g.kind === "stores") {
    const bag = g.goods;
    p.wood += bag.wood ?? 0;
    p.stone += bag.stone ?? 0;
    s.gold += bag.gold ?? 0;
    s.shards += bag.gems ?? 0;
    s.ore = (s.ore ?? 0) + (bag.ore ?? 0);
    s.trainingXp = (s.trainingXp ?? 0) + (bag["training XP"] ?? 0);
  } else if (g.kind === "gear") {
    const item = rollEquipment(g.slot, g.set, g.tier, 3);
    item.inscription = {
      key: g.glyph,
      value: inscriptions[g.glyph][2],
      source: e.title,
    };
    a.item = item.id;
    s.gear.unshift(item);
  } else if (g.kind === "fort") {
    const v = w.map[r.at];
    if (!production[v.kind] || v.owner !== 0) return false;
    if (v.fortified) {
      s.gold += 180;
      receipt = "+180 gold";
    } else {
      v.fortified = true;
      receipt = v.name + " fortified";
    }
  }
  const past = memory(w, e, choice);
  if (past) {
    s.gold += past.gold ?? 0;
    s.shards += past.gems ?? 0;
    if (past.ore) s.ore = (s.ore ?? 0) + past.ore;
    a.memory = past.line + " · " + memoryReward(past);
  }
  a.sequence = Object.values(w.letters!).filter(
    (a) => a?.choice !== undefined,
  ).length;
  a.choice = choice;
  a.receipt = receipt;
  a.delivered = w.day;
  record(
    w,
    e.title +
      " · " +
      r.action +
      " · " +
      receipt +
      (past ? " · " + memoryReward(past) : ""),
  );
  return true;
}

// The same lookup drives previews and settlement. Only a settled encounter
// consumes a charge, even if the player reopens a pending battle after a reload.
export function battleFavour(w: World, q: Challenge) {
  if (!w.letters || !supported(w) || q.replay || q.underground !== undefined)
    return;
  const kind =
    q.type === "field"
      ? "field"
      : q.attacker !== 0
        ? undefined
        : q.type === "gate" || q.type === "last"
          ? q.type
          : q.type !== "neutral"
            ? undefined
            : w.map[q.at]?.kind === "D"
              ? "lair"
              : w.map[q.at]?.kind === "F"
                ? "dungeon"
                : undefined;
  if (!kind) return;
  const orders = letters.flatMap((e) => {
    const a = w.letters?.[e.id];
    if (a?.choice === undefined || a.delivered === undefined) return [];
    const g = e.paths[a.choice].reward;
    if (g.kind !== "orders" || g.battle !== kind || (a.used ?? 0) >= g.charges)
      return [];
    return [{ a, g, e, day: a.delivered }];
  });
  return orders.sort(
    (a, b) => a.day - b.day || (a.a.sequence ?? 0) - (b.a.sequence ?? 0),
  )[0];
}
export function spendFavour(w: World, q: Challenge) {
  const bonus = battleFavour(w, q);
  if (!bonus) return;
  const { a, g, e } = bonus;
  a.used = (a.used ?? 0) + 1;
  record(
    w,
    e.title +
      " · " +
      (g.charges - a.used) +
      " of " +
      g.charges +
      " favours left.",
  );
}
