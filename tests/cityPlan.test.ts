import { test, expect } from "vitest";
import { cityOrder, openPlan } from "../src/kingdom/cityPlan";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { build, endDay, hireBuilders } from "../src/kingdom/world";
import { buildings, keepId, canBuild } from "../src/kingdom/town";

for (const mode of ["classic", "grand", "epic"] as const) {
  test(
    mode +
      " capital shows the real cost, works and available tier for all six campaigns",
    () => {
      for (let chapter = 0; chapter < 6; chapter++) {
        const w = newCampaign(chapter, mode, false, "GoldRoad");
        const p = w.sides[0];
        const snapshot = structuredClone(w);
        for (const id of [...buildings.keys(), keepId]) {
          const order = cityOrder(w, id);
          expect(order.allowed).toBe(canBuild(p, id));
          expect(order.lot.id).toBe(id);
          expect(
            order.missing.every(
              (r) =>
                r.amount > 0 &&
                (r.source === undefined || p.seen.includes(r.source)),
            ),
          ).toBe(true);
        }
        expect(w).toEqual(snapshot);
        expect(openPlan(w).id).toBe(0);
        const mp = p.position;
        expect(build(w, 0, 0)).toBe(true);
        expect(build(w, 0, 0)).toBe(false);
        expect([p.save.gold, p.wood, p.stone]).toEqual([
          snapshot.sides[0].save.gold - 220,
          snapshot.sides[0].wood - 4,
          snapshot.sides[0].stone - 3,
        ]);
        expect(cityOrder(w, 0).lot).toMatchObject({
          days: 2,
          active: true,
          progress: 0,
        });
        expect(cityOrder(w, 1).reason).toContain("day 3");
        expect(p.position).toBe(mp);
        endDay(w);
        expect(cityOrder(w, 0).lot).toMatchObject({
          days: 1,
          active: true,
          progress: 0.5,
        });
        endDay(w);
        expect(cityOrder(w, 0).lot).toMatchObject({
          level: 1,
          complete: true,
          active: false,
        });
        expect(cityOrder(w, 0).reason).toContain("Reinforced keep");
      }
    },
  );
}
test("Keep upgrades require completed plots and proof of progress at the second Grand tier", () => {
  const w = newCampaign(0, "grand", false, "GoldRoad"),
    p = w.sides[0];
  p.wood = p.stone = 60;
  p.save.gold = 4000;
  p.built = [0, 1, 2, 3];
  expect(cityOrder(w, keepId).reason).toContain("1 more tier I building");
  p.built.push(4);
  expect(openPlan(w).id).toBe(keepId);
  expect(build(w, 0, keepId)).toBe(true);
  expect(hireBuilders(w, 0)).toBe(false);
  expect(cityOrder(w, keepId).lot.days).toBe(5);
  p.castleTier = 2;
  delete p.work;
  p.built.push(5);
  p.upgrades = Object.fromEntries(p.built.map((i) => [i, 2]));
  expect(cityOrder(w, keepId).reason).toContain("seal");
  p.wins = 10;
  expect(cityOrder(w, keepId).allowed).toBe(true);
  p.castleTier = 3;
  expect(cityOrder(w, keepId).label).toBe("Fully upgraded");
  expect(cityOrder(w, keepId).allowed).toBe(false);
  expect(cityOrder(w, 0).lot.benefit).toBe("+270 gold each day");
});
