import { test, expect } from "vitest";
import {
  attributes,
  fresh,
  equip,
  makeGear,
  makeTreasure,
  rollEquipment,
  type Save,
  type Gear,
} from "../src/game";
import {
  allGear,
  browseGear,
  byRarity,
  byStars,
  byLevel,
  compareGear,
} from "../src/stash";

function actual(save: Save, knight: number, g: Gear, slot?: number) {
  const old = Object.values(attributes(save, knight));
  const copy = structuredClone(save);
  equip(
    copy,
    copy.gear.find((t) => t.id === g.id)!,
    knight,
    slot,
  );
  return Object.values(attributes(copy, knight)).map(
    (n, i) => Math.round((n - old[i]) * 10) / 10,
  );
}
test("A stat sort matches actual swaps including lost pairs, mastery and Ancient bases", () => {
  const s = fresh();
  s.mastery = { 0: [1, 0, 0] };
  const worn = Array.from({ length: 6 }, (_, i) => ({
    ...makeGear(i, 1, 3, 1),
    owner: 0,
  }));
  const spare = Array.from({ length: 39 }, (_, i) =>
    rollEquipment(i % 6, i % 5, (i % 6) + 1, 2 + (i % 4)),
  );
  spare[5].ancient = true;
  spare[5].quality = 3;
  spare[14].owner = 1;
  s.gear = [...worn, ...spare];
  const original = structuredClone(s);
  const compare = compareGear(s, 0);
  for (const g of spare) expect(compare(g)).toEqual(actual(s, 0, g));
  for (let order = 0; order < 8; order++) {
    const { items, bonuses } = browseGear(s, 0, {
      ...allGear,
      order,
      upgrades: true,
    });
    const gains = items.map((g) => bonuses.get(g.id)!);
    expect(gains.every((n) => n > 0)).toBe(true);
    expect(gains).toEqual([...gains].sort((a, b) => b - a));
    expect(items.length).toBe(
      spare.filter((g) => compare(g)![order] > 0).length,
    );
  }
  expect(s).toEqual(original);
});
test("A swap into Ring II values the second seat and the Ring I preview remains independent", () => {
  const s = fresh();
  const left = makeTreasure("signet", 1, () => 0);
  const right = makeTreasure("signet", 6, () => 0);
  right.plus = 16;
  const spare = makeTreasure("signet", 4, () => 0);
  s.gear = [left, right, spare];
  equip(s, left, 0, 7);
  equip(s, right, 0, 8);
  for (const slot of [7, 8]) {
    const { bonuses, items } = browseGear(s, 0, { ...allGear, order: 4, slot });
    expect(items.length).toBe(3);
    expect(bonuses.get(spare.id)).toBe(actual(s, 0, spare, slot)[4]);
  }
  expect(compareGear(s, 0)(spare, 7)![4]).toBeGreaterThan(0);
  expect(compareGear(s, 0)(spare, 8)![4]).toBeLessThan(0);
});
test("Search combines affixes, rune names, inscriptions, set and owner with exact common rarity", () => {
  const s = fresh();
  const gear = rollEquipment(5, 0, 5, 4);
  gear.subs[0] = [1, 2];
  gear.ancient = true;
  gear.locked = true;
  gear.rune = { pattern: "wind", half: 0 };
  gear.inscription = { key: "cinder", source: "The crossing", value: 15 };
  gear.owner = 0;
  const un = makeGear(0, 0, 2, 1),
    common = makeGear(0, 0, 1, 0);
  s.gear = [un, gear, common];
  const find = (query: string, state = "all") =>
    browseGear(s, 0, { ...allGear, query, state }).items;
  expect(find("  alDric Vanguard  SERrated Windrunner   ")).toEqual([gear]);
  expect(find("Windstep cinderwake crossing", "locked")).toEqual([gear]);
  expect(find("windstep", "spare")).toEqual([]);
  expect(find("common")).toEqual([common]);
  expect(find("legendary", "rune")).toEqual([gear]);
  expect(find("windrunner speed")).toEqual([gear]);
  const ashes = makeTreasure("ashes", 4);
  s.gear.push(ashes);
  expect(find("burn explode")).toEqual([ashes]);
});
test("Newly forged and captured gear sort stably, without changing save order", () => {
  const s = fresh();
  const a = makeGear(2, 0, 6, 1),
    b = makeGear(3, 1, 1, 4),
    c = makeGear(1, 1, 3, 2);
  c.plus = 4;
  const d = { ...a, id: "other" };
  s.gear = [a, b, c, d];
  const order = (order: number) =>
    browseGear(s, 0, { ...allGear, order }).items;
  expect(order(byStars)).toEqual([a, d, c, b]);
  expect(order(byRarity)).toEqual([b, c, a, d]);
  expect(order(byLevel)).toEqual([c, b, a, d]);
  expect(s.gear).toEqual([a, b, c, d]);
});
test("Only compatible weapons are ranked, even when changing knight", () => {
  const s = fresh();
  const bow = makeTreasure("thornwake", 4);
  const shield = makeTreasure("rimewall", 4);
  const old = makeGear(6, 1, 1, 0, "bow");
  delete old.weapon;
  s.gear = [bow, shield, old];
  const ranked = (id: number) =>
    browseGear(s, id, { ...allGear, order: 1 }).items;
  expect(ranked(5)).toContain(shield);
  expect(ranked(5)).not.toContain(bow);
  expect(ranked(5)).toContain(old);
  expect(compareGear(s, 5)(bow)).toBeUndefined();
  expect(browseGear(s, 5, { ...allGear, group: -2 }).items).toEqual([
    bow,
    shield,
  ]);
  expect(old.weapon).toBeUndefined();
});
