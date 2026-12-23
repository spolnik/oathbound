import { dominionNeed } from "./dominion";
import type { Challenge, World } from "./world";
import type { Side } from "./realms";
import type { FieldOrder } from "../combat";
import { inscribe } from "./treasure";
import { drop, names } from "../game";
import { welcomeRecruit } from "./tavern";

export const ashBrief =
  "Open Dragon bonds to track Sarra and Orruk. Free both to rally the clans, or hunt them and besiege Basalt Citadel.";
export const clans = [
  {
    name: "Ivory Tusk",
    at: 11,
    wood: 8,
    ore: 0,
    story: "Give us wood to rebuild the nursery.",
  },
  {
    name: "Saffron Sail",
    at: 29,
    wood: 0,
    ore: 12,
    story: "We need iron rivets for the ferry.",
  },
  {
    name: "Reed Crown",
    at: 15,
    wood: 6,
    ore: 6,
    story: "Bring timber and iron for the signal tower.",
  },
];
export const belfry = 33;
export const wings = [
  { name: "Sarra", title: "Red drake", route: [11, 3, 5, 15] },
  { name: "Orruk", title: "Black drake", route: [33, 41, 39, 29] },
];
export const muster = 162,
  domination = 84;
type Bond = {
  gift?: string;
  fate?: "Freed" | "Slain";
  lure?: { at: number; until: number };
};
export type Cinder = {
  bonds: [Bond, Bond];
  sworn: number[];
  voices: number;
  crown: number;
  cracks?: [number, number];
  ally?: number;
  rally?: number;
  ending?: "Chorus" | "Ashes";
};
export const startCinder = (): Cinder => ({
  bonds: [{}, {}],
  sworn: [],
  voices: 0,
  crown: 0,
});
export const activeClans = (w: World) =>
  w.cinder!.sworn.filter((i) => w.map[clans[i].at].owner === 0);
export const broken = (w: World) =>
  w.cinder!.bonds.filter((b) => b.fate).length;
export const freed = (w: World) =>
  w.cinder!.bonds.filter((b) => b.fate === "Freed").length;
export function sky(w: World, i: number, day = w.day) {
  const b = w.cinder!.bonds[i],
    route = wings[i].route;
  const stop = (d: number) => route[Math.floor((d - 1) / 5) % 4];
  const lure = b.lure && day < b.lure.until ? b.lure : undefined;
  const until = lure?.until ?? day + 5 - ((day - 1) % 5);
  return { at: lure?.at ?? stop(day), until, next: stop(until), lured: !!lure };
}
// A three-day storm sends the traders to the next safe anchorage.
export function wind(day: number) {
  const index = Math.floor((day - 1) / 3) % 3;
  return { index, shelter: (index + 1) % 3, until: day + 3 - ((day - 1) % 3) };
}
export function diverted(w: World, s: Side, at: number) {
  if (!w.cinder) return false;
  const i = wind(w.day).index;
  return at === clans[i].at && !(s === 0 && activeClans(w).includes(i));
}
export function ashGold(w: World, s: Side) {
  if (!w.cinder) return 0;
  const { index, shelter } = wind(w.day);
  const from = clans[index].at;
  const owns = (i: number) => w.map[i].owner === s;
  // Traders favor the sheltered anchorage. A pledged hall has covered stalls.
  return (
    (owns(clans[shelter].at) ? 45 : 0) -
    (owns(from) && diverted(w, s, from) ? 45 : 0)
  );
}
type HallOwner = World["map"][number]["owner"];
function atDawn(pledges: number, safe: HallOwner) {
  return {
    voices: 1 + pledges + Number(safe === 0),
    crown: 1 + Number(safe === 1),
  };
}
export function gains(w: World, day = w.day) {
  return atDawn(
    activeClans(w).length,
    w.map[clans[wind(day).shelter].at].owner,
  );
}

