import { crackKeep, siegeHealth } from "../src/kingdom/citadels";
import { expect, test } from "vitest";
import {
  startWorld,
  navigation,
  march,
  makeBattle,
  finishBattle,
  ready,
  siegeWins,
  emerge,
  endDay,
  honours,
  type World,
} from "../src/kingdom/world";
import { type Challenge } from "../src/kingdom/world";
import {
  shafts,
  stations,
  junctions,
  halls,
  forges,
  held,
  quota,
  foundry,
  liftNodes,
  progress,
  divert,
  unionNeeds,
  canSiege,
  castCannon,
  strike,
  railDawn,
  railOrders,
  royalForge,
  brace,
  barracks,
  guildOffers,
  enlistSmith,
  validKarth,
} from "../src/kingdom/karth";
import {
  passages,
  descend,
  entrance,
  travelBelow,
  railRoute,
  rideRail,
  clearChamber,
} from "../src/kingdom/depths";
import { home } from "../src/kingdom/realms";
import { grandMap } from "../src/kingdom/grand";
import { left } from "../src/kingdom/armies";
import { gateStats } from "../src/kingdom/citadels";
import {
  readBookmark,
  encodeBookmark,
  snapshot,
} from "../src/kingdom/archives";
import { landmarks } from "../src/kingdom/landmarks";
import { xpAtLevel } from "../src/game";

function deep() {
  const w = startWorld(4, false, false, undefined, "", 2, true),
    k = w.karth!,
    p = w.sides[0];
  function take(...ids: number[]) {
    w.depths = { cleared: [...ids], seen: [...ids] };
  }
  function days(n: number) {
    for (let i = 0; i < n; i++) {
      w.day++;
      railDawn(w);
    }
  }
  function strikeReady() {
    take(...halls, ...junctions);
    p.seals = k.lifts.slice(3);
    w.map[k.lifts[3]].owner = 0;
    k.chains = quota.chains;
    k.intercepted = 3;
  }
  return { w, k, p, take, days, strikeReady };
}
const reload = async (w: World) =>
  (await readBookmark(await encodeBookmark(snapshot(w, "Smith")))).world;
