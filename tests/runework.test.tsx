import { test, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  fresh,
  makeGear,
  makeTreasure,
  equip,
  rollEquipment,
  type Save,
} from "../src/game";
import { RecipeFind, RuneChanges } from "../src/RuneBench";
import {
  patterns,
  patternKeys,
  learnAtRuins,
  learnPattern,
  activeOn,
  carveForRival,
  etch,
  shiftRune,
  unmakeRune,
  type Pattern,
} from "../src/runework";
import { dungeons, victory } from "../src/modes";
import { corruptGear, storeKit, wearKit } from "../src/forge";
import { parseBackup } from "../src/backup";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import {
  encodeBookmark,
  readBookmark,
  snapshot,
} from "../src/kingdom/archives";
import { createBattle, type Field } from "../src/combat";
import { vaultTrial } from "../src/trialParty";
function workshop() {
  const s = fresh();
  s.ore = 100;
  s.gold = 4000;
  s.gear = [0, 1, 2, 3, 4, 5].map((i) => ({
    ...makeGear(i, i, 2, 0),
    main: 0,
  }));
  return s;
}
function link(s: Save, pattern: Pattern, start = 0, hero = 0) {
  learnPattern(s, pattern);
  const a = s.gear[start],
    b = s.gear[start + 1];
  expect(etch(s, pattern, a.id, b.id)).toBe(true);
  equip(s, a, hero);
  equip(s, b, hero);
}
test("campaign, Dragon and dungeon victories give every recipe once, including replays on old saves", () => {
  const s = fresh();
  s.cleared = 8;
  for (let i = 0; i < 2; i++) {
    victory(s, "Campaign", 4);
    victory(s, "Dragon", 0);
    for (const mode of dungeons) victory(s, mode, 0);
  }
  expect(s.runeBook).toEqual(patternKeys);
  expect(parseBackup(JSON.stringify(s)).runeBook).toEqual(patternKeys);
  const w = fresh();
  expect([0, 1, 2, 3, 4].map(() => learnAtRuins(w))).toEqual([
    "thorn",
    "frost",
    "grave",
    "anvil",
    undefined,
  ]);
  for (const pattern of patternKeys)
    expect(renderToStaticMarkup(<RecipeFind pattern={pattern} />)).toContain(
      patterns[pattern].name,
    );
});
test("no accidental spending on locked, named, occupied, unknown or duplicate slots", () => {
  const s = workshop(),
    [a, b, c] = s.gear;
  const same = makeGear(0, 1, 3, 0),
    relic = makeTreasure("ashes", 4);
  s.gear.push(same, relic);
  expect(etch(s, "wind", a.id, b.id)).toBe(false);
  learnPattern(s, "wind");
  expect(etch(s, "wind", a.id, a.id)).toBe(false);
  expect(etch(s, "wind", a.id, same.id)).toBe(false);
  expect(etch(s, "wind", a.id, relic.id)).toBe(false);
  a.locked = true;
  expect(etch(s, "wind", a.id, b.id)).toBe(false);
  delete a.locked;
  s.ore = 5;
  expect(etch(s, "wind", a.id, b.id)).toBe(false);
  expect(s.gold).toBe(4000);
  expect(a.rune).toBeUndefined();
  s.ore = 6;
  expect(etch(s, "wind", a.id, b.id)).toBe(true);
  expect(etch(s, "wind", a.id, b.id)).toBe(false);
  expect(shiftRune(s, a.id, b.id)).toBe(false);
  a.locked = true;
  expect(shiftRune(s, a.id, c.id)).toBe(false);
  expect(unmakeRune(s, a.id)).toBe(false);
  expect(s.ore).toBe(0);
  expect(s.gold).toBe(3820);
});
test("the mark follows the item through transfer, saved kits and corruption", () => {
  const s = workshop();
  s.gear[0] = rollEquipment(0, 0, 6, 4);
  const [a, b, c] = s.gear;
  link(s, "ember");
  storeKit(s, 0, "A");
  equip(s, b, 1);
  expect(activeOn(s, 0).size + activeOn(s, 1).size).toBe(0);
  const preview = renderToStaticMarkup(
    <RuneChanges save={s} g={b} knight={0} />,
  );
  expect(preview).toContain("Aldric gains Dragonfire");
  equip(s, b, null);
  wearKit(s, 0, "A");
  expect([...activeOn(s, 0)]).toEqual(["ember"]);
  expect(
    renderToStaticMarkup(<RuneChanges save={s} g={a} knight={1} />),
  ).toContain("Aldric loses Dragonfire");
  equip(s, a, null);
  delete s.loadouts;
  corruptGear(s, a.id, "iron", () => 0.91);
  expect(a.corruption?.fate).toBe("fractured");
  expect(shiftRune(s, a.id, c.id)).toBe(false);
  expect(unmakeRune(s, a.id)).toBe(false);
  expect(shiftRune(s, b.id, c.id)).toBe(true);
  expect(b.rune).toBeUndefined();
  equip(s, a, 0);
  equip(s, c, 0);
  expect([...activeOn(s, 0)]).toEqual(["ember"]);
  expect(unmakeRune(s, c.id)).toBe(true);
  expect(activeOn(s, 0).size).toBe(0);
  const ore = s.ore!;
  expect(etch(s, "ember", a.id, b.id)).toBe(true);
  expect(s.ore).toBe(ore - 3);
});
test("allies and rival resolve their own matching pairs once even with mirror heroes", () => {
  const s = workshop(),
    enemy = workshop();
  link(s, "wind");
  link(s, "wind", 2);
  link(enemy, "frost");
  delete enemy.runeBook;
  const f = createBattle(s, 0, () => 0.5, "Campaign", null, {
    foes: enemy.team,
    lv: 1,
    boss: false,
    rival: enemy,
    bonus: () => ({ health: 1, attack: 1 }),
  });
  expect([...f.runes[0]]).toEqual(["wind"]);
  expect([...f.runes[4]]).toEqual(["frost"]);
  expect(f.frames[0].statuses[0]).toContainEqual({
    kind: "haste",
    source: 0,
    turns: 2,
  });
  expect(f.frames[0].statuses[4]).toContainEqual({
    kind: "shield",
    source: 4,
    turns: 3,
    capacity: Math.round(f.units[4].hp * 0.18),
  });
});
test("Dragonfire and Thorncoil trigger once a round, credit the wearer and preserve the trial inventory", () => {
  const s = workshop();
  link(s, "ember");
  link(s, "thorn", 2);
  const initial = structuredClone(s.gear);
  const f = vaultTrial(() => 0.5, s.gear);
  while (f.turn) f.advance();
  for (const [name, kind] of [
    ["Dragonfire", "burn"],
    ["Thorncoil", "poison"],
  ]) {
    const triggers = f.frames.filter((t) => t.log.includes(name));
    expect(triggers.length).toBeGreaterThan(1);
    expect(new Set(triggers.map((t) => t.round)).size).toBe(triggers.length);
    expect(triggers[0].statuses[4]).toContainEqual(
      expect.objectContaining({ kind, source: 0 }),
    );
  }
  expect(s.gear).toEqual(initial);
});
function duel(s: Save, field: Partial<Field> = {}) {
  const f = createBattle(s, 0, () => 0.5, "Campaign", null, {
    foes: [16],
    lv: 2,
    boss: true,
    bonus: () => ({ attack: 1, health: 1 }),
    ...field,
  });
  while (f.turn && f.turn.round <= 4) f.advance();
  return f;
}
test("Second Spring protects a wounded wearer once", () => {
  const s = workshop();
  link(s, "grave");
  // Elara heals Aldric before the dragon strikes.
  const f = duel(s, { initialHealth: [0.25, 1, 1, 1] });
  const triggers = f.frames.filter((t) => t.log.includes("Second Spring"));
  expect(triggers).toHaveLength(1);
  expect(triggers[0].statuses[0].map((t) => t.kind)).toEqual(
    expect.arrayContaining(["regen", "ward"]),
  );
});
test("Shatterbrand multiplies direct damage only against an afflicted target", () => {
  const s = workshop();
  link(s, "anvil", 0, 1);
  const strike = (save: Save, tag: boolean) => {
    const f = duel(save, {
      orders: tag
        ? [{ effects: ["poison"], friendly: false, turns: 2, label: "Venom" }]
        : [],
    });
    return -f.frames.find((t) => t.actor === 1 && t.skill)!.change[4];
  };
  const plain = structuredClone(s);
  delete plain.gear[0].rune;
  expect(strike(s, false)).toBe(strike(plain, false));
  expect(Math.abs(strike(s, true) - 1.15 * strike(plain, true))).toBeLessThan(
    1.1,
  );
});
test("book and glyphs survive both saves, forged keys fail both readers", async () => {
  const s = workshop();
  link(s, "grave");
  const w = newCampaign(0, "grand", false, "Chain");
  const read = async () =>
    readBookmark(await encodeBookmark(snapshot(w, "Runes")));
  w.sides[1].save.gear.push(...s.gear);
  w.sides[1].save.runeBook = s.runeBook;
  expect((await read()).world.sides[1].save.gear.at(-6)?.rune).toEqual(
    s.gear[0].rune,
  );
  expect(parseBackup(JSON.stringify(s)).gear).toEqual(s.gear);
  for (const invalid of [
    { half: 2, pattern: "grave" },
    { half: 1, pattern: "constructor" },
    null,
  ]) {
    Object.assign(s.gear[0], { rune: invalid });
    expect(() => parseBackup(JSON.stringify(s))).toThrow();
    await expect(read()).rejects.toThrow();
  }
  delete s.gear[0].rune;
  s.runeBook!.push("grave");
  expect(() => parseBackup(JSON.stringify(s))).toThrow();
  await expect(read()).rejects.toThrow();
});

test("rivals use real learned marks, retain construction funds and repair a split pair", () => {
  const s = workshop();
  s.gear.forEach((g) => equip(s, g, 0));
  expect(carveForRival(s, [0], 750)).toBeUndefined();
  learnPattern(s, "wind");
  learnPattern(s, "ember");
  s.gold = 929;
  expect(carveForRival(s, [0], 750)).toBeUndefined();
  s.gold = 930;
  s.ore = 18;
  expect(carveForRival(s, [0], 750)).toBe("wind");
  expect([...activeOn(s, 0)]).toEqual(["wind"]);
  expect([s.gold, s.ore]).toEqual([750, 12]);
  const lost = s.gear.find((g) => g.rune?.half === 0)!;
  lost.owner = null;
  s.gold += 90;
  s.ore += 3;
  expect(carveForRival(s, [0], 750)).toBe("wind");
  expect([...activeOn(s, 0)]).toEqual(["wind"]);
  expect([s.gold, s.ore]).toEqual([750, 12]);
  expect(lost.rune?.pattern).toBe("wind");
});
