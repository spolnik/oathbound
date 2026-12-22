import { expect, test, vi } from "vitest";
import {
  fresh,
  attributes,
  enhance,
  equip,
  makeGear,
  makeTreasure,
  rollEquipment,
  mainValue,
  obtainableWeapons,
} from "../src/game";
import {
  polish,
  fuse,
  corruptGear,
  storeKit,
  wearKit,
  transferAffix,
  reroll,
} from "../src/forge";
import {
  ancientBase,
  rollAncient,
  fates,
  riteKeys,
  riteBonus,
} from "../src/antiquity";
import { temper } from "../src/kingdom/treasure";
import { dungeons, victory } from "../src/modes";
import { parseBackup } from "../src/backup";
import { govern, startWorld } from "../src/kingdom/world";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import {
  snapshot,
  readBookmark,
  encodeBookmark,
} from "../src/kingdom/archives";

function bench() {
  const s = fresh();
  s.gold = 20000;
  s.ore = 300;
  const g = rollEquipment(0, 0, 6, 4),
    d = rollEquipment(1, 1, 6, 4);
  g.inscription = { key: "cinder", value: 12, source: "Hearth" };
  s.gear = [g, d];
  return { s, g, d };
}
test("every obtainable base has a distinct ancient bonus and title", () => {
  const titles = new Set<string>();
  for (const g of [
    ...Array.from({ length: 6 }, (_, i) => rollEquipment(i, 0, 4, 2)),
    ...obtainableWeapons.map((w) => rollEquipment(6, 0, 4, 2, w)),
  ]) {
    const [title, stat, amount] = ancientBase(g)!;
    titles.add(title);
    expect(stat).toBeGreaterThanOrEqual(0);
    expect(amount).toBeGreaterThan(0);
    expect(rollAncient(g, false, () => 0.08).ancient).toBeUndefined();
    expect(rollAncient(g, true, () => 0.12).ancient).toBeUndefined();
    expect(rollAncient(g, true, () => 0.11999).ancient).toBe(true);
  }
  expect(titles.size).toBe(obtainableWeapons.length + 6);
  expect(
    rollAncient(rollEquipment(2, 0, 3, 1), true, () => 0).ancient,
  ).toBeUndefined();
});
test("dragon and all equipment dungeons award an Ancient in addition to the bonus treasure", () => {
  for (const mode of ["Dragon" as const, ...dungeons]) {
    const s = fresh();
    const rng = vi
      .spyOn(Math, "random")
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(0.9999)
      .mockReturnValue(0.04);
    try {
      victory(s, mode, 0);
    } finally {
      rng.mockRestore();
    }
    expect(s.gear[0]).toMatchObject({ rank: 4, ancient: true });
    expect(s.gear.some((t) => t.treasure)).toBe(true);
    expect(parseBackup(JSON.stringify(s)).gear).toEqual(s.gear);
  }
});
test("quality scales with upgrades and fusion preserves the kept item's identity", () => {
  const { s, g, d } = bench();
  for (let i = 0; i < 5; i++) polish(s, g.id);
  expect(s.ore).toBe(288);
  expect(mainValue(g)).toBe(8.4);
  for (let i = 0; i < 5; i++) enhance(s, g);
  expect(mainValue(g)).toBe(16.8);
  const old = structuredClone(g);
  expect(fuse(s, g.id, d.id)).toEqual({ ...old, ancient: true });
  expect(fuse(s, g.id, d.id)).toBeUndefined();
  expect(s.ore).toBe(268);
  expect(s.gear).toHaveLength(1);
  equip(s, g, 0);
  expect(attributes(s, 0).resistance).toBe(
    attributes({ ...s, gear: [{ ...old, owner: 0 }] }, 0).resistance + 8,
  );
});
test("each rite has four disjoint outcomes with exact consequences and immutable rolls", () => {
  for (const rite of riteKeys)
    for (const [i, n] of [0, 0.15, 0.6, 0.85].entries()) {
      const { s, g, d } = bench();
      polish(s, g.id);
      const before = mainValue(g);
      const mark = corruptGear(s, g.id, rite, () => n)!;
      expect(mark).toEqual({ rite, fate: fates[i].id });
      expect(riteBonus(mark)[1]).toBe(
        [2, 1, 0, 0][i] * { flame: 6, iron: 7, gale: 4 }[rite],
      );
      expect(mainValue(g)).toBe(i === 3 ? 5.5 : before);
      const snapshot = structuredClone(s);
      enhance(s, g);
      polish(s, g.id);
      reroll(s, g.id, 0);
      temper(s, g.id);
      fuse(s, g.id, d.id);
      fuse(s, d.id, g.id);
      corruptGear(s, g.id, rite);
      transferAffix(s, g.id, 0, d.id, 0);
      transferAffix(s, d.id, 0, g.id, 0);
      expect(s).toEqual(snapshot);
      expect(parseBackup(JSON.stringify(s)).gear).toEqual(s.gear);
    }
});
test("an exalted gale roll survives kits, equips and improves live Speed", () => {
  const { s, g } = bench();
  equip(s, g, 0);
  const base = attributes(s, 0).speed;
  equip(s, g, null);
  corruptGear(s, g.id, "gale", () => 0.01);
  equip(s, g, 0);
  storeKit(s, 0, "B");
  equip(s, g, null);
  const restored = parseBackup(JSON.stringify(s));
  wearKit(restored, 0, "B");
  expect(attributes(restored, 0).speed).toBe(base + 8);
});
test("failed, self, protected and invalid operations never spend or destroy gear", () => {
  const { s, g, d } = bench();
  function fail() {
    const snapshot = structuredClone(s);
    fuse(s, g.id, d.id);
    fuse(s, d.id, g.id);
    corruptGear(s, g.id, "flame");
    expect(s).toEqual(snapshot);
  }
  expect(fuse(s, g.id, g.id)).toBeUndefined();
  s.gold = 0;
  fail();
  s.gold = 3000;
  s.ore = 0;
  fail();
  s.ore = 60;
  g.locked = true;
  fail();
  expect(polish(s, g.id)).toBeUndefined();
  delete g.locked;
  equip(s, g, 0);
  fail();
  storeKit(s, 0, "A");
  equip(s, g, null);
  fail();
  for (const old of [makeGear(0, 1, 6, 4), makeTreasure("ashes", 4)]) {
    s.gear.push(old);
    expect(polish(s, old.id)).toBeUndefined();
    expect(corruptGear(s, old.id, "iron")).toBeUndefined();
    expect(fuse(s, d.id, old.id)).toBeUndefined();
  }
});
test("both archive formats reject invalid finishes and restore a genuine sealed Ancient", async () => {
  const { s, g, d } = bench();
  const w = newCampaign(0, "grand", false, "Copper");
  polish(s, g.id);
  fuse(s, g.id, d.id);
  corruptGear(s, g.id, "iron", () => 0.2);
  w.sides[0].save.gear.push(g);
  const resume = async () =>
    readBookmark(await encodeBookmark(snapshot(w, "Ancient")));
  expect((await resume()).world.sides[0].save.gear.at(-1)).toEqual(g);
  const good = structuredClone(g);
  for (const changes of [
    { quality: 30 },
    { quality: 4 },
    { ancient: 1 },
    { corruption: { rite: "frost", fate: "sealed" } },
    { corruption: { rite: "gale", fate: "other" } },
    { corruption: null },
    { affixes: undefined },
  ]) {
    Object.assign(g, changes);
    expect(() => parseBackup(JSON.stringify(s))).toThrow();
    await expect(resume()).rejects.toThrow();
    Object.assign(g, good);
  }
});

test("a sealed capture does not stop the rival improving the rest of the kit", () => {
  const w = startWorld(0),
    s = w.sides[1].save;
  const { g, d } = bench();
  g.corruption = { rite: "gale", fate: "fractured" };
  g.owner = d.owner = s.team[0];
  s.gear = [g, d];
  s.ore = 0;
  s.gold = 30000;
  govern(w, 1);
  expect(g.plus).toBe(0);
  expect(d.plus).toBe(1);
});
