import { expect, test } from "vitest";
import { fresh, makeGear, weaponFor } from "../src/game";
import { powers } from "../src/forge";
import { banners } from "../src/kingdom/economy";
import {
  armyStores,
  houseSets,
  smithOffer,
  issueGear,
} from "../src/kingdom/quartermaster";
import { freeOrders, outfit, applyOutfit } from "../src/kingdom/outfit";

test("the seven courts use different real two-piece sets and identical forge prices", () => {
  expect(new Set(Object.values(houseSets)).size).toBe(banners.length);
  for (const house of banners) {
    const s = fresh();
    s.ore = 24;
    s.gold = 400;
    const before = structuredClone(s);
    const order = smithOffer(s, 0, house)!;
    expect(s).toEqual(before);
    expect(order.slots).toEqual([2, 0]);
    expect(applyOutfit(s, freeOrders, order)).toBe(true);
    expect(s.gear).toHaveLength(2);
    expect(
      s.gear.every(
        (g) =>
          g.owner === 0 &&
          g.set === houseSets[house] &&
          g.rank === 2 &&
          g.tier === 3,
      ),
    ).toBe(true);
    expect(powers(s.gear).pairs[houseSets[house]]).toBe(1);
    expect([s.gold, s.ore]).toEqual([0, 0]);
    expect(applyOutfit(s, freeOrders, order)).toBe(false);
  }
});
test("reject a changed slot, an excluded knight or a shortfall without applying even the free changes", () => {
  const s = fresh();
  s.team = [0];
  s.gold = 580;
  s.ore = 29;
  const stale = smithOffer(s, 0, "elf")!;
  s.runeBook = ["wind"];
  s.gear = [makeGear(2, 1, 3, 2), makeGear(4, 1, 3, 2)];
  const before = structuredClone(s);
  const current = smithOffer(outfit(s).next, 0, "elf")!;
  expect(current.slots).toEqual([0, 3]);
  const order = { ...freeOrders, rune: { id: 0, pattern: "wind" as const } };
  expect(applyOutfit(s, freeOrders, stale)).toBe(false);
  expect(applyOutfit(s, { ...freeOrders, exclude: [0] }, current)).toBe(false);
  expect(applyOutfit(s, order, current)).toBe(false);
  expect(s).toEqual(before);
  s.ore = 30;
  expect(applyOutfit(s, order, current)).toBe(true);
  expect([s.ore, s.gold]).toEqual([0, 0]);
  expect(s.gear.filter((g) => g.rune)).toHaveLength(2);
  expect(s.gear.every((g) => g.owner === 0)).toBe(true);
});
test("the governor equips spares before forging, respecting other troops, locks and the gold reserve", () => {
  const s = fresh();
  s.ore = 100;
  s.gold = 600;
  const spare = makeGear(2, 10, 3, 2);
  const inService = { ...makeGear(0, 0, 5, 4), owner: 1 };
  const fixed = { ...makeGear(3, 0, 1, 0), owner: 0, locked: true };
  const locked = { ...makeGear(0, 0, 5, 4), locked: true };
  const other = makeGear(3, 0, 5, 4);
  s.gear = [spare, inService, fixed, locked, other];
  const supply = armyStores(s, [0, 1]);
  supply(0, "human");
  expect(spare.owner).toBe(0);
  expect(inService.owner).toBe(1);
  expect(locked.owner).toBeNull();
  expect(fixed.owner).toBe(0);
  expect(s.gear[0]).toMatchObject({ slot: 0, owner: 0, set: 10 });
  expect([s.ore, s.gold]).toEqual([88, 400]);
  supply(1, "human");
  expect([s.ore, s.gold]).toEqual([88, 400]);
  expect(other.owner).toBe(1);
});
test("a full knight never creates a duplicate and a missing weapon matches its bearer", () => {
  const s = fresh();
  s.ore = 24;
  const id = 1;
  s.gear = Array.from({ length: 6 }, (_, slot) => ({
    ...makeGear(slot, 2, 3, 2),
    owner: id,
  }));
  const order = smithOffer(s, id, "undead")!;
  expect(order.slots).toEqual([6]);
  s.away = [id];
  expect(issueGear(s, order)).toBe(false);
  s.away = [];
  expect(issueGear(s, order)).toBe(true);
  expect(s.gear[0].weapon).toBe(weaponFor(id));
  armyStores(s, [id])(id, "undead");
  expect(s.gear).toHaveLength(7);
  expect(s.ore).toBe(12);
});
