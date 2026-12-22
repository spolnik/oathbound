import { shieldHP } from "../src/status";
import { it, expect } from "vitest";
import { fresh, xpAtLevel, type Save } from "../src/game";
import {
  adventureBattle,
  previewBattle,
  planBattle,
} from "../src/adventureTactics";
import { randomFor } from "../src/kingdom/land";
import { beginRun, settle } from "../src/expedition";
import { parseBackup } from "../src/backup";
import { deployHex } from "../src/skirmish";
import { limit, encounter, type Mode } from "../src/modes";
import { present } from "../src/routes";

function open(s: Save, mode: Mode, stage: number) {
  const preview = previewBattle(s, mode, stage);
  const f = adventureBattle(s, stage, randomFor(21 + stage), mode);
  const initial = f.frames[0].vault!;
  expect(initial).toBeDefined();
  expect(preview.board.positions).toEqual(initial.positions);
  expect(preview.board.danger).toEqual(initial.danger);
  expect(preview.board.basalt).toEqual(initial.basalt);
  expect(preview.board.line?.rune).toEqual(initial.line?.rune);
  expect(preview.board.wall).toEqual(initial.wall);
  const active = initial.positions.filter((c) => c >= 0);
  expect(new Set(active).size).toEqual(active.length);
  expect(active.every((c) => c < 45 && !initial.basalt.includes(c))).toBe(true);
  return f;
}
it("All 90 campaign stages open on the planned ground. Each fifth stage uses a working gate", () => {
  for (const d of [0, 1, 2]) {
    const s = fresh();
    s.difficulty = d;
    s.xp.fill(2900);
    for (let i = 0; i < 30; i++) {
      const f = open(s, "Campaign", i);
      expect(!!f.frames[0].siege).toBe(i % 5 === 4);
      if (i % 5 === 4) {
        while (f.turn) f.advance();
        expect(f.frames.some((x) => x.volley === "engine")).toBe(true);
        if (f.won) expect(f.frames.at(-1)?.siege?.gate).toBe(0);
      }
    }
  }
});
it("Each Tower floor has a rotating rune and one distinct position for every combatant", () => {
  const s = fresh();
  s.tower = 100;
  s.xp.fill(2900);
  for (const hard of [false, true]) {
    s.towerHard = hard;
    s.xp.fill(hard ? 2900 : 0);
    for (let n = 0; n < 100; n++) {
      const f = open(s, "Tower", n);
      const rune = f.frames[0].vault!.line!.rune!;
      expect(rune.tower).toBe(true);
      expect(f.ids.slice(4)).toEqual(encounter(s, "Tower", n).foes);
      expect(f.ids.length).toBe(hard ? 10 : n % 10 === 9 ? 7 : 8);
      if (n === 0) {
        while (f.turn) f.advance();
        expect(f.frames.some((x) => x.capture?.cell === rune.cell)).toBe(true);
        expect(rune.round).toBe(2);
      }
    }
  }
});
it("Formation and engine follow the same four riders through saves and party reordering", () => {
  const s = fresh();
  s.adventurePlan = {
    team: [...s.team],
    engine: "Catapult",
    slots: [4, 0, 1, 5],
  };
  const r = parseBackup(JSON.stringify(s));
  r.team.reverse();
  const f = open(r, "Campaign", 4);
  expect(f.frames[0].siege?.engine).toEqual("Catapult");
  expect(f.frames[0].vault!.positions.slice(0, 4)).toEqual(
    [5, 1, 0, 4].map((c) => deployHex(c)),
  );
  r.team[1] = 5;
  const baseline = { ...r, adventurePlan: undefined };
  expect(planBattle(r, "Campaign", 4).formation).toEqual(
    planBattle(baseline, "Campaign", 4).formation,
  );
  r.team = [0, 1, 2, 3];
  r.adventurePlan!.slots = [0, 0, 2, 3];
  expect(planBattle(r, "Campaign", 4).formation).toEqual(
    planBattle(fresh(), "Campaign", 4).formation,
  );
});

