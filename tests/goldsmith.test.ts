import { test, expect } from "vitest";
import {
  attributes,
  fresh,
  enhance,
  equip,
  makeTreasure,
  type Save,
} from "../src/game";
import { parseBackup } from "../src/backup";
import { randomFor } from "../src/kingdom/land";
import { victory, dungeons } from "../src/modes";
import { recut, reroll, storeKit, wearKit } from "../src/forge";
import {
  validJewel,
  designs,
  makeJewel,
  awardJewel,
  jewelProgress,
  nextJewel,
} from "../src/gems";
const restore = (s: Save) => parseBackup(JSON.stringify(s));

test("the fourth win adds both bonuses alongside ordinary loot, with one counter across halls", () => {
  const s = restore(fresh());
  victory(s, "Tower", 0);
  victory(s, "Campaign", 0);
  expect(s.goldsmith).toBeUndefined();
  for (const h of dungeons) victory(s, h, 0);
  expect(jewelProgress(s)).toEqual("Twin Adders · next victory");
  s.goldsmith!.target = "vigil";
  const after = restore(s);
  victory(after, "Dragon", 0);
  expect(after.gear.length).toBe(9);
  expect(after.gear[0].slot).toBeLessThan(7);
  expect(after.gear[1].treasure).toBe("signet");
  expect(after.gear[2]).toMatchObject({ tier: 3, jewel: "vigil" });
  expect(restore(after).goldsmith).toEqual({ wins: 4, target: "vigil" });
  expect(s.gear).toEqual(after.gear.slice(3));
});
test("automatic selection fills missing pieces then cycles, with tier from the paying encounter", () => {
  const s = fresh();
  for (let i = 0; i < 48; i++) {
    const key = nextJewel(s);
    const id = awardJewel(s, 2, undefined, () => 0);
    if (i % 4 === 3) {
      expect(s.gear[0]).toMatchObject({ id, tier: 2, jewel: key });
      expect(key).toBe(designs[Math.floor(i / 4) % 6]);
    } else expect(id).toBeUndefined();
  }
  expect(restore(s).gear.length).toBe(12);
});
test("all castings roll two legal cuts and enhance without adding random properties", () => {
  const s = fresh(),
    random = randomFor(9413);
  for (const key of designs)
    for (let i = 0; i < 90; i++) {
      const g = makeJewel(key, 2 + (i % 3), random);
      s.gold = 10000;
      const original = structuredClone(g.subs);
      for (let n = 0; n < 16; n++) enhance(s, g);
      expect(validJewel(g)).toBe(true);
      expect(g.subs).toEqual(original.map(([k, v]) => [k, v + 4]));
    }
});
test("a targeted cut preserves its partner, slot, saved kit and lock. Illegal cuts cost nothing", () => {
  const s = fresh(),
    g = makeJewel("adder", 4, () => 0);
  s.gear = [makeTreasure("signet", 4), g];
  g.locked = true;
  for (const item of s.gear) equip(s, item, 0);
  storeKit(s, 0, "A");
  s.ore = 16;
  expect(g.subs).toEqual([
    [0, 3],
    [1, 3],
  ]);
  const before = structuredClone(s);
  for (const k of [1, 3, 5, -1, 8, 2.4])
    expect(recut(s, g.id, 0, k)).toBeUndefined();
  reroll(s, g.id, 1);
  expect(s).toEqual(before);
  expect(recut(s, g.id, 0, 4, () => 0)).toEqual([4, 2]);
  expect(recut(s, g.id, 0, 4, () => 0)).toEqual([4, 3]);
  expect(recut(s, g.id, 1, 7)).toBeUndefined();
  expect(s.gold).toBe(before.gold - 400);
  expect(s.ore).toBe(0);
  expect(attributes(s, 0).crit - attributes(before, 0).crit).toBeCloseTo(3);
  equip(s, g, null);
  const r = restore(s);
  wearKit(r, 0, "A");
  expect(r.gear[1]).toEqual({
    ...before.gear[1],
    subs: [
      [4, 3],
      [1, 3],
    ],
  });
  expect(r.gear[1].slot).toBe(8);
});
test("perfect cuts cannot be improved or charged, invalid backups cannot inject extra powers", () => {
  const s = fresh(),
    g = makeJewel("laurel", 4, () => 0.9999);
  s.gear = [g];
  s.ore = 12;
  expect(recut(s, g.id, 0, 7)).toBeUndefined();
  expect(s.ore).toBe(12);
  for (const diff of [
    {
      subs: [
        [6, 12],
        [7, 10],
      ],
    },
    {
      subs: [
        [1, 10],
        [3, 4],
      ],
    },
    { treasure: "signet" },
    { slot: 8 },
    { jewel: "constructor" },
    { roll: 2 },
    { tier: 5 },
  ]) {
    expect(() =>
      restore({ ...s, gear: [{ ...g, ...diff } as typeof g] }),
    ).toThrow(/equipment/);
  }
  expect(() => restore({ ...s, goldsmith: { wins: -1 } })).toThrow(/goldsmith/);
});
