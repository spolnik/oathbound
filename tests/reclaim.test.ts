import { expect, it } from "vitest";
import { startWorld, march, navigation } from "../src/kingdom/world";
import { takeEstate, production, home } from "../src/kingdom/realms";
import { lostEstates, reclaimPlans } from "../src/kingdom/reclaim";
import { selectArmy } from "../src/kingdom/armies";

for (let chapter = 0; chapter < 6; chapter++) {
  it("plans a return with both companies in chapter " + (chapter + 1), () => {
    const w = startWorld(chapter, false, false, undefined, "River", 2, true);
    const p = w.sides[0];
    const at = home[0] + 1;
    const site = w.map[at];
    site.kind = "G";
    site.next = 8;
    w.day = 5;
    p.seen.push(at);
    p.moves = 0;
    p.destination = at;
    const reserve = [0, 1, 2, 3, 4].find((id) => !p.save.team.includes(id))!;
    p.save.roster.push(reserve);
    p.companies = [{ id: 1, position: p.position, moves: 2, team: [reserve] }];
    expect(lostEstates(w)).toEqual([]);
    takeEstate(site, 0, 1);
    takeEstate(site, 1, 3);
    takeEstate(site, 1, 4);
    const before = structuredClone(w);
    const [plan] = reclaimPlans(w);
    expect(plan).toMatchObject({ at, day: 3 });
    expect(w).toEqual(before);
    for (const route of plan.routes) {
      expect(selectArmy(w, 0, route.id)).toBe(true);
      const trip = navigation(w, 0).plan(at);
      expect(trip).toBeDefined();
      expect(route.cost).toBe(trip?.cost);
      expect(route.days).toBe(trip?.days);
    }
    expect(plan.routes[0].days).toBeGreaterThan(plan.routes[1].days!);
    takeEstate(site, 0, 5);
    expect(lostEstates(w)).toEqual([]);
    expect(site.lostOn).toBeUndefined();
  });
}

it("does not turn unexplored, neutral or unrecorded sites into lost estates", () => {
  const w = startWorld(0, false);
  const at = w.map.findIndex(
    (v, i) => production[v.kind] && !w.sides[0].seen.includes(i),
  );
  const site = w.map[at];
  site.owner = null;
  takeEstate(site, 1, 1);
  expect(site.lostOn).toBeUndefined();
  takeEstate(site, 0, 1);
  takeEstate(site, 1, 1);
  expect(lostEstates(w)).toEqual([]);
  w.sides[0].seen.push(at);
  expect(lostEstates(w)).toEqual([{ at, day: 1 }]);
  delete site.lostOn;
  expect(lostEstates(w)).toEqual([]);
});

it("removes a lost estate when the march reclaims its flag", () => {
  const w = startWorld(0, false, false, undefined, "River", 2, true);
  const p = w.sides[0],
    at = home[0] + 1;
  p.seen.push(at);
  p.moves = 8;
  const site = w.map[at];
  site.kind = "W";
  site.next = 8;
  takeEstate(site, 0, 1);
  takeEstate(site, 1, 1);
  expect(march(w, 0, at)).toBe(true);
  expect(site.owner).toBe(0);
  expect(site.lostOn).toBeUndefined();
});

it("reports an intermediate objective and never presents it as direct arrival", () => {
  const w = startWorld(4, true, false, undefined, "Seam3", 2, true);
  const p = w.sides[0];
  const before = navigation(w, 0);
  for (const [at, v] of w.map.entries()) {
    if (!production[v.kind] || v.owner !== null || before.plan(at)) continue;
    if (!p.seen.includes(at)) p.seen.push(at);
    takeEstate(v, 0, 1);
    takeEstate(v, 1, 1);
  }
  const snapshot = structuredClone(w);
  const plans = reclaimPlans(w);
  const blocked = plans.flatMap((a) => a.routes).filter((r) => !!r.inspect);
  expect(blocked.length).toBeGreaterThan(0);
  for (const route of blocked) expect(route.days).toBeUndefined();
  expect(blocked.some((r) => r.inspect?.()?.cost !== undefined)).toBe(true);
  expect(w).toEqual(snapshot);
});
