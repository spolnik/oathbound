import { describe, expect, it } from "vitest";
import {
  build,
  buildings,
  canBuild,
  daily,
  endDay,
  startWorld,
  allowance,
} from "../src/kingdom/world";
import {
  attackBonus,
  buildingLevel,
  buildingPlan,
  finishedAtTier,
  injuryPenalty,
  keepId,
  keepTier,
  project,
  recoverDays,
  sightRadius,
  wallBonus,
} from "../src/kingdom/town";
import {
  capitalPlots,
  keepPlot,
  shortfalls,
  regionalBenefit,
} from "../src/kingdom/capital";

describe("Capital construction", () => {
  it("quotes the cost and finish day of every workshop tier before it unlocks", () => {
    for (const [id] of buildings.entries())
      for (const tier of [1, 2, 3]) {
        const w = startWorld(id % 6);
        const lord = w.sides[0];
        const quote = buildingPlan(id, tier);
        expect(lord.built).toEqual([]);
        if (tier > 1) {
          lord.built = [id];
          lord.upgrades = { [id]: tier - 1 };
        }
        lord.castleTier = tier;
        lord.save.gold = quote.gold;
        lord.wood = quote.wood;
        lord.stone = quote.stone;
        expect(build(w, 0, id)).toBe(true);
        expect([lord.save.gold, lord.wood, lord.stone]).toEqual([0, 0, 0]);
        expect(lord.work).toEqual({ id, ready: w.day + quote.time });
      }
  });
  it("shows foraging and siege perks only in campaigns using those rules", () => {
    for (let i = 0; i < 6; i++) {
      const w = startWorld(i, false, false, undefined, "River", 2, true);
      expect(!!regionalBenefit(w, 8, 3)).toBe(i < 3);
      expect(!!regionalBenefit(w, 3, 2)).toBe(i === 0);
      expect(!!regionalBenefit(w, 3, 3)).toBe(i === 0);
      expect(regionalBenefit(w, 3, 1)).toBeUndefined();
      expect(regionalBenefit(startWorld(i), 8, 3)).toBeUndefined();
    }
  });
  it("only points to scouted resources and prefers a fresh income source", () => {
    const w = startWorld(0),
      lord = w.sides[0];
    const [first, second] = w.map.flatMap((site, i) =>
      site.kind === "S" ? [i] : [],
    );
    const smithy = capitalPlots(w)[3];
    lord.stone = 1;
    lord.seen = [];
    expect(shortfalls(w, smithy)).toEqual([
      { resource: "stone", site: "Quarry", amount: 5, source: undefined },
    ]);
    lord.seen = [first];
    w.map[first].owner = 0;
    expect(shortfalls(w, smithy)[0].source).toBe(first);
    lord.seen.push(second);
    expect(shortfalls(w, smithy)[0].source).toBe(second);
    lord.stone = 6;
    expect(shortfalls(w, smithy)).toEqual([]);
  });
  it("leaves unbuilt plots empty, regardless of holdings and rival buildings", () => {
    const w = startWorld(0);
    w.sides[1].built = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    w.sides[0].built = [2, 5];
    const plots = capitalPlots(w);
    expect(plots).toHaveLength(buildings.length);
    expect(new Set(plots.map((p) => [p.x, p.z].join(","))).size).toBe(
      buildings.length,
    );
    expect(plots.filter((p) => p.complete).map((p) => p.id)).toEqual([2, 5]);
    expect(plots.every((p) => !p.active)).toBe(true);
  });
  for (const [id, [name, , , , , days]] of buildings.entries()) {
    it(
      "stages " + name + " on its own plot until the scheduled morning",
      () => {
        let w = startWorld(id % 6);
        w.sides[0].stone = w.sides[0].wood = 100;
        const original = capitalPlots(w)[id];
        expect(original).toMatchObject({
          progress: 0,
          active: false,
          complete: false,
        });
        expect(build(w, 0, id)).toBe(true);
        for (let i = 0; i < days; i++) {
          w = structuredClone(w);
          const plots = capitalPlots(w);
          expect(plots.filter((p) => p.active).map((p) => p.id)).toEqual([id]);
          expect(plots.some((p) => p.complete)).toBe(false);
          expect(plots[id]).toMatchObject({
            days: days - i,
            x: original.x,
            z: original.z,
          });
          expect(plots[id].progress).toBeCloseTo(i / days);
          endDay(w);
        }
        expect(capitalPlots(w)[id]).toMatchObject({
          x: original.x,
          z: original.z,
          active: false,
          complete: true,
          progress: 1,
          days: 0,
        });
      },
    );
  }
});

