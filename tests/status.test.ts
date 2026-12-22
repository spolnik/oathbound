import { expect, test } from "vitest";
import {
  attributes,
  drop,
  fresh,
  names,
  isHero,
  difficulties,
  xpPerLevel,
} from "../src/game";
import { limit } from "../src/modes";
import { parseBackup } from "../src/backup";
import { createBattle, simulate } from "../src/combat";
import { kit, describe } from "../src/abilities";
import { signatures } from "../src/signatures";
import {
  applyEffect,
  badges,
  hasEffect,
  harmful,
  effects,
  effective,
  effectChance,
  type Status,
} from "../src/status";

test("every fighter gets exactly one distinctive signature with a legal aim", () => {
  expect(signatures).toHaveLength(names.length);
  expect(new Set(signatures.map((s) => s.name)).size).toBe(names.length);
  expect(new Set(signatures.map((s) => s.effect))).toEqual(
    new Set(Object.keys(effects)),
  );
  for (const [id, s] of signatures.entries()) {
    expect(kit(id).filter((move) => move.effect)).toEqual([s]);
    expect(harmful.has(s.effect!)).toBe(!s.healing);
    expect(describe(s)).toContain(effects[s.effect!][0]);
  }
});
test("old and new equipment round trip with separate point bonuses", () => {
  const save = fresh();
  const base = attributes(save, 1);
  const item = drop(0);
  if (item.weapon) item.weapon = "bow";
  item.owner = 1;
  delete item.affixes; // Historical four-stat item.
  item.subs = [];
  save.gear.push(item);
  const read = () => attributes(parseBackup(JSON.stringify(save)), 1);
  expect(read().accuracy).toBe(base.accuracy);
  item.subs = [
    [6, 7],
    [7, 4],
  ];
  expect(read()).toMatchObject({
    accuracy: base.accuracy + 7,
    resistance: base.resistance + 4,
  });
  item.subs = [[8, 1]];
  expect(read).toThrow();
});
test("opposing effects replace, matching effects refresh and poison is capped", () => {
  const list: Status[] = [];
  const unit = attributes(fresh(), 2);
  const add = (kind: Status["kind"], source = 3) =>
    applyEffect(list, { kind, turns: 2, source });
  add("guard");
  add("rend");
  add("rend", 4);
  expect(badges(list)).toEqual([["rend", 2]]);
  expect(effective(unit, list).def).toBeCloseTo(unit.def * 0.7);
  add("guard");
  add("focus");
  add("ward");
  add("haste");
  add("crit");
  add("weak");
  const live = effective(unit, list);
  expect(live.def).toBeCloseTo(unit.def * 1.35);
  expect(live.accuracy).toBe(unit.accuracy + 25);
  expect(live.resistance).toBe(unit.resistance + 30);
  expect(live.speed).toBeCloseTo(unit.speed * 1.3);
  expect(live.atk).toBeCloseTo(unit.atk * 0.8);
  expect(live.crit).toBe(unit.crit + 25);
  for (let i = 0; i < 6; i++) add("poison", i);
  expect(list.filter((s) => s.kind === "poison").map((s) => s.source)).toEqual([
    1, 2, 3, 4, 5,
  ]);
  expect(effectChance(80, 10)).toBe(100);
  expect(effectChance(35, 35)).toBe(90);
  expect(effectChance(10, 110)).toBe(20);
});
test("casting at full health affects all allies and expires after their own actions", () => {
  const b = createBattle(fresh(), 0, () => 0.5, "Dragon", null);
  expect(b.turn?.actor).toBe(1);
  b.advance({ skill: 2, target: 2 });
  expect(b.frames[1].affected).toEqual([0, 1, 2, 3]);
  expect(b.frames[1].statuses[1][0]).toMatchObject({ kind: "focus", turns: 2 });
  while (b.turn && b.turn.round <= 3) b.advance({ skill: 0, target: 4 });
  const counts = b.frames
    .filter((f) => f.actor === 1 && f.skill)
    .map((f) => f.statuses[1].find((s) => s.kind === "focus")?.turns);
  expect(counts).toEqual([2, 1, undefined]);
});
test("resisting protects against the status without preventing direct damage", () => {
  const save = fresh();
  save.team = [19, 0, 2, 3];
  const b = createBattle(save, 0, () => 0.999, "Dragon", null);
  b.advance({ skill: 2, target: 4 });
  const cast = b.frames[1];
  expect(cast.resisted).toEqual([4]);
  expect(cast.change[4]).toBeLessThan(0);
  expect(cast.statuses[4]).toEqual([]);
});
test("two poisons from different casters tick twice and credit their own damage", () => {
  const save = fresh();
  save.team = [19, 24, 0, 3];
  const b = createBattle(save, 0, () => 0.5, "Dragon", null);
  while (b.turn && b.turn.round <= 2) {
    const { round, options } = b.turn;
    const skill =
      round === 1 && options.at(-1)?.skill.poison ? options.length - 1 : 0;
    b.advance({ skill, target: 4 });
  }
  const ticks = b.frames.filter((f) => f.tick === "poison");
  expect(ticks).toHaveLength(2);
  for (const frame of ticks) {
    const previous = b.frames[b.frames.indexOf(frame) - 1];
    expect(frame.change[4]).toBe(-Math.round(1440 * 0.16));
    for (const i of [0, 1])
      expect(frame.totals[i].dealt - previous.totals[i].dealt).toBeCloseTo(
        115,
        0,
      );
  }
  expect(ticks[1].statuses[4]).toEqual([]);
});
test("counterattacks resolve after a hit, once per defender and never off a tick", () => {
  const save = fresh();
  save.team = [0, 1, 2, 8];
  const b = createBattle(save, 0, () => 0.5, "Dragon", null);
  while (b.turn && b.turn.round === 1)
    b.advance(
      b.turn.actor === 3 ? { skill: 2, target: 0 } : { skill: 0, target: 4 },
    );
  const counters = b.frames.filter((f) => f.counter);
  expect(counters.map((f) => f.actor)).toEqual([0, 1, 2, 3]);
  expect(counters.every((f) => f.change[4] < 0)).toBe(true);
});
test("immortality floors fatal damage until the protected unit acts", () => {
  const save = fresh();
  save.team = [11, 1, 2, 3];
  save.gear = [{ ...drop(0), owner: 11, main: 0, subs: [[3, 40]] }];
  const b = createBattle(save, 14, () => 0.01, "Dragon", null);
  expect(b.turn?.actor).toBe(0);
  b.advance({ skill: 3, target: 0 });
  const breath = b.frames.find((f) => f.actor === 4 && f.skill);
  expect(breath?.hp[0]).toBe(1);
  expect(breath?.hp.slice(1, 4)).toEqual([0, 0, 0]);
  expect(b.frames.at(-1)?.hp[0]).toBe(1);
  b.advance({ skill: 0, target: 4 });
  expect(
    b.frames.some((f) => f.log.includes("Grace of dawn") && f.hp[1] > 0),
  ).toBe(true);
  while (b.turn && b.turn.round <= 2) b.advance({ skill: 0, target: 4 });
  expect(b.frames.at(-1)?.hp[0]).toBe(0);
});
test("Auto credits actual healing and damage across encounters and never repeats turns", () => {
  let regen = false;
  for (const mode of ["Dragon", "Campaign", "Tower"] as const) {
    for (const stage of [0, 6, 14]) {
      const { frames } = simulate(fresh(), stage, () => 0.5, mode);
      const actions = new Set<string>();
      const healed = frames[0].hp.map(() => 0);
      for (const f of frames) {
        if (f.skill) {
          const k = f.actor + "-" + f.round;
          expect(actions.has(k)).toBe(false);
          actions.add(k);
        }
        if (f.tick === "regen") {
          regen = true;
          expect(f.change[f.affected[0]]).toBeGreaterThan(0);
        }
        for (const i of f.hp.keys()) {
          healed[i] += Math.max(0, f.change[i] ?? 0);
          expect(f.hp[i]).toBe(frames[0].hp[i] - f.totals[i].taken + healed[i]);
          if (!f.hp[i])
            expect(hasEffect(f.statuses[i], "immortal")).toBe(false);
        }
        expect(f.totals.reduce((n, t) => n + t.dealt - t.taken, 0)).toBe(0);
        expect(f.totals.reduce((n, t) => n + t.healing, 0)).toBe(
          healed.reduce((a, b) => a + b, 0),
        );
      }
    }
  }
  expect(regen).toBe(true);
});

