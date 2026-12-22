import { describe, it, expect, vi } from "vitest";
import {
  fresh,
  drop,
  enhance,
  equip,
  attributes,
  mainValue,
  summon,
  ranks,
  reward,
} from "../src/game";
import { simulate } from "../src/combat";
describe("campaign", () => {
  it("starts with a winnable battle and never changes the save during playback", () => {
    const s = fresh();
    const battle = simulate(s, 0, () => 0.5);
    expect(battle.won).toBe(true);
    expect(battle.frames.at(-1)?.hp.slice(4)).toEqual([0, 0, 0, 0]);
    expect(s).toEqual(fresh());
  });
  it("replays grant smaller rewards and cannot skip a stage", () => {
    const s = fresh();
    expect(() => reward(s, 1)).toThrow();
    reward(s, 0);
    reward(s, 0);
    expect(s).toMatchObject({ cleared: 1, shards: 1200, gold: 1800 });
    expect(s.xp[0]).toBe(135);
    expect(s.gear).toHaveLength(0);
  });
});
describe("gear", () => {
  it("keeps unique legal stats through all enhancements", () => {
    const s = fresh();
    for (let n = 0; n < 150; n++) {
      const g = drop(n % 15);
      const count = g.subs.length;
      if (g.rank >= 2) {
        expect(count).toBeGreaterThanOrEqual(g.rank + 1);
        expect(count).toBeLessThanOrEqual(6);
      }
      s.gold = 10000;
      for (let j = 0; j <= 16; j++) {
        expect(g.plus).toBe(j);
        expect(g.subs.length).toBe(
          g.rank >= 2 ? count : Math.min(4, g.rank + Math.floor(j / 4)),
        );
        expect(new Set([g.main, ...g.subs.map((t) => t[0])]).size).toBe(
          g.subs.length + 1,
        );
        enhance(s, g);
      }
      expect(s.gold).toBe(3200);
    }
  });
  it("replaces slot, transfers and activates sets", () => {
    const s = fresh(),
      base = attributes(s, 0);
    const a = { ...drop(1), main: 1, slot: 0, subs: [], set: 1 };
    const b = { ...a, id: "b", slot: 1 };
    const c = { ...a, id: "c" };
    s.gear = [a, b, c];
    equip(s, a, 0);
    equip(s, b, 0);
    equip(s, c, 0);
    expect(a.owner).toBeNull();
    expect(attributes(s, 0).atk).toBe(
      Math.round(69 * 1.13 * (1 + (15 + mainValue(a) * 2) / 100)),
    );
    equip(s, c, 1);
    equip(s, b, null);
    expect(attributes(s, 0)).toEqual(base);
  });
});
it("enforces pity, converts duplicates, and prevents overspending", () => {
  const s = fresh();
  const mock = vi.spyOn(Math, "random").mockReturnValue(0.95);
  try {
    s.shards = 8000;
    for (let i = 0; i < 8; i++) {
      const pulls = summon(s, 10);
      expect(ranks[pulls[9].id]).toBe(i === 7 ? 4 : i % 2 ? 3 : 0);
      expect(s.epic).toBe(i % 2 ? 0 : 10);
    }
    expect(s.legend).toBe(0);
    expect(s.trainingXp).toBeGreaterThan(0);
    expect(summon(s, 1)).toEqual([]);
  } finally {
    mock.mockRestore();
  }
});
import { victory } from "../src/modes";
import { parseBackup } from "../src/backup";
it("restores a populated save and rejects corrupt equipment and missing members", () => {
  const s = fresh();
  reward(s, 0);
  victory(s, "Dragon", 0);
  equip(s, s.gear[0], 0);
  expect(parseBackup(JSON.stringify(s))).toEqual(s);
  expect(() =>
    parseBackup(JSON.stringify({ ...s, team: [0, 0, 1, 1] })),
  ).toThrow();
  expect(() =>
    parseBackup(JSON.stringify({ ...s, gear: [...s.gear, ...s.gear] })),
  ).toThrow();
});

import { withReserves } from "../src/game";
it("gives existing starter rosters a choice without changing their party", () => {
  const s = fresh();
  s.roster = s.team.slice();
  s.cleared = 4;
  const updated = withReserves(s);
  expect(updated.roster).toEqual([0, 1, 2, 3, 4, 5]);
  expect(updated.team).toEqual(s.team);
  expect(updated.xp[4]).toBe(400);
  expect(withReserves(updated)).toEqual(updated);
});
it("counts effective damage, including multi-target attacks, and healing per slot", () => {
  for (const stage of [0, 14]) {
    const { frames, won } = simulate(fresh(), stage, () => 0.5);
    expect(won).toBe(stage === 0);
    const totals = frames[0].hp.map(() => ({ dealt: 0, taken: 0, healing: 0 }));
    expect(frames[0].totals).toEqual(totals);
    frames.slice(1).forEach((frame, k) => {
      frame.hp.forEach((hp, i) => {
        const delta = hp - frames[k].hp[i];
        expect(frame.change[i]).toBe(delta);
        if (delta < 0) {
          totals[i].taken -= delta;
          totals[frame.actor].dealt -= delta;
        } else totals[frame.actor].healing += delta;
      });
      expect(frame.totals).toEqual(totals);
    });
    if (stage === 0) {
      expect(totals[3].healing).toBeGreaterThan(0);
      expect(totals.slice(0, 4).reduce((sum, t) => sum + t.dealt, 0)).toEqual(
        1020,
      );
    }
  }
});

it("tracks the current Taunt per side, clears it each round and never marks fallen units", () => {
  const save = fresh();
  save.team = [0, 5, 1, 3];
  const { frames } = simulate(save, 1, () => 0.5);
  const taunts = frames.filter(
    (f) => f.round === 1 && f.log.endsWith("Shield bash"),
  );
  expect(taunts.map((f) => f.actor)).toEqual([0, 1, 5]);
  expect(taunts[0].taunting).toEqual([0]);
  expect(taunts[1].taunting).toEqual([1]);
  expect(taunts[2].taunting).toEqual(expect.arrayContaining([1, 5]));
  expect(frames.find((f) => f.round === 2)?.taunting).toEqual([]);
  for (const frame of frames) {
    for (const slot of frame.taunting)
      expect(frame.hp[slot]).toBeGreaterThan(0);
  }
  const dragon = simulate(fresh(), 0, () => 0.5, "Dragon", null);
  const breath = dragon.frames.find((f) => f.log.endsWith("Furnace breath"))!;
  expect(breath.taunting).toEqual([0]);
  expect(breath.burn[0]).toBe(2);
  expect(dragon.frames.find((f) => f.burnTick)?.taunting).toEqual([]);
});
