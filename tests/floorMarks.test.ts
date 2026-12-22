import { expect, test } from "vitest";
import { floorMarks } from "../src/arena/vault";
import { fieldTrial, vaultTrial } from "../src/trialParty";
import { randomFor } from "../src/kingdom/land";
import { trialRune } from "../src/contests";

test("Fresh snapshots can reuse the same paint until a tactical marking changes", () => {
  const frame = fieldTrial(randomFor(0), true).frames[0];
  const v = frame.vault!,
    riders = frame.riders!;
  const key = floorMarks(v, riders);
  expect(floorMarks(structuredClone(v), structuredClone(riders))).toBe(key);
  expect(
    floorMarks(
      v,
      riders.map((r) => ({ ...r, locked: true })),
    ),
  ).toBe(key);
  expect(
    floorMarks(
      v,
      riders.map((r) => ({ ...r, column: 0 })),
    ),
  ).not.toBe(key);
  expect(
    floorMarks(
      v,
      riders.map((r) => ({ ...r, relief: true })),
    ),
  ).not.toBe(key);
  expect(floorMarks(v)).not.toBe(key);
  const line = v.line!;
  const rune = trialRune(10);
  const withRune = { ...v, line: { ...line, rune } };
  expect(floorMarks(withRune, riders)).not.toBe(key);
  expect(
    floorMarks(
      { ...v, line: { ...line, rune: { ...rune, cell: rune.cell + 1 } } },
      riders,
    ),
  ).not.toBe(floorMarks(withRune, riders));
  for (const patch of [
    { positions: v.positions.slice().reverse() },
    { line: { ...line, facing: line.facing.map((a) => a + 0.2) } },
    { line: { ...line, watching: line.watching.map((b) => !b) } },
    { line: { ...line, water: [3] } },
    { line: { ...line, storm: [4] } },
    { line: { ...line, heights: [2] } },
    { line: { ...line, objective: 17 } },
    { wall: { closed: true, attackFromLeft: true } },
  ])
    expect(floorMarks({ ...v, ...patch }, riders)).not.toBe(key);
});
test("Vault marks follow hazards and cover even when the danger array stays the same", () => {
  const v = vaultTrial(randomFor(0)).frames[0].vault!;
  const key = floorMarks(v);
  expect(floorMarks({ ...v, positions: v.positions.slice().reverse() })).toBe(
    key,
  );
  for (const patch of [
    { broken: [2] },
    { basalt: [] },
    { blaze: [7] },
    { oil: [] },
    { danger: [21] },
    { inferno: true },
    { omen: "Whiteout" as const },
  ])
    expect(floorMarks({ ...v, ...patch })).not.toBe(key);
});
