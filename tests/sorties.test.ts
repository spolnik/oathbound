import { it, expect } from "vitest";
import { adventures } from "../src/kingdom/adventures";
import { emptyBook, startWorld, type Chronicle } from "../src/kingdom/world";
import {
  embark,
  party,
  previewSortie,
  canRest,
  makeCamp,
  options,
  challenge,
  sortieBattle,
  settleSortie,
  seals,
  storeSortie,
  gifts,
  type Path,
  type Sortie,
} from "../src/kingdom/sorties";
const mill = adventures[0];
function resolve(r: Sortie) {
  const f = sortieBattle(r);
  while (f.turn) f.advance();
  return f;
}
it.each(adventures)(
  "offers two legal companies and both opening blessings on all $title paths",
  (t) => {
    expect(t.companions).toContain(t.ward);
    expect(new Set(t.endings).size).toBe(2);
    for (const captain of t.captains) {
      const start = embark(t, captain);
      expect(new Set(party(start)).size).toBe(4);
      expect(options(start)).toEqual(t.roads[0]);
      for (const stop of [...t.roads.flat(), t.last]) {
        expect(stop.foes.length).toBeGreaterThan(0);
        expect(stop.foes.length).toBeLessThanOrEqual(4);
        expect(stop.foes.some((id) => party(start).includes(id))).toBe(false);
      }
      for (const a of [0, 1] as const)
        for (const b of [0, 1] as const) {
          const last: Sortie = { ...start, route: [a, b] };
          expect(options(last)).toEqual([t.last]);
          expect(challenge(last, 1)).toBe(last);
          const f = sortieBattle(challenge(last, 0));
          const frame = f.frames[f.openingStep];
          for (const boon of gifts(last))
            for (const statuses of frame.statuses.slice(0, 4))
              expect(statuses).toContainEqual(
                expect.objectContaining({ kind: boon.boon, turns: 2 }),
              );
        }
    }
  },
);
it("commits the chosen road, restores the battle from its seed and carries wounds across fights", () => {
  const r = embark(mill, 10, false, 313716);
  expect(() => embark(mill, 3)).toThrow();
  expect(() => sortieBattle(r)).toThrow();
  const q = challenge(r, 0);
  expect(challenge(q, 1)).toBe(q);
  const f = sortieBattle(q);
  expect(settleSortie(q, f)).toBe(q);
  while (f.turn) f.advance();
  expect(resolve(JSON.parse(JSON.stringify(q))).frames).toEqual(f.frames);
  expect(settleSortie(challenge(r, 1), f).route).toEqual([]);
  const next = settleSortie(q, f);
  expect(next.route).toEqual([0]);
  expect(next.hp[2]).toBeLessThan(1);
  expect(next.hp[2]).toBeCloseTo(f.frames.at(-1)!.hp[2] / f.units[2].hp + 0.25);
  const nextFight = sortieBattle(challenge(next, 1));
  expect(nextFight.frames[0].hp[2]).toBeCloseTo(
    next.hp[2] * nextFight.units[2].hp,
    0,
  );
  expect(canRest(next)).toBe(true);
  expect(canRest(challenge(next, 1))).toBe(false);
  expect(canRest({ ...next, iron: true })).toBe(false);
  const healed = makeCamp(next);
  expect(healed.hp).toEqual([1, 1, 1, 1]);
  expect(canRest({ ...healed, hp: next.hp })).toBe(false);
});
it("keeps a campaign and other rides untouched and counts each victory once", () => {
  const original: Chronicle = {
    ...emptyBook(),
    last: 0,
    games: { 0: startWorld(0) },
    discovered: [7],
  };
  const other = embark(adventures[1], 9);
  let book = storeSortie(original, other);
  function win(branch: Path, iron: boolean) {
    let run = embark(mill, 10, iron, 313716);
    book = storeSortie(book, run);
    for (const b of [0, branch, 0] as const) {
      const q = challenge(run, b);
      book = storeSortie(book, q);
      run = settleSortie(q, resolve(q));
      book = storeSortie(book, run);
    }
    expect(run.result).toBe("won");
    expect(seals(run)).toBe(3);
    expect(seals({ ...run, protected: false, rested: true })).toBe(1);
    expect(options(run)).toEqual([]);
    expect(challenge(run, 0)).toBe(run);
    book = storeSortie(book, structuredClone(run));
  }
  win(1, true);
  win(0, false);
  win(0, false);
  expect(book.adventures?.mill).toMatchObject({
    victories: 3,
    seals: 3,
    endings: [1, 0],
    iron: true,
  });
  expect(book.adventures?.names?.run).toBe(other);
  expect(book.games).toBe(original.games);
  expect(book.last).toBe(0);
  expect(book.discovered).toEqual([7]);
  expect(original.adventures).toBeUndefined();
});
it("defeat closes the road and awards nothing", () => {
  const start = embark(adventures[1], 9, true, 313716);
  const q = challenge({ ...start, hp: [0.01, 0.01, 0.01, 0.01] }, 0);
  const loss = settleSortie(q, resolve(q));
  expect(loss.result).toBe("lost");
  expect(canRest(loss)).toBe(false);
  expect(seals(loss)).toBe(0);
  expect(
    storeSortie(storeSortie(emptyBook(), q), loss).adventures?.names,
  ).toMatchObject({ victories: 0, seals: 0, endings: [] });
});

