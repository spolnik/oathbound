import { test, expect } from "vitest";
import {
  fresh,
  awardHoard,
  makeGear,
  makeTreasure,
  nextTreasure,
  equip,
  enhance,
  type TreasureKey,
  type Save,
} from "../src/game";
import { parseBackup } from "../src/backup";
import { dismantle, storeKit, wearKit, reroll } from "../src/forge";
import { createBattle, type Field } from "../src/combat";
import { shieldHP } from "../src/status";

const restore = (s: Save) => parseBackup(JSON.stringify(s));
const high = () => 0.99999;
test("a legacy save earns all three treasures in order with at most eight wins between rewards", () => {
  const old = fresh();
  old.gear.push(makeGear(2, 1, 1, 1));
  const s = restore(old);
  for (const key of ["signet", "coalheart", "reliquary"]) {
    expect(nextTreasure(s)).toBe(key);
    if (s.hoard)
      for (let i = 0; i < 7; i++)
        expect(awardHoard(s, false, high)).toBeUndefined();
    expect(awardHoard(s, false, high)).toBe(s.gear[0].id);
    expect(s.gear[0]).toMatchObject({ treasure: key, tier: 3 });
  }
  expect(restore(s).hoard).toEqual({ wins: 17, misses: 0 });
  expect(s.gear).toHaveLength(4);
});
test("a target survives reloads, a difficulty switch and misses without resetting the guarantee", () => {
  const s = fresh();
  awardHoard(s, false, high);
  expect(awardHoard(s, false, () => 0.125)).toBeUndefined();
  s.hoard!.target = "reliquary";
  const next = restore(s);
  expect(awardHoard(next, true, () => 0.2)).toBeUndefined();
  expect(next.hoard?.misses).toBe(2);
  expect(awardHoard(next, true, () => 0.1999)).toBeTruthy();
  expect(next.gear[0]).toMatchObject({ treasure: "reliquary", tier: 4 });
  expect(next.hoard).toEqual({ wins: 4, misses: 0, target: "reliquary" });
  next.hoard!.misses = 8;
  expect(() => restore(next)).toThrow(/hoard/);
});
test("two rings can move independently and a loadout restores both positions", () => {
  const s = fresh();
  const [a, b, c] = (s.gear = [0, 1, 2].map(() => makeTreasure("signet", 3)));
  equip(s, a, 0);
  equip(s, b, 0);
  expect([a.slot, b.slot]).toEqual([7, 8]);
  storeKit(s, 0, "B");
  equip(s, c, 0, 8);
  expect([a.owner, b.owner, c.owner]).toEqual([0, null, 0]);
  equip(s, b, 1, 7);
  equip(s, b, null);
  const next = restore(s);
  wearKit(next, 0, "B");
  expect(next.gear.map((g) => [g.owner, g.slot])).toEqual([
    [0, 7],
    [0, 8],
    [null, 8],
  ]);
  expect(restore(next).gear).toEqual(next.gear);
});
test("locks and unique rolls survive enhancement and rerolls, with invalid item shapes rejected", () => {
  const s = fresh();
  const sword = makeTreasure("coalheart", 4, high);
  s.gear = [sword];
  equip(s, sword, 1);
  expect(sword.owner).toBeNull();
  sword.locked = true;
  dismantle(s, sword.id);
  s.gold = 10000;
  s.ore = 100;
  for (let i = 0; i < 16; i++) enhance(s, sword);
  reroll(s, sword.id, 0);
  expect(restore(s).gear[0]).toMatchObject({
    roll: 12,
    locked: true,
    plus: 16,
  });
  for (const change of [
    { roll: 13 },
    { weapon: "axe" },
    { slot: 7 },
    { roll: undefined },
    { treasure: undefined },
  ]) {
    expect(() =>
      restore({ ...s, gear: [{ ...sword, ...change } as typeof sword] }),
    ).toThrow(/equipment/);
  }
});

