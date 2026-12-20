import { it, expect } from "vitest";
import {
  startWorld,
  makeBattle,
  finishBattle,
  scoutClash,
  avoidClash,
} from "../src/kingdom/world";
import {
  rally,
  rallyOptions,
  rallyOrder,
  recordRetreat,
  planRecovery,
} from "../src/kingdom/rally";
import { selectArmy, left, disband } from "../src/kingdom/armies";
import { home } from "../src/kingdom/realms";
import { xpAtLevel } from "../src/game";

const start = () => startWorld(0, false, false, undefined, "River", 2, true);
for (const s of [0, 1] as const) {
  it(
    "offers a real routed company recovery, applies the field order once and respects ownership for ruler " +
      s,
    () => {
      const w = start(),
        p = w.sides[s],
        r = w.sides[1 - s];
      r.save.xp.fill(xpAtLevel(r.save, 30));
      w.pending = { type: "field", at: 19, attacker: 0 };
      const fight = makeBattle(w, w.pending, () => 0.4);
      while (fight.turn) fight.advance();
      finishBattle(w, fight);
      expect(p.position).toBe(home[s]);
      expect(rallyOptions(w, s, 0)?.wounded).toHaveLength(4);
      expect(rally(w, s, 0, "drill")).toBe(false);
      expect(rally(w, s ? 0 : 1, 0, "surgeons")).toBe(false);
      p.save.gold = 240;
      p.save.ore = 3;
      expect(rally(w, s, 0, "surgeons")).toBe(false);
      p.save.ore = 4;
      expect(rally(w, s, 0, "surgeons")).toBe(true);
      expect(p.save.gold).toBe(0);
      expect(p.save.ore).toBe(0);
      expect(left(p)).toBe(0);
      expect(p.save.team.every((id) => !p.hurt[id])).toBe(true);
      const copy = structuredClone(w);
      copy.day++;
      copy.sides[s].moves = 2;
      expect(rally(copy, s, 0, "drill")).toBe(false);
      const patrol = makeBattle(copy, { type: "neutral", at: 19, attacker: s });
      expect(patrol.frames.some((f) => f.log === "Hire surgeons")).toBe(false);
      copy.pending = { type: "field", at: 19, attacker: 0 };
      const next = makeBattle(copy, copy.pending, () => 0.4);
      const opening = next.frames.find((f) => f.log === "Hire surgeons")!;
      expect(opening.statuses[4 * s].map((e) => e.kind)).toEqual(
        expect.arrayContaining(["regen", "haste"]),
      );
      expect(opening.statuses[4 * (1 - s)].map((e) => e.kind)).not.toContain(
        "regen",
      );
      while (next.turn) next.advance();
      finishBattle(copy, next);
      expect(rallyOrder(copy, s)).toBeUndefined();
    },
  );
  it("shares one weekly rally across companies for ruler " + s, () => {
    const w = start(),
      p = w.sides[s];
    recordRetreat(w, s);
    p.hurt[p.save.team[0]] = w.day + 2;
    p.companies = [{ id: 1, team: [6, 7], position: home[s], moves: 2 }];
    selectArmy(w, s, 1);
    recordRetreat(w, s);
    p.save.gold = 240;
    p.save.ore = 4;
    w.road!.ceremony = { side: s === 1 ? 0 : 1, dawn: w.day + 3 };
    planRecovery(w, s);
    expect(rallyOrder(w, s, 0)?.order).toBe("surgeons");
    expect(rallyOrder(w, s, 1)).toBeUndefined();
    expect(p.nextRally).toBe(8);
    expect(left(p)).toBe(250);
    expect(p.save.gold).toBe(0);
    expect(left(p.companies![0])).toBe(250);
    w.day += 5;
    expect(rallyOrder(w, s, 1)).toBeUndefined();
    expect(rally(w, s, 1, "drill")).toBe(false);
    w.day = 7;
    recordRetreat(w, s);
    expect(rally(w, s, 1, "drill")).toBe(false);
    w.day++;
    expect(rally(w, s, 1, "drill")).toBe(true);
    expect(left(p)).toBe(125);
    expect(p.nextRally).toBe(15);
  });
}
it("charges the correct reserve company and clears its order when disbanded", () => {
  const w = start(),
    p = w.sides[0];
  p.companies = [{ id: 1, team: [6, 7], position: home[0], moves: 2 }];
  selectArmy(w, 0, 1);
  recordRetreat(w, 0);
  selectArmy(w, 0, 0);
  expect(rally(w, 0, 1, "drill")).toBe(true);
  expect(left(p)).toBe(250);
  expect(left(p.companies![0])).toBe(125);
  expect(rallyOrder(w, 0)).toBeUndefined();
  p.companies![0].moves = 2;
  expect(disband(w, 0, 1)).toBe(true);
  expect(p.retreats![1]).toBeUndefined();
});
it("warns about a recent rematch but lifts that caution with support or a new captain", () => {
  const w = start(),
    [p, r] = w.sides;
  r.position = 19;
  p.position = 19;
  r.save = structuredClone(p.save);
  recordRetreat(w, 0);
  expect(scoutClash(w, 0, 19)?.risk).toBe("Even match");
  expect(avoidClash(w, 0, 19)).toBe(true);
  p.companies = [{ id: 1, position: 19, team: [6, 7], moves: 2 }];
  expect(avoidClash(w, 0, 19)).toBe(false);
  p.companies = [];
  r.save.team.reverse();
  expect(scoutClash(w, 0, 19)?.rematch).toBeUndefined();
  r.save.team.reverse();
  w.day += 7;
  expect(scoutClash(w, 0, 19)?.rematch).toBeUndefined();
});
it("rejects orders outside the refuge, past the deadline and outside Grand Ironhold", () => {
  const w = start(),
    p = w.sides[0];
  recordRetreat(w, 0);
  p.position = 20;
  expect(rally(w, 0, 0, "drill")).toBe(false);
  p.position = home[0];
  w.day += 3;
  expect(rally(w, 0, 0, "drill")).toBe(false);
  for (const other of [
    startWorld(0),
    startWorld(1, false, false, undefined, "River", 2, true),
  ]) {
    recordRetreat(other, 0);
    expect(other.sides[0].retreats).toBeUndefined();
  }
});