// Forecast the meters only. A full meter doesn't guarantee a siege.
// The hypothetical hall changes hands before the next dawn.
export function ashForecast(w: World, secure?: number) {
  const c = w.cinder!;
  const owners = clans.map((h, i) => (i === secure ? 0 : w.map[h.at].owner));
  const pledged = owners.filter(
    (owner, i) => owner === 0 && (i === secure || c.sworn.includes(i)),
  ).length;
  let voices = c.voices,
    crown = c.crown;
  let voicesDay = w.day,
    crownDay = w.day;
  for (let day = w.day + 1; voices < muster || crown < domination; day++) {
    const gain = atDawn(pledged, owners[wind(day).shelter]);
    if (voices < muster) {
      voices += gain.voices;
      voicesDay = day;
    }
    if (crown < domination) {
      crown += gain.crown;
      crownDay = day;
    }
  }
  return { voicesDay, crownDay };
}
function log(w: World, t: string) {
  w.log.unshift("Day " + w.day + " · " + t);
  w.log.length = Math.min(60, w.log.length);
}
const idle = (w: World) =>
  !!w.cinder && !w.pending && !w.depths?.party && w.winner === undefined;
export function swear(w: World, i: number) {
  const c = w.cinder,
    p = w.sides[0],
    h = clans[i];
  if (
    !idle(w) ||
    !c ||
    !h ||
    c.sworn.includes(i) ||
    w.map[h.at].owner !== 0 ||
    p.wood < h.wood ||
    (p.save.ore ?? 0) < h.ore
  )
    return false;
  p.wood -= h.wood;
  p.save.ore = (p.save.ore ?? 0) - h.ore;
  c.sworn.push(i);
  log(
    w,
    h.name + " joined your chorus. While held, its market resists ash storms.",
  );
  return true;
}
export function lure(w: World, i: number, j: number) {
  const b = w.cinder?.bonds[i],
    p = w.sides[0];
  if (
    !idle(w) ||
    !b ||
    b.fate ||
    b.lure ||
    !activeClans(w).includes(j) ||
    p.wood < 6
  )
    return false;
  const at = clans[j].at;
  if (
    w.cinder!.bonds.some(
      (v, n) => n !== i && !v.fate && sky(w, n).lured && sky(w, n).at === at,
    )
  )
    return false;
  p.wood -= 6;
  b.lure = { at, until: w.day + 4 };
  log(
    w,
    clans[j].name +
      " lit a pitch fire. " +
      wings[i].name +
      " stays at " +
      w.map[at].name +
      " until day " +
      b.lure.until +
      ".",
  );
  return true;
}
export function releaseNeed(w: World, i: number) {
  if (w.sides[0].position !== sky(w, i).at) return "Bring your company here";
  if (activeClans(w).length < 2) return "Hold two sworn halls";
  const need = broken(w) ? 84 : 40;
  if (w.cinder!.voices < need) return "Gather " + need + " voices";
}
function gift(w: World, i: number, peace: boolean) {
  const item = drop(14, true);
  inscribe(
    item,
    peace ? "H" : "D",
    wings[i].name + (peace ? " · Gift of the free" : " · Trophy of the hunt"),
    true,
  );
  w.sides[0].save.gear.unshift(item);
  w.cinder!.bonds[i].gift = item.id;
  return item.id;
}
export function free(w: World, i: number) {
  const b = w.cinder?.bonds[i];
  if (!idle(w) || !b || b.fate || releaseNeed(w, i)) return false;
  b.fate = "Freed";
  delete b.lure;
  gift(w, i, true);
  log(
    w,
    wings[i].name + " tore the iron collar away. The children began to stir.",
  );
  return true;
}
export const huntLevel = (w: World, i: number) =>
  12 + i * 3 + (w.veteran ? 3 : 0);
