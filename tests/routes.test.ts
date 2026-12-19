import { test, expect } from "vitest";
import { fresh, isHero } from "../src/game";
import { dungeons, encounter } from "../src/modes";
import { createBattle, simulate } from "../src/combat";
import { present } from "../src/routes";

for (const mode of ["Dragon", ...dungeons] as const) {
  test(
    mode +
      " screens its boss with eight guards and keeps a single continuous party",
    () => {
      const save = fresh();
      save.xp.fill(1200);
      const before = structuredClone(save);
      const b = createBattle(save, 0, () => 0.5, mode);
      expect(b.ids.slice(12)).toEqual(encounter(save, mode, 0).foes);
      expect(b.ids.slice(4, 12)).toHaveLength(8);
      expect(b.ids.slice(4, 12).some(isHero)).toBe(false);
      expect(() => b.advance({ skill: 0, target: 12 })).toThrow();
      while (b.turn) {
        const f = b.frames.at(-1)!;
        for (const opt of b.turn.options)
          expect(opt.targets.every((i) => present(i, f.wave))).toBe(true);
        b.advance();
      }
      expect(b.won).toBe(true);
      expect(save).toEqual(before);
      expect(b.frames.filter((f) => f.advancing).map((f) => f.wave)).toEqual([
        2, 3,
      ]);
      for (const [index, f] of b.frames.entries()) {
        if (f.advancing) {
          const prev = b.frames[index - 1];
          expect(f.round).toBe(prev.round + 1);
          expect(f.hp).toEqual(prev.hp);
          expect(f.totals).toEqual(prev.totals);
          expect(f.statuses.slice(0, 4)).toEqual(prev.statuses.slice(0, 4));
          expect(
            prev.hp.slice(4, 4 * prev.wave! + 4).every((v) => v === 0),
          ).toBe(true);
        }
        if (f.wave !== 3) expect(f.warning).toBeUndefined();
        if (f.skill) expect(present(f.actor, f.wave)).toBe(true);
        expect(f.affected.every((i) => present(i, f.wave))).toBe(true);
      }
      expect(
        b.frames
          .at(-1)!
          .hp.slice(4)
          .every((hp) => !hp),
      ).toBe(true);
    },
  );
}
test("a guard wipe ends the hunt and the boss never casts", () => {
  const save = fresh();
  const f = simulate(save, 14, () => 0.5, "Dragon");
  expect(f.won).toBe(false);
  expect(f.frames.some((f) => f.wave === 3)).toBe(false);
  expect(save.gear).toHaveLength(0);
});
test("Hard Dragon has the same route, while Tower and Campaign stay single encounters", () => {
  const s = fresh();
  s.dragon = 15;
  s.dragonHard = true;
  const b = createBattle(s, 0, () => 0.5, "Dragon");
  expect(b.hard).toBe(true);
  expect(b.frames[0].wave).toBe(1);
  expect(b.ids[12]).toBe(16);
  for (const mode of ["Campaign", "Tower"] as const) {
    const f = simulate(s, 9, () => 0.5, mode);
    expect(f.frames.every((f) => !f.wave && !f.advancing)).toBe(true);
  }
});
test("a ranger who fires the last shot at a gate still has the cooldown in the next wave", () => {
  const s = fresh();
  s.xp.fill(2900);
  const b = createBattle(s, 0, () => 0.5, "Dragon");
  // Leave the final guard for Rowan on round two.
  b.advance({ skill: 0, target: 4 });
  b.advance({ skill: 0, target: 5 });
  b.advance({ skill: 0, target: 6 });
  b.advance({ skill: 2, target: 3 });
  expect(b.turn?.actor).toBe(1);
  b.advance({ skill: 1, target: 7 });
  expect(b.frames.at(-1)?.wave).toBe(2);
  expect(b.turn?.actor).toBe(1);
  expect(b.turn?.options[1].remaining).toBe(2);
  expect(b.turn?.options[0].targets).toEqual([8, 9, 10, 11]);
});
