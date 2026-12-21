import { test, expect } from "vitest";
import { fresh, lootTable, weightedIndex, names } from "../src/game";
import {
  hardTrial,
  chooseTrial,
  encounter,
  progress,
  victory,
  frontier,
  gems,
} from "../src/modes";
import { parseBackup } from "../src/backup";
import { kit } from "../src/abilities";
import { motif, timbres } from "../src/motifs";
import { phrase } from "../src/skillAudio";
import { sideTotal } from "../src/Report";

test("Hard is gated per activity, persists separately and pays first and replay rewards once", () => {
  const s = fresh();
  for (const mode of ["Tower", "Dragon"] as const)
    expect(() => chooseTrial(s, mode, true)).toThrow();
  expect(() => parseBackup(JSON.stringify({ ...s, hardTower: 1 }))).toThrow();
  expect(() =>
    parseBackup(JSON.stringify({ ...s, dragonHard: true })),
  ).toThrow();
  s.tower = 100;
  chooseTrial(s, "Tower", true);
  expect(hardTrial(s, "Dragon")).toBe(false);
  expect(progress(s, "Tower")).toBe(0);
  expect(() => victory(s, "Tower", 1)).toThrow();
  const before = s.shards;
  victory(s, "Tower", 0);
  victory(s, "Tower", 0);
  expect(s.shards - before).toBe(165);
  expect(gems(9, true, true)).toBe(500);
  s.dragon = 15;
  chooseTrial(s, "Dragon", true);
  for (let i = 0; i < 15; i++) {
    expect(encounter(s, "Dragon", i).title).toContain("Black Ashwing");
    victory(s, "Dragon", i);
  }
  const restored = parseBackup(JSON.stringify(s));
  expect(progress(restored, "Tower")).toBe(1);
  expect(progress(restored, "Dragon")).toBe(15);
  expect(frontier(restored, "Dragon")).toBe(14);
  expect(restored.gear.filter((g) => !g.treasure && !g.jewel)).toHaveLength(15);
  expect(restored.gear.filter((g) => g.jewel)).toHaveLength(3);
  expect(restored.gear.filter((g) => g.treasure).length).toBeGreaterThanOrEqual(
    2,
  );
  expect(restored.hoard?.wins).toBe(15);
  expect(restored.tower).toBe(100);
  expect(restored.dragon).toBe(15);
  chooseTrial(restored, "Dragon", false);
  expect(encounter(restored, "Dragon", 0).title).toBe("Ashwing · Hunt 1");
  expect(progress(restored, "Tower")).toBe(1);
});
test("six challengers count toward the report on all 100 Hard floors", () => {
  const s = { ...fresh(), tower: 100, towerHard: true };
  const kings = new Set();
  for (let i = 0; i < 100; i++) {
    const { foes, boss } = encounter(s, "Tower", i);
    expect(foes).toHaveLength(6);
    expect(foes.every((id) => !!names[id])).toBe(true);
    if (boss) kings.add(foes[5]);
    victory(s, "Tower", i);
  }
  expect(kings).toEqual(new Set([51, 55, 59]));
  expect(s.hardTower).toBe(100);
  const totals = Array.from({ length: 10 }, (_, i) => ({
    dealt: i,
    healing: 0,
    taken: 0,
  }));
  expect(sideTotal(totals, 4)).toBe(39);
  expect(sideTotal(totals, 0)).toBe(6);
});
test("all 30 hunts pay the exact advertised odds with rising expected stars and rarity", () => {
  let last = 0,
    legend = 0;
  for (const hard of [false, true])
    for (let s = 0; s < 15; s++) {
      const odds = lootTable(s, hard);
      for (const weights of [odds.tiers, odds.rarities]) {
        expect(weights.reduce((a, b) => a + b, 0)).toBe(1000);
        const rolls = weights.map(() => 0);
        for (let n = 0; n < 1000; n++)
          rolls[weightedIndex(weights, () => (n + 0.5) / 1000)]++;
        expect(rolls).toEqual(weights);
      }
      const mean = odds.tiers.reduce((a, w, i) => a + (i + 1) * w, 0);
      expect(mean).toBeGreaterThanOrEqual(last);
      expect(odds.rarities[4]).toBeGreaterThan(legend);
      last = mean;
      legend = odds.rarities[4];
    }
  expect(lootTable(14).rarities[4]).toBe(16);
  expect(lootTable(14).tiers[5]).toBe(0);
  expect(lootTable(14, true).tiers[5]).toBe(120);
  expect(legend).toBe(52);
});
test("every cooldown has its own effect design and non-silent sound", () => {
  const keys = new Set<number>(),
    signals = new Set<string>();
  for (const id of names.keys()) {
    for (const skill of kit(id).slice(1)) {
      const m = motif(id, skill)!;
      expect(m, skill.name).toBeDefined();
      expect(timbres[m.kind]).toBeDefined();
      expect(keys.has(m.key)).toBe(false);
      keys.add(m.key);
      for (const hit of [false, true]) {
        const data = phrase(m, hit);
        expect(data.every(Number.isFinite)).toBe(true);
        expect(data.some((v) => Math.abs(v) > 0.045)).toBe(true);
        const signal = Array.from(
          { length: 96 },
          (_, j) => data[Math.floor(((j + 0.5) * data.length) / 96)],
        ).join(",");
        expect(signals.has(signal), skill.name).toBe(false);
        signals.add(signal);
      }
    }
  }
});
