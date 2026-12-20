import { it, expect } from "vitest";
import {
  startWorld,
  navigation,
  march,
  makeBattle,
  finishBattle,
  threatened,
  foes,
  type World,
} from "../src/kingdom/world";
import {
  chooseRoad,
  ferryFare,
  ferryStatus,
  roadDawn,
  roadArrival,
} from "../src/kingdom/ironhold";
import { seatsHeld } from "../src/kingdom/crown";
import { left, stride } from "../src/kingdom/armies";
const trial = () => startWorld(0, false, false, undefined, "Highroad", 2, true);
function fight(w: World) {
  const battle = makeBattle(w, w.pending!, () => 0.4);
  while (battle.turn) battle.advance();
  return finishBattle(w, battle);
}
it("offers three reachable openings while keeping Classic and later realms separate", () => {
  for (const seed of ["", "Cliff", "Mill", "Cross", "March"]) {
    const w = startWorld(0, false, false, undefined, seed, 8, true);
    const n = navigation(w, 0),
      o = w.opening!;
    for (const at of [o.abbey, o.mill, o.payroll]) {
      expect(n.plan(at)?.days).toBeLessThan(2);
      expect(w.map[at].owner).toBeNull();
    }
  }
  expect(startWorld(0).opening).toBeUndefined();
  expect(
    startWorld(1, false, false, undefined, "", 2, true).opening,
  ).toBeUndefined();
});
it("routes the original rescue through a real battle and rewards its alternative once", () => {
  const w = trial(),
    o = w.opening!,
    p = w.sides[0];
  const direct = structuredClone(w);
  expect(march(direct, 0, o.abbey)).toBe(true);
  expect(direct.pending).toBeDefined();
  fight(direct);
  expect(direct.hall?.freed).toBe(true);
  expect(chooseRoad(direct, "trail")).toBe(false);
  expect(chooseRoad(w, "trail")).toBe(true);
  expect(chooseRoad(w, "trail")).toBe(false);
  expect(w.hall?.rescueAt).toBe(o.camp);
  expect(threatened(w, o.camp)).toBe(true);
  expect(foes(w, { type: "neutral", attacker: 0, at: o.camp })).toHaveLength(4);
  p.save.xp.fill(2900);
  p.position = o.payroll;
  expect(march(w, 0, o.camp)).toBe(true);
  const gems = p.save.shards,
    ore = p.save.ore!;
  const reward = fight(w)!;
  expect(w.hall?.freed).toBe(true);
  expect(p.save.shards).toBe(gems + reward.gems + 180);
  expect(p.save.ore).toBe(ore + reward.ore + 12);
});
it("can raid the payroll or escort it for the vote with the correct army, and never collects twice", () => {
  const w = trial(),
    o = w.opening!,
    town = w.road!.seats[0],
    p = w.sides[0];
  expect(chooseRoad(w, "seize")).toBe(false);
  expect(march(w, 0, o.payroll)).toBe(true);
  const raid = structuredClone(w);
  expect(chooseRoad(raid, "seize")).toBe(true);
  expect(raid.sides[0].save.gold).toBe(1020);
  expect(chooseRoad(raid, "escort")).toBe(false);
  expect(chooseRoad(w, "escort")).toBe(true);
  w.map[town].owner = 0;
  p.position = town;
  p.command = 1;
  roadArrival(w, 0, town);
  expect(o.purse).toBe("escort");
  p.command = 0;
  roadArrival(w, 0, town);
  roadArrival(w, 0, town);
  expect(o.purse).toBe("delivered");
  expect(seatsHeld(w, 0)).toEqual([town]);
  expect(o.report?.day).toBe(1);
  w.day = 8;
  roadDawn(w);
  expect(o.report?.day).toBe(8);
  const missed = trial();
  missed.day = 8;
  roadDawn(missed);
  roadDawn(missed);
  expect(missed.sides[1].save.gold).toBe(1020);
  expect(missed.opening!.purse).toBe("lost");
});
it("makes the ferry a paid two-way route for both rulers without bypassing the landing garrison", () => {
  const w = trial(),
    o = w.opening!,
    [a, b] = o.docks,
    p = w.sides[0];
  expect(march(w, 0, o.mill)).toBe(true);
  const timber = structuredClone(w);
  expect(chooseRoad(timber, "lumber")).toBe(true);
  expect(timber.sides[0].wood).toBe(10);
  expect(chooseRoad(timber, "repair")).toBe(false);
  p.wood = 5;
  expect(chooseRoad(w, "repair")).toBe(false);
  p.wood = 6;
  expect(chooseRoad(w, "repair")).toBe(true);
  expect(p.wood).toBe(0);
  p.position = a;
  p.moves = 2;
  w.map[a].owner = 0;
  w.map[b].owner = 1;
  w.map[b].fortified = true;
  expect(navigation(w, 0).plan(b)).toBeUndefined();
  w.day = 2;
  expect(navigation(w, 0).plan(b)?.cost).toBe(ferryFare);
  p.moves = (ferryFare - 1) / stride;
  expect(navigation(w, 0).plan(b)).toBeUndefined();
  p.moves = 2;
  const defense = structuredClone(w);
  expect(march(defense, 0, b)).toBe(true);
  expect(defense.pending?.at).toBe(b);
  w.sides[1].position = b;
  expect(ferryStatus(w, 0)).toContain("enemy");
  expect(navigation(w, 0).plan(b)).toBeUndefined();
  p.position = 18;
  expect(navigation(w, 1).plan(a)?.cost).toBe(ferryFare);
  expect(march(w, 1, a)).toBe(true);
  expect(left(w.sides[1])).toBe(250 - ferryFare);
  expect(w.map[a].owner).toBe(1);
});

it("keeps a historical weekly dispatch and a recovery route for the lost payroll", async () => {
  const { endDay } = await import("../src/kingdom/world");
  const w = trial();
  w.day = 7;
  endDay(w);
  expect(w.dispatches?.[0]).toMatchObject({
    title: "A broken seal",
    target: w.road!.seats[0],
    day: 8,
  });
  const paper = structuredClone(w.dispatches![0]);
  w.day = 14;
  w.map[w.road!.supply[0][0]].owner = 1;
  endDay(w);
  expect(w.dispatches).toHaveLength(2);
  expect(w.dispatches![0].target).toBe(w.road!.supply[0][0]);
  expect(w.dispatches![1]).toEqual(paper);
});
