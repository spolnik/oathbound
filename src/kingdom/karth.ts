import type { World, Challenge } from "./world";
import type { Place, Side } from "./realms";
import type { FieldOrder } from "../combat";
import { home } from "./realms";
import { welcomeRecruit } from "./tavern";
import { names } from "../game";

export const junctions = [2, 9, 16];
export const halls = [3, 10, 17];
export const liftNodes = [0, 7, 14, 6, 13, 20];
export const foundry = 12;
export const forges = [4, 11, 18];
export const quota = { chains: 190, bronze: 192, royal: 92 };
export type Project = "chains" | "bronze";
export const lines = ["North", "Crown", "South"];
export const unions = ["Miners", "Engineers", "Smelters"];
export type Train = { line: number; troops: boolean; node: number };
export type Karth = {
  lifts: number[];
  traffic: Train[];
  braced: number[];
  lost: number[];
  intercepted: number;
  delivered: number;
  chains: number;
  bronze: number;
  priority: Project;
  reservesUntil?: number;
  strike?: number;
  cannon?: boolean;
  ending?: "Strike" | "Breach";
  champion?: number;
  cracks?: [number, number];
};

// The six shafts anchor the same rail map to different ore fields in each seed.
export function shafts(map: Place[]) {
  const mines = map.flatMap((v, i) => (v.kind === "O" ? [i] : []));
  function take(x: number, z: number) {
    const cost = (i: number) =>
      Math.abs(map[i].x - x) +
      Math.abs(map[i].z - z) +
      (map[i].x > 7 !== x > 7 ? 50 : 0);
    mines.sort((a, b) => cost(a) - cost(b) || a - b);
    return mines.shift()!;
  }
  return [
    take(2, 1),
    home[0],
    take(2, 7),
    take(12, 1),
    take(12, 4),
    take(12, 7),
  ];
}
export function createKarth(map: Place[]): Karth {
  return {
    lifts: shafts(map),
    traffic: [{ line: 0, node: 1, troops: false }],
    braced: [],
    lost: [],
    intercepted: 0,
    delivered: 0,
    chains: 0,
    bronze: 0,
    priority: "chains",
  };
}
export function stations(k: Karth, map: Place[]) {
  const list = Array.from({ length: 21 }, (_, id) => {
    const x = id % 7,
      y = Math.floor(id / 7),
      surface = k.lifts[liftNodes.indexOf(id)];
    const title = [
      "",
      "Ore chute",
      "Switch",
      unions[y] + "’ hall",
      "Forge",
      "Vault",
      "",
    ][x];
    const name =
      surface !== undefined
        ? map[surface].name
        : id === foundry
          ? "Siege foundry"
          : x === 3
            ? title
            : lines[y] + " " + title.toLowerCase();
    const kind =
      surface !== undefined
        ? "exit"
        : x === 1
          ? "ore"
          : x === 5 && id !== foundry
            ? "treasury"
            : "guard";
    return {
      id,
      surface,
      name,
      kind,
      x: 8 + x * 14,
      y: [21, 48, 75][y] + [0, -4, 2, -2, 3, -2, 0][x],
      links: [] as number[],
    };
  });
  const join = (a: number, b: number) => {
    list[a].links.push(b);
    list[b].links.push(a);
  };
  for (const v of list) {
    if (v.id % 7 !== 6) join(v.id, v.id + 1);
    if (v.id < 14 && [0, 2, 4, 6].includes(v.id % 7)) join(v.id, v.id + 7);
  }
  return list;
}
export function validKarth(w: World) {
  const k = w.karth;
  if (
    !k ||
    w.chapter !== 4 ||
    !w.grand ||
    !Array.isArray(k.lifts) ||
    k.lifts.length !== 6
  )
    return false;
  const layout = shafts(w.map);
  const valid = (n: number) => Number.isInteger(n) && n >= 0 && n < 21;
  const d = w.depths;
  if (d && !Array.isArray(d.cleared)) return false;
  const indices = (ids: number[]) =>
    Array.isArray(ids) && ids.every(valid) && new Set(ids).size === ids.length;
  const date = (n: number) =>
    Number.isSafeInteger(n) && n > 0 && n <= w.day + 5;
  return (
    k.lifts.every((id, i) => Number.isInteger(id) && id === layout[i]) &&
    (k.cracks === undefined ||
      (Array.isArray(k.cracks) &&
        k.cracks.length === 2 &&
        k.cracks.every((n) => Number.isSafeInteger(n) && n >= 0 && n <= 3))) &&
    (k.priority === "chains" || k.priority === "bronze") &&
    [k.chains, k.bronze].every(
      (v, i) =>
        Number.isSafeInteger(v) &&
        v >= 0 &&
        v <= (i === 0 ? quota.chains : quota.bronze),
    ) &&
    indices(k.lost) &&
    indices(k.braced) &&
    k.lost.every((id) => junctions.includes(id) && d?.cleared.includes(id)) &&
    k.braced.every((id) => junctions.includes(id) && held(w, id)) &&
    Array.isArray(k.traffic) &&
    k.traffic.length <= 3 &&
    k.traffic.every(
      (t) =>
        t &&
        valid(t.node) &&
        t.line === Math.floor(t.node / 7) &&
        typeof t.troops === "boolean" &&
        (t.troops ? t.node % 7 > 0 : t.node % 7 > 0 && t.node % 7 < 6),
    ) &&
    [k.intercepted, k.delivered].every(
      (v) => Number.isSafeInteger(v) && v >= 0 && v <= w.day,
    ) &&
    (k.strike === undefined || date(k.strike)) &&
    (k.reservesUntil === undefined || date(k.reservesUntil)) &&
    (k.cannon === undefined || (k.cannon === true && held(w, foundry))) &&
    (k.champion === undefined || [36, 37, -1].includes(k.champion)) &&
    (k.ending === undefined ||
      (w.winner === 0 && ["Strike", "Breach"].includes(k.ending))) &&
    (d === undefined ||
      (!!d &&
        indices(d.cleared) &&
        indices(d.seen) &&
        (!d.party ||
          (valid(d.party.node) &&
            d.cleared.includes(d.party.node) &&
            k.lifts.includes(d.party.entry) &&
            d.party.entry === w.sides[0].position &&
            d.party.id === (w.sides[0].command ?? 0))))) &&
    (w.pending?.underground === undefined ||
      (!!d?.party &&
        valid(w.pending.underground) &&
        stations(k, w.map)[d.party.node].links.includes(w.pending.underground)))
  );
}
export function held(w: World, id: number) {
  return !!w.depths?.cleared.includes(id) && !w.karth?.lost.includes(id);
}
export function railGuard(w: World, id: number) {
  const lane = Math.floor(id / 7);
  if (id === foundry) return [54, 52, 53, 35];
  if (halls.includes(id))
    return [
      [52, 29, 30, 31],
      [33, 52, 32, 53],
      [54, 31, 34, 32],
    ][lane];
  return w.karth?.lost.includes(id)
    ? [52, 54, 30, 32]
    : [
        [29, 31, 52, 30],
        [30, 52, 29, 34],
        [34, 29, 31, 32],
      ][lane];
}
export function railLevel(w: World, id: number) {
  return (
    (id === foundry ? 16 : id % 7 === 4 ? 13 : id % 7 === 3 ? 10 : 6) +
    (w.veteran ? 3 : 0)
  );
}
export const railCost = (w: World, id: number) => (held(w, id) ? 15 : 40);
export const secured = (w: World) =>
  junctions.filter((id) => held(w, id)).length;
