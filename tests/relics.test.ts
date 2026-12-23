import { expect, test } from "vitest";
import {
  fresh,
  awardHoard,
  guaranteedTreasure,
  hoardGuarantee,
  equip,
  makeTreasure,
  treasurePool,
  nextTreasure,
  targetTreasure,
  trackFor,
  hoardProgress,
  type Save,
  type TreasureKey,
} from "../src/game";
import { parseBackup } from "../src/backup";
import { createBattle, type Field } from "../src/combat";
import { dungeons, victory, spoils } from "../src/modes";
import { shieldHP } from "../src/status";
const restore = (s: Save) => parseBackup(JSON.stringify(s));
const high = () => 0.99999;

test("a guaranteed boss preview follows the target without consuming rolls or changing saves", () => {
  for (const hall of [-1, 0, 1, 2]) {
    const save = fresh();
    const target = treasurePool(hall).at(-1)!;
    targetTreasure(save, target);
    const before = JSON.stringify(save);
    expect(guaranteedTreasure(save, hall)).toBe(target);
    expect(JSON.stringify(save)).toBe(before);
    awardHoard(save, false, high, hall);
    expect(save.gear[0].treasure).toBe(target);
    for (let i = 1; i < hoardGuarantee(hall); i++) {
      expect(guaranteedTreasure(save, hall)).toBeUndefined();
      expect(awardHoard(save, false, high, hall)).toBeUndefined();
    }
    const restored = restore(save);
    expect(guaranteedTreasure(restored, hall)).toBe(target);
    awardHoard(restored, false, high, hall);
    expect(restored.gear[0].treasure).toBe(target);
    expect(guaranteedTreasure(restored, hall)).toBeUndefined();
  }
});

test("depth sets the star band and the extra chance without affecting Dragon", () => {
  for (const [stage, tier] of [2, 2, 2, 3, 3, 3, 3, 4, 4, 4].entries()) {
    const s = fresh();
    s.depths = [10, 10, 10];
    victory(s, dungeons[0], stage);
    expect(s.gear[1]).toMatchObject({ treasure: "vesper", tier });
    expect(awardHoard(s, stage >= 7, () => 0.12, 0)).toBeUndefined();
    expect(!!awardHoard(s, stage >= 7, () => 0.06, 0)).toBe(stage >= 7);
    expect(awardHoard(s, stage >= 7, () => 0.059, 0)).toBeTruthy();
  }
});
test("three independent dungeon pools alongside a legacy dragon track, including saved targets and difficulty", () => {
  const s = fresh();
  targetTreasure(s, "coalheart");
  targetTreasure(s, "rimewall");
  const old = restore(s);
  for (const [h, mode] of dungeons.entries()) {
    victory(old, mode, 0);
    expect(old.gear[0].treasure).toBeUndefined();
    expect(spoils[h]).toContain(old.gear[0].set);
    expect(old.gear[1]).toMatchObject({
      treasure: ["rimewall", "thornwake", "sunderspark"][h],
      slot: 6,
      tier: 2,
      rank: 3,
    });
    for (let j = 0; j < 11; j++)
      expect(awardHoard(old, false, high, h)).toBeUndefined();
    expect(trackFor(old, h)?.misses).toBe(11);
  }
  expect(nextTreasure(old)).toBe("coalheart");
  expect(old.hoard?.wins).toBe(0);
  targetTreasure(old, "vesper");
  const again = restore(old);
  expect(hoardProgress(again, 0)).toBe("Vesper · next victory");
  for (const h of [2, 0, 1]) {
    expect(awardHoard(again, true, high, h)).toBe(again.gear[0].id);
    expect(again.gear[0]).toMatchObject({
      tier: 4,
      treasure: treasurePool(h)[0],
    });
    expect(trackFor(again, h)?.misses).toBe(0);
  }
  expect(restore(again).gear).toEqual(again.gear);
  again.vaults![1]!.target = "coalheart";
  expect(() => restore(again)).toThrow(/hoard/);
  again.vaults = undefined;
  again.hoard!.target = "vesper";
  expect(() => restore(again)).toThrow(/hoard/);
});
test("named weapons keep their class even if a save changes their slot or role", () => {
  const s = fresh();
  for (const [key, owner] of [
    ["thornwake", 1],
    ["sunderspark", 2],
    ["vesper", 3],
    ["rimewall", 5],
  ] as const) {
    const item = makeTreasure(key, 4);
    if (!s.roster.includes(owner)) s.roster.push(owner);
    s.gear = [item];
    equip(s, item, 0);
    expect(item.owner).toBeNull();
    equip(s, item, owner);
    expect(restore(s).gear[0].owner).toBe(owner);
    item.weapon = "sword";
    expect(() => restore(s)).toThrow(/equipment/);
  }
});

