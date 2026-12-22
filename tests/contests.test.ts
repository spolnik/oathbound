import { test, expect } from "vitest";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { makeBattle } from "../src/kingdom/world";
import { randomFor } from "../src/kingdom/land";
import { landmarks } from "../src/kingdom/renown";
import { opposition } from "../src/kingdom/trials";
import { createBattle } from "../src/combat";
import { fresh } from "../src/game";
import { trialRune, rotateRune, towerStrength } from "../src/contests";

function setup(arena = false, cell = 12) {
  return createBattle(fresh(), 0, randomFor(14), "Campaign", null, {
    foes: [5, 4, 6, 7],
    boss: false,
    lv: 1,
    skirmish: true,
    tactics: { terrain: "High ground", slots: [1, 3, 2, 5] },
    rune: { ...trialRune(41, arena ? 2 : undefined), cell },
    bonus: () => ({ health: 4, attack: 0.5 }),
  });
}
test("a knight occupying the rune gains a company shield and retains the attacking action", () => {
  const f = setup(),
    start = f.frames[0].vault!.line!.rune!;
  expect(f.turn?.moves).toContain(start.cell);
  const actor = f.turn!.actor;
  f.advance({ walk: start.cell });
  expect(f.turn?.actor).toBe(actor);
  while (f.turn && !f.frames.some((x) => x.capture)) f.advance({ guard: true });
  const capture = f.frames.find((x) => x.capture)!;
  expect(capture.round).toBe(2);
  expect(capture.affected).toEqual([0, 1, 2, 3]);
  expect(
    capture.statuses
      .slice(0, 4)
      .every((list) => list.some((s) => s.kind === "shield" && s.turns === 2)),
  ).toBe(true);
  expect(capture.vault!.line!.rune).toMatchObject({ round: 5 });
  expect(capture.vault!.line!.rune!.cell).toBeGreaterThan(26);
  expect(start).toMatchObject({ round: 2, cell: 12 });
  expect(capture.capture).toEqual(start);
  expect(capture.goal).toBeUndefined();
});
test("rotation avoids a corpse and does not change older snapshots", () => {
  const f = setup(),
    b = f.frames[0].vault!,
    r = b.line!.rune!;
  const dead = { ...b, positions: [32, ...b.positions.slice(1)] };
  const next = rotateRune(r, dead, [0, 1, 1, 1, 1, 1, 1, 1]);
  expect(next.cell).not.toBe(32);
  expect(r.cell).toBe(12);
});
test("the Tower claims missed pulses, while the Arena needs a living occupant", () => {
  for (const arena of [false, true]) {
    const f = setup(arena, 9);
    while (f.turn && !f.frames.some((x) => x.capture))
      f.advance({ guard: true });
    const capture = f.frames.find((x) => x.capture)!;
    expect(capture.vault!.positions).not.toContain(9);
    expect(capture.affected).toEqual(arena ? [] : [4, 5, 6, 7]);
  }
});
test("the five tower wings and all arena circuits use distinct runes, only in large campaigns", () => {
  const w = newCampaign(0, "grand", false, "Ember");
  for (const venue of [0, 1]) {
    const effects = new Set<string>();
    for (let step = 1; step <= 100; step++) {
      const trial = { venue, step };
      const preview = opposition(w, 0, trial);
      const f = makeBattle(
        w,
        { trial, at: landmarks(0)[venue], type: "neutral", attacker: 0 },
        randomFor(step),
      );
      const first = f.frames[0];
      const rune = first.vault!.line!.rune!;
      expect(rune).toEqual(preview.rune);
      expect(first.vault!.basalt).not.toContain(rune.cell);
      expect(first.vault!.positions).not.toContain(rune.cell);
      effects.add(rune.effect);
    }
    expect(effects.size).toBe(5);
    expect(
      opposition(newCampaign(0, "renown", false), 0, { venue, step: 1 }).rune,
    ).toBeUndefined();
  }
});
test("the first ten floors keep their old scaling and the post-border ascent gets harder", () => {
  for (let n = 1; n <= 10; n++)
    expect(towerStrength(n)).toBeCloseTo(0.73 + n * 0.002);
  expect(towerStrength(100)).toBeGreaterThan(towerStrength(30));
  expect(towerStrength(50)).toBeGreaterThan(towerStrength(51));
});
