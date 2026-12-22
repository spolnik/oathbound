import { test, expect } from "vitest";
import { attackGuide } from "../src/reach";
import { maneuver, skirmish, sight } from "../src/skirmish";
import { distance, paths, attackRange } from "../src/vault";
import { fieldTrial, fordTrial } from "../src/trialParty";
import { randomFor } from "../src/kingdom/land";
import { roles } from "../src/game";

test("the highlighted hexes match actual post-move targeting", () => {
  for (const trial of [fordTrial, fieldTrial]) {
    const f = trial(randomFor(22)),
      turn = f.turn!,
      board = f.frames.at(-1)!.vault!;
    for (const to of turn.moves!) {
      const moved = trial(randomFor(22));
      moved.advance({ walk: to });
      for (let i = 4; i < f.ids.length; i++) {
        const role = roles[f.ids[turn.actor]];
        const guide = attackGuide(board, turn, role, 0, i);
        expect(guide.tiles.includes(to)).toBe(
          moved.turn!.options[0].targets.includes(i),
        );
        expect(guide.away).toBe(
          distance(board.positions[turn.actor], board.positions[i]),
        );
      }
    }
  }
});
test("distinguish rock cover, distance, height and taunt", () => {
  const f = fieldTrial(randomFor(5)),
    turn = f.turn!,
    board = f.frames.at(-1)!.vault!;
  board.positions[turn.actor] = 20;
  board.positions[4] = 24;
  board.positions[5] = 25;
  board.basalt = [22];
  const inspect = (role: string) => attackGuide(board, turn, role, 0, 4);
  expect(inspect("Ranger").reason).toBe("Rock blocks shot");
  expect(inspect("Guardian")).toMatchObject({
    reason: "Out of range",
    limit: 1,
    away: 4,
  });
  expect(attackRange(board.line, 12, "Ranger")).toBe(6);
  board.basalt = [];
  turn.taunting = [5];
  turn.options[0].targets = [5];
  expect(inspect("Ranger").reason).toBe("Taunted");
  for (const cell of inspect("Ranger").tiles)
    expect(sight(board, cell, 25, "Ranger")).toBe(false);
});
test("melee stages behind a living ally when a fallen unit closes the second pass", () => {
  const board = skirmish({
    terrain: "High ground",
    goal: { type: "Break", status: "Open", target: 4 },
    slots: [1, 3, 2, 5, 1, 3, 2, 5],
  });
  board.positions = [12, 2, 31, 30, 13, 5, 32, 21];
  const hp = [754, 611, 0, 632, 399, 591, 615, 0];
  const options = paths(board, 6, hp);
  const cell = maneuver(board, 6, "Reaver", options, [0, 1, 3], undefined, hp);
  expect(options.has(cell)).toBe(true);
  expect(distance(cell, 13)).toBe(1);
});
test("Auto closes for an immediate melee strike whenever a route permits it", () => {
  for (let n = 1; n <= 50; n++) {
    const f = fordTrial(randomFor(n));
    while (f.turn) {
      const turn = f.turn,
        a = turn.actor,
        start = f.frames.length;
      const check =
        attackRange(f.frames.at(-1)!.vault!.line, 0, roles[f.ids[a]]) === 1 &&
        !turn.options[0].targets.length &&
        turn.firing!.length;
      f.advance();
      if (check) {
        const walk = f.frames.slice(start).find((x) => x.actor === a && x.walk);
        expect(walk).toBeDefined();
        expect(turn.firing).toContain(walk!.walk!.at(-1));
      }
    }
  }
});
