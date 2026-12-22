import { test, expect } from "vitest";
import {
  fresh,
  awardHoard,
  makeTreasure,
  equip,
  enhance,
  kingAwake,
  signature,
  targetTreasure,
  gearName,
  xpAtLevel,
} from "../src/game";
import { parseBackup } from "../src/backup";
import { createBattle, type Field, type LiveBattle } from "../src/combat";
import { ashesTrial } from "../src/trialParty";
import { randomFor } from "../src/kingdom/land";
import { cues } from "../src/battleAudio";

test("the dragon target, actual enhancements, owner and rolled Guard damage survive backup", () => {
  const s = fresh();
  targetTreasure(s, "ashes");
  const id = awardHoard(s, true, () => 0.9999);
  const g = s.gear.find((g) => g.id === id)!;
  expect(g).toMatchObject({
    treasure: "ashes",
    roll: 180,
    slot: 9,
    rank: 4,
    plus: 0,
  });
  expect(gearName(g)).toBe("Ashes of the First King");
  equip(s, g, 1);
  s.gold = 999999;
  for (let i = 0; i < 15; i++) enhance(s, g);
  expect(kingAwake(g)).toBe(false);
  enhance(s, g);
  expect(kingAwake(g)).toBe(true);
  const restored = parseBackup(JSON.stringify(s));
  expect(restored.gear[0]).toEqual(g);
  expect(restored.hoard?.target).toBe("ashes");
  expect(signature(restored.gear[0])).toContain("Awakened");
  for (const bad of [
    { slot: 7 },
    { roll: 129 },
    { roll: 181 },
    { rank: 2 },
    { plus: 17 },
  ]) {
    expect(() =>
      parseBackup(JSON.stringify({ ...s, gear: [{ ...g, ...bad }] })),
    ).toThrow(/equipment/);
  }
});