const order = (
  friendly: boolean,
  effects: NonNullable<Field["orders"]>[number]["effects"],
  unit?: number,
) => ({ friendly, effects, unit, turns: 2, label: "Setup" });
function battle(
  items: [number, TreasureKey][],
  field: Partial<Field> = {},
  roll = 0,
) {
  const s = fresh();
  s.team = [5, 1, 2, 3];
  s.roster = [...new Set([...s.roster, ...s.team])];
  for (const [owner, key] of items) {
    const item = makeTreasure(key, 4, high);
    item.subs = [];
    s.gear.push(item);
    equip(s, item, owner);
  }
  return createBattle(s, 0, () => roll, "Campaign", null, {
    foes: [14, 14, 14, 14],
    lv: 12,
    boss: false,
    bonus: () => ({ health: 1, attack: 1 }),
    ...field,
  });
}
type Battle = ReturnType<typeof battle>;
function play(b: Battle, heal = false) {
  while (b.turn?.round === 1) {
    const skill = heal && b.turn.actor === 3 ? 1 : 0;
    b.advance({
      skill,
      target: skill === 1 ? 3 : b.turn.options[skill].targets[0],
    });
  }
  return b.frames.filter((f) => !f.counter && f.skill && f.actor < 4);
}
test("Rimewall catches one Freeze in a group and converts it to a shield, on either side", () => {
  const b = battle([[5, "rimewall"]], {
    orders: [order(true, ["freeze"], 1), order(true, ["freeze"], 2)],
  });
  expect(shieldHP(b.frames[0].statuses[0])).toBe(
    Math.round(b.units[0].hp * 0.16),
  );
  const stop = b.frames[1];
  expect(stop.log).toContain("Rimewall");
  expect(shieldHP(stop.statuses[1])).toBe(Math.round(b.units[1].hp * 0.16));
  expect(stop.statuses[1].some((e) => e.kind === "freeze")).toBe(false);
  expect(b.frames[2].statuses[2].some((e) => e.kind === "freeze")).toBe(true);
  const rival = fresh();
  rival.team = [5, 1, 2, 3];
  rival.roster.push(5);
  rival.gear = [{ ...makeTreasure("rimewall", 4, high), owner: 5 }];
  const mirrored = battle([], {
    foes: rival.team,
    rival,
    orders: [order(false, ["freeze"], 1)],
  });
  expect(mirrored.frames[1].log).toContain("Rimewall");
  expect(shieldHP(mirrored.frames[1].statuses[5])).toBeGreaterThan(0);
});
test("Thornwake passes at most three poison stacks on a lethal hit, even when the target's effects clear", () => {
  const b = battle([[1, "thornwake"]], {
    initialHealth: [1, 1, 1, 1, 0.01, 0.5, 1, 0.8],
    orders: [order(false, ["poison", "poison", "poison", "poison"])],
  });
  expect(b.turn?.actor).toBe(1);
  b.advance({ skill: 0, target: 4 });
  const hit = b.frames.find((f) => f.actor === 1 && f.skill)!;
  expect(hit.log).toContain("Poison ×3 passed");
  expect(hit.statuses[4]).toEqual([]);
  expect(
    hit.statuses[6].filter((s) => s.kind === "poison" && s.source === 1),
  ).toHaveLength(3);
  expect(hit.statuses[5].some((s) => s.source === 1)).toBe(false);
});
test("Thornwake rolls resistance and Sunderspark counts ailments, not stacks", () => {
  const b = battle(
    [
      [1, "thornwake"],
      [2, "sunderspark"],
    ],
    {
      foes: [16],
      orders: [order(false, ["burn", "burn", "poison", "poison"])],
    },
  );
  const frames = play(b);
  expect(frames.find((f) => f.actor === 1)?.log).toContain("Thornwake");
  expect(frames.find((f) => f.actor === 2)?.log).toContain(
    "Sunderspark · +40%",
  );
  const miss = battle([[1, "thornwake"]], {}, 0.8);
  miss.units[4].resistance = 999;
  expect(play(miss).find((f) => f.actor === 1)?.log).toContain("resisted");
});
test("Vesper exchanges some self healing for a ward on the lowest health teammate", () => {
  const initialHealth = [1, 0.23, 1, 0.2];
  const b = battle([[3, "vesper"]], { initialHealth });
  const heal = play(b, true).find((f) => f.actor === 3)!;
  expect(heal.log).toContain("Vesper");
  expect(shieldHP(heal.statuses[1])).toBe(Math.round(b.units[1].hp * 0.14));
  expect(heal.change[3]).toBe(Math.round(b.units[3].atk * 2.15 * 0.7));
  expect(heal.totals[3].healing).toBe(heal.change[3]);
});
