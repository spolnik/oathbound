import { dominionNeed } from "./dominion";
import type { World, Challenge } from "./world";
import { home, type Place } from "./realms";
import { activeId } from "./armies";
import type { FieldOrder } from "../combat";
import { names } from "../game";
import { welcomeRecruit } from "./tavern";
import { siteBoss } from "./tales";

// Site ids stay with the war. Seeded Blackwood shuffles shrines and ruins.
export type Bells = {
  shrines: number[];
  source: number;
  verses: number[];
  fires: Partial<Record<number, "dawn" | "shadow">>;
  rescued: number[];
  escorts?: Partial<Record<number, number>>;
  champion?: number;
  graves: number[];
  risen: number[];
  charges: number;
  ending?: "Silence" | "Coalition";
};
export const bellGuard = [15, 14, 18, 14];
export const bellLevel = (w: World) => 18 + (w.veteran ? 5 : 0);
export const bellPeriod = 5;
export const nextToll = (w: World) => w.day + bellPeriod - (w.day % bellPeriod);
export function createBells(map: Place[]): Bells {
  const nearest = (
    kind: string,
    x: number,
    z: number,
    exclude: number[] = [],
  ) => {
    const distance = (v: Place) => Math.abs(v.x - x) + Math.abs(v.z - z);
    return map
      .map((_, i) => i)
      .filter((i) => map[i].kind === kind && !exclude.includes(i))
      .sort((a, b) => distance(map[a]) - distance(map[b]) || a - b)[0];
  };
  const shrines: number[] = [];
  for (const [x, z] of [
    [2, 6],
    [6, 1],
    [11, 5],
  ])
    shrines.push(nearest("H", x, z, shrines));
  const source = nearest("R", 8, 4);
  // Guarantee a different ruin for each verse, even on a map where a
  // sanctuary is isolated. Other ruins in its parish teach the same verse.
  const verses: number[] = [];
  for (const id of shrines) {
    const site = map[id];
    verses.push(nearest("R", site.x, site.z, [source, ...verses]));
  }
  return {
    shrines,
    source,
    verses,
    fires: {},
    rescued: [],
    graves: [],
    risen: [],
    charges: 0,
  };
}
export function districtFire(w: World, id: number) {
  const b = w.bells;
  const v = w.map[id];
  if (!b || !v) return;
  const verse = (b.verses ?? createBells(w.map).verses).indexOf(id);
  if (verse >= 0) return b.shrines[verse];
  const distance = (i: number) =>
    Math.abs(w.map[i].x - v.x) + Math.abs(w.map[i].z - v.z);
  return b.shrines.reduce((a, i) => (distance(i) < distance(a) ? i : a));
}
export const learned = (w: World) =>
  new Set(
    w.sides[0].seals
      .filter((i) => w.map[i]?.kind === "R")
      .map((i) => districtFire(w, i))
      .filter((i) => i !== undefined),
  );
export const survivorAid = (w: World) =>
  Math.min(w.bells?.rescued.length ?? 0, 4) * 12;
export const debt = (b: Bells) =>
  b.shrines.filter((i) => b.fires[i] === "shadow").length;
export const lights = (b: Bells) => b.shrines.filter((i) => b.fires[i]).length;
const here = (w: World, id: number) =>
  !!w.bells &&
  !w.pending &&
  w.winner === undefined &&
  !w.depths?.party &&
  w.sides[0].position === id;
