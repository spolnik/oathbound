import { expect, test } from "vitest";
import {
  fresh,
  makeGear,
  makeTreasure,
  xpAtLevel,
  maxLevel,
} from "../src/game";
import { depthRules, dungeons, encounter } from "../src/modes";
import { createBattle } from "../src/combat";
import { randomFor } from "../src/kingdom/land";
import { shieldHP } from "../src/status";
import { craft, powers } from "../src/forge";

function prepared() {
  const save = fresh();
  save.xp.fill(xpAtLevel(save, maxLevel));
  for (const owner of save.team) {
    for (const [slot, main] of [2, 0, 1, 1, 2, 3].entries()) {
      save.gear.push({
        ...makeGear(slot, [2, 2, 1, 1, 3, 3][slot], 5, 2),
        main,
        owner,
        plus: 12,
        subs: [],
      });
    }
  }
  return save;
}
test("opening eight depths preserve levels and boss rules, with a gentler final crypt", () => {
  const s = fresh();
  for (const mode of dungeons) {
    const levels = Array.from(
      { length: 10 },
      (_, i) => encounter(s, mode, i).lv,
    );
    expect(levels).toEqual([
      3,
      7,
      11,
      15,
      19,
      24,
      31,
      40,
      ...(mode === "Necropolis" ? [50, 57] : [54, 60]),
    ]);
    for (let i = 0; i < 8; i++)
      expect(depthRules(mode, i)).toEqual({
        frostbite: 0,
        vent: 8,
        hotVent: 10,
      });
  }
  for (const mode of [
    "Tower",
    "Dragon",
    "Campaign",
    "Expedition",
    "Necropolis",
  ] as const)
    expect(depthRules(mode, 9)).toEqual(depthRules(mode, 0));
});
for (const [stage, rate] of [
  [7, 0],
  [8, 4],
  [9, 6],
]) {
  test(
    "Whiteout accounts for frostbite and credits the caster at depth " +
      (stage + 1),
    () => {
      const f = createBattle(
        prepared(),
        stage,
        randomFor(83),
        "Cathedral",
        null,
      );
      while (f.turn) f.advance();
      const ticks = f.frames.filter((frame) => frame.tick === "freeze");
      expect(ticks.length).toBeGreaterThan(0);
      for (const frame of ticks) {
        const i = frame.actor,
          previous = f.frames[f.frames.indexOf(frame) - 1];
        expect(frame.log.includes("Frostbite")).toBe(rate > 0);
        const damage = Math.min(
          previous.hp[i],
          Math.max(
            0,
            Math.round((f.units[i].hp * rate) / 100) -
              shieldHP(previous.statuses[i]),
          ),
        );
        expect(previous.hp[i] - frame.hp[i]).toBe(damage);
        expect(frame.change[i]).toBe(damage ? -damage : 0);
        expect(frame.totals[4].dealt - previous.totals[4].dealt).toBe(damage);
        expect(frame.totals[i].taken - previous.totals[i].taken).toBe(damage);
      }
    },
  );
}
test("a Kingdoms field never inherits late Classic frostbite", () => {
  const f = createBattle(prepared(), 9, randomFor(83), "Cathedral", null, {
    foes: [65],
    lv: 54,
    boss: true,
    bonus: () => ({ health: 1, attack: 1 }),
  });
  while (f.turn) f.advance();
  expect(f.frames.some((row) => row.tick === "freeze")).toBe(true);
  expect(
    f.frames.some(
      (row) =>
        row.log.includes("Frostbite") || row.warning?.includes("Frostbite"),
    ),
  ).toBe(false);
});
test("the furnace meter follows direct hits, both phases, vent and reset", () => {
  for (const stage of [7, 8, 9]) {
    let high = false,
      low = false,
      vent = false,
      blast = false;
    for (let seed = 1; seed <= 10; seed++) {
      const f = createBattle(
        prepared(),
        stage,
        randomFor(seed * 1447),
        "Forge",
        null,
      );
      while (f.turn) f.advance();
      for (const [i, frame] of f.frames.entries()) {
        if (!frame.furnace) continue;
        const { hits, needed } = frame.furnace;
        const hot = frame.hp[4] * 2 <= f.units[4].hp;
        high ||= hot;
        low ||= !hot;
        expect(needed).toBe(stage + 1 + (hot ? 2 : 0));
        expect(frame.warning).toContain(hits + "/" + needed + " hits");
        if (["Furnace vented", "Crucible"].includes(frame.skill?.name ?? "")) {
          const previous = f.frames[i - 1].furnace!;
          expect(previous.imminent).toBe(true);
          const cooled = previous.hits >= previous.needed;
          expect(frame.skill?.name).toBe(
            cooled ? "Furnace vented" : "Crucible",
          );
          vent ||= cooled;
          blast ||= !cooled;
          expect(hits).toBe(0);
        }
      }
    }
    expect({ high, low, vent, blast }).toEqual({
      high: true,
      low: true,
      vent: true,
      blast: true,
    });
  }
});
test("every named weapon has a matching forge pair, affordable with dungeon ore", () => {
  for (const key of [
    "vesper",
    "rimewall",
    "coalheart",
    "sunderspark",
    "thornwake",
  ] as const) {
    const g = makeTreasure(key, 3);
    const s = { ...fresh(), ore: 12, gold: 200 };
    const gloves = craft(s, g.set, 3, 0)!;
    expect([1, 4, 5]).toContain(gloves.main);
    expect(powers([g, gloves]).pairs[g.set]).toBe(1);
    expect(s.ore + s.gold).toBe(0);
  }
});