const full = [1, 1, 1, 1];
function trial(mods: Partial<Field> = {}, owner = 17, plus = 16) {
  const s = fresh();
  s.team = [17, 0, 2, 3];
  s.roster.push(17);
  s.xp[17] = xpAtLevel(s, 13);
  const g = makeTreasure("ashes", 4, () => 0.5);
  g.plus = plus;
  g.owner = owner;
  s.gear.push(g);
  return createBattle(s, 0, () => 0.2, "Campaign", null, {
    foes: [12, 13, 13, 13, 13, 15],
    boss: true,
    lv: 11,
    orders: [
      {
        friendly: false,
        unit: 12,
        label: "Burning",
        effects: ["burn"],
        turns: 1,
      },
    ],
    initialHealth: [...full, 0.06, 0.12, 0.12, 0.12, 0.12, 1],
    bonus: (id) => ({ health: id === 15 ? 3 : 1, attack: 1 }),
    ...mods,
  });
}
function shot(f: LiveBattle) {
  expect(f.turn?.actor).toBe(0);
  f.advance({ skill: 0, target: 4 });
  return f.frames.filter((x) => x.pyre);
}
test("a single marked victim chains into unmarked foes, capped to actual HP and credited to the wearer", () => {
  const f = trial();
  const blasts = shot(f);
  expect(blasts.map((b) => b.pyre!.from)).toEqual([4, 5, 6, 7, 8]);
  expect(blasts[0].affected).toEqual([5, 6]);
  expect(blasts[0].change[5]).toBe(-f.frames[0].hp[5]);
  expect(blasts.at(-1)?.change[9]).toBe(-Math.round(f.units[8].hp * 0.3));
  expect(
    blasts.filter((x) => x.pyre!.summoned).map((x) => x.pyre!.count),
  ).toEqual([5]);
  const strike = f.frames.find((x) => x.kingStrike === 1)!;
  expect(strike.affected).toEqual([9]);
  expect(strike.change[9]).toBe(-Math.round(f.units[0].atk * 1.55));
  expect(strike.totals[0].dealt).toBe(
    strike.totals.slice(4).reduce((sum, t) => sum + t.taken, 0),
  );
  expect(cues(f.ids, blasts[4], "impact").map((c) => c.sound)).toEqual([
    "boom",
    "chime",
  ]);
  expect(cues(f.ids, strike, "impact")[0].sound).toBe("cleave");
  while (f.turn?.round === 1) f.advance();
  expect(
    f.frames.filter((x) => x.kingStrike).map((x) => [x.round, x.kingStrike]),
  ).toEqual([
    [1, 1],
    [2, 2],
  ]);
});
test("no borrowed necklace, posthumous fresh Burn, or premature awakening", () => {
  expect(shot(trial({}, 2))).toHaveLength(0);
  expect(shot(trial({ orders: [] }))).toHaveLength(0);
  const sleeping = trial({}, 17, 15);
  expect(shot(sleeping)).toHaveLength(5);
  expect(sleeping.frames.some((x) => x.kingStrike || x.pyre?.summoned)).toBe(
    false,
  );
});
test("a shield absorbs the blast and Immortal leaves one HP", () => {
  const f = trial({
    foes: [12, 13, 14],
    initialHealth: [...full, 0.02, 0.1, 0.1],
    orders: [
      {
        friendly: false,
        unit: 12,
        label: "Cinders",
        effects: ["burn"],
        turns: 1,
      },
      {
        friendly: false,
        unit: 13,
        label: "Guard",
        effects: ["shield"],
        turns: 2,
      },
      {
        friendly: false,
        unit: 14,
        label: "Deathless",
        effects: ["immortal"],
        turns: 2,
      },
    ],
  });
  const first = shot(f)[0];
  expect(first.hp[6]).toBe(1);
  expect(first.change[5]).toBe(
    -Math.min(
      f.frames[0].hp[5],
      Math.round(f.units[4].hp * 0.3) - Math.round(f.units[5].hp * 0.15),
    ),
  );
});
test("a killing Burn tick retains its archer source when its last stack expires", () => {
  const options = {
    foes: [12, 13],
    orders: [],
    initialHealth: [...full, 1, 1],
  };
  const base = trial(options);
  shot(base);
  const dmg = -base.frames.find((x) => x.skill && x.actor === 0)!.change[4];
  expect(dmg).toBeLessThan(base.units[4].hp);
  const f = trial({
    ...options,
    initialHealth: [...full, (dmg + 1) / base.units[4].hp, 1],
  });
  shot(f);
  while (f.turn?.round === 1)
    f.advance({ skill: 0, target: f.turn.options[0].targets.at(-1)! });
  const death = f.frames.find((x) => x.burnTick && x.hp[4] === 0)!;
  expect(death.change[4]).toBe(-1);
  expect(f.frames.find((x) => x.pyre)?.actor).toBe(0);
});
test("a resurrected victim cannot feed the same cascade twice", () => {
  const f = trial({
    foes: [12, 13, 13, 11],
    initialHealth: [...full, 0.01, 0.05, 0.05, 1],
  });
  const blasts = shot(f);
  expect(f.frames.some((x) => x.log.includes("returns"))).toBe(true);
  expect(new Set(blasts.map((x) => x.pyre!.from)).size).toBe(blasts.length);
  expect(blasts.length).toBeLessThanOrEqual(4);
});
test("a rival necklace only hits the western formation", () => {
  const s = fresh(),
    r = fresh();
  s.team = [4, 1, 2, 3];
  r.team = [17, 0, 2, 3];
  r.roster.push(17);
  r.xp[17] = xpAtLevel(r, 16);
  r.gear.push({ ...makeTreasure("ashes", 4), owner: 17, plus: 16 });
  const f = createBattle(s, 0, () => 0.1, "Campaign", null, {
    foes: r.team,
    rival: r,
    boss: false,
    lv: 1,
    orders: [{ friendly: true, label: "Kindled", effects: ["burn"], turns: 1 }],
    initialHealth: [0.05, 0.05, 0.05, 1],
    bonus: (_, friendly) => ({ health: friendly ? 2 : 1, attack: 1 }),
  });
  while (f.turn) f.advance();
  const blasts = f.frames.filter((x) => x.pyre);
  expect(blasts.length).toBeGreaterThan(0);
  for (const b of blasts) {
    expect(b.actor).toBe(4);
    expect(b.affected.every((i) => i < 4)).toBe(true);
  }
});
test("the practice battle shows the fifth explosion and two Guard strikes", () => {
  for (let seed = 0; seed < 20; seed++) {
    const f = ashesTrial(randomFor(seed + 3));
    while (f.turn) f.advance();
    expect(f.frames.filter((x) => x.kingStrike)).toHaveLength(2);
    expect(f.won).toBe(true);
  }
});

test("a guard wave cannot damage the next patrol or the final dragon", () => {
  const s = fresh();
  s.team = [17, 0, 2, 3];
  s.roster.push(17);
  s.gear.push({ ...makeTreasure("ashes", 4), owner: 17, plus: 16 });
  const f = createBattle(s, 0, () => 0.05, "Dragon", undefined, {
    foes: [16],
    boss: true,
    lv: 1,
    orders: [
      {
        friendly: false,
        label: "Cinders",
        effects: ["burn", "burn"],
        turns: 2,
      },
    ],
    initialHealth: [1, 1, 1, 1, 0.05, 0.05, 0.05, 0.05],
    bonus: (id) => ({ health: 1, attack: id === 17 ? 3 : 1 }),
  });
  f.advance({ skill: 0, target: f.turn!.options[0].targets[0] });
  const bursts = f.frames.filter((x) => x.pyre);
  expect(bursts.map((x) => x.pyre?.count)).toEqual([1, 2, 3, 4]);
  for (const x of bursts) {
    expect(x.affected.every((i) => i >= 4 && i < 8)).toBe(true);
    expect(x.hp.slice(8)).toEqual(f.frames[0].hp.slice(8));
  }
  expect(f.frames.find((x) => x.advancing)?.embers?.[0]).toBe(4);
});
