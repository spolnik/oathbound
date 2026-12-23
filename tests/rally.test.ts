import { it, expect } from "vitest";
import {
  startWorld,
  makeBattle,
  finishBattle,
  endDay,
  settle,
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
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { xpAtLevel, makeGear, weaponFor, canEquip } from "../src/game";
import { maxRounds } from "../src/combat";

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

import { turnSteps } from "../src/kingdom/world";
for (const side of [0, 1] as const) {
  it(
    "keeps defender health by knight across company changes and resets it at the next command phase for " +
      side,
    () => {
      const w = start(),
        p = w.sides[side],
        r = w.sides[1 - side];
      p.save.xp.fill(xpAtLevel(p.save, side ? 14 : 12));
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

for (const attacker of [0, 1] as const) {
  it("lets the defender hold after 40 rounds against side " + attacker, () => {
    const w = start();
    for (const lord of w.sides) {
      lord.save.team = [3, 6, 11, 21];
      lord.save.xp.fill(xpAtLevel(lord.save, 30));
      lord.save.gear = [];
    }
    const at = 19;
    const routed = w.sides[attacker];
    routed.companies = [{ id: 1, position: at, moves: 2, team: [0, 1] }];
    w.pending = { type: "field", at, attacker };
    const f = makeBattle(w, w.pending, () => 0.46);
    // On a hex board healers can flank each other. Force a stalemate
    // so the test exercises the round limit regardless of targeting.
    for (const u of f.units) u.atk = 1;
    while (f.turn) f.advance();
    const last = f.frames.at(-1)!;
    expect(last).toMatchObject({ round: maxRounds, held: true });
    expect(f.won).toBe(attacker === 1);
    expect(last.hp.every((v) => v > 0)).toBe(true);
    settle(w, f);
    expect(routed.position).toBe(home[attacker]);
    const field = routed.retreats![0]!.lost!.field!;
    expect(field.allies).toBe(1);
    expect(field.remaining).toBeGreaterThan(60);
    expect(w.sides[1 - attacker].retreats?.[0]).toBeUndefined();
  });

  it(
    "remembers a failed supported attack for side " +
      attacker +
      " and revises the forecast when help arrives",
    () => {
      const w = start(),
        p = w.sides[attacker],
        r = w.sides[1 - attacker];
      const at = w.road!.seats[1];
      r.position = p.position = at;
      r.save = structuredClone(p.save);
      r.save.xp[r.save.team[0]] = xpAtLevel(r.save, 3);
      p.companies = [{ id: 1, position: at, team: [6, 7], moves: 2 }];
      recordRetreat(w, attacker, { allies: 1, remaining: 59 });
      expect(avoidClash(w, attacker, at)).toBe(false);
      recordRetreat(w, attacker, { allies: 1, remaining: 60 });
      const copy = JSON.parse(JSON.stringify(w));
      expect(scoutClash(copy, attacker, at)).toMatchObject({
        risk: "Outmatched",
        rematch: {
          failedSupport: true,
          supported: true,
          field: { remaining: 60 },
        },
      });
      expect(avoidClash(copy, attacker, at)).toBe(true);
      p.companies.push({ id: 2, position: at, team: [8, 9], moves: 2 });
      expect(avoidClash(w, attacker, at)).toBe(false);
      p.ambushes = [2];
      expect(avoidClash(w, attacker, at)).toBe(true);
      r.fieldHealth = Object.fromEntries(r.save.team.map((id) => [id, 0.5]));
      expect(avoidClash(w, attacker, at)).toBe(false);
      delete r.fieldHealth;
      r.ambushes = [0];
      expect(scoutClash(w, attacker, at)).toBeUndefined();
      delete r.ambushes;
      w.day += 7;
      expect(avoidClash(w, attacker, at)).toBe(false);
    },
  );
}

it("gives a surviving border defender the hold when a third ruler attacks", () => {
  const w = startWorld(0, false, false, "human", "", 3);
  for (const lord of [w.sides[0], w.sides[2]]) {
    lord.save.team = [3, 6, 11, 21];
    lord.save.xp.fill(xpAtLevel(lord.save, 30));
    lord.save.gear = [];
  }
  for (const incoming of [false, true]) {
    const f = makeBattle(
      w,
      { type: "border", at: 19, attacker: 0, foreign: 2, incoming },
      () => 0.46,
    );
    for (const u of f.units) u.atk = 1;
    while (f.turn) f.advance();
    expect(f.frames.at(-1)?.held).toBe(true);
    expect(f.won).toBe(incoming);
  }
});

for (const scale of ["renown", "grand", "epic"] as const)
  for (const side of [0, 1] as const)
    it(
      scale +
        " restores a fighting company once and carries side " +
        side +
        "'s chosen rally through a save in all six chapters",
      () => {
        for (let chapter = 0; chapter < 6; chapter++) {
          const w = newCampaign(chapter, scale, false, "Irongate", "story");
          const p = w.sides[side],
            rival = w.sides[1 - side];
          rival.save.xp.fill(xpAtLevel(rival.save, 40));
          const worn = p.save.team.flatMap((owner) =>
            [2, 6].map((slot) => ({
              ...makeGear(slot, 1, 2, 1, weaponFor(owner)),
              owner,
            })),
          );
          const spare = makeGear(2, 2, 3, 2);
          p.save.gear = [...worn, spare];
          w.pending = { type: "field", at: 19, attacker: 0 };
          const fight = makeBattle(w, w.pending, () => 0.4);
          while (fight.turn) fight.advance();
          const result = settle(w, fight);
          if (!side)
            expect(result?.routed).toMatchObject({ lost: 8, fitted: 8 });
          for (const { id } of worn) {
            expect(rival.save.gear.filter((g) => g.id === id)).toHaveLength(1);
            expect(p.save.gear.some((g) => g.id === id)).toBe(false);
          }
          expect(spare.owner).not.toBeNull();
          expect(p.save.gear).toHaveLength(8);
          expect(
            p.save.gear.every((g) => g.owner !== null && canEquip(g, g.owner)),
          ).toBe(true);
          expect(rallyOptions(w, side, 0)?.wounded).toHaveLength(4);
          p.save.gold = 240;
          p.save.ore = 4;
          if (w.road && side) w.road.ceremony = { side: 0, dawn: w.day + 3 };
          if (side) planRecovery(w, side);
          else expect(rally(w, side, 0, "surgeons")).toBe(true);
          expect(p.save.gold).toBe(0);
          expect(p.save.ore).toBe(0);
          const copy: typeof w = JSON.parse(JSON.stringify(w));
          copy.day++;
          copy.pending = { type: "field", at: 19, attacker: 0 };
          const rematch = makeBattle(copy, copy.pending, () => 0.4);
          expect(rematch.frames.some((f) => f.log === "Hire surgeons")).toBe(
            true,
          );
          while (rematch.turn) rematch.advance();
          settle(copy, rematch);
          expect(copy.sides[side].save.gear).toHaveLength(0);
          expect(rallyOrder(copy, side)).toBeUndefined();
          expect(rallyOptions(copy, side, 0)?.available).toBe(8);
        }
      },
    );

it("trades time, movement and supplies on the same opening defeat", () => {
  const w = newCampaign(1, "renown", false);
  const [p, r] = w.sides;
  r.save.xp.fill(xpAtLevel(r.save, 40));
  w.pending = { type: "field", at: 19, attacker: 0 };
  const battle = makeBattle(w, w.pending, () => 0.4);
  while (battle.turn) battle.advance();
  settle(w, battle);
  p.save.gold = 240;
  p.save.ore = 4;
  for (const [choice, dayTwoMP, ready] of [
    ["surgeons", 250, 2],
    ["drill", 0, 3],
    ["wait", 125, 5],
  ] as const) {
    const copy = structuredClone(w);
    const lord = copy.sides[0];
    if (choice === "surgeons") expect(rally(copy, 0, 0, choice)).toBe(true);
    for (let day = 2; day <= ready; day++) {
      endDay(copy);
      expect(copy.day).toBe(day);
      if (day === 2 && choice === "drill")
        expect(rally(copy, 0, 0, choice)).toBe(true);
      expect(left(lord)).toBe(day === 2 ? dayTwoMP : day === ready ? 250 : 125);
    }
    expect(lord.save.team.every((id) => !(lord.hurt[id] > ready))).toBe(true);
  }
});
