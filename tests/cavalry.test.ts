import { test, expect } from "vitest";
import { fieldTrial, siegeTrial } from "../src/trialParty";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { muster } from "../src/kingdom/armies";
import { makeBattle } from "../src/kingdom/world";
import { home } from "../src/kingdom/realms";
import { randomFor } from "../src/kingdom/land";
import {
  chargeTargets,
  deployRiders,
  openLane,
  readLane,
  reviewRide,
} from "../src/cavalry";
import { createBattle } from "../src/combat";
import { fresh } from "../src/game";

test("one free signal changes the current plan without changing the replay or consuming a move", () => {
  const f = fieldTrial(randomFor(4), true);
  const first = f.frames[0].riders!;
  expect(first.map((r) => r.arrival)).toEqual([2, 2]);
  const turn = f.turn;
  const signal = { column: 1, relief: true };
  const count = f.frames.length;
  expect(() => f.advance({ signal: { ...signal, column: 4 } })).toThrow(
    /column/,
  );
  f.advance({ signal });
  expect(f.turn).toBe(turn);
  expect(f.frames).toHaveLength(count + 1);
  expect(first[0].locked).toBe(false);
  expect(f.frames.at(-1)?.riders?.[0]).toMatchObject({
    ...signal,
    locked: true,
  });
  expect(() => f.advance({ signal })).toThrow(/cavalry/);
  expect(() => fieldTrial().advance({ signal })).toThrow(/cavalry/);
  while (f.turn) f.advance();
  const rides = f.frames.filter((x) => x.ride);
  expect(rides.map((x) => x.round)).toEqual([2, 2, 4]);
  expect(rides.find((x) => x.ride!.friendly)?.ride).toMatchObject(signal);
  expect(rides[2].ride!.leader).toBe(11);
  expect(f.frames.at(-1)!.round).toBeLessThan(40);
});
test("charges stop at the first braced defender from either flank, skipping fallen units", () => {
  const f = fieldTrial(randomFor(13), true);
  const b = {
    ...f.frames[0].vault!,
    positions: [1, 10, 19, 28, 2, 11, 20, 29],
  };
  const hp = [10, 10, 10, 10, 0, 10, 10, 10];
  const [ours, theirs] = f.frames[0].riders!;
  expect(chargeTargets(b, hp, { ...ours, column: 2 }, (i) => i === 6)).toEqual({
    targets: [5],
    stoppedAt: 20,
  });
  expect(
    chargeTargets(b, hp, { ...theirs, column: 1 }, (i) => i === 2),
  ).toEqual({ targets: [3], stoppedAt: 19 });
  expect(
    chargeTargets(b, hp, { ...ours, column: 1, relief: true }, () => true)
      .targets,
  ).toEqual([0, 1, 2, 3]);
  expect(openLane(siegeTrial(true, "Ram").frames[0].vault!, 4)).toBe(false);
  expect(openLane(b, 9)).toBe(false);
  expect(openLane(b, -1)).toBe(false);
  expect(
    deployRiders(
      b,
      [2, 2, 5, 4, 0, 10, 10, 10],
      hp.map(() => 10),
      ours,
      2,
    ),
  ).toMatchObject({ relief: true, column: 1 });
});
test("relief restores wounded allies in the selected column at the end of round two", () => {
  const f = createBattle(fresh(), 0, randomFor(33), "Campaign", null, {
    foes: [5, 4, 6, 7],
    boss: false,
    lv: 1,
    skirmish: true,
    initialHealth: [0.5, 0.5, 0.5, 0.5],
    tactics: { terrain: "High ground", slots: [1, 3, 2, 5] },
    orders: [
      {
        friendly: true,
        label: "Riders",
        effects: ["guard"],
        turns: 2,
        riders: { leader: 8, friendly: true, effect: "guard", size: 4 },
      },
    ],
    bonus: () => ({ health: 3, attack: 0.5 }),
  });
  const col = f.frames[0].vault!.positions[0] % 9;
  f.advance({ signal: { column: col, relief: true } });
  while (f.turn && !f.frames.some((x) => x.ride)) f.advance({ guard: true });
  const arrival = f.frames.find((x) => x.ride)!;
  expect(arrival.round).toBe(2);
  expect(arrival.change[0]).toBeGreaterThan(0);
  expect(arrival.change.slice(4).every((v) => v === 0)).toBe(true);
});
for (const size of ["grand", "epic"] as const)
  test(size + " reinforcements require a nearby reserve company", () => {
    const w = newCampaign(0, size, false, "Ember");
    const p = w.sides[0];
    const duel = (at: number) =>
      makeBattle(w, { type: "field", at, attacker: 0 }, randomFor(33));
    expect(duel(home[0]).frames[0].riders).toBeUndefined();
    p.castleTier = 2;
    p.save.roster.push(8);
    expect(muster(w, 0, [8])).toBe(true);
    expect(duel(home[0]).frames[0].riders).toEqual([
      expect.objectContaining({ leader: 8, arrival: 2, friendly: true }),
    ]);
    expect(duel(home[1]).frames[0].riders).toBeUndefined();
  });

