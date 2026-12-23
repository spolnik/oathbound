import { test, expect } from "vitest";
import {
  overheadBox,
  placeOverhead,
  type OverheadBox,
} from "../src/arena/overhead";

test("a third bar stays clear of both earlier stacks, even at the ceiling", () => {
  const boxes: OverheadBox[] = [];
  for (const top of [40, 4, 26]) {
    placeOverhead(overheadBox(), boxes, 390, 400, 60, top, 68, 32);
  }
  expect(boxes.map((b) => b.top)).toEqual([40, 4, 76]);
});

test("in a narrow gap the number moves aside and reserves its full rise", () => {
  const boxes: OverheadBox[] = [];
  placeOverhead(overheadBox(), boxes, 390, 120, 195, 4, 90, 54);
  placeOverhead(overheadBox(), boxes, 390, 120, 195, 62, 90, 54);
  for (let i = 0; i < 2; i++)
    placeOverhead(overheadBox(), boxes, 390, 120, 195, 40, 52, 28, true);
  expect(boxes.slice(2).map((b) => b.x)).toEqual([120, 270]);
});

test("group impact stays inside both screen edges with crowded effect rows", () => {
  const boxes: OverheadBox[] = [];
  for (const x of [1, 389, 1, 389])
    placeOverhead(overheadBox(), boxes, 390, 400, x, 375, 69, 54);
  for (const x of [1, 389, 1, 389])
    placeOverhead(overheadBox(), boxes, 390, 400, x, 350, 90, 22, true);
  for (const [i, b] of boxes.entries()) {
    expect(b.x - b.half).toBeGreaterThanOrEqual(4);
    expect(b.x + b.half).toBeLessThanOrEqual(386);
    expect(b.bottom).toBeLessThanOrEqual(396);
    expect(
      boxes
        .slice(0, i)
        .every(
          (a) =>
            a.bottom <= b.top ||
            b.bottom <= a.top ||
            Math.abs(a.x - b.x) >= a.half + b.half,
        ),
    ).toBe(true);
  }
});

test("breathing does not swap a label between two equally clear gaps", () => {
  const hit = overheadBox();
  const bar = overheadBox();
  function draw(y: number, hold: boolean) {
    const boxes: OverheadBox[] = [];
    placeOverhead(bar, boxes, 390, 400, 150, y, 60, 32);
    placeOverhead(hit, boxes, 390, 400, 150, 106, 52, 20, true, hold);
    return hit.top;
  }
  expect(draw(100, false)).toBe(76);
  expect(draw(99, true)).toBe(76);
  expect(draw(90, true)).toBe(126);
  expect(draw(100, true)).toBe(136);
});
