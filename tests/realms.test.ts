import { test, expect, vi } from "vitest";
import {
  fresh,
  realmUnits,
  house,
  names,
  heroes,
  isHero,
  ranks,
  summon,
  unlocked,
  stages,
  xpSlots,
  drop,
  awardPartyXp,
} from "../src/game";
import { encounter, limit } from "../src/modes";
import { parseBackup } from "../src/backup";
import { simulate } from "../src/combat";

test("the three courts defend their castles in chapter order", () => {
  expect(new Set(names).size).toBe(68);
  expect(heroes).toHaveLength(43);
  expect(names.filter((_, i) => !isHero(i))).toHaveLength(25);
  expect(stages).toHaveLength(30);
  expect(limit("Dragon")).toBe(15);
  expect(limit("Tower")).toBe(100);
  const save = fresh();
  for (const [i, king] of [51, 55, 59].entries()) {
    const chapter = i + 3;
    const court = realmUnits.filter((u) => house[u.id] === chapter);
    const party = court.filter((u) => u.hero);
    const foes = court.filter((u) => !u.hero);
    expect(party).toHaveLength(10);
    expect(party.filter((u) => u.rank === 4)).toHaveLength(2);
    expect(foes.filter((u) => u.rank === 4)).toHaveLength(2);
    expect(foes.filter((u) => u.rank === 5).map((u) => u.id)).toEqual([king]);
    const seen = new Set<number>();
    for (let j = 0; j < 5; j++) {
      const stage = chapter * 5 + j;
      const battle = encounter(save, "Campaign", stage);
      expect(battle.chapter).toBe(chapter);
      expect(battle.boss).toBe(j === 4);
      expect(battle.foes.includes(king)).toBe(battle.boss);
      expect(new Set(battle.foes).size).toBe(4);
      battle.foes.forEach((id) => {
        expect(house[id]).toBe(chapter);
        seen.add(id);
      });
    }
    expect(foes.every((u) => seen.has(u.id))).toBe(true);
  }
});
test("the complete expanded summon pool uses stable IDs and excludes royal defenders", () => {
  expect(realmUnits.map((u) => u.id)).toEqual(
    Array.from({ length: 41 }, (_, i) => i + 19),
  );
  for (const field of ["full", "face"] as const)
    expect(new Set(realmUnits.map((u) => String(u[field]))).size).toBe(41);
  const rng = vi.spyOn(Math, "random");
  try {
    for (const [rank, roll] of [0.8, 0.4, 0.1, 0.04, 0.01, 0].entries()) {
      const pool = heroes.filter((id) => ranks[id] === rank);
      for (const [index, id] of pool.entries()) {
        rng
          .mockReturnValueOnce(roll)
          .mockReturnValueOnce((index + 0.5) / pool.length);
        expect(summon(fresh(), 1)[0].id).toBe(id);
      }
    }
  } finally {
    rng.mockRestore();
  }
});
test.each([12, 18])(
  "a legacy %i-column save retains earned difficulties, XP and fractional progress",
  (length) => {
    const old = {
      ...fresh(),
      xp: Array(length).fill(1600),
      xpTenths: Array(length).fill(7),
      cleared: 15,
      hardCleared: 15,
      nightmareCleared: 3,
      difficulty: 2,
    };
    const save = parseBackup(JSON.stringify(old));
    expect(save.xp).toHaveLength(xpSlots);
    expect(save.xp.slice(0, length)).toEqual(old.xp);
    expect(save.xpTenths?.slice(0, length)).toEqual(old.xpTenths);
    expect(save.xpTenths?.[48]).toBe(0);
    expect([1, 2].every((d) => unlocked(save, d))).toBe(true);
    expect(unlocked({ ...fresh(), cleared: 15 }, 1)).toBe(false);
    expect(parseBackup(JSON.stringify(save))).toEqual(save);
    expect(() =>
      parseBackup(JSON.stringify({ ...old, cleared: 16 })),
    ).toThrow();
  },
);
test("mixed parties retain gear and XP across backup and can fight their own counterparts", () => {
  const save = fresh();
  save.team = [27, 37, 43, 48];
  save.roster.push(...save.team);
  const item = drop(8);
  if (item.weapon) item.weapon = "axe";
  save.gear = [{ ...item, owner: 48 }];
  awardPartyXp(save, 2600.5);
  const restored = parseBackup(JSON.stringify(save));
  expect(restored).toEqual(save);
  for (const d of [0, 1, 2]) {
    restored.difficulty = d;
    for (let i = 15; i < 30; i++) {
      const battle = simulate(restored, i, () => 0.5);
      expect(battle.ids).toHaveLength(8);
      expect(battle.frames.at(-1)!.hp.every(Number.isFinite)).toBe(true);
    }
  }
});