export const eastLift = (w: World) =>
  w.karth?.lifts.slice(3).some((at) => w.map[at].owner === 0);
export const barracks = (w: World) => (w.karth?.reservesUntil ?? 0) > w.day;
export function unionNeeds(w: World) {
  const p = w.sides[0],
    k = w.karth!;
  return [
    p.seals.length >= 3 ? undefined : "Claim mines · " + p.seals.length + "/3",
    k.intercepted >= 3
      ? undefined
      : "Divert ore carts · " + k.intercepted + "/3",
    eastLift(w) ? undefined : "Hold an eastern lift",
  ];
}
export function unionsReady(w: World) {
  const needs = unionNeeds(w);
  return halls.filter((h, i) => held(w, h) && !needs[i]).length;
}
export function output(w: World, goal: Project) {
  return (goal === "chains" ? halls : forges).filter((id) => held(w, id))
    .length;
}
export function progress(w: World, goal: Project) {
  // Each unique surface mine includes three finished parts. Re-taking a mine cannot duplicate them.
  return Math.min(quota[goal], w.karth![goal] + 3 * w.sides[0].seals.length);
}
export function royalForge(w: World) {
  return Math.min(quota.royal, w.day - 1 + 3 * w.karth!.delivered);
}
export function divert(w: World, goal: Project) {
  if (
    !idle(w) ||
    (goal !== "chains" && goal !== "bronze") ||
    progress(w, goal) === quota[goal]
  )
    return false;
  w.karth!.priority = goal;
  return true;
}
export function strikeNeed(w: World) {
  if (unionsReady(w) < 3) return "Guilds ready · " + unionsReady(w) + "/3";
  if (secured(w) < 2) return "Hold two switches";
  if (progress(w, "chains") < quota.chains) return "Break the remaining chains";
}
export const canSiege = (w: World, s: Side) =>
  !w.karth || (s === 0 ? !!w.karth.cannon : royalForge(w) >= quota.royal);