export function hunt(w: World, i: number) {
  const b = w.cinder?.bonds[i],
    at = w.sides[0].position;
  if (!idle(w) || !b || b.fate || at !== sky(w, i).at) return false;
  w.pending = { type: "neutral", attacker: 0, at, drake: i };
  return true;
}
export function slay(w: World, i: number) {
  const c = w.cinder!,
    b = c.bonds[i];
  b.fate = "Slain";
  delete b.lure;
  c.voices = Math.min(muster, c.voices + 16);
  log(w, wings[i].name + " fell. The clans took courage · +16 voices.");
  return gift(w, i, false);
}
export const ashAccess = (w: World, s: Side) =>
  !w.cinder ||
  (s === 0
    ? broken(w) === 2 && w.cinder.voices >= muster
    : w.cinder.crown >= domination);
export function rallyNeed(w: World) {
  const c = w.cinder!;
  if (c.bonds.some((b) => b.fate === "Slain"))
    return "A drake has fallen. Take Basalt Citadel.";
  if (freed(w) < 2) return "Free both drakes";
  if (c.sworn.length < 3) return "Swear all three clans";
  if (activeClans(w).length < 2) return "Hold two sworn halls";
  if (c.voices < muster) return "Gather " + muster + " voices";
  if (w.map[belfry].owner !== 0) return "Hold the Bell House";
  return dominionNeed(w);
}
export function rally(w: World) {
  if (!idle(w) || w.cinder!.rally || rallyNeed(w)) return false;
  w.cinder!.rally = w.day + 3;
  log(
    w,
    "The children sing. Hold the Bell House and two sworn halls for three dawns.",
  );
  return true;
}
export function cinderDawn(w: World) {
  const c = w.cinder;
  if (!c || w.winner !== undefined) return;
  const reports: string[] = [];
  const { voices, crown } = gains(w);
  c.voices = Math.min(muster, c.voices + voices);
  c.crown = Math.min(domination, c.crown + crown);
  for (const [i, b] of c.bonds.entries()) {
    if (b.fate) continue;
    const before = sky(w, i, w.day - 1).at;
    if (b.lure && w.day >= b.lure.until) delete b.lure;
    const at = sky(w, i).at;
    if (before !== at) reports.push(wings[i].name + " → " + w.map[at].name);
  }
  if (w.day % 3 === 1)
    reports.push("Trade → " + clans[wind(w.day).shelter].name);
  if (c.rally) {
    if (rallyNeed(w)) {
      delete c.rally;
      reports.push(
        "The singers scattered. Retake the halls to call them back.",
      );
    } else if (w.day >= c.rally) {
      w.winner = 0;
      c.ending = "Chorus";
      delete c.rally;
      reports.push("The bells rang. The last sleeper woke.");
    }
  }
  if (reports.length) {
    const t = reports.join(" · ");
    log(w, t);
    return t;
  }
}
export function ashOffers(w: World) {
  if (
    !idle(w) ||
    w.cinder!.ally !== undefined ||
    (!broken(w) && activeClans(w).length < 2)
  )
    return [];
  const list = [47, 48].filter((id) => !w.sides[0].save.roster.includes(id));
  return list.length ? list : [-1];
}
export function acceptClan(w: World, id: number) {
  if (!ashOffers(w).includes(id)) return false;
  const p = w.sides[0];
  w.cinder!.ally = id;
  if (id < 0) p.save.trainingXp = (p.save.trainingXp ?? 0) + 800;
  else {
    const before = [...p.save.roster];
    p.save.roster.push(id);
    welcomeRecruit(p, before, w, "cinder");
  }
  log(
    w,
    id < 0
      ? "Clan training · 800 XP"
      : names[id] + " took the oath at Emberfen.",
  );
  return true;
}
export function ashPriority(w: World, at: number) {
  const c = w.cinder;
  if (!c || w.map[at]?.owner === 1) return 0;
  if (at === belfry) return c.rally ? 200 : broken(w) ? 39 : 7;
  const i = clans.findIndex((h) => h.at === at);
  if (i < 0) return 0;
  return c.rally
    ? 130
    : c.sworn.includes(i)
      ? 35
      : wind(w.day).shelter === i
        ? 29
        : 9;
}
export function ashGoal(w: World, id: number) {
  const c = w.cinder;
  if (!c) return false;
  return (
    c.bonds.some((b, i) => !b.fate && sky(w, i).at === id) ||
    clans.some(
      (h, i) => h.at === id && (!c.sworn.includes(i) || w.map[id].owner !== 0),
    ) ||
    (id === belfry && freed(w) === 2 && w.map[id].owner !== 0)
  );
}
export function ashOrders(w: World, q: Challenge, ally: Side): FieldOrder[] {
  const c = w.cinder,
    orders: FieldOrder[] = [];
  if (!c || q.underground !== undefined || q.replay) return orders;
  if (q.drake !== undefined) {
    if (sky(w, q.drake).lured)
      orders.push({
        friendly: true,
        label: "Pitch smoke",
        effects: ["guard", "regen"],
        turns: 2,
      });
  } else if (q.type === "field") {
    if (c.bonds.some((b, i) => !b.fate && sky(w, i).at === q.at))
      orders.push({
        friendly: ally === 1,
        label: "Crown fire",
        effects: ["might", "haste"],
        turns: 2,
      });
  } else if (q.type === "gate" || q.type === "last") {
    if (freed(w))
      orders.push({
        friendly: ally === 0,
        label: "Free wings",
        effects: freed(w) === 2 ? ["regen", "guard"] : ["regen"],
        turns: 2,
      });
    if (broken(w) > freed(w))
      orders.push({
        friendly: ally === 0,
        label: "Drake teeth",
        effects:
          freed(w) === 0 && broken(w) === 2 ? ["might", "haste"] : ["might"],
        turns: 2,
      });
  }
  return orders;
}
export function validCinder(w: World) {
  const c = w.cinder,
    q = w.pending;
  if (
    !c ||
    w.chapter !== 5 ||
    !w.grand ||
    !Array.isArray(c.bonds) ||
    c.bonds.length !== 2 ||
    !Array.isArray(c.sworn) ||
    c.sworn.some((i) => !Number.isInteger(i) || !clans[i]) ||
    new Set(c.sworn).size !== c.sworn.length
  )
    return false;
  const count = (n: number, max: number) =>
    Number.isInteger(n) && n >= 0 && n <= max;
  if (
    c.cracks !== undefined &&
    (!Array.isArray(c.cracks) ||
      c.cracks.length !== 2 ||
      !c.cracks.every((n) => count(n, 3)))
  )
    return false;
  if (
    !count(c.voices, muster) ||
    !count(c.crown, domination) ||
    (c.ally !== undefined && ![-1, 47, 48].includes(c.ally))
  )
    return false;
  for (const b of c.bonds) {
    if (
      !b ||
      typeof b !== "object" ||
      Array.isArray(b) ||
      (b.fate !== undefined && !["Slain", "Freed"].includes(b.fate))
    )
      return false;
    if (b.gift !== undefined && (!b.fate || typeof b.gift !== "string"))
      return false;
    if (
      b.lure !== undefined &&
      (!b.lure ||
        b.fate ||
        !c.sworn.some((i) => clans[i].at === b.lure!.at) ||
        !Number.isInteger(b.lure.until) ||
        b.lure.until <= w.day ||
        b.lure.until > w.day + 4)
    )
      return false;
  }
  if (
    c.rally !== undefined &&
    (!Number.isInteger(c.rally) ||
      c.rally <= w.day ||
      c.rally > w.day + 3 ||
      freed(w) !== 2)
  )
    return false;
  if (
    c.ending !== undefined &&
    (!["Chorus", "Ashes"].includes(c.ending) ||
      w.winner !== 0 ||
      (c.ending === "Chorus" && freed(w) !== 2))
  )
    return false;
  return (
    q?.drake === undefined ||
    (count(q.drake, 1) &&
      !c.bonds[q.drake].fate &&
      q.at === sky(w, q.drake).at &&
      q.at === w.sides[0].position &&
      q.type === "neutral" &&
      q.attacker === 0 &&
      !q.replay &&
      !q.bell &&
      q.underground === undefined)
  );
}
