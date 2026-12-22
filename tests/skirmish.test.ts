import { test, expect } from "vitest";
import { skirmish, flank, bearing, screened, sight } from "../src/skirmish";
import { fieldTrial } from "../src/trialParty";
import { paths, distance } from "../src/vault";
import { roles } from "../src/game";
import { randomFor } from "../src/kingdom/land";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { makeBattle } from "../src/kingdom/world";
const ridge = () =>
  skirmish({
    terrain: "High ground",
    goal: { type: "Break", status: "Open", target: 4 },
    slots: [1, 3, 2, 5, 1, 3, 2, 5],
  });
test("formation, sight, guard interception, height and facing", () => {
  const b = ridge();
  expect(b.positions).toEqual([20, 1, 38, 37, 24, 7, 42, 43]);
  expect(sight(b, 20, 24, "Ranger")).toBe(false);
  expect(sight(b, 2, 8, "Ranger")).toBe(false);
  expect(sight(b, 11, 17, "Ranger")).toBe(false);
  expect(sight(b, 12, 17, "Ranger")).toBe(true);
  expect(sight(b, 20, 21, "Reaver")).toBe(true);
  expect(sight(b, 20, 23, "Reaver")).toBe(false);
  expect(flank(b, 23, 4)).toBe(0);
  expect(flank(b, 25, 4)).toBe(40);
  b.line.facing[4] = bearing(24, 25);
  expect(flank(b, 23, 4)).toBe(40);
  expect(flank(b, 14, 4)).toBe(20);
  b.positions[6] = 25;
  expect(screened(b, 0, 6, (i) => i === 4)).toBe(true);
  expect(screened(b, 0, 6, () => false)).toBe(false);
  b.basalt = [];
  expect(sight(b, 20, 24, "Ranger")).toBe(true);
  expect(sight(b, 2, 8, "Ranger")).toBe(true);
});
test("cannot walk through contact, spend a move twice or strike through pillars", () => {
  const b = ridge();
  b.positions[4] = 22;
  b.basalt = [];
  expect(
    paths(
      b,
      0,
      b.positions.map(() => 100),
    ).has(23),
  ).toBe(false);
  const f = fieldTrial(randomFor(44));
  expect(f.reposition(0)).toBe(false);
  expect(f.turn?.actor).toBe(1);
  expect(() => f.advance({ skill: 0, target: 4 })).toThrow();
  const cell = f.turn!.firing![0];
  f.advance({ walk: cell });
  expect(f.turn!.options[0].targets.length).toBeGreaterThan(0);
  expect(() => f.advance({ walk: cell })).toThrow();
  expect(f.frames[0].vault!.positions[1]).toBe(1);
  expect(f.frames.at(-1)!.vault!.positions[1]).toBe(cell);
});
test("watch interrupts motion once, without consuming the next turn", () => {
  const f = fieldTrial(randomFor(37));
  expect(f.turn!.watch).toBe(true);
  f.advance({ walk: 3 });
  f.advance({ guard: true });
  while (f.turn && f.turn.round === 1) f.advance();
  const shots = f.frames.filter(
    (x) => x.log.includes("Overwatch") && x.counter && x.actor === 1,
  );
  expect(shots.length).toBe(1);
  const shot = shots[0],
    last = f.frames[f.frames.indexOf(shot) - 1];
  expect(last.walk).toBeDefined();
  expect(last.vault!.line!.watching[1]).toBe(true);
  expect(shot.vault!.line!.watching[1]).toBe(false);
  expect(shot.affected).toEqual([last.actor]);
});
test("both armies maneuver and obey sight and range across the six realms", () => {
  for (let chapter = 0; chapter < 6; chapter++) {
    const w = newCampaign(
      chapter,
      chapter % 2 ? "grand" : "epic",
      false,
      "Ember",
    );
    for (const attacker of [0, 1] as const) {
      const f = makeBattle(
        w,
        { type: "field", attacker, at: 20 },
        randomFor(chapter + 1),
      );
      expect(f.skirmish).toBe(true);
      while (f.turn) f.advance();
      expect(f.frames.some((x) => x.walk && x.actor >= 4)).toBe(true);
      expect(f.frames.some((x) => x.walk && x.actor < 4)).toBe(true);
      for (const x of f.frames) {
        const board = x.vault!;
        expect(new Set(board.positions).size).toBe(f.ids.length);
        if (x.walk)
          for (let i = 1; i < x.walk.length; i++)
            expect(distance(x.walk[i - 1], x.walk[i])).toBe(1);
        if (x.skill && !x.skill.healing)
          for (const j of x.affected) {
            if (j < 4 === x.actor < 4) continue;
            expect(
              sight(
                board,
                board.positions[x.actor],
                board.positions[j],
                roles[f.ids[x.actor]],
              ),
            ).toBe(true);
          }
      }
    }
  }
});
test("AI duels converge on a winner", () => {
  let wins = 0,
    rounds = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const f = fieldTrial(randomFor(seed));
    while (f.turn) f.advance();
    wins += Number(f.won);
    rounds += f.frames.at(-1)!.round;
    expect(f.frames.at(-1)!.round).toBeLessThan(30);
  }
  expect(wins).toBeGreaterThan(20);
  expect(wins).toBeLessThan(60);
  expect(rounds / 60).toBeLessThan(18);
});
