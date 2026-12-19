import { it, expect, vi } from "vitest";
import {
  fresh,
  isHero,
  ranks,
  malrec,
  flamus,
  heroes,
  summon,
  attributes,
  duplicateXp,
  train,
  knightLevel,
  awardPartyXp,
} from "../src/game";
import { simulate } from "../src/combat";
import { parseBackup } from "../src/backup";
import { encounter } from "../src/modes";

it("converts a legacy twelve-column roster on the exact guaranteed draw, including in a ten-pull", () => {
  const save = fresh();
  delete save.mythical;
  save.xp = Array(12).fill(0);
  save.xpTenths = Array(12).fill(0);
  save.shards = 100500;
  const old = parseBackup(JSON.stringify(save));
  const rng = vi.spyOn(Math, "random").mockReturnValue(0.93);
  try {
    for (let i = 0; i < 99; i++) summon(old, 10);
    for (let i = 0; i < 5; i++) summon(old, 1);
    expect(old.mythical).toBe(995);
    expect(old.roster).not.toContain(flamus);
    const loaded = parseBackup(JSON.stringify(old));
    const batch = summon(loaded, 10);
    expect(batch.map((d) => d.id).indexOf(flamus)).toBe(4);
    expect(loaded.mythical).toBe(5);
    expect(summon(loaded, 1)).toEqual([]);
    expect(loaded.mythical).toBe(5);
    loaded.team[1] = flamus;
    train(loaded, flamus);
    expect(knightLevel(loaded, flamus)).toBe(2);
    awardPartyXp(loaded, 3.5);
    expect(loaded.xpTenths![flamus]).toBe(5);
    expect(parseBackup(JSON.stringify(loaded))).toEqual(loaded);
    expect(loaded.roster.every(isHero)).toBe(true);
    expect(() =>
      parseBackup(JSON.stringify({ ...loaded, mythical: 1000 })),
    ).toThrow();
    expect(() =>
      parseBackup(
        JSON.stringify({ ...loaded, roster: [...loaded.roster, malrec] }),
      ),
    ).toThrow();
  } finally {
    rng.mockRestore();
  }
});

it("resets guarantees on an early 0.01% hit, excludes enemy healers and pays duplicate XP", () => {
  const s = fresh();
  const rng = vi.spyOn(Math, "random").mockReturnValue(0.0001);
  try {
    expect(summon(s, 1)[0].id).not.toBe(flamus);
    expect(s.mythical).toBe(1);
    s.legend = 79;
    s.epic = 9;
    rng.mockReturnValue(0.00009999);
    expect(summon(s, 1)).toEqual([{ id: flamus, duplicate: false }]);
    expect([s.epic, s.legend, s.mythical]).toEqual([0, 0, 0]);
    expect(summon(s, 1)).toEqual([{ id: flamus, duplicate: true }]);
    expect(s.trainingXp).toBe(duplicateXp(flamus));
    rng.mockReturnValueOnce(0.00999).mockReturnValueOnce(0.9999);
    expect(summon(s, 1)[0].id).toBe(48);
  } finally {
    rng.mockRestore();
  }
});

it("mixes both factions on ordinary floors with the full hero pool, no changes to the player's collection", () => {
  const s = fresh(),
    original = structuredClone(s);
  const seen = new Set<number>();
  for (let i = 0; i < 100; i++) {
    const { foes, boss } = encounter(s, "Tower", i);
    expect(foes).toHaveLength(boss ? 3 : 4);
    expect(foes.some(isHero)).toBe(!boss);
    expect(foes.some((id) => !isHero(id))).toBe(true);
    foes.forEach((id) => seen.add(id));
    const battle = simulate(s, i, () => 0.42, "Tower");
    expect(battle.frames.at(-1)!.hp.every(Number.isFinite)).toBe(true);
  }
  expect(heroes.every((id) => seen.has(id))).toBe(true);
  expect(seen.has(malrec)).toBe(true);
  expect(s).toEqual(original);
});

it("credits Burn to both casters and gives Malrec a working enemy-only heal", () => {
  const s = fresh();
  s.team = [flamus, 0, 1, 2];
  s.roster.push(flamus);
  const fight = simulate(s, 0, () => 0.5, "Dragon", null);
  expect(
    new Set(fight.frames.filter((f) => f.burnTick).map((f) => f.actor)),
  ).toEqual(new Set([0, 4]));
  for (const frame of fight.frames) {
    expect(frame.totals.reduce((n, t) => n + t.dealt - t.taken, 0)).toBe(0);
  }
  const battle = simulate(s, 13, () => 0.45);
  const caster = battle.ids.indexOf(malrec);
  expect(caster).toBeGreaterThan(3);
  expect(
    battle.frames.some(
      (f) =>
        f.actor === caster &&
        f.skill?.healing &&
        f.change.slice(4).some((v) => v > 0),
    ),
  ).toBe(true);
  expect(battle.frames.at(-1)!.totals[caster].healing).toBeGreaterThan(0);
  expect(attributes(s, flamus).atk).toBeGreaterThan(attributes(s, 1).atk);
});
it("carries an old 9-draw counter through the 19th miss and guarantees Epic on draw 20", () => {
  const rng = vi.spyOn(Math, "random").mockReturnValue(0.95);
  try {
    const old = parseBackup(JSON.stringify({ ...fresh(), epic: 9, legend: 9 }));
    expect(summon(old, 10).every((p) => ranks[p.id] < 3)).toBe(true);
    expect(old.epic).toBe(19);
    const current = parseBackup(JSON.stringify(old));
    expect(ranks[summon(current, 1)[0].id]).toBe(3);
    expect([current.epic, current.legend]).toEqual([0, 20]);
    expect(() => parseBackup(JSON.stringify({ ...old, epic: 20 }))).toThrow();
  } finally {
    rng.mockRestore();
  }
});
