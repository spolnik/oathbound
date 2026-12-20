import { it, expect } from "vitest";
import { kit, describe } from "../src/abilities";
import { createBattle, simulate } from "../src/combat";
import { fresh, names, ranks } from "../src/game";

it("gives every unit an unlimited basic attack and the right number of cooldowns", () => {
  names.forEach((_, id) => {
    const moves = kit(id);
    expect(moves).toHaveLength(ranks[id] >= 4 ? 4 : 3);
    expect(moves[0].cooldown).toBe(0);
    for (const skill of moves.slice(1)) {
      expect(skill.cooldown).toBeGreaterThan(1);
      expect(describe(skill)).toContain(skill.power + "%");
    }
  });
});

it("resolves the selected slot and rejects illegal commands without spending a turn", () => {
  const battle = createBattle(fresh(), 0, () => 0.5);
  const turn = battle.turn!;
  expect(battle.ids[turn.actor]).toBe(1);
  for (const choice of [
    { skill: 2, target: 5 },
    { skill: 1, target: 0 },
    { skill: 0, target: 8 },
  ]) {
    expect(() => battle.advance(choice)).toThrow();
    expect(battle.turn).toBe(turn);
  }
  battle.advance({ skill: 1, target: 6 });
  const shot = battle.frames[1];
  expect(shot.skill?.name).toBe("Piercing shot");
  expect(shot.change[6]).toBeLessThan(0);
  expect(shot.change.filter(Boolean)).toHaveLength(1);
  expect(shot.totals[turn.actor].dealt).toBe(-shot.change[6]);
});

it("starts cooldowns only on use and leaves basics ready", () => {
  const battle = createBattle(fresh(), 0, () => 0.5, "Dragon", null);
  const counts: number[] = [];
  while (battle.turn) {
    const { options, actor, round } = battle.turn;
    if (battle.ids[actor] === 1) {
      counts.push(options[1].remaining);
      if (options[1].remaining)
        expect(() => battle.advance({ skill: 1, target: 4 })).toThrow();
    }
    expect(options[0].remaining).toBe(0);
    battle.advance({
      skill: battle.ids[actor] === 1 && round === 2 ? 1 : 0,
      target: 4,
    });
  }
  expect(counts.slice(0, 5)).toEqual([0, 0, 2, 1, 0]);
  expect(() => battle.advance()).toThrow();
  const breath = battle.frames.filter(
    (f) => f.skill?.name === "Furnace breath",
  );
  expect(breath.slice(0, 2).map((f) => f.round)).toEqual([1, 4]);
});

it("gives repeated enemy types independent cooldowns", () => {
  const { frames } = simulate(fresh(), 0, () => 0.5);
  const ambush = frames.filter(
    (f) => f.skill?.name === "Ambush" && f.round === 1,
  );
  expect(ambush.map((f) => f.actor)).toEqual([4, 7]);
  expect(
    frames.filter(
      (f) =>
        f.actor >= 4 && f.skill?.name === "Ambush" && [2, 3].includes(f.round),
    ),
  ).toHaveLength(0);
});

it("can heal a specific wounded ally and cleanse the whole party with a separate legendary skill", () => {
  const save = fresh();
  save.team = [0, 1, 3, 11];
  const battle = createBattle(save, 0, () => 0.5, "Dragon", null);
  let healed = false,
    cleansed = false;
  while (battle.turn) {
    const { actor, options, round } = battle.turn;
    if (actor === 2 && options[1].targets.length > 1) {
      const target = options[1].targets.at(-1)!;
      const next = battle.frames.length;
      battle.advance({ skill: 1, target });
      expect(battle.frames[next].change[target]).toBeGreaterThan(0);
      expect(battle.frames[next].change.filter(Boolean)).toHaveLength(1);
      healed = true;
    } else if (actor === 3 && round >= 2 && options[2].targets.length) {
      const next = battle.frames.length;
      battle.advance({ skill: 2, target: options[2].targets[0] });
      const chorus = battle.frames[next];
      expect(chorus.burn.every((n) => n === 0)).toBe(true);
      expect(chorus.change.filter((v) => v > 0).length).toBeGreaterThan(1);
      cleansed = true;
      break;
    } else battle.advance({ skill: 0, target: 4 });
  }
  expect([healed, cleansed]).toEqual([true, true]);
});

it("restricts manual attacks during an enemy Taunt and lets Cleave hit the whole line", () => {
  const save = fresh();
  save.difficulty = 1;
  save.xp = save.xp.map(() => 50000);
  const battle = createBattle(save, 1, () => 0.5);
  let checked = false;
  while (battle.turn?.round === 1) {
    const { options, actor, taunting } = battle.turn;
    if (taunting.includes(5)) {
      expect(options[0].targets).toEqual([5]);
      expect(() => battle.advance({ skill: 0, target: 4 })).toThrow();
      if (battle.ids[actor] === 2) {
        expect(options[1].targets).toEqual([4, 5, 6, 7]);
        checked = true;
      }
    }
    battle.advance({ skill: 0, target: options[0].targets.at(-1)! });
  }
  expect(checked).toBe(true);
});

it("Auto prioritizes living focused enemies while retaining healing, group and taunt rules", () => {
  const save = fresh();
  const battle = createBattle(save, 0, () => 0.5);
  const hits = new Set<number>();
  let fallback = false;
  while (battle.turn) {
    const { actor, options } = battle.turn;
    const next = battle.frames.length;
    battle.advance({ focus: 6 });
    const frame = battle.frames[next];
    expect(frame.actor).toBe(actor);
    const skill = frame.skill!;
    const legal = options.find((o) => o.skill.name === skill.name)!.targets;
    if (skill.healing) expect(frame.affected.every((i) => i < 4)).toBe(true);
    else if (skill.group) expect(frame.affected).toEqual(legal);
    else if (legal.includes(6)) {
      expect(frame.affected).toEqual([6]);
      hits.add(actor);
    } else {
      expect(legal).toContain(frame.affected[0]);
      fallback = true;
    }
  }
  expect(hits.size).toBeGreaterThan(1);
  expect(fallback).toBe(true);
});

it("Auto ignores invalid focus orders and cannot attack a screened back row", () => {
  const baseline = createBattle(fresh(), 0, () => 0.42);
  baseline.advance();
  for (const focus of [0, -1, 25]) {
    const f = createBattle(fresh(), 0, () => 0.42);
    f.advance({ focus });
    expect(f.frames).toEqual(baseline.frames);
  }
  const save = fresh();
  save.team = [2, 2, 2, 2];
  const f = createBattle(save, 0, () => 0.42, "Campaign", null, {
    tactics: { terrain: "High ground", slots: [1, 3, 4, 5] },
    foes: [14, 13, 13, 13],
    boss: false,
    lv: 1,
    bonus: () => ({ health: 1, attack: 1 }),
  });
  const next = f.frames.length;
  f.advance({ focus: 7 });
  expect(f.frames[next].affected).toEqual([4]);
});
