import { it, expect } from "vitest";
import { startWorld, supplies, daily, navigation } from "../src/kingdom/world";
import {
  commission,
  companyLimit,
  muster,
  disband,
  recruitingTowns,
} from "../src/kingdom/armies";
import { home } from "../src/kingdom/realms";
const start = () => startWorld(0, false, false, undefined, "Highroad", 2, true);
for (const s of [0, 1] as const) {
  it(
    "restores isolated estates after breaking a blockade for side " + s,
    () => {
      const w = start(),
        p = w.sides[s];
      const village = w.road!.supply[s][0];
      const near = home[s] + (s ? -1 : 1);
      const gold = w.map.findIndex((v) => v.x === (s ? 13 : 1) && v.z === 4);
      for (const id of [village, near, gold]) w.map[id].owner = s;
      expect(supplies(w, s).linked.has(gold)).toBe(true);
      const full = daily(w, s);
      w.sides[1 - s].position = gold;
      expect(supplies(w, s).isolated).toContain(gold);
      expect(full.gold - daily(w, s).gold).toBeGreaterThanOrEqual(60);
      w.sides[1 - s].position = home[1 - s];
      expect(daily(w, s)).toEqual(full);
      p.position = gold;
      p.seen.push(near);
      w.map[near].kind = "V";
      const before = navigation(w, s).plan(near)!.cost;
      p.built.push(8);
      const nav = navigation(w, s);
      expect(nav.supply.relays.has(gold)).toBe(true);
      expect(nav.plan(near)!.cost).toBeLessThan(before);
      w.map[gold].owner = (1 - s) as 0 | 1;
      for (const id of w.map[near].links) w.map[id].owner = (1 - s) as 0 | 1;
      expect(supplies(w, s).isolated).toContain(near);
      expect(supplies(w, s).relays.has(near)).toBe(false);
    },
  );
  it(
    "commissions one reserve in a free village without bypassing the keep on side " +
      s,
    () => {
      const w = start(),
        p = w.sides[s],
        v = w.road!.supply[s][0];
      const id = [4, 5, 6, 7, 8, 9, 10, 11].find(
        (i) => !p.save.roster.includes(i),
      )!;
      p.save.roster.push(id);
      expect(companyLimit(w, s)).toBe(1);
      w.map[v].owner = s;
      p.position = v;
      expect(recruitingTowns(w, s)).not.toContain(v);
      p.position = home[s];
      p.save.gold = commission - 1;
      expect(muster(w, s, [id], undefined, v)).toBe(false);
      p.save.gold++;
      expect(muster(w, s, [id], undefined, home[s])).toBe(false);
      expect(muster(w, s, [id], undefined, v)).toBe(true);
      expect(p.save.gold).toBe(0);
      expect(p.companies![0].position).toBe(v);
      w.map[v].owner = null;
      expect(companyLimit(w, s)).toBe(2);
      p.companies![0].position = home[s];
      if (s === 0) {
        w.opening!.purse = "escort";
        w.opening!.escort = 1;
        expect(disband(w, s, 1)).toBe(false);
        w.opening!.purse = "delivered";
      }
      expect(disband(w, s, 1)).toBe(true);
      expect(companyLimit(w, s)).toBe(1);
    },
  );
}
it("keeps all Classic production and recruitment independent of supply roads", () => {
  const w = startWorld(0);
  w.map[28].owner = 0;
  expect(companyLimit(w, 0)).toBe(1);
  expect(supplies(w, 0).isolated).toEqual([]);
});
