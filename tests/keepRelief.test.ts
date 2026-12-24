import { it, expect } from "vitest";
import {
  startWorld,
  keepRelief,
  emergencyQuote,
  hireRelief,
  battleOrders,
  makeBattle,
} from "../src/kingdom/world";
import { home } from "../src/kingdom/realms";
import { injure } from "../src/kingdom/injuries";
import { recordRetreat } from "../src/kingdom/rally";
import { rearmOffer, rearm, rearmCompany } from "../src/kingdom/rearm";
import { weaponFor, weaponSlot } from "../src/game";

function setup(side: 0 | 1, chapter = 0) {
  const w = startWorld(chapter, false, false, undefined, "River", 2, true);
  const p = w.sides[side],
    id = p.save.team[0];
  const attacker = side === 0 ? 1 : 0;
  w.day = 24;
  w.pending = {
    type: "last",
    at: home[side],
    attacker,
    breach: { health: [1, 0.6, 0.4, 1] },
  };
  p.save.gold = 360;
  p.save.ore = 16;
  injure(p, id, w.day, true, false);
  return { w, p, id, attacker };
}
for (const side of [0, 1] as const) {
  for (let chapter = 0; chapter < 6; chapter++) {
    it("reserves last one fight, crown " + side + " chapter " + chapter, () => {
      const { w, p, id, attacker } = setup(side, chapter);
      const q = w.pending!;
      const bonus = () => battleOrders(w, q).field.bonus!(id, side === 0);
      const before = bonus(),
        other = battleOrders(w, q).field.bonus!(p.save.team[1], side === 0);
      const initial = structuredClone(p.save.gear);
      expect(emergencyQuote(w)).toMatchObject({
        side,
        gold: 360,
        ore: 16,
        routed: [id],
      });
      expect(hireRelief(w, attacker)).toBe(false);
      p.save.ore = 15;
      expect(hireRelief(w, side)).toBe(false);
      expect(p.save.gold).toBe(360);
      p.save.ore = 16;
      expect(hireRelief(w, side)).toBe(true);
      expect([p.save.gold, p.save.ore]).toEqual([0, 0]);
      const after = bonus();
      expect(after.attack - before.attack).toBeCloseTo(0.25);
      expect(after.health / before.health).toBeCloseTo(1.5);
      expect(
        battleOrders(w, q).field.bonus!(p.save.team[1], side === 0),
      ).toEqual(other);
      const restored = JSON.parse(JSON.stringify(w));
      expect(hireRelief(restored, side)).toBe(false);
      expect(
        battleOrders(restored, restored.pending).field.bonus!(id, side === 0),
      ).toEqual(after);
      const fight = makeBattle(w, q, () => 0.45);
      expect(fight.frames[0].hp[attacker * 4 + 1]).toBe(
        Math.round(0.6 * fight.units[attacker * 4 + 1].hp),
      );
      expect(p.save.gear).toEqual(initial);
      expect(p.hurt[id]).toBeGreaterThan(w.day);
      p.garrison = [id];
      expect(
        battleOrders(w, { ...q, type: "gate" }).field.bonus!(id, side === 0),
      ).toEqual(before);
    });
  }
}
it("sends free services along real connected roads and withdraws them after a blockade", () => {
  const { w } = setup(0);
  const town = 28,
    mine = w.map.findIndex((v) => v.kind === "O" && v.x < 7),
    capital = home[0];
  w.map[town].owner = 0;
  w.map[mine].owner = 0;
  w.map[capital].links = [mine];
  w.map[mine].links = [capital, town];
  expect(keepRelief(w, 0)).toEqual({ towns: [town], mines: [mine] });
  expect(emergencyQuote(w)).toBeUndefined();
  w.map[town].owner = 1;
  expect(emergencyQuote(w)).toMatchObject({ gold: 360, ore: 0 });
  w.map[town].owner = 0;
  w.sides[1].position = mine;
  expect(keepRelief(w, 0)).toEqual({ towns: [], mines: [] });
  expect(emergencyQuote(w)).toMatchObject({ gold: 360, ore: 16 });
});
it("the relief offer closes if declined, healed or outside a Grand last stand", () => {
  const { w, p, id } = setup(0);
  const b = w.pending!.breach!;
  b.emergency = false;
  expect(emergencyQuote(w)).toBeUndefined();
  delete b.emergency;
  delete p.defeatedOn![id];
  expect(emergencyQuote(w)).toBeUndefined();
  injure(p, id, w.day, true, false);
  w.pending!.type = "gate";
  expect(emergencyQuote(w)).toBeUndefined();
});
it("orders one legal piece for each empty knight and spends the only order", () => {
  const { w, p } = setup(0);
  delete w.pending;
  recordRetreat(w, 0);
  p.save.gear = [];
  p.save.gold = 800;
  p.save.ore = 48;
  const single = rearmOffer(w, 0, 0, 1)!;
  expect(rearm(w, 0, rearmOffer(w, 0, 0, 2)!)).toBe(false);
  expect(rearm(w, 0, single)).toBe(true);
  expect(p.save.gear).toHaveLength(4);
  expect(
    p.save.gear.every(
      (g) =>
        g.owner !== null &&
        g.slot === weaponSlot &&
        g.weapon === weaponFor(g.owner),
    ),
  ).toBe(true);
  expect(rearm(w, 0, single)).toBe(false);
  expect(rearmOffer(w, 0, 0, 4)).toBeUndefined();
});
it("the rival buys a fallback order before its deadline and preserves construction funds", () => {
  const { w, p } = setup(1);
  delete w.pending;
  recordRetreat(w, 1);
  p.save.gear = [];
  p.save.gold = 1200;
  p.save.ore = 48;
  expect(rearmCompany(w, 1, 0)).toBe(false);
  w.day += 2;
  expect(rearmCompany(w, 1, 0)).toBe(true);
  expect(p.save.gold).toBe(400);
  expect(p.save.gear).toHaveLength(4);
});
