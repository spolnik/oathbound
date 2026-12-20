import { it, expect } from "vitest";
import { writeDispatch } from "../src/kingdom/dispatch";
import { charterWar } from "./charterWar";
import { fieldOrders, fortify } from "../src/kingdom/warfare";
import { encounterAt, makeBattle, finishBattle } from "../src/kingdom/world";
import { xpAtLevel, maxLevel } from "../src/game";
import {
  replacementSeat,
  charterTargets,
  charterCost,
  grantCharter,
  delegates,
  promiseSeat,
  successionDawn,
} from "../src/kingdom/crown";

for (const ruler of [0, 1] as const) {
  const sponsor = ruler ? 0 : 1;
  it(
    "makes independence binding after recapture and reload for ruler " + ruler,
    () => {
      const w = charterWar(ruler);
      const c = w.road!;
      const [a, b, d, fourth] = c.seats;
      expect(charterTargets(w, sponsor)).toEqual([a, b]);
      expect(grantCharter(w, sponsor, d)).toBe(false);
      w.map[a].trap = true;
      w.map[a].repairsUntil = 5;
      expect(grantCharter(w, sponsor, a)).toBe(true);
      expect(w.map[a]).toMatchObject({ owner: null, fortified: true });
      expect(w.map[a].trap).toBeUndefined();
      expect(w.map[a].repairsUntil).toBeUndefined();
      expect(w.sides[sponsor].save.gold).toBe(0);
      expect(c.ceremony).toBeUndefined();
      expect(c.pledges[ruler]).toEqual([b, d]);
      expect(w.log[0]).toContain(w.map[a].name);
      const copy = structuredClone(w);
      copy.sides[sponsor].save.gold = charterCost;
      copy.sides[ruler].wood = copy.sides[sponsor].wood = 10;
      copy.map[a].owner = ruler;
      expect(promiseSeat(copy, ruler, a)).toBe(false);
      copy.map[a].owner = sponsor;
      expect(promiseSeat(copy, sponsor, a)).toBe(true);
      copy.map[a].owner = ruler;
      copy.road!.pledges[ruler].push(fourth);
      copy.road!.ceremony = { side: ruler, dawn: 4 };
      expect(delegates(copy, ruler)).toHaveLength(3);
      expect(grantCharter(copy, sponsor, b)).toBe(false);
      expect(copy.sides[sponsor].save.gold).toBe(charterCost);
    },
  );
  it(
    "respects protected seats, a fourth vote and the treasury for ruler " +
      ruler,
    () => {
      const w = charterWar(ruler);
      const c = w.road!;
      const [a, b, d, fourth] = c.seats;
      w.map[a].fortified = true;
      c.escorts = { 0: { side: ruler, at: b } };
      expect(charterTargets(w, sponsor)).toEqual([]);
      delete c.escorts;
      expect(charterTargets(w, sponsor)).toEqual([b]);
      c.pledges[ruler].push(fourth);
      expect(delegates(w, ruler)).toHaveLength(4);
      expect(grantCharter(w, sponsor, b)).toBe(false);
      c.pledges[ruler].pop();
      w.sides[sponsor].save.gold--;
      expect(grantCharter(w, sponsor, b)).toBe(false);
      w.sides[sponsor].save.gold++;
      w.pending = { type: "field", at: d, attacker: sponsor };
      expect(grantCharter(w, sponsor, b)).toBe(false);
      delete w.pending;
      w.day = 4;
      expect(grantCharter(w, sponsor, b)).toBe(false);
      expect(w.sides[sponsor].save.gold).toBe(charterCost);
    },
  );
}
it("gives time to fortify before Darius pays the watch", () => {
  const w = charterWar(0),
    [a, b] = w.road!.seats;
  const defended = structuredClone(w);
  for (const state of [w, defended]) {
    state.day = 2;
    successionDawn(state, () => {});
    expect(state.road!.charters).toBeUndefined();
    expect(fortify(state, 0, a)).toBe(true);
    state.day = 3;
  }
  expect(fortify(defended, 0, b)).toBe(true);
  successionDawn(w, () => {});
  successionDawn(defended, () => {});
  expect(w.road!.charters?.[1]).toEqual({ day: 3, at: b });
  expect(w.sides[1].save.gold).toBe(0);
  expect(defended.road!.ceremony?.side).toBe(0);
  defended.day++;
  successionDawn(defended, () => {});
  expect(defended.winner).toBe(0);
});

it("requires a real battle to claim the free town and removes its watch on victory", () => {
  const w = charterWar(1),
    at = w.road!.seats[1];
  expect(grantCharter(w, 0, at)).toBe(true);
  for (const side of [0, 1] as const)
    expect(encounterAt(w, side, at)).toBe("neutral");
  const save = w.sides[0].save;
  save.xp.fill(xpAtLevel(save, maxLevel));
  const q = { type: "neutral" as const, attacker: 0 as const, at };
  w.pending = q;
  expect(fieldOrders(w, q, 0, false)).toContainEqual({
    friendly: false,
    label: "Free town watch",
    effects: ["shield", "guard"],
    turns: 2,
  });
  const f = makeBattle(w, q, () => 0.4);
  while (f.turn) f.advance();
  finishBattle(w, f);
  expect(w.map[at].owner).toBe(0);
  expect(w.map[at].fortified).toBeUndefined();
  expect(encounterAt(w, 0, at)).toBeUndefined();
});

it("sends a public mission to the third company, even with no scouting information", () => {
  const w = charterWar(1),
    c = w.road!;
  const [a, b, , town, e] = c.seats;
  w.day = 8;
  c.ceremony!.dawn = 11;
  writeDispatch(w, []);
  expect(w.dispatches![0]).toMatchObject({
    title: "A letter from the watch",
    target: a,
  });
  expect(grantCharter(w, 0, b)).toBe(true);
  w.map[town].owner = 0;
  w.map[e].owner = null;
  for (const id of c.supply[0]) w.map[id].owner = 0;
  w.sides[1].seen = [];
  expect(replacementSeat(w)).toBeUndefined();
  w.sides[1].companies = [{ id: 2, team: [2, 4], position: 10, moves: 2 }];
  expect(replacementSeat(w)).toBe(e);
  w.day = 15;
  writeDispatch(w, []);
  expect(w.dispatches![0]).toMatchObject({
    title: "The third company",
    target: e,
  });
  w.map[e].owner = 1;
  expect(replacementSeat(w)).toBe(town);
  c.pledges[1].push(e);
  w.sides[1].companies[0].position = e;
  expect(replacementSeat(w)).toBeUndefined();
});
it("avoids repeatedly escorting a lone vote when the other towns still need capturing", () => {
  const w = charterWar(1),
    c = w.road!;
  const [a, b, d, fourth, last] = c.seats;
  expect(grantCharter(w, 0, b)).toBe(true);
  for (const i of w.map[a].links) w.map[i].owner = 0;
  w.map[fourth].owner = 0;
  w.map[last].owner = 0;
  w.sides[1].companies = [{ id: 2, team: [2, 4], position: 10, moves: 2 }];
  expect(delegates(w, 1)).toEqual([d]);
  expect(replacementSeat(w)).toBe(fourth);
});
