import { test, expect } from "vitest";
import {
  academies,
  commissionDistrict,
  districtPlan,
  branches,
  validDistrict,
} from "../src/kingdom/academy";
import {
  banners,
  society,
  armyOrders,
  type House,
} from "../src/kingdom/economy";
import {
  startWorld,
  makeBattle,
  daily,
  endDay,
  build,
  hireBuilders,
  govern,
  supplies,
} from "../src/kingdom/world";
import { buildingLevel, finishedAtTier, project } from "../src/kingdom/town";
import { capitalPlots } from "../src/kingdom/capital";
import {
  encodeBookmark,
  readBookmark,
  snapshot,
} from "../src/kingdom/archives";
function setup(h: House = "elf", grand = false) {
  const w = startWorld(
    0,
    false,
    false,
    h,
    "",
    2,
    grand,
    undefined,
    false,
    undefined,
    h,
  );
  for (const side of [0, 1] as const) {
    const p = w.sides[side];
    p.built = [0, 1, 2, 4, 8];
    p.wood = 12;
    p.stone = 10;
    p.save.gold = 1600;
    society(w, side).tradition = { path: "civic", rank: 1 };
  }
  return w;
}
test("A district uses a single crew without consuming an Academy tier or changing keep eligibility", () => {
  const w = setup(),
    p = w.sides[0],
    before = finishedAtTier(p);
  expect(commissionDistrict(w, 0, "martial")).toBe(true);
  expect(p.work).toEqual({ id: 4, district: "martial", ready: 4 });
  expect(project(p, 4)).toMatchObject({
    name: "Thornwatch",
    time: 3,
    available: false,
    level: 1,
    target: 1,
  });
  expect([p.save.gold, p.wood, p.stone]).toEqual([1200, 7, 5]);
  expect(commissionDistrict(w, 0, "civic")).toBe(false);
  expect(build(w, 0, 3)).toBe(false);
  expect(capitalPlots(w)[4]).toMatchObject({
    active: true,
    days: 3,
    progress: 0,
    district: undefined,
  });
  endDay(w);
  expect(p.society!.district).toBeUndefined();
  expect(capitalPlots(w)[4].days).toBe(2);
  expect(hireBuilders(w, 0)).toBe(true);
  endDay(w);
  expect(capitalPlots(w)[4]).toMatchObject({
    active: false,
    district: "martial",
    level: 1,
  });
  expect(commissionDistrict(w, 0, "civic")).toBe(false);
  expect(finishedAtTier(p)).toBe(before);
  expect(buildingLevel(p, 4)).toBe(1);
  p.castleTier = 2;
  p.wood = 15;
  p.stone = 15;
  expect(build(w, 0, 4)).toBe(true);
  expect(hireBuilders(w, 0)).toBe(true);
  endDay(w);
  expect(capitalPlots(w)[4]).toMatchObject({ district: "martial", level: 2 });
  expect(
    armyOrders(w, 0, true).find((o) => o.label === "Thornwatch")?.turns,
  ).toBe(2);
});
test("Invalid and unaffordable projects do not debit the treasury", () => {
  const w = setup(),
    p = w.sides[0];
  delete p.society!.tradition;
  expect(districtPlan(w, 0).reason).toContain("specialization");
  expect(commissionDistrict(w, 0, "civic")).toBe(false);
  p.society!.tradition = { path: "martial", rank: 1 };
  p.built = [];
  expect(commissionDistrict(w, 0, "martial")).toBe(false);
  p.built = [4];
  p.stone = 4;
  expect(commissionDistrict(w, 0, "civic")).toBe(false);
  p.stone = 12;
  w.winner = 1;
  expect(commissionDistrict(w, 0, "civic")).toBe(false);
  expect(p.save.gold).toBe(1600);
  expect(p.work).toBeUndefined();
});
test("All 14 districts scale over three levels and obey army allegiance for both sides", () => {
  for (const h of banners)
    for (const side of [0, 1] as const)
      for (const level of [1, 2, 3]) {
        const w = setup(h),
          p = w.sides[side],
          e = society(w, side),
          { civic: c, martial: m } = academies[h];
        p.upgrades = { 4: level };
        p.castleTier = level;
        const v = w.map.find((v) => v.kind === c.site)!;
        v.owner = side;
        const before = daily(w, side);
        e.district = "civic";
        const sources = w.map.filter(
          (v) => v.kind === c.site && v.owner === side,
        ).length;
        expect(daily(w, side)[c.goods]).toBe(
          before[c.goods] + (level + sources) * c.amount,
        );
        expect(armyOrders(w, side, true)).toHaveLength(0);
        e.district = "martial";
        expect(daily(w, side)).toEqual(before);
        for (const friendly of [true, false])
          expect(armyOrders(w, side, friendly)).toContainEqual({
            label: m.name,
            effects: [m.effect],
            turns: level,
            friendly: m.hostile ? !friendly : friendly,
          });
      }
});
test("An isolated estate stops feeding its district", () => {
  const w = setup("human", true),
    p = w.sides[0],
    site = w.map.findLastIndex((v) => v.kind === "V");
  w.map[site].owner = 0;
  expect(supplies(w, 0).isolated).toContain(site);
  const before = daily(w, 0).gold;
  p.society!.district = "civic";
  expect(daily(w, 0).gold).toBe(before + 40);
});
test("A real field battle applies each school to its intended team", () => {
  for (const h of banners) {
    const w = setup(h),
      m = academies[h].martial;
    society(w, 0).district = "martial";
    const f = makeBattle(w, { attacker: 0, type: "neutral", at: 0 });
    const tick = f.frames.find((x) => x.log === m.name);
    expect(
      tick?.statuses[m.hostile ? 4 : 0]?.some((s) => s.kind === m.effect),
      m.name,
    ).toBe(true);
  }
});
test("Rival orders a district on the same budget and cannot double build", () => {
  const w = setup("goblin"),
    p = w.sides[1];
  p.wins = 1;
  w.sides[0].wins = 6;
  govern(w, 1);
  expect(p.work?.district).toBe("martial");
  expect(p.work?.ready).toBe(2);
  endDay(w);
  expect(p.society!.district).toBe("martial");
  expect(society(w, 0).district).toBeUndefined();
});
test("Orders and finished districts round trip while impossible states fail import", async () => {
  const w = setup(),
    p = w.sides[0];
  const round = async () =>
    readBookmark(await encodeBookmark(snapshot(w, "Schools")));
  expect((await round()).world.sides[0].society?.district).toBeUndefined();
  commissionDistrict(w, 0, "civic");
  expect((await round()).world.sides[0].work).toEqual(p.work);
  p.work!.id = 8;
  await expect(round()).rejects.toThrow();
  p.work!.id = 4;
  p.work!.ready = 44;
  expect(validDistrict(p, w.day)).toBe(false);
  p.work!.ready = 3;
  p.society!.district = "civic";
  await expect(round()).rejects.toThrow();
  delete p.work;
  for (const d of branches) {
    p.society!.district = d;
    expect((await round()).world.sides[0].society?.district).toBe(d);
  }
  Object.assign(p.society!, { district: "other" });
  await expect(round()).rejects.toThrow();
});
