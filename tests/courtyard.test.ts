import { expect, test } from "vitest";
import { absorbed, finalBlow, footfall } from "../src/arena/footwork";
import { scorchHistory, searing } from "../src/arena/impact";
import { createBattle } from "../src/combat";
import { fresh } from "../src/game";

test("alternating footfalls keep the supporting foot fixed through forward and reverse travel", () => {
  for (const size of [0.59, 0.92, 1.02]) {
    for (const left of [false, true]) {
      const origin = left ? size : 0;
      for (const p of [0, 0.5, 1, 0.85, 0.25, 0]) {
        const distance = origin + p * size;
        const planted = footfall(distance, size, left);
        expect(planted.reach + distance).toBeCloseTo(origin + size / 2);
        expect(planted.lift).toBeCloseTo(0);
        expect(footfall(distance, size, !left).lift).toBeCloseTo(
          Math.sin(p * Math.PI) ** 2,
        );
      }
    }
  }
});

function battle() {
  const fight = createBattle(fresh(), 9, () => 0.42, "Tower");
  while (fight.turn) fight.advance();
  return fight;
}

test("a fatal strike retains its source, while damage ticks and revivals clear direction", () => {
  const f = battle().frames[0];
  const kill = { ...f, actor: 4, hp: [0], change: [-243] };
  expect(finalBlow([f, kill, { ...kill, actor: 2, change: [0] }], 2, 0)).toBe(
    4,
  );
  expect(finalBlow([f, kill, f], 2, 0)).toBeUndefined();
  expect(finalBlow([f, { ...kill, tick: "poison" }], 1, 0)).toBeUndefined();
});

test("shield contact requires actual capacity spent on the direct target", () => {
  const frame = battle().frames[0];
  const before = {
    ...frame,
    statuses: [
      [{ kind: "shield" as const, source: 0, turns: 1, capacity: 34 }],
    ],
  };
  const after = { ...frame, affected: [0] };
  expect(absorbed(before, after, 0)).toBe(true);
  expect(absorbed(before, { ...after, tick: "burn" }, 0)).toBe(false);
  expect(absorbed(before, { ...after, affected: [1] }, 0)).toBe(false);
  expect(absorbed(before, { ...before, affected: [0] }, 0)).toBe(false);
});

test("the Fire Mage scorches struck positions only after impact and ticks cannot rebrand the floor", () => {
  const fight = battle();
  const i = fight.frames.findIndex(
    (f) =>
      f.actor >= 0 &&
      fight.ids[f.actor] === 60 &&
      f.change.some((v) => v < 0) &&
      !f.tick,
  );
  expect(i).toBeGreaterThan(0);
  const frame = fight.frames[i];
  expect(searing(60, frame)).toBe(true);
  expect(scorchHistory(fight, i, -0.001)).toEqual([]);
  const marks = scorchHistory(fight, i, 0.001);
  expect(marks.map((m) => m.slot)).toEqual(
    frame.affected.filter((j) => frame.change[j] < 0),
  );
  const burn = { ...frame, tick: "burn" as const };
  const repeat = {
    ...fight,
    frames: [fight.frames[0], frame, ...Array(27).fill(burn)],
  };
  expect(scorchHistory(repeat, 2, 1)).toEqual(scorchHistory(repeat, 1, 0.1));
  expect(scorchHistory(repeat, 28, 1)).toEqual([]);
  expect(scorchHistory(repeat, 1, -1)).toEqual([]);
});
