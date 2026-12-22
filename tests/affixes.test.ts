import { expect, test } from "vitest";
import {
  fresh,
  attributes,
  enhance,
  equip,
  makeGear,
  rollEquipment,
  type Gear,
} from "../src/game";
import { baseMin, bestTier, rollAffixes, validAffixes } from "../src/affixes";
import {
  dismantle,
  reroll,
  sellGear,
  storeKit,
  wearKit,
  transferAffix,
} from "../src/forge";
import { parseBackup } from "../src/backup";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import {
  snapshot,
  readBookmark,
  encodeBookmark,
} from "../src/kingdom/archives";

function item(rank = 5, stars = 6, random = 0) {
  const g: Gear = { ...makeGear(0, 0, stars, 0), rank, main: 0 };
  rollAffixes(g, () => random);
  return g;
}
test("count thresholds, tier limits, and rolls hold at every star level", () => {
  for (let stars = 1; stars <= 6; stars++)
    for (let rank = 2; rank <= 5; rank++) {
      const low = item(rank, stars);
      expect(low.subs).toHaveLength(rank + 1);
      expect(validAffixes(low)).toBe(true);
      expect(low.subs.every(([, value]) => value === 1)).toBe(true);
      const high = item(rank, stars, 0.9999);
      expect(high.subs).toHaveLength(6);
      expect(high.affixes!.every((m) => m.tier === bestTier(stars))).toBe(true);
      expect(
        high.subs.every(([, v]) => v === baseMin(bestTier(stars)) + 1),
      ).toBe(true);
      expect(validAffixes(high)).toBe(true);
    }
  expect([0, 0.5, 0.8, 0.95].map((n) => item(2, 3, n).subs.length)).toEqual([
    3, 4, 5, 6,
  ]);
});
test("upgrades keep six separate stats, rerolls keep tiers, old items keep four", () => {
  const save = fresh();
  save.ore = 100;
  save.gold = 20000;
  const g = item(),
    old = makeGear(1, 1, 6, 5);
  save.gear = [g, old];
  for (let n = 0; n < 16; n++) {
    enhance(save, g);
    enhance(save, old);
  }
  expect(old.affixes).toBeUndefined();
  expect(old.subs).toHaveLength(4);
  expect(g.subs.reduce((sum, [, n]) => sum + n, 0)).toBe(10);
  expect(g.affixes!.reduce((sum, m) => sum + m.boosts, 0)).toBe(4);
  const original = structuredClone(g);
  reroll(save, g.id, 5);
  expect(g.subs[5]).toEqual([7, original.subs[5][1]]);
  expect(g.affixes).toEqual(original.affixes);
  expect(parseBackup(JSON.stringify(save)).gear).toEqual(save.gear);
});
function pair() {
  const target = item(),
    donor = item(2);
  target.plus = 4;
  target.affixes![0].boosts = 1;
  target.subs[0][1] = 2;
  donor.plus = 8;
  donor.affixes![0] = { tier: 1, boosts: 2 };
  donor.subs[0] = [7, 8];
  const save = fresh();
  save.gear = [target, donor];
  return { save, target, donor };
}
test("transfer consumes exactly one spare and applies the receiver’s upgrades in combat", () => {
  const { save, target, donor } = pair();
  equip(save, target, 0);
  storeKit(save, 0, "A");
  const before = attributes(save, 0);
  expect(transferAffix(save, target.id, 0, donor.id, 0)).toEqual({
    stat: 7,
    tier: 1,
    boosts: 1,
    value: 7,
  });
  expect(transferAffix(save, target.id, 0, donor.id, 0)).toBeUndefined();
  expect(save.gear).toEqual([target]);
  equip(save, target, null);
  const restored = parseBackup(JSON.stringify(save));
  wearKit(restored, 0, "A");
  expect(attributes(restored, 0).resistance).toBe(before.resistance + 7);
  expect(attributes(restored, 0).accuracy).toBe(before.accuracy);
  expect(restored.gear[0].subs[0]).toEqual([7, 7]);
});
test("gear in use, locked or in loadouts cannot be lost to a transfer, dismantling or sale", () => {
  const { save, target, donor } = pair();
  function protectedState() {
    const snapshot = structuredClone(save);
    transferAffix(save, target.id, 0, donor.id, 0);
    sellGear(save, donor.id);
    dismantle(save, donor.id);
    expect(save).toEqual(snapshot);
  }
  donor.locked = true;
  protectedState();
  donor.locked = false;
  equip(save, donor, 0);
  protectedState();
  storeKit(save, 0, "A");
  equip(save, donor, null);
  protectedState();
  const gold = save.gold;
  sellGear(save, target.id);
  sellGear(save, target.id);
  expect(save.gold).toBe(gold + 300);
  expect(save.gear).toEqual([donor]);
});
test("rejects illegal side, duplicate, self, lock and over-tier transfers before consuming anything", () => {
  const { save, target, donor } = pair();
  const before = structuredClone(save);
  transferAffix(save, target.id, 1, donor.id, 0);
  transferAffix(save, target.id, 2, donor.id, 0.5);
  transferAffix(save, target.id, 0, target.id, 0);
  donor.subs[0][0] = 3;
  transferAffix(save, target.id, 0, donor.id, 0);
  donor.subs[0][0] = 7;
  target.locked = true;
  transferAffix(save, target.id, 0, donor.id, 0);
  delete target.locked;
  target.tier = 2;
  transferAffix(save, target.id, 0, donor.id, 0);
  target.tier = 6;
  expect(save).toEqual(before);
});
test("both archive formats reject invalid affix payloads", async () => {
  const w = newCampaign(0, "grand", false, "Hearth");
  const save = fresh();
  const g = rollEquipment(0, 0, 6, 5);
  save.gear = [g];
  w.sides[1].save.gear.push(g);
  const resume = async () =>
    readBookmark(await encodeBookmark(snapshot(w, "Review")));
  await expect(resume()).resolves.toBeDefined();
  const broken = () =>
    expect(() => parseBackup(JSON.stringify(save))).toThrow();
  g.affixes![0].tier = 0;
  broken();
  await expect(resume()).rejects.toThrow();
  g.affixes![0].tier = 1;
  g.subs[0][1] = 35;
  broken();
  g.subs[0][1] = 6;
  g.affixes![1].boosts = 1;
  broken();
  g.affixes!.pop();
  broken();
  delete g.affixes;
  broken();
});