describe("Castle tiers", () => {
  function stocked() {
    const w = startWorld(0);
    for (const p of w.sides) {
      p.built = buildings.map((_, id) => id);
      p.save.gold = 20000;
      p.stone = p.wood = 300;
    }
    return w;
  }
  it("requires the full set of nine, the price and an idle builder", () => {
    const w = stocked(),
      p = w.sides[0];
    expect(keepTier(p)).toBe(1);
    expect(build(w, 0, 0)).toBe(false);
    p.built.pop();
    expect(build(w, 0, keepId)).toBe(false);
    p.built.push(8);
    p.stone = 11;
    expect(build(w, 0, keepId)).toBe(false);
    p.stone = 12;
    expect(build(w, 0, keepId)).toBe(true);
    expect(build(w, 0, keepId)).toBe(false);
    expect([p.save.gold, p.wood, p.stone]).toEqual([19220, 287, 0]);
    expect(keepPlot(w)).toMatchObject({
      days: 5,
      progress: 0,
      level: 1,
      active: true,
    });
    expect(canBuild(w.sides[1], keepId)).toBe(true);
    endDay(w);
    expect(w.sides[1].work).toEqual({ id: keepId, ready: 6 });
  });
  it("preserves old builds, resources and bonuses through all 18 upgrades and both keep projects", () => {
    let w = stocked();
    const dawn = () => {
      w = JSON.parse(JSON.stringify(w));
      // Keep both companies home to test a long construction schedule without battles.
      w.sides[1].moves = 0;
      w.sides[1].save.shards = 0; // Do not recruit more marching parties during the construction test.
      endDay(w);
      expect(w.pending).toBeUndefined();
    };
    for (const tier of [2, 3]) {
      expect(build(w, 0, keepId)).toBe(true);
      for (let i = 0; i < (tier === 2 ? 5 : 7); i++) {
        expect(keepTier(w.sides[0])).toBe(tier - 1);
        expect(build(w, 0, 0)).toBe(false);
        dawn();
      }
      expect(keepTier(w.sides[0])).toBe(tier);
      expect(finishedAtTier(w.sides[0])).toBe(0);
      for (let id = 0; id < buildings.length; id++) {
        const before = daily(w, 0),
          q = project(w.sides[0], id);
        expect(build(w, 0, keepId)).toBe(false);
        expect(build(w, 0, id)).toBe(true);
        for (let d = 0; d < q.time; d++) {
          expect(daily(w, 0)).toEqual(before);
          expect(capitalPlots(w)[id]).toMatchObject({
            complete: true,
            active: true,
            level: tier - 1,
            days: q.time - d,
          });
          dawn();
        }
        expect(buildingLevel(w.sides[0], id)).toBe(tier);
        expect(finishedAtTier(w.sides[0])).toBe(id + 1);
        expect(build(w, 0, id)).toBe(false);
      }
      const p = w.sides[0];
      expect(p.built).toHaveLength(9);
      expect(daily(w, 0)).toMatchObject({
        gold: 55 + 90 * tier,
        xp: 30 * tier,
        ore: 4 * tier,
      });
      expect(allowance(p)).toBe(tier === 2 ? 425 : 475);
      expect(sightRadius(p)).toBe(tier === 2 ? 34 : 38);
      expect(wallBonus(p)).toBe(tier === 2 ? 35 : 45);
      expect(attackBonus(p)).toBe(tier === 2 ? 15 : 20);
      expect(recoverDays(p)).toBe(1);
      expect(injuryPenalty(p)).toBe(tier === 2 ? 30 : 10);
    }
    expect(build(w, 0, keepId)).toBe(false);
    expect(build(w, 0, keepId + 1)).toBe(false);
  });
});