function arena(
  items: [number, TreasureKey, number?][],
  field: Partial<Field> = {},
  random = () => 0,
) {
  const s = fresh();
  s.team = [0, 8, 2, 3];
  s.roster.push(8);
  for (const [id, key, roll] of items) {
    const g = makeTreasure(key, 3, high);
    g.subs = [];
    if (roll) g.roll = roll;
    s.gear.push(g);
    equip(s, g, id);
    expect(g.owner).toBe(id);
  }
  return createBattle(s, 0, random, "Campaign", null, {
    foes: [14, 14, 14, 14],
    lv: 6,
    boss: false,
    initialHealth: [1, 1, 1, 0.4],
    bonus: () => ({ health: 1, attack: 1 }),
    ...field,
  });
}
function basics(b: ReturnType<typeof arena>) {
  while (b.turn?.round === 1)
    b.advance({ skill: 0, target: b.turn.options[0].targets[0] });
  return b.frames.filter((f) => f.skill && f.actor < 4 && !f.counter);
}
test("a crit spends one Burn for a shield and the strongest ally heals only once per round", () => {
  const b = arena([
    [0, "signet"],
    [0, "signet"],
    [0, "coalheart"],
    [8, "signet"],
    [8, "coalheart"],
    [2, "reliquary", 6],
    [3, "reliquary"],
  ]);
  const moves = basics(b).filter((f) => f.spentBurn);
  expect(moves).toHaveLength(2);
  const [first, second] = moves;
  expect(first.burn[first.affected[0]]).toBe(0);
  expect(shieldHP(first.statuses[first.actor])).toBe(
    Math.round(0.12 * b.units[first.actor].hp),
  );
  expect(first.change[3]).toBe(Math.round(0.1 * b.units[3].hp));
  expect(first.totals[3].healing).toBe(first.change[3]);
  expect(first.log).toContain("Reliquary");
  expect(second.log).not.toContain("Reliquary");
  expect(second.change[3]).toBe(0);
});
test("a fast Signet wearer feeds a slower swordsman across an intervening enemy turn", () => {
  const s = fresh();
  const ring = makeTreasure("signet", 3, high);
  const sword = makeTreasure("coalheart", 3, high);
  s.gear = [ring, sword];
  equip(s, ring, 1);
  equip(s, sword, 0);
  const b = createBattle(s, 0, () => 0, "Campaign", null, {
    foes: [16],
    lv: 6,
    boss: false,
    bonus: () => ({ health: 1, attack: 1 }),
  });
  expect(b.turn?.actor).toBe(1);
  b.units[4].speed = 115;
  const moves = basics(b);
  expect(moves[0].burn[4]).toBe(2);
  expect(b.frames.find((f) => f.burnTick)?.burn[4]).toBe(1);
  const spend = moves.find((f) => f.actor === 0)!;
  expect(spend.spentBurn).toBe(true);
  expect(spend.burn[4]).toBe(0);
});
test("a ring checks resistance before creating fuel", () => {
  const b = arena(
    [
      [0, "signet"],
      [0, "coalheart"],
    ],
    {},
    () => 0.88,
  );
  b.units[0].crit = 100;
  for (const u of b.units.slice(4)) u.resistance = 200;
  const hit = basics(b).find((f) => f.actor === 0)!;
  expect(hit.log).toContain("resisted");
  expect(hit.spentBurn).toBeUndefined();
  expect(shieldHP(hit.statuses[0])).toBe(0);
});
test("existing burns preserve stronger shields, and counters cannot restart the chain", () => {
  const b = arena([[0, "coalheart"]], {
    orders: [
      {
        friendly: false,
        label: "Pyre",
        effects: ["burn", "burn", "counter"],
        turns: 2,
      },
      { friendly: true, label: "Wall", effects: ["shield"], turns: 2 },
    ],
  });
  const hit = basics(b).find((f) => f.actor === 0)!;
  expect(hit.spentBurn).toBe(true);
  expect(hit.burn[hit.affected[0]]).toBe(1);
  expect(shieldHP(hit.statuses[0])).toBe(Math.round(b.units[0].hp * 0.15));
  expect(b.frames.some((f) => f.counter)).toBe(true);
  expect(
    b.frames.filter((f) => f.counter || f.tick).every((f) => !f.spentBurn),
  ).toBe(true);
});