for (const mode of ["Dragon", "Cathedral", "Forge", "Necropolis"] as const)
  it(
    mode + " only places the current wave and predicts the final chamber",
    () => {
      const s = fresh();
      s.xp.fill(xpAtLevel(s, 30));
      if (mode === "Dragon") s.dragon = 15;
      for (let n = 0; n < limit(mode); n++) {
        open(s, mode, n);
        if (mode === "Dragon") {
          s.dragonHard = true;
          open(s, mode, n);
          s.dragonHard = false;
        }
      }
      const f = open(s, mode, 0);
      while (f.turn) f.advance();
      expect(f.won).toBe(true);
      for (const wave of [1, 2, 3]) {
        const frame = f.frames.find((x) => x.wave === wave)!;
        const board = frame.vault!;
        const expected = previewBattle(
          s,
          mode,
          0,
          undefined,
          undefined,
          wave,
        ).board;
        expect(board.positions).toEqual(expected.positions);
        expect(
          board.positions.every((c, i) => present(i, wave) === c >= 0),
        ).toBe(true);
        expect(board.danger).toEqual(expected.danger);
        if (wave === 3) expect(board.danger.length).toBeGreaterThan(0);
      }
    },
  );
for (const id of [16, 65, 66, 67, 60])
  it(
    "Expedition boss " +
      id +
      " respects the expedition lineup, fallen and spent lives",
    () => {
      const s = fresh();
      s.xp.fill(2900);
      beginRun(s, randomFor(71));
      const r = s.run!;
      r.floor = 2;
      r.map[2][0].foes =
        id === 60 ? [64, 60, 64] : id === 66 ? [66, 14, 12] : [id];
      r.health = [0, 0.65, 1, 1];
      r.spent = [0];
      r.blessings = [2, 6];
      s.team = [4, 5, 1, 2];
      const old = structuredClone(r);
      const f = open(s, "Expedition", 0);
      expect(f.ids.slice(0, 4)).toEqual(r.team);
      expect(f.frames[0].hp[0]).toBe(0);
      expect(f.frames[0].hp[1]).toBe(Math.round(f.units[1].hp * 0.65));
      if (id !== 60) {
        const b = f.frames[0].vault!;
        expect(b.danger).toContain(b.positions[1]);
      }
      while (f.turn) f.advance();
      expect(r).toEqual(old);
      expect(f.spent).toContain(0);
      const last = f.frames.at(-1)!;
      settle(
        s,
        0,
        f.won,
        last.hp,
        f.units.map((u) => u.hp),
        f.spent,
      );
      if (f.won) {
        expect(r.floor).toBe(3);
        expect(r.health[0]).toBe(0);
      } else expect(s.run).toBeUndefined();
    },
  );

it("Late Adventure hazards use the selected depth even with a tactical field", () => {
  const s = fresh();
  s.xp.fill(2900);
  s.gear = s.team.flatMap((owner) =>
    [2, 0, 1, 1, 2, 3, 1].map((main, slot) => ({
      id: owner + "-" + slot,
      owner,
      slot,
      main,
      set: [2, 2, 1, 1, 3, 3, 1][slot],
      tier: 6,
      rank: 3,
      plus: 16,
      subs: [] as [number, number][],
    })),
  );
  for (const depth of [8, 9]) {
    const charges = new Set<number>();
    let bites = 0;
    for (let i = 1; i <= 16; i++) {
      const forge = adventureBattle(s, depth, randomFor(i * 1447), "Forge");
      while (forge.turn) forge.advance();
      for (const row of forge.frames)
        if (row.furnace) charges.add(row.furnace.needed);
      const ice = adventureBattle(s, depth, randomFor(i * 1447), "Cathedral");
      while (ice.turn)
        ice.advance(
          ice.frames.at(-1)?.wave === 3 ? { guard: true } : undefined,
        );
      for (const [index, row] of ice.frames.entries()) {
        if (!row.log.includes("Frostbite")) continue;
        const max = ice.units[row.actor].hp;
        const prev = ice.frames[index - 1],
          hit = Math.max(
            0,
            Math.round((max * (depth === 8 ? 4 : 6)) / 100) -
              shieldHP(prev.statuses[row.actor]),
          );
        expect(Math.abs(row.change[row.actor])).toBe(
          Math.min(prev.hp[row.actor], hit),
        );
        bites++;
      }
    }
    expect(bites).toBeGreaterThan(0);
    expect(charges.has(3)).toBe(true);
    expect(charges.has(depth + 1)).toBe(true);
    expect(
      [...charges].every((n) => [3, depth + 1, depth + 3].includes(n)),
    ).toBe(true);
  }
});
