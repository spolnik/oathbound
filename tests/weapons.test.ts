import { test, expect, vi } from "vitest";
import {
  fresh,
  makeGear,
  equip,
  drop,
  heroes,
  weaponFor,
  canEquip,
  weaponSlot,
  obtainableWeapons,
  withReserves,
  type Save,
} from "../src/game";
import { parseBackup } from "../src/backup";
import { craft, wearKit, storeKit } from "../src/forge";
const restore = (s: Save) => parseBackup(JSON.stringify(s));

test("each playable knight has one usable weapon type and shared armor", () => {
  const armor = makeGear(0, 0, 1, 1);
  for (const id of heroes) {
    expect(canEquip(armor, id)).toBe(true);
    expect(
      obtainableWeapons.filter((w) =>
        canEquip(makeGear(weaponSlot, 0, 1, 1, w), id),
      ),
    ).toEqual([weaponFor(id)]);
  }
  expect([0, 1, 2, 3, 4, 5, 11, 17, 60].map(weaponFor)).toEqual([
    "sword",
    "bow",
    "axe",
    "clericStaff",
    "bow",
    "shield",
    "clericStaff",
    "bow",
    "mageStaff",
  ]);
  const staff = makeGear(6, 0, 1, 1, "mageStaff");
  expect(canEquip(staff, 60)).toBe(true);
  expect(heroes.some((id) => canEquip(staff, id))).toBe(false);
});
test("weapon rolls select playable types only and crafting targets the selected type", () => {
  const s = fresh();
  s.ore = 1000;
  s.gold = 10000;
  const before = structuredClone(s);
  expect(craft(s, 1, 6, 0, "mageStaff")).toBeUndefined();
  expect(s).toEqual(before);
  const random = vi.spyOn(Math, "random");
  try {
    for (const [i, w] of obtainableWeapons.entries()) {
      random
        .mockReturnValueOnce(0.99)
        .mockReturnValue((i + 0.5) / obtainableWeapons.length);
      expect(drop(0)).toMatchObject({ slot: 6, weapon: w });
      expect(craft(s, 1, 6, 0, w)).toMatchObject({
        weapon: w,
        rank: 2,
        tier: 3,
      });
    }
  } finally {
    random.mockRestore();
  }
  expect(s.ore).toBe(1000 - 12 * obtainableWeapons.length);
  expect(restore(s).gear).toEqual(s.gear);
});
test("incompatible transfers and legacy kits fail before removing either knight's gear", () => {
  const s = fresh();
  const bow = makeGear(6, 1, 2, 3, "bow"),
    sword = makeGear(6, 0, 1, 1, "sword"),
    helm = makeGear(0, 0, 1, 1);
  s.gear = [bow, sword, helm];
  equip(s, bow, 1);
  equip(s, sword, 0);
  equip(s, helm, 0);
  equip(s, bow, 0);
  expect(s.gear.map((g) => g.owner)).toEqual([1, 0, 0]);
  equip(s, bow, 4);
  expect(bow.owner).toBe(4);
  equip(s, bow, null);
  s.loadouts = { 0: { A: [bow.id] } };
  const old = restore(s);
  wearKit(old, 0, "A");
  expect(old.gear).toEqual(s.gear);
  storeKit(s, 4, "B");
  expect(s.loadouts[4]).toBeUndefined();
});
test("legacy weapons keep their ids and stats, spare weapons take their first wielder's type", () => {
  const s = fresh();
  const worn = makeGear(6, 1, 4, 3),
    spare = makeGear(6, 3, 5, 4);
  delete worn.weapon;
  delete spare.weapon;
  worn.owner = 3;
  s.gear = [worn, spare];
  s.loadouts = { 2: { A: [spare.id] } };
  for (const copy of [withReserves(s), restore(s)]) {
    expect(copy.gear[0]).toEqual({ ...worn, weapon: "clericStaff" });
    expect(copy.gear[1].weapon).toBeUndefined();
    wearKit(copy, 2, "A");
    equip(copy, copy.gear[1], null);
    equip(copy, copy.gear[1], 0);
    expect(restore(copy).gear[1]).toMatchObject({
      id: spare.id,
      weapon: "axe",
      owner: null,
    });
  }
});
test("backup import rejects unknown, misplaced and wrongly worn weapons", () => {
  const s = fresh();
  const item = makeGear(6, 1, 2, 3, "bow");
  for (const bad of [
    { ...item, weapon: "hammer" },
    { ...item, slot: 0 },
    { ...item, owner: 3 },
  ]) {
    expect(() => parseBackup(JSON.stringify({ ...s, gear: [bad] }))).toThrow();
  }
});
