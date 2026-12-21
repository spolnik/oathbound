import { test, expect, vi } from "vitest";
import {
  fresh,
  stages,
  train,
  trainingQuote,
  attributes,
  knightLevel,
  changeDifficulty,
  unlocked,
  cleared,
  summon,
  pool,
  gearTier,
} from "../src/game";
import { parseBackup } from "../src/backup";
import { simulate } from "../src/combat";
import { victory, encounter, progress } from "../src/modes";

test("duplicate XP can train a different knight, covers partial levels and never overdraws", () => {
  const save = fresh();
  delete save.trainingXp;
  save.xp[1] = 35;
  const random = vi
    .spyOn(Math, "random")
    .mockReturnValueOnce(0.2)
    .mockReturnValueOnce(0);
  try {
    expect(summon(save, 1)).toEqual([{ id: 0, duplicate: true }]);
  } finally {
    random.mockRestore();
  }
  expect(save.trainingXp).toBe(300);
  const before = attributes(save, 1);
  expect(trainingQuote(save, 1)).toMatchObject({
    cost: 65,
    target: 2,
    enabled: true,
  });
  train(save, 1);
  expect(attributes(save, 1).atk).toBeGreaterThan(before.atk);
  train(save, 1, true);
  expect(save.trainingXp).toBe(35);
  expect(knightLevel(save, 1)).toBe(4);
  train(save, 1);
  train(save, 10, true);
  expect(save.trainingXp).toBe(35);
  save.trainingXp = 3000;
  train(save, 10);
  expect(save.xp[10]).toBe(0);
  train(save, 1, true);
  expect(save.trainingXp).toBe(400);
  expect(knightLevel(save, 1)).toBe(30);
  save.xp[0] = 2894;
  save.xp[2] = 3100;
  expect(victory(save, "Campaign", 0)).toEqual([6, 0, 0, 100]);
  expect(save.xp[2]).toBe(3100);
  expect(save.xp[4]).toBe(0);
});
test("all campaigns unlock in order and first clears are independent", () => {
  const save = fresh();
  for (const difficulty of [0, 1, 2]) {
    changeDifficulty(save, difficulty);
    expect(save.difficulty).toBe(difficulty);
    expect(cleared(save)).toBe(0);
    for (let i = 0; i < stages.length; i++) {
      expect(unlocked(save, difficulty + 1)).toBe(false);
      changeDifficulty(save, difficulty + 1);
      expect(verification(save, i)).toBeGreaterThan(0);
    }
    expect(cleared(save)).toBe(stages.length);
    expect(parseBackup(JSON.stringify(save))).toEqual(save);
  }
  function verification(s: typeof save, index: number) {
    const gold = s.gold;
    victory(s, "Campaign", index);
    expect(cleared(s)).toBe(index + 1);
    return s.gold - gold;
  }
  expect(save.shards).toBe(1200);
  expect(save.gear).toHaveLength(0);
  expect(knightLevel(save, 0)).toBe(30);
});
test("100 ordered floors and dragon hunts grant party XP alongside their own loot", () => {
  const save = fresh();
  expect(() => victory(save, "Tower", 1)).toThrow();
  expect(() => victory(save, "Dragon", 1)).toThrow();
  for (let i = 0; i < 100; i++) {
    expect(encounter(save, "Tower", i).boss).toBe((i + 1) % 10 === 0);
    victory(save, "Tower", i);
  }
  expect(save.shards).toBe(15200);
  expect(save.xp[0]).toBeGreaterThanOrEqual(1000);
  expect(save.xp.slice(4)).toEqual(fresh().xp.slice(4));
  victory(save, "Tower", 99);
  victory(save, "Tower", 0);
  expect(save.shards).toBe(15230);
  expect(() => victory(save, "Tower", 100)).toThrow();
  for (let s = 0; s < 15; s++) victory(save, "Dragon", s);
  victory(save, "Dragon", 14);
  expect(save.gear.filter((g) => !g.treasure && !g.jewel)).toHaveLength(16);
  expect(save.gear.filter((g) => g.jewel)).toHaveLength(4);
  expect(save.gear.filter((g) => g.treasure).length).toBeGreaterThanOrEqual(2);
  expect(save.hoard?.wins).toBe(16);
  expect(save.gear[0].tier).toBeGreaterThanOrEqual(3);
  expect(save).toMatchObject({
    gold: 1500,
    trainingXp: 0,
    shards: 15230,
    cleared: 0,
    dragon: 15,
    tower: 100,
  });
  expect(progress(parseBackup(JSON.stringify(save)), "Tower")).toBe(100);
});
for (const mode of ["Tower", "Dragon"] as const) {
  test(
    mode +
      " grants one tenth XP on first clears and replays and respects the cap",
    () => {
      const save = fresh();
      save.team = [0, 2, 4, 5];
      save.xp[4] = 2888;
      save.xp[5] = 2900;
      expect(victory(save, mode, 0)).toEqual([10, 10, 10, 0]);
      expect(victory(save, mode, 0)).toEqual([3.5, 3.5, 2, 0]);
      const loaded = parseBackup(JSON.stringify(save));
      expect(loaded.xpTenths?.[0]).toBe(5);
      expect(victory(loaded, mode, 0)).toEqual([3.5, 3.5, 0, 0]);
      expect(loaded.xp.slice(0, 6)).toEqual([17, 0, 17, 0, 2900, 2900]);
    },
  );
  test(
    mode + " scales XP independently of the selected campaign difficulty",
    () => {
      const save = fresh();
      for (let i = 0; i < (mode === "Tower" ? 100 : 15); i++) {
        const { lv } = encounter(save, mode, i);
        expect(victory(save, mode, i)[0]).toBe(
          lv <= 15 ? 10 : lv <= 30 ? 12.5 : 15,
        );
        expect(victory(save, mode, i)[0]).toBe((35 + 2 * (lv - 1)) / 10);
      }
    },
  );
}
test("every gear set can drop at every star tier", () => {
  for (let group = 0; group < 5; group++) {
    const stages = [0, 1, 2].map((n) => group * 3 + n);
    expect(stages.flatMap(pool)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(stages.map(gearTier)).toEqual(Array(3).fill([1, 1, 2, 2, 3][group]));
  }
});
test("rejects impossible progress and corrupt shared XP", () => {
  for (const bad of [
    { difficulty: 2 },
    { hardCleared: 1 },
    { nightmareCleared: 1 },
    { tower: 101 },
    { dragon: 16 },
    { trainingXp: -1 },
    { xpTenths: [0] },
    { xpTenths: Array(12).fill(10) },
    { trainingXp: 3.3 },
  ]) {
    expect(() => parseBackup(JSON.stringify({ ...fresh(), ...bad }))).toThrow();
  }
});
test("Normal is beatable with the original party and the dragon breath hits four knights", () => {
  const save = fresh();
  for (let i = 0; i < stages.length; i++) {
    expect(simulate(save, i, () => 0.5).won).toBe(true);
    victory(save, "Campaign", i);
  }
  const battle = simulate(fresh(), 0, () => 0.5, "Dragon");
  expect(battle.ids).toHaveLength(13);
  expect(
    battle.frames
      .find((f) => f.actor === 12)
      ?.change.slice(0, 4)
      .every((n) => n < 0),
  ).toBe(true);
  expect(battle.won).toBe(true);
});

test("Burn adds stacks, ticks before an action, decays and credits only lost HP to Ashwing", () => {
  let stacked = false,
    fatal = false;
  for (let hunt = 0; hunt < 15; hunt++) {
    const { frames } = simulate(fresh(), hunt, () => 0.5, "Dragon", null);
    expect(frames[0].burn).toEqual([0, 0, 0, 0, 0]);
    for (let k = 1; k < frames.length; k++) {
      const prev = frames[k - 1],
        frame = frames[k];
      const victim = frame.change.findIndex((c) => c < 0);
      if (frame.burnTick) {
        const stacks = prev.burn[victim];
        expect(stacks).toBeGreaterThan(0);
        const loss = Math.min(
          prev.hp[victim],
          Math.round(frames[0].hp[victim] * 0.03 * stacks),
        );
        expect(frame.change[victim]).toBe(-loss);
        expect(frame.totals[4].dealt - prev.totals[4].dealt).toBe(loss);
        expect(frame.totals[victim].taken - prev.totals[victim].taken).toBe(
          loss,
        );
        if (frame.hp[victim]) {
          expect(frame.burn[victim]).toBe(stacks - 1);
          expect(frames.slice(k + 1).find((f) => !f.tick)?.actor).toBe(victim);
        } else {
          fatal = true;
          expect(frame.burn[victim]).toBe(0);
          expect(frames.slice(k + 1).some((f) => f.actor === victim)).toBe(
            false,
          );
        }
      } else if (frame.actor === 4 && frame.tick === "passive" && victim >= 0) {
        expect(frame.log).toContain("Last sentinel");
        expect(frame.burn[0]).toBe(frame.hp[0] ? prev.burn[0] : 0);
      } else if (frame.actor === 4) {
        for (let i = 0; i < 4; i++) {
          if (frame.change[i] < 0 && frame.hp[i]) {
            if (prev.burn[i] > 0) stacked = true;
            expect(frame.burn[i]).toBe(
              prev.burn[i] + (frame.round % 3 === 1 ? 2 : 1),
            );
          }
        }
      }
    }
  }
  expect(stacked).toBe(true);
  expect(fatal).toBe(true);
  expect(
    simulate(fresh(), 0).frames.every((f) => f.burn.every((n) => n === 0)),
  ).toBe(true);
});