test("Signal forecasts respect Blight, shields, immortality and fallen fighters", () => {
  const frame = fieldTrial(randomFor(13), true).frames[0];
  const board = { ...frame.vault!, positions: [1, 10, 19, 28, 2, 11, 20, 29] };
  const hp = [10, 0, 100, 95, 10, 10, 10, 0],
    max = hp.map(() => 100);
  const order = { ...frame.riders![0], size: 4, column: 2, relief: false };
  const statuses = hp.map(() => [] as (typeof frame.statuses)[number]);
  const status = { source: 1, turns: 1 };
  statuses[0].push({ ...status, kind: "rot" });
  statuses[4].push({ ...status, kind: "shield", capacity: 30 });
  statuses[5].push({ ...status, kind: "immortal" });
  const relief = readLane(board, hp, max, statuses, order, {
    column: 1,
    relief: true,
  });
  expect(relief).toMatchObject({ targets: [0, 2, 3], critical: 1, hits: 2 });
  expect(relief.value).toBeCloseTo(
    0.12 * 2.8 + 0.05 * (order.effect === "regen" ? 2.4 : 1.32),
  );
  expect(readLane(board, hp, max, statuses, order, order)).toMatchObject({
    targets: [4, 5, 6],
    hits: 2,
    lethal: 1,
  });
  expect(reviewRide(board, hp, max, statuses, order)).toBe(order);
  hp[6] = 0;
  const revised = reviewRide(board, hp, max, statuses, order);
  expect(revised).toMatchObject({
    column: 1,
    relief: true,
    locked: true,
    redirected: true,
  });
  expect(order.locked).toBe(false);
  expect(reviewRide(board, hp, max, statuses, revised)).toBe(revised);
  const closed = {
    ...board,
    positions: [4, 13, 22, 31, 2, 11, 20, 29],
    basalt: [40],
  };
  expect(reviewRide(closed, hp, max, statuses, order)).toBe(order);
});

test("Auto signals once before actors move and preserves the earlier replay", () => {
  const f = fieldTrial(randomFor(0), true);
  const initial = structuredClone(f.frames[0].riders);
  while (f.turn?.round === 1) f.advance();
  const start = f.frames.find(
    (s) => s.round === 2 && s.log.startsWith("New signals"),
  );
  expect(start?.actor).toBe(-1);
  expect(start?.riders?.[0]).toMatchObject({ locked: true, redirected: true });
  expect(f.frames[0].riders).toEqual(initial);
  while (f.turn) f.advance();
  expect(
    f.frames.filter((s) => s.round === 2 && s.log.startsWith("New signals")),
  ).toHaveLength(1);
  const ride = f.frames.find((s) => s.round === 2 && s.ride?.friendly)?.ride;
  expect(ride).toMatchObject(start!.riders![0]);
});
test("A manual commander keeps the second round signal available", () => {
  const f = fieldTrial(randomFor(0), true);
  f.advance({ guard: true });
  while (f.turn?.round === 1) f.advance();
  const current = f.frames.at(-1)!.riders!;
  expect(current[0]).toEqual(f.frames[0].riders![0]);
  expect(current[0].locked).toBe(false);
  f.advance({ signal: { column: 1, relief: true } });
  expect(f.frames.at(-1)!.riders![0]).toMatchObject({
    column: 1,
    relief: true,
    locked: true,
  });
});
