import { expect, test, vi } from "vitest";
import { riverTrial } from "../src/kingdom/riverTrial";
import { randomFor } from "../src/kingdom/land";
import {
  endDay,
  makeBattle,
  finishBattle,
  march,
  navigation,
} from "../src/kingdom/world";
import type { TrialBuilder } from "../src/kingdom/riverTrial";

// Use the same command sequence as the map. Stop for every tactical battle.
function trial(builder: TrialBuilder, seed: number) {
  const roll = vi.spyOn(Math, "random").mockImplementation(randomFor(seed));
  try {
    const w = riverTrial("hobgoblin", builder);
    const at = w.wonder!.at;
    let fights = 0;
    for (let d = 0; d < 25 && w.wonder && w.winner === undefined; d++) {
      if (w.pending) {
        const f = makeBattle(w, w.pending);
        while (f.turn) f.advance();
        finishBattle(w, f);
        fights++;
      } else {
        const step =
          builder && w.sides[0].moves
            ? navigation(w, 0).plan(at)?.today.at(-1)
            : undefined;
        if (step === undefined || !march(w, 0, step)) endDay(w);
      }
    }
    expect(fights).toBeGreaterThan(0);
    return { w, at, fights };
  } finally {
    roll.mockRestore();
  }
}

test("Defend · survive the counterattack and finish at the seventh supplied dawn", () => {
  const { w, fights } = trial(0, 485);
  expect(fights).toBeGreaterThan(1);
  expect(w.day).toBe(43);
  expect(w.wonder?.complete).toBe(true);
  expect(w.winner).toBe(0);
});
test("Raid · the player can cross the river, defeat Darius and take the works", () => {
  const { w, at } = trial(1, 131);
  expect(w.map[at].owner).toBe(0);
  expect(w.wonder).toBeUndefined();
  expect(w.day).toBeLessThan(43);
});
test("Raid · the rival can outlast the first assault and finish construction", () => {
  const { w } = trial(1, 152);
  expect(w.winner).toBe(1);
  expect(w.wonder?.complete).toBe(true);
});

test("Challenge the court · capture the Golden Hart's works before either opponent wins", () => {
  const { w, at } = trial(2, 131);
  expect(w.map[at].owner).toBe(0);
  expect(w.wonder).toBeUndefined();
  expect(w.day).toBeLessThan(64);
});

test("Challenge the court · the Golden Hart can repel Darius and win if you wait", () => {
  const roll = vi.spyOn(Math, "random").mockImplementation(randomFor(301));
  try {
    const w = riverTrial("hobgoblin", 2);
    for (let i = 0; i < 7; i++) endDay(w);
    expect(w.day).toBe(64);
    expect(w.wonder?.complete).toBe(true);
    expect(w.winner).toBe(2);
  } finally {
    roll.mockRestore();
  }
});
