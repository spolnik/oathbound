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
    expect(s).toMatchObject({ cleared: 1, shards: 1310, gold: 1800 });
    expect(s.xp[0]).toBe(135);
    expect(s.gear).toHaveLength(2);
  });
});
describe("gear", () => {
  it("keeps unique legal stats through all enhancements", () => {
    const s = fresh();
    for (let n = 0; n < 150; n++) {
      const g = drop(n % 15);
      s.gold = 10000;
      for (let j = 0; j <= 16; j++) {
        expect(g.plus).toBe(j);
        expect(g.subs.length).toBe(Math.min(4, g.rank + Math.floor(j / 4)));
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
      expect(ranks[pulls[9].id]).toBe(i === 7 ? 4 : 3);
    }
    expect(s.legend).toBe(0);
    expect(s.gold).toBeGreaterThan(1500);
    expect(summon(s, 1)).toEqual([]);
  } finally {
    mock.mockRestore();
  }
});
import { parseBackup } from "../src/backup";
it("restores a populated save and rejects corrupt equipment and missing members", () => {
  const s = fresh();
  reward(s, 0);
  equip(s, s.gear[0], 0);
  expect(parseBackup(JSON.stringify(s))).toEqual(s);
  expect(() =>
    parseBackup(JSON.stringify({ ...s, team: [0, 0, 1, 1] })),
  ).toThrow();
  expect(() =>
    parseBackup(JSON.stringify({ ...s, gear: [...s.gear, ...s.gear] })),
  ).toThrow();
});
