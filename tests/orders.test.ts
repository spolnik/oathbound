import { test, expect } from "vitest";
import {
  orders,
  callPlan,
  callKnight,
  hallTiers,
  councilCall,
  validCalls,
} from "../src/kingdom/orders";
import { startWorld, govern } from "../src/kingdom/world";
import {
  banners,
  society,
  governEconomy,
  type House,
} from "../src/kingdom/economy";
import {
  encodeBookmark,
  readBookmark,
  snapshot,
} from "../src/kingdom/archives";
import { isHero, ranks } from "../src/game";

function setup(h: House = "elf", chapter = 0, grand = false) {
  const w = startWorld(
    chapter,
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
    p.built = [1];
    p.castleTier = 3;
    p.upgrades = { 1: 3 };
    society(w, side).charge = 30;
  }
  return w;
}
test("Each order has its own three offers made entirely of playable recruits", () => {
  expect(
    new Set(banners.map((h) => JSON.stringify(orders[h].company))).size,
  ).toBe(banners.length);
  for (const h of banners)
    for (const t of hallTiers) {
      const ids = orders[h].company[t - 1];
      expect(ids.length).toBeGreaterThan(1);
      expect(new Set(ids).size).toBe(ids.length);
      for (const id of ids) {
        expect(isHero(id)).toBe(true);
        expect(ranks[id]).toBe(t + 1);
      }
    }
});
test("Orders work in both seats on every map and cannot double spend or change regular summon counters", () => {
  for (const h of banners)
    for (let chapter = 0; chapter < 6; chapter++) {
      const w = setup(h, chapter);
      for (const s of [0, 1] as const) {
        const p = w.sides[s],
          e = society(w, s),
          save = p.save;
        const counters = () => [
          save.shards,
          save.legend,
          save.epic,
          save.mythical,
          save.trainingXp,
        ];
        const before = counters();
        for (const tier of hallTiers) {
          const q = callPlan(w, s, tier),
            prior = e.charge,
            n = save.roster.length;
          const id = callKnight(w, s, tier);
          if (!q.pool.length) {
            expect(id).toBeUndefined();
            expect(e.charge).toBe(prior);
            continue;
          }
          expect(q.pool).toContain(id);
          expect(e.calls?.[tier]).toBe(id);
          expect(e.charge).toBe(prior - q.cost);
          expect(callKnight(w, s, tier)).toBeUndefined();
          expect(save.roster).toHaveLength(n + 1);
          expect(save.roster.at(-1)).toBe(id);
          expect(validCalls(e)).toBe(true);
        }
        expect(counters()).toEqual(before);
      }
    }
});
test("Locked, unavailable and unaffordable choices leave both kingdoms untouched", () => {
  const w = setup(),
    p = w.sides[0],
    e = society(w, 0);
  p.upgrades = { 1: 2 };
  expect(callKnight(w, 0, 3, 28)).toBeUndefined();
  expect(callKnight(w, 0, 2, 18)).toBeUndefined();
  expect(callKnight(w, 0, 2, 7)).toBeUndefined();
  expect(callKnight(w, 0, 2, 28)).toBeUndefined();
  w.winner = 1;
  expect(callKnight(w, 0, 1)).toBeUndefined();
  delete w.winner;
  expect(e.charge).toBe(30);
  e.charge = 8;
  expect(callKnight(w, 0, 2, 26)).toBeUndefined();
  p.save.roster.push(25);
  expect(callKnight(w, 0, 2, 25)).toBeUndefined();
  expect(callPlan(w, 0, 2).fee).toBe(8);
  expect(callKnight(w, 0, 2, 26)).toBe(26);
  expect(e.charge).toBe(0);
  expect(callKnight(w, 0, 1)).toBeUndefined();
  expect(e.calls).toEqual({ 2: 26 });
});
test("A signed knight catches up, appears on the muster roll and survives bookmark import", async () => {
  const w = setup("hobgoblin", 0, true),
    save = w.sides[0].save,
    e = society(w, 0);
  save.team.forEach((id, i) => (save.xp[id] = [200, 500, 700, 400][i]));
  const round = async () =>
    readBookmark(await encodeBookmark(snapshot(w, "Orders")));
  expect((await round()).world.sides[0].society?.calls).toBeUndefined();
  expect(callKnight(w, 0, 3, 48)).toBe(48);
  expect(save.xp[48]).toBe(382);
  expect(e.charge).toBe(12);
  const loaded = (await round()).world;
  expect(loaded.roll?.knights[48].origin).toBe("order");
  expect(loaded.sides[0].save.roster).toContain(48);
  expect(callKnight(loaded, 0, 3, 28)).toBeUndefined();
  for (const fake of [{ 3: 18 }, { 3: 10 }, { 2: 48 }, { 4: 48 }, [], null]) {
    Object.assign(e, { calls: fake });
    await expect(round()).rejects.toThrow();
  }
});
test("The rival protects its next research payment, then picks a knight using only its own purse", () => {
  const w = setup("elf"),
    p = w.sides[1],
    e = society(w, 1);
  p.built = [0, 1];
  p.upgrades = { 0: 1, 1: 1 };
  e.charge = 9;
  e.science = 0;
  expect(councilCall(w, 1, governEconomy(w, 1))).toBeUndefined();
  expect(e.charge).toBe(9);
  e.charge = 10;
  expect(councilCall(w, 1, governEconomy(w, 1))).toBeDefined();
  expect(e.charge).toBe(6);
  expect(society(w, 0).charge).toBe(30);
  expect(society(w, 0).calls).toBeUndefined();
});

for (const grand of [true, false])
  for (const side of [0, 1] as const)
    test(
      "construction after barracks for seat " + side + " grand=" + grand,
      () => {
        const w = setup("elf", 0, grand),
          p = w.sides[side];
        p.built = [0, 2];
        p.castleTier = 1;
        p.upgrades = undefined;
        p.save.gold = 5000;
        p.wood = p.stone = 60;
        govern(w, side);
        expect(p.work?.id).toBe(grand ? 1 : 8);
        expect(p.society!.calls).toBeUndefined();
      },
    );