function log(w: World, t: string) {
  w.log.unshift("Day " + w.day + " · " + t);
  w.log.length = Math.min(60, w.log.length);
}
export function fireShrine(w: World, id: number, flame: "dawn" | "shadow") {
  const b = w.bells;
  if (
    !b ||
    !here(w, id) ||
    !b.shrines.includes(id) ||
    b.fires[id] ||
    w.map[id].next <= w.day ||
    b.risen.includes(id) ||
    siteBoss(w, id) !== undefined ||
    !["dawn", "shadow"].includes(flame)
  )
    return false;
  b.fires[id] = flame;
  if (flame === "shadow") b.charges += 3;
  // Unbinding the nearby graves removes the raised guard. The original
  // weekly garrison still returns according to its own calendar.
  const outside = (g: number) => districtFire(w, g) !== id;
  b.risen = b.risen.filter(outside);
  b.graves = b.graves.filter(outside);
  log(
    w,
    w.map[id].name +
      (flame === "shadow"
        ? " burns with borrowed fire. Three battles of power. The king remembers."
        : " is lit. The dead of this parish can rest."),
  );
  shelter(w, id);
  return true;
}
export function rescueVillage(w: World, id: number) {
  const b = w.bells,
    v = w.map[id];
  if (
    !b ||
    !here(w, id) ||
    v?.kind !== "V" ||
    v.owner !== 0 ||
    b.rescued.includes(id) ||
    escorting(w) !== undefined ||
    Object.values(b.escorts ?? {}).includes(id)
  )
    return false;
  (b.escorts ??= {})[activeId(w.sides[0])] = id;
  log(
    w,
    "The families of " +
      v.name +
      " follow your company. Lead them to Briarwatch or a lit sanctuary.",
  );
  return true;
}
export function escorting(w: World) {
  return w.bells?.escorts?.[activeId(w.sides[0])];
}
export function shelter(w: World, at: number) {
  const b = w.bells,
    id = escorting(w);
  if (
    !b?.escorts ||
    id === undefined ||
    w.sides[0].position !== at ||
    (at !== home[0] && !b.fires[at])
  )
    return false;
  delete b.escorts[activeId(w.sides[0])];
  b.rescued.push(id);
  w.sides[0].save.shards += 100;
  log(
    w,
    "The families of " +
      w.map[id].name +
      " reached safety. +100 gems" +
      (b.rescued.length === 2
        ? " · A champion awaits at the bell council."
        : ""),
  );
  return true;
}
export function champions(w: World) {
  const b = w.bells;
  if (!b || b.rescued.length < 2 || b.champion !== undefined) return [];
  const available = [10, 11].filter(
    (id) => !w.sides[0].save.roster.includes(id),
  );
  return available.length ? available : [-1];
}
export function swearChampion(w: World, id: number) {
  const b = w.bells,
    p = w.sides[0];
  if (
    !b ||
    w.pending ||
    w.winner !== undefined ||
    w.depths?.party ||
    !champions(w).includes(id)
  )
    return false;
  b.champion = id;
  if (id < 0) {
    p.save.trainingXp = (p.save.trainingXp ?? 0) + 800;
    log(w, "The survivors trained with your champions. +800 training XP.");
  } else {
    const before = [...p.save.roster];
    p.save.roster.push(id);
    welcomeRecruit(p, before, w, "blackwood");
    log(w, names[id] + " took the survivors’ oath and joined your reserve.");
  }
  return true;
}
export function challengeBell(w: World) {
  const b = w.bells;
  if (
    !b ||
    dominionNeed(w) ||
    !here(w, b.source) ||
    lights(b) !== 3 ||
    learned(w).size < 3 ||
    w.map[b.source].next <= w.day ||
    b.risen.includes(b.source) ||
    siteBoss(w, b.source) !== undefined
  )
    return false;
  w.pending = { attacker: 0, type: "neutral", at: b.source, bell: true };
  return true;
}
export function nextGrave(w: World) {
  const b = w.bells;
  return b?.graves.find(
    (i) =>
      !b.risen.includes(i) &&
      !b.fires[districtFire(w, i)!] &&
      siteBoss(w, i) === undefined &&
      !w.sides.some(
        (p) => p.position === i || p.companies?.some((c) => c.position === i),
      ),
  );
}
export function toll(w: World) {
  const b = w.bells;
  if (!b || w.day % bellPeriod || w.winner !== undefined) return;
  const at = nextGrave(w);
  if (at === undefined) return;
  b.graves = b.graves.filter((i) => i !== at);
  b.risen.push(at);
  if (!w.sides[0].seen.includes(at)) w.sides[0].seen.push(at);
  log(
    w,
    "The Dread King raised the fallen at " +
      w.map[at].name +
      ". Light " +
      w.map[districtFire(w, at)!].name +
      " to banish them.",
  );
}
function roadBattle(q: Challenge) {
  return (
    !q.replay &&
    q.underground === undefined &&
    !q.bell &&
    (q.type === "field" || (q.type === "neutral" && q.attacker === 0))
  );
}
export function bellOrders(w: World, q: Challenge): FieldOrder[] {
  const b = w.bells;
  if (!b || q.replay || q.underground !== undefined || q.type === "border")
    return [];
  const orders: FieldOrder[] = [];
  const finale =
    q.bell || (q.attacker === 0 && (q.type === "gate" || q.type === "last"));
  if (finale) {
    if (debt(b))
      orders.push({
        friendly: false,
        label: "Debt to the bell",
        effects: ["might", "haste"],
        turns: debt(b),
      });
    if (b.champion === 10 && !q.bell)
      orders.push({
        friendly: true,
        label: "Edric’s breach",
        effects: ["might", "haste"],
        turns: 2,
      });
    if (b.champion === 11)
      orders.push({
        friendly: true,
        label: "Seraph’s light",
        effects: ["shield", "ward"],
        turns: 2,
      });
    if (!q.bell && b.rescued.length >= 2)
      orders.push({
        friendly: true,
        label: "Survivor coalition",
        effects: ["guard", "regen"],
        turns: 2,
      });
  } else if (b.charges && roadBattle(q))
    orders.push({
      friendly: true,
      label: "Borrowed fire",
      effects: ["might", "crit"],
      turns: 2,
    });
  if (q.type === "neutral" && b.risen.includes(q.at) && q.attacker === 0)
    orders.push({
      friendly: false,
      label: "The risen",
      effects: ["shield"],
      turns: 2,
    });
  return orders;
}
export function settleBells(
  w: World,
  q: Challenge,
  attackingWin: boolean,
  fallen: boolean,
) {
  const b = w.bells;
  if (!b || q.underground !== undefined || q.replay || q.type === "border")
    return;
  if (b.charges && roadBattle(q)) b.charges--;
  const families = escorting(w);
  if (
    families !== undefined &&
    b.escorts &&
    (q.attacker === 0 || q.type === "field") &&
    attackingWin === (q.attacker === 1)
  ) {
    delete b.escorts[activeId(w.sides[0])];
    log(
      w,
      "The families fled back to " +
        w.map[families].name +
        ". You can return for them.",
    );
  }
  if (q.bell && attackingWin) {
    b.ending = "Silence";
    w.winner = 0;
    log(w, "Osric broke the bell. The dead are silent.");
  } else if (q.type === "last" && attackingWin && q.attacker === 0)
    b.ending = "Coalition";
  if (
    q.type !== "neutral" ||
    q.bell ||
    !["B", "R", "H"].includes(w.map[q.at]?.kind)
  )
    return;
  if (b.risen.includes(q.at)) {
    if (attackingWin && q.attacker === 0)
      b.risen = b.risen.filter((id) => id !== q.at);
    return;
  }
  if (fallen && !b.fires[districtFire(w, q.at)!] && !b.graves.includes(q.at))
    b.graves.push(q.at);
}
export function blackwoodPriority(w: World, id: number) {
  const b = w.bells;
  if (!b) return 0;
  // Contest families on the near bank before they can join the coalition.
  if (
    w.map[id]?.kind === "V" &&
    w.map[id].owner !== 1 &&
    !b.rescued.includes(id) &&
    b.rescued.length < 2
  )
    return 24;
  if (b.source === id && learned(w).size >= 2 && lights(b) >= 2) return 48;
  return 0;
}