test("a thousand Grand seams have five distinct mine lifts and Copperhall on the intended banks", () => {
  for (let n = 0; n < 1000; n++) {
    const m = grandMap(4, n ? "Vein" + n : ""),
      l = shafts(m);
    expect(new Set(l).size).toBe(6);
    expect(l[1]).toBe(home[0]);
    expect(l.map((i) => m[i].kind)).toEqual(["O", "C", "O", "O", "O", "O"]);
    expect(l.map((i) => m[i].x > 7)).toEqual([
      false,
      false,
      false,
      true,
      true,
      true,
    ]);
  }
});
test("all districts are connected, every lift has a matching map marker and owned mine access works", () => {
  const { w, k, p } = deep(),
    list = stations(k, w.map);
  const visited = new Set([7]);
  for (const id of visited)
    for (const to of list[id].links) {
      expect(list[to].links).toContain(id);
      visited.add(to);
    }
  expect(visited.size).toBe(21);
  const b = navigation(w, 0).board,
    markers = landmarks(b, k);
  expect(k.lifts.map((i) => markers.get(i))).toEqual([1, 0, 1, 1, 1, 1]);
  expect(markers.get(home[1])).toBe(2);
  for (const [i, at] of k.lifts.entries()) {
    p.position = at;
    w.map[at].owner = 1;
    expect(entrance(w)).toBeUndefined();
    w.map[at].owner = 0;
    expect(entrance(w)?.id).toBe(liftNodes[i]);
  }
});
test("saved routes spend MP only once and a hostile switch blocks passage until won", async () => {
  const { w, p } = deep();
  expect(descend(w)).toBe(true);
  expect(railRoute(w, 10)).toBeUndefined();
  expect(railRoute(w, 9)).toMatchObject({ steps: [8, 9], spent: 80 });
  expect(rideRail(w, 9)).toBe(true);
  expect(p.save.ore).toBe(20);
  expect(left(p)).toBe(170);
  expect(w.pending).toMatchObject({ at: home[0], underground: 9 });
  expect(travelBelow(w, 7)).toBe(false);
  expect(emerge(w, true)).toBe(false);
  const saved = await reload(w);
  expect(saved.depths?.party?.node).toBe(8);
  const hero = saved.sides[0].save;
  hero.xp.fill(xpAtLevel(hero, 45));
  const f = makeBattle(saved, saved.pending!, () => 0.42);
  while (f.turn) f.advance();
  expect(f.won).toBe(true);
  finishBattle(saved, f);
  expect(held(saved, 9)).toBe(true);
  expect(saved.depths?.party?.node).toBe(9);
  expect(railRoute(saved, 10)?.spent).toBe(40);
  expect(railRoute(saved, 7)?.spent).toBe(30);
  expect(emerge(saved, true)).toBe(true);
  expect(saved.sides[0].position).toBe(home[0]);
  expect(descend(saved)).toBe(true);
  expect(rideRail(saved, 9)).toBe(true);
  expect(left(saved.sides[0])).toBe(140);
});
test("underground travel with too few MP cannot collect loot, ride through guards or advance days", () => {
  const { w, p } = deep();
  p.moves = 0.4;
  expect(descend(w)).toBe(true);
  expect(rideRail(w, 9)).toBe(false);
  expect(rideRail(w, 12)).toBe(false);
  expect(march(w, 0, 9)).toBe(false);
  endDay(w);
  expect(w.day).toBe(1);
  expect(left(p)).toBe(50);
  expect(p.save.ore).toBe(12);
  expect(rideRail(w, 8)).toBe(true);
  expect(p.save.ore).toBe(20);
  expect(emerge(w)).toBe(false);
  expect(emerge(w, true)).toBe(true);
});
test("crossing the mountain via cleared tracks still triggers the destination defense", () => {
  const { w, k, p, take } = deep();
  take(8, 9, 10, 11, 12);
  const at = k.lifts[4];
  w.map[at].level = 15;
  expect(descend(w)).toBe(true);
  expect(rideRail(w, 13)).toBe(true);
  expect(emerge(w)).toBe(true);
  expect(w.pending?.at).toBe(at);
  expect(left(p)).toBe(0);
});
test("carts are caught only on arrival and fund the selected project; shots cannot be claimed twice", () => {
  const { w, k, p, take, days } = deep();
  take(2, 3, 4);
  expect(divert(w, "bronze")).toBe(true);
  days(1);
  expect([k.intercepted, k.bronze, k.chains, p.save.ore]).toEqual([
    1, 5, 1, 20,
  ]);
  days(1);
  expect([k.intercepted, k.bronze, k.chains, p.save.ore]).toEqual([
    1, 6, 2, 20,
  ]);
  k.chains = quota.chains - 1;
  expect(divert(w, "chains")).toBe(true);
  days(1);
  expect(k.priority).toBe("bronze");
  p.seals.push(k.lifts[0]);
  expect(progress(w, "bronze")).toBe(k.bronze + 3);
  expect(divert(w, "chains")).toBe(false);
});
test("a lift can stop a missed cart, otherwise Durgrim earns ore and completes his engine faster", () => {
  for (const own of [false, true]) {
    const { w, k, p, days } = deep();
    days(2);
    w.map[k.lifts[3]].owner = own ? 0 : 1;
    const before = w.sides[1].save.ore!;
    days(3);
    expect(k.intercepted).toBe(own ? 1 : 0);
    expect(p.save.ore).toBe(own ? 20 : 12);
    expect(w.sides[1].save.ore).toBe(before + (own ? 0 : 8));
    expect(royalForge(w)).toBe(own ? 5 : 8);
  }
});
test("each barricade stops one train; after recapture the switch must be fought for again", () => {
  const { w, k, p, take, days } = deep();
  take(2);
  p.save.ore = 5;
  expect(brace(w, 2)).toBe(false);
  p.save.ore = 6;
  expect(brace(w, 2)).toBe(true);
  expect(brace(w, 2)).toBe(false);
  expect(p.save.ore).toBe(0);
  days(6);
  expect(held(w, 2)).toBe(true);
  expect(k.braced).toEqual([]);
  days(18);
  expect(held(w, 2)).toBe(false);
  expect(k.lost).toEqual([2]);
  expect(brace(w, 2)).toBe(false);
  expect(descend(w)).toBe(true);
  expect(rideRail(w, 2)).toBe(true);
  expect(w.pending?.underground).toBe(2);
  clearChamber(w, 2, true);
  expect(held(w, 2)).toBe(true);
  expect(k.lost).toEqual([]);
});
test("reinforcements give only Durgrim four days of two-turn Guard", () => {
  const { w, days } = deep();
  days(8);
  const q: Challenge = { attacker: 0, type: "field", at: 9 };
  expect(barracks(w)).toBe(true);
  expect(railOrders(w, q, 0)).toEqual([
    { friendly: false, label: "Royal guards", effects: ["guard"], turns: 2 },
  ]);
  expect(railOrders(w, { ...q, replay: true }, 0)).toEqual([]);
  days(4);
  expect(barracks(w)).toBe(false);
});
test("the strike needs three halls, their demands, the chains broken and two switches for three dawns", () => {
  const { w, k, days, strikeReady } = deep();
  expect(strike(w)).toBe(false);
  strikeReady();
  expect(unionNeeds(w)).toEqual([undefined, undefined, undefined]);
  k.chains = 0;
  expect(strike(w)).toBe(false);
  k.chains = quota.chains;
  expect(strike(w)).toBe(true);
  w.map[k.lifts[3]].owner = 1;
  days(1);
  expect(k.strike).toBeUndefined();
  w.map[k.lifts[4]].owner = 0;
  expect(strike(w)).toBe(true);
  days(2);
  expect(w.winner).toBeUndefined();
  days(1);
  expect(w.winner).toBe(0);
  expect(honours(w)).toContain("Voice of the forge");
});
test("only a fully cast cannon grants siege access, gate force and forge support", () => {
  const { w, k, p, take } = deep();
  p.save.ore = 30;
  p.wins = siegeWins(w, 0);
  p.seals = k.lifts.slice(3);
  for (const id of k.lifts) w.map[id].owner = 0;
  expect(castCannon(w)).toBe(false);
  take(foundry, ...forges);
  expect(castCannon(w)).toBe(false);
  const force = gateStats(w, 0, 0, home[1], true).force;
  k.bronze = quota.bronze;
  expect(ready(w, 0)).toBe(false);
  expect(castCannon(w)).toBe(true);
  expect(ready(w, 0)).toBe(true);
  expect(castCannon(w)).toBe(false);
  expect(p.save.ore).toBe(0);
  expect(gateStats(w, 0, 0, home[1], true).force).toBe(force + 90);
  expect(
    railOrders(w, { type: "last", at: home[1], attacker: 0 }, 0)[0].effects,
  ).toEqual(["might", "haste", "crit"]);
  expect(canSiege(w, 1)).toBe(false);
  w.day = quota.royal + 1;
  expect(canSiege(w, 1)).toBe(true);
});
test("two free halls give a one-time choice between available guild champions or training", () => {
  const { w, take, p } = deep();
  take(...halls);
  expect(guildOffers(w)).toEqual([36, 37]);
  expect(enlistSmith(w, 37)).toBe(true);
  expect(p.save.roster).toContain(37);
  expect(enlistSmith(w, 36)).toBe(false);
  const other = deep();
  other.take(10, 17);
  other.p.save.roster.push(36, 37);
  const before = other.p.save.trainingXp ?? 0;
  expect(enlistSmith(other.w, -1)).toBe(true);
  expect(other.p.save.trainingXp).toBe(before + 800);
});
test("archives reject invalid lifts, trains, progress and current stations while old realms keep their Underkeep", async () => {
  const { w, k, days } = deep();
  for (let i = 0; i < 60; i++) {
    days(1);
    expect(validKarth(w)).toBe(true);
  }
  expect((await reload(w)).karth).toEqual(k);
  const bad = structuredClone(w);
  bad.karth!.traffic = [{ node: 20, line: 0, troops: true }];
  await expect(reload(bad)).rejects.toThrow("intact");
  bad.karth = structuredClone(k);
  bad.karth.lifts[1] = 0;
  expect(validKarth(bad)).toBe(false);
  bad.karth = structuredClone(k);
  bad.karth.bronze = -1;
  expect(validKarth(bad)).toBe(false);
  expect(descend(w)).toBe(true);
  w.depths!.party!.node = 28;
  expect(validKarth(w)).toBe(false);
  delete w.karth;
  delete w.depths;
  expect(passages(await reload(w))).toHaveLength(15);
  expect(passages(startWorld(4))).toHaveLength(15);
});
test("repelled assaults damage the correct keep across reloads, even when Durgrim fights a militia", async () => {
  const { w } = deep();
  const q = { type: "gate", at: home[1], attacker: 0 } as const;
  w.pending = q;
  const f = makeBattle(w, q, () => 0.42);
  while (f.turn) f.advance();
  expect(f.won).toBe(false);
  finishBattle(w, f);
  expect(siegeHealth(w, 1)).toBe(85);
  expect(siegeHealth(w, 0)).toBe(100);
  const saved = await reload(w);
  const siege = makeBattle(saved, q, () => 0.42);
  expect(siege.frames[0].hp[4]).toBe(Math.round(siege.units[4].hp * 0.85));
  expect(siege.frames[0].hp[0]).toBe(siege.units[0].hp);
  for (let i = 0; i < 5; i++) crackKeep(saved, 0);
  expect(siegeHealth(saved, 0)).toBe(55);
  const invasion = makeBattle(
    saved,
    { type: "gate", attacker: 1, at: home[0] },
    () => 0.42,
  );
  expect(invasion.frames[0].hp[4]).toBe(
    Math.round(invasion.units[4].hp * 0.55),
  );
  const last = makeBattle(
    saved,
    {
      type: "last",
      attacker: 1,
      at: home[0],
      breach: { health: [0.7, 0.8, 0.9, 1] },
    },
    () => 0.42,
  );
  expect(last.frames[0].hp[0]).toBe(Math.round(last.units[0].hp * 0.55));
  expect(last.frames[0].hp[4]).toBe(Math.round(last.units[4].hp * 0.7));
});