const idle = (w: World) => !!w.karth && !w.pending && w.winner === undefined;
function note(w: World, text: string) {
  w.log.unshift("Day " + w.day + " · " + text);
  w.log.length = Math.min(60, w.log.length);
}
export function strike(w: World) {
  if (!idle(w) || w.karth!.strike || strikeNeed(w)) return false;
  w.karth!.strike = w.day + 3;
  note(
    w,
    "The guilds laid down their tools. Guard the switches and an eastern lift until day " +
      w.karth!.strike +
      ".",
  );
  return true;
}
export function castCannon(w: World) {
  const k = w.karth,
    s = w.sides[0].save;
  if (
    !idle(w) ||
    !k ||
    k.cannon ||
    !held(w, foundry) ||
    progress(w, "bronze") < quota.bronze ||
    (s.ore ?? 0) < 30
  )
    return false;
  s.ore! -= 30;
  k.cannon = true;
  note(
    w,
    "The First Smith cast a siege cannon. Your engine deals 90 extra damage at Durgrim’s Keep.",
  );
  return true;
}
export function brace(w: World, id: number) {
  const s = w.sides[0].save,
    k = w.karth;
  if (
    !idle(w) ||
    !k ||
    !junctions.includes(id) ||
    !held(w, id) ||
    k.braced.includes(id) ||
    (s.ore ?? 0) < 6
  )
    return false;
  s.ore! -= 6;
  k.braced.push(id);
  note(
    w,
    lines[junctions.indexOf(id)] + " switch will repel one royal guard train.",
  );
  return true;
}
export function guildOffers(w: World) {
  if (
    !idle(w) ||
    w.karth!.champion !== undefined ||
    halls.filter((id) => held(w, id)).length < 2
  )
    return [];
  const available = [36, 37].filter(
    (id) => !w.sides[0].save.roster.includes(id),
  );
  return available.length ? available : [-1];
}
export function enlistSmith(w: World, id: number) {
  if (!guildOffers(w).includes(id)) return false;
  const p = w.sides[0],
    s = p.save;
  w.karth!.champion = id;
  if (id === -1) s.trainingXp = (s.trainingXp ?? 0) + 800;
  else {
    const before = [...s.roster];
    s.roster.push(id);
    welcomeRecruit(p, before);
  }
  note(
    w,
    id === -1
      ? "The guilds granted 800 training XP."
      : names[id] + " took up arms for Copperhall.",
  );
  return true;
}
// Permanent damage belongs to the fortress, independent of which company defends it.
export const siegeHealth = (w: World, defender: Side) =>
  100 - (w.cinder ? 25 : 15) * ((w.karth ?? w.cinder)?.cracks?.[defender] ?? 0);
