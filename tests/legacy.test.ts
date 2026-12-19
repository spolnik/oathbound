import { it, expect } from "vitest";
import {
  train,
  legacy,
  shareVictory,
  careerBonus,
  command,
  careerOrders,
  fought,
  equipRelic,
  findRelic,
  trainRival,
} from "../src/kingdom/legacy";
import { startWorld, makeBattle, finishBattle } from "../src/kingdom/world";
it("advances in order and preserves an irreversible specialization", () => {
  const p = startWorld(0).sides[0];
  expect(train(p, 0, 0, 0)).toBe(false);
  p.save.xp[0] = 200;
  expect(train(p, 0, 1, 1)).toBe(false);
  expect(train(p, 0, 0, 0)).toBe(true);
  expect(train(p, 0, 0, 1)).toBe(false);
  expect(train(p, 0, 1, 1)).toBe(false);
  p.save.xp[0] = 1100;
  expect(train(p, 0, 1, 0)).toBe(true);
  expect(train(p, 0, 2, 0)).toBe(true);
  expect(train(p, 0, 1, 1)).toBe(false);
  expect(careerBonus(p, 0, [0]).attack).toBeCloseTo(0.23);
  expect(legacy(structuredClone(p)).careers[0]).toEqual({
    path: 0,
    fork: 0,
    cap: true,
  });
  expect(careerOrders(p, p.save.team, true).map((x) => x.effects)).toEqual(
    expect.arrayContaining([["focus"], ["ward"], ["crit"]]),
  );
});
it("limits orders to the leading knight and one use per realm per week", () => {
  const w = startWorld(0),
    p = w.sides[0];
  p.save.xp.fill(300);
  train(p, 0, 0, 0);
  train(p, 1, 0, 1);
  expect(command(w, 0)).toBe(true);
  expect(p.moves).toBe(3);
  p.save.team = [1, 0, 2, 3];
  p.hurt[2] = 11;
  expect(command(w, 0)).toBe(false);
  w.day = 8;
  expect(command(w, 0)).toBe(true);
  expect(p.hurt[2]).toBeUndefined();
});
it("rewards the actual companions and removes bonuses when separated", () => {
  const w = startWorld(0),
    p = w.sides[0];
  p.save.xp.fill(2900);
  for (let i = 0; i < 7; i++) shareVictory(p, [1, 0]);
  expect(fought(p, 0, 1)).toBe(7);
  expect(careerBonus(p, 0, [0, 1])).toEqual({ hp: 0.02, attack: 0.02 });
  expect(careerBonus(p, 0, [0, 2])).toEqual({ hp: 0, attack: 0 });
  w.pending = { type: "neutral", attacker: 0, at: 28 };
  const f = makeBattle(w, w.pending, () => 0.5);
  while (f.turn) f.advance();
  expect(finishBattle(w, f)?.relic).toBe(1);
  expect(fought(p, 0, 1)).toBe(8);
  expect(findRelic(p, 1)).toBe(false);
});
it("enforces one holder per artifact and one artifact per hero", () => {
  const p = startWorld(0).sides[0];
  expect(equipRelic(p, 0, 0)).toBe(false);
  findRelic(p, 0);
  findRelic(p, 1);
  expect(equipRelic(p, 0, 17)).toBe(false);
  equipRelic(p, 0, 0);
  equipRelic(p, 1, 0);
  expect(p.legacy?.artifacts[0]).toBe(null);
  equipRelic(p, 1, 1);
  expect(p.legacy?.artifacts[1]).toBe(1);
  trainRival(p);
  expect(new Set(Object.values(legacy(p).artifacts)).size).toBe(2);
});
it("isolates personalized effects by side and slot in mirror battles", () => {
  const w = startWorld(0),
    [a, b] = w.sides;
  b.save = structuredClone(a.save);
  findRelic(a, 0);
  equipRelic(a, 0, 0);
  findRelic(b, 1);
  equipRelic(b, 1, 0);
  const f = makeBattle(w, { type: "field", attacker: 0, at: 26 });
  const opening = f.frames.at(-1)!;
  expect(
    f.frames.find((x) => x.log.includes("Mirror of Ash"))?.affected,
  ).toEqual([0]);
  expect(
    f.frames.find((x) => x.log.includes("Crown of Salt"))?.affected,
  ).toEqual([4]);
  expect(opening.statuses[0].some((x) => x.kind === "immortal")).toBe(false);
  expect(opening.statuses[4].some((x) => x.kind === "counter")).toBe(false);
  while (f.turn) f.advance();
  expect(f.frames.length).toBeGreaterThan(5);
});