test("all fighters have two different recorded lines and their own voice settings", async () => {
  const { readFile } = await import("node:fs/promises");
  const cast: { name: string; voice: string; lines: string[] }[] = JSON.parse(
    await readFile("art/voices.json", "utf8"),
  );
  expect(cast.map((c) => c.name)).toEqual(names);
  expect(new Set(cast.map((c) => c.voice)).size).toBe(names.length);
  const clips = new Set<string>();
  for (const [id, entry] of cast.entries()) {
    expect(entry.lines).toHaveLength(2);
    expect(entry.lines[0]).not.toBe(entry.lines[1]);
    for (const take of [0, 1]) {
      const bytes = await readFile("public/voices/" + id + "-" + take + ".mp3");
      expect(bytes.length).toBeGreaterThan(3000);
      clips.add(bytes.toString("base64"));
    }
  }
  expect(clips.size).toBe(2 * names.length);
});

// Exercise the real encounter lists. A priority change can silently starve a
// signature even if all its targeting and cooldown rules pass in isolation.
test("Auto uses every signature across mixed parties and all encounters", () => {
  const recruits = names.map((_, id) => id).filter(isHero);
  const cast = new Set<number>();
  const applied = new Set<string>();
  let seed = 43;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let n = 0; n < 16; n++) {
    const save = fresh();
    save.difficulty = n % difficulties.length;
    save.xp.fill(2 * n * xpPerLevel);
    for (const mode of [
      "Campaign",
      "Tower",
      "Dragon",
      "Cathedral",
      "Necropolis",
      "Forge",
    ] as const) {
      for (let stage = 0; stage < limit(mode); stage++) {
        save.team = Array.from(
          { length: 4 },
          (_, j) => recruits[(4 * stage + n + j) % recruits.length],
        );
        const { ids, frames } = simulate(save, stage, random, mode);
        for (const f of frames) {
          if (f.skill?.effect) cast.add(ids[f.actor]);
          for (const list of f.statuses)
            for (const e of list) applied.add(e.kind);
        }
      }
    }
  }
  expect(names.filter((_, id) => !cast.has(id))).toEqual([]);
  expect(applied).toEqual(new Set(Object.keys(effects)));
});