export function crackKeep(w: World, defender: Side) {
  const siege = w.karth ?? w.cinder;
  if (!siege) return;
  const counts = (siege.cracks ??= [0, 0]);
  if (counts[defender] >= 3) return;
  counts[defender]++;
  note(
    w,
    w.map[home[defender]].name +
      " cracked under bombardment. Its defenders start the next siege at " +
      siegeHealth(w, defender) +
      "% HP.",
  );
}
export function railOrders(w: World, q: Challenge, ally: Side): FieldOrder[] {
  if (
    !w.karth ||
    q.replay ||
    !(q.type === "field" || q.type === "gate" || q.type === "last")
  )
    return [];
  const orders: FieldOrder[] = [];
  if (barracks(w))
    orders.push({
      friendly: ally === 1,
      label: "Royal guards",
      effects: ["guard"],
      turns: 2,
    });
  if (q.type !== "field") {
    // The cannon sends shrapnel through the breach, covering the next wave.
    // Once each side has its siege engine ready, the field battle decides the war.
    const crew =
      q.attacker === 0 ? output(w, "bronze") : 3 - output(w, "bronze");
    orders.push({
      friendly: ally === q.attacker,
      label: q.attacker ? "Royal bombards" : "Guild cannon",
      effects:
        crew === 3
          ? ["might", "haste", "crit"]
          : crew >= 2
            ? ["might", "haste"]
            : ["might"],
      turns: 2,
    });
  }
  return orders;
}
export function orePriority(w: World, at: number) {
  if (
    !w.karth ||
    w.map[at]?.owner !== 0 ||
    !w.karth.lifts.slice(3).includes(at)
  )
    return 0;
  return w.karth.strike ? 150 : 28;
}
export function railDawn(w: World) {
  const k = w.karth;
  if (!k || w.winner !== undefined) return;
  const player = w.sides[0].save,
    rival = w.sides[1].save;
  const before = k.intercepted;
  const reports: string[] = [];
  // Trains advance exactly one station. Taking a switch after a cart passed is too late.
  k.traffic = k.traffic.filter((t) => {
    t.node += t.troops ? -1 : 1;
    const lane = lines[t.line],
      switchId = junctions[t.line];
    if (t.node === switchId && held(w, switchId)) {
      if (!t.troops) {
        reports.push(lane + " cart diverted · +8 ore");
        k.intercepted++;
        player.ore = (player.ore ?? 0) + 8;
        note(w, lane + " switch diverted Durgrim’s ore cart. +8 ore.");
        return false;
      }
      if (k.braced.includes(switchId)) {
        reports.push(lane + " barricade stopped the guards");
        k.braced = k.braced.filter((id) => id !== switchId);
        note(w, lane + " barricade stopped the royal guard train.");
        return false;
      }
      k.lost.push(switchId);
      reports.push(lane + " switch lost to Durgrim");
      note(
        w,
        "Royal guards seized the " +
          lane.toLowerCase() +
          " switch. Reclaim it underground.",
      );
      return false;
    }
    if (!t.troops && t.node % 7 === 6) {
      if (w.map[k.lifts[3 + t.line]].owner === 0) {
        reports.push(lane + " cart diverted · +8 ore");
        k.intercepted++;
        player.ore = (player.ore ?? 0) + 8;
        note(w, lane + " lift impounded a royal cart. +8 ore.");
      } else {
        reports.push(lane + " cart delivered · +3 royal siege");
        k.delivered++;
        rival.ore = (rival.ore ?? 0) + 8;
        note(
          w,
          "Durgrim received ore from the " +
            lane.toLowerCase() +
            " line. +8 ore.",
        );
      }
      return false;
    }
    if (t.troops && t.node % 7 === 0) {
      reports.push(lane + " guards reached the surface");
      k.reservesUntil = w.day + 4;
      note(
        w,
        "Royal guards reached the surface. Durgrim has Defense up in field battles and sieges until day " +
          k.reservesUntil +
          ".",
      );
      return false;
    }
    return true;
  });
  // A daily shift dispatches ore every third dawn. A guard train follows a
  // different schedule, giving the player four days of warning to brace.
  if ((w.day - 1) % 3 === 0) {
    const line = ((w.day - 1) / 3) % 3;
    k.traffic.push({ line, node: line * 7 + 1, troops: false });
  }
  if ((w.day - 3) % 6 === 0) {
    const line = ((w.day - 3) / 6) % 3;
    k.traffic.push({ line, node: line * 7 + 6, troops: true });
    note(
      w,
      "A guard train left the " +
        lines[line].toLowerCase() +
        " lift. It reaches the switch on day " +
        (w.day + 4) +
        ".",
    );
  }
  for (const goal of ["chains", "bronze"] as const) {
    const done = progress(w, goal) === quota[goal];
    k[goal] = Math.min(
      quota[goal],
      k[goal] +
        output(w, goal) +
        (k.priority === goal ? (k.intercepted - before) * 4 : 0),
    );
    if (!done && progress(w, goal) === quota[goal])
      note(
        w,
        goal === "chains"
          ? "The last chain broke. Rally the guilds for the strike."
          : "The bronze is ready. Cast the cannon at the foundry.",
      );
  }
  if (progress(w, k.priority) === quota[k.priority])
    divert(w, k.priority === "chains" ? "bronze" : "chains");
  if (k.strike) {
    if (strikeNeed(w)) {
      delete k.strike;
      reports.unshift("The strike broke");
      note(
        w,
        "The strike broke. Restore guild support and control two switches to call it again.",
      );
    } else if (w.day >= k.strike) {
      w.winner = 0;
      k.ending = "Strike";
      delete k.strike;
      note(
        w,
        "The mountain fell silent. Durgrim opened the prison of the First Smith.",
      );
    }
  }
  return reports.join(" · ");
}