it.each(adventures)(
  "scouts every road in $title without consuming the ride or altering the opening",
  (t) => {
    for (const captain of t.captains)
      for (const iron of [false, true]) {
        const run = embark(t, captain, iron, 777);
        const slots = [5, 3, 1, 2];
        for (const route of [[], [1], [1, 0]] as Path[][]) {
          const ride: Sortie = {
            ...run,
            route,
            slots,
            engine: "Catapult",
            hp: [1, 0.65, 0.25, 1],
          };
          for (const branch of options(ride).keys()) {
            const before = structuredClone(ride);
            const plan = previewSortie(ride, branch as Path);
            const pending = challenge(ride, branch as Path);
            const fight = sortieBattle(JSON.parse(JSON.stringify(pending)));
            const first = fight.frames[0];
            expect(ride).toEqual(before);
            expect(fight.ids).toEqual(plan.ids);
            expect(first.vault).toMatchObject({
              positions: plan.board.positions,
              danger: plan.board.danger,
              basalt: plan.board.basalt,
              oil: plan.board.oil,
            });
            expect(first.vault?.wall).toEqual(plan.board.wall);
            expect(first.vault?.line?.objective).toEqual(
              plan.board.line?.objective,
            );
            expect(first.vault?.omen).toEqual(plan.omen);
            expect(first.hp[2]).toBeCloseTo(fight.units[2].hp * 0.25, 0);
            if (plan.ids[4] === 16) {
              expect(first.vault?.line).toBeUndefined();
              expect(first.vault?.danger.length).toBeGreaterThan(0);
            } else {
              expect(first.vault?.line).toBeDefined();
              expect(first.slots?.slice(0, 4)).toEqual(slots);
            }
            if (route.length === 2 && t.last.ground === "Battlements") {
              expect(first.siege).toMatchObject({
                engine: "Catapult",
                force: 47,
                gate: iron ? 160 : 120,
              });
            } else expect(first.siege).toBeUndefined();
          }
        }
      }
  },
);
it("restores preset-only rides, ignores invalid custom deployments and keeps changes local to a ride", () => {
  const old: Sortie = {
    ...embark(mill, 10),
    formation: "Flanks",
    route: [0, 1],
  };
  const fallback = previewSortie(old, 0);
  expect(fallback.field.siege?.engine).toBe("Ram");
  expect(previewSortie({ ...old, slots: [0, 0, 2, 3] }, 0).formation).toEqual(
    fallback.formation,
  );
  const a = previewSortie(old, 0, [4, 3, 5, 0], "Catapult");
  expect(a.field.siege?.engine).toBe("Catapult");
  expect(a.board.positions).not.toEqual(fallback.board.positions);
  expect(previewSortie(old, 0).board.positions).toEqual(
    fallback.board.positions,
  );
});
