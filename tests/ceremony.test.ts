import { test, expect } from "vitest";
import { processional } from "../src/ceremony";

test("the procession shows each pull once and saves the rarest for last", () => {
  const draws = [0, 1, 2, 17, 2, 3, 7, 9, 10, 10];
  for (const wide of [true, false]) {
    const waves = processional(draws, wide);
    expect(waves.at(-1)).toEqual([3]);
    expect(waves.flat().sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(Math.max(...waves.map((w) => w.length))).toBe(wide ? 3 : 2);
  }
  expect(processional([11], false)).toEqual([[0]]);
});