import { settle, turnSteps } from "../src/kingdom/world";
for (const side of [0, 1] as const) {
  it(
    "keeps defender health by knight across company changes and resets it at the next command phase for " +
      side,
    () => {
      const w = start(),
        p = w.sides[side],
        r = w.sides[1 - side];
      p.save.xp.fill(xpAtLevel(p.save, 12));
      r.save.xp.fill(xpAtLevel(r.save, 8));
      if (!side) p.save.team[3] = 5;
      p.position = 19;
      w.pending = { type: "field", at: 19, attacker: side ? 0 : 1 };
      const f = makeBattle(w, w.pending, () => 0.46);
      while (f.turn) f.advance();
      expect(f.won).toBe(!side);
      const end = f.frames.at(-1)!;
      settle(w, f);
      const saved = structuredClone(w);
      const hp = saved.sides[side].fieldHealth!;
      for (const [index, id] of p.save.team.entries()) {
        const slot = index + side * 4;
        expect(hp[id]).toBeCloseTo(
          Math.max(0.25, end.hp[slot] / f.units[slot].hp),
        );
      }
      expect(Object.values(hp).some((x) => x! < 1)).toBe(true);
      expect(r.fieldHealth).toBeUndefined();
      saved.sides[side].save.team.reverse();
      const again = makeBattle(saved, {
        type: "field",
        at: 19,
        attacker: side ? 0 : 1,
      });
      for (const [index, id] of saved.sides[side].save.team.entries()) {
        const slot = index + side * 4;
        expect(again.frames[0].hp[slot]).toBe(
          Math.round(hp[id]! * again.units[slot].hp),
        );
      }
      const patrol = makeBattle(saved, {
        type: "neutral",
        at: 28,
        attacker: side,
      });
      expect(patrol.frames[0].hp[0]).toBe(patrol.units[0].hp);
      saved.day = 2;
      const it = turnSteps(saved);
      it.next();
      expect(saved.sides[side].fieldHealth).toBeDefined();
      for (const _ of it) {
        /* rival musters on day two */
      }
      expect(saved.sides[side].fieldHealth).toBeUndefined();
    },
  );
}
