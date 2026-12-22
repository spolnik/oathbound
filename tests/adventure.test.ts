import { test, expect } from "vitest";
import {
  attributes,
  fresh,
  names,
  weaponFor,
  makeGear,
  equip,
  sets,
} from "../src/game";
import { parseBackup } from "../src/backup";
import { partyStats, passives, synergies } from "../src/talents";
import { availablePoints, learn, investment } from "../src/mastery";
import {
  craft,
  dismantle,
  storeKit,
  wearKit,
  reroll,
  powers,
} from "../src/forge";
import { simulate, createBattle } from "../src/combat";
import { dungeons, victory, spoils, encounter } from "../src/modes";
import {
  beginRun,
  settle,
  claim,
  visit,
  accessible,
  offers,
} from "../src/expedition";

const mid = () => 0.5;
const clone = (s: unknown) => parseBackup(JSON.stringify(s));
test("passive roster, leader bonuses, bonds, early builds and level gates", () => {
  expect(passives.length).toBe(names.length);
  expect(new Set(passives.map((p) => p.name)).size).toBe(names.length);
  expect(new Set(passives.map((p) => p.text)).size).toBe(names.length);
  const s = clone(fresh());
  expect(availablePoints(s, 0)).toBe(1);
  expect(synergies(s.team)).toEqual([
    expect.objectContaining({ id: 1, label: "Humans ×4 · +7.5% HP" }),
  ]);
  expect(partyStats(s, 0).def).toBeGreaterThan(attributes(s, 0).def);
  expect(partyStats(s, 0, [1, 0, 19, 29]).crit).toBe(attributes(s, 0).crit + 6);
  const base = attributes(s, 0).atk;
  learn(s, 0, 0);
  learn(s, 0, 1);
  expect(investment(s, 0)).toEqual([1, 0, 0]);
  expect(attributes(s, 0).atk).toBeGreaterThan(base);
  expect(() => clone({ ...s, mastery: { 0: [1, 1, 1] } })).toThrow();
  s.xp[0] = 2900;
  for (const i of [2, 2, 2, 0, 0, 1]) learn(s, 0, i);
  expect(investment(clone(s), 0)).toEqual([3, 0, 3]);
  expect(createBattle(s, 0).frames[0].statuses[0][0].kind).toBe("shield");
});
test("Last sentinel, Grace, Echo arrow and Red pursuit are bounded", () => {
  const s = fresh();
  const f = simulate(s, 14, () => 0.01, "Dragon").frames;
  expect(f.filter((x) => x.log.includes("Last sentinel"))).toHaveLength(1);
  expect(
    simulate(s, 0, () => 0.01, "Dragon").frames.some((x) =>
      x.log.includes("Echo arrow"),
    ),
  ).toBe(true);
  s.team = [11, 1, 2, 3];
  s.xp[11] = 2900;
  const revived = simulate(s, 9, mid, "Dragon").frames.filter((x) =>
    x.log.includes("Grace of dawn"),
  );
  expect(revived).toHaveLength(1);
  expect(revived[0].change.some((v) => v > 0)).toBe(true);
  s.team = [9, 1, 2, 3];
  s.xp[9] = 2900;
  const pursuit = simulate(s, 0, mid).frames.filter(
    (x) => x.actor === 0 && x.round === 1 && x.skill,
  );
  expect(pursuit).toHaveLength(2);
  expect(pursuit[0].log).toContain("Red pursuit");
});
test("Flamus scales with live enemy Burn stacks", () => {
  const s = fresh();
  s.team = [17, 0, 2, 3];
  const fight = createBattle(s, 2, mid, "Dragon", null);
  while (fight.turn && fight.turn.round <= 2)
    fight.advance({ skill: 0, target: 4 });
  const [first, second] = fight.frames.filter((f) => f.actor === 0 && f.skill);
  expect(first.change[4]).toBeDefined();
  // One stack is shed on Ashwing's action. Put two on with the finisher.
  const test = createBattle(s, 2, mid, "Dragon", null);
  while (test.turn && test.turn.round <= 2)
    test.advance({
      skill: test.turn.actor === 0 && test.turn.round === 1 ? 2 : 0,
      target: 4,
    });
  const stacked = test.frames.filter((f) => f.actor === 0 && f.skill)[1];
  expect(-stacked.change[4]).toBeGreaterThan(-second.change[4]);
});
test("target crafting, protected loadouts, rework and salvage survive backups", () => {
  const s = fresh();
  expect(sets.length).toBe(18);
  expect(craft(s, 12, 6, 3)).toBeUndefined();
  s.ore = 250;
  s.gold = 10000;
  const a = craft(s, 12, 6, 3)!,
    b = craft(s, 12, 1, 2)!;
  expect(powers([a, b])).toMatchObject({ damage: 0.08, drain: 0.05 });
  expect(powers([a, b]).pairs[12]).toBe(1);
  expect(a.subs).toHaveLength(6);
  expect(a.affixes).toHaveLength(6);
  const [stat, v] = a.subs[0];
  reroll(s, a.id, 0);
  expect(a.subs[0][0]).not.toBe(stat);
  expect(a.subs[0][1]).toBe(v);
  equip(s, a, 0);
  equip(s, b, 0);
  storeKit(s, 0, "A");
  equip(s, a, null);
  equip(s, b, 1);
  dismantle(s, a.id);
  wearKit(s, 0, "A");
  expect(a.owner).toBeNull();
  expect(s.gear).toHaveLength(2);
  equip(s, b, null);
  wearKit(s, 0, "A");
  expect(clone(s).gear.every((g) => g.owner === 0)).toBe(true);
  expect(() => clone({ ...s, gear: [a] })).toThrow();
  const spare = makeGear(6, 0, 1, 1);
  s.gear.push(spare);
  const ore = s.ore;
  dismantle(s, spare.id);
  expect(s.ore).toBeGreaterThan(ore);
});
test("all dungeon bosses telegraph charged actions and pay their own loot", () => {
  for (const [h, mode] of dungeons.entries()) {
    const s = fresh();
    s.xp.fill(1000);
    expect(encounter(s, mode, 0).foes[0]).toBe(h + 65);
    const f = simulate(s, 4, mid, mode);
    expect(f.frames.find((frame) => frame.wave === 3)?.warning).toContain(
      "3 actions",
    );
    expect(f.frames.some((x) => x.warning?.includes("next action"))).toBe(true);
    expect(
      f.frames.some(
        (x) =>
          x.skill?.name.includes(["Whiteout", "Soul tithe", "Crucible"][h]) ||
          x.skill?.name === "Furnace vented",
      ),
    ).toBe(true);
    expect(() => victory(s, mode, 2)).toThrow();
    victory(s, mode, 0);
    victory(s, mode, 0);
    expect(clone(s).depths?.[h]).toBe(1);
    expect(s.gear.every((g) => spoils[h].includes(g.set))).toBe(true);
    expect(s.ore).toBe(h === 2 ? 10 : 2);
    expect(s.dragon).toBe(0);
  }
});
test("run health, fallen allies and feather charges survive a change of party and reload", () => {
  const s = fresh();
  beginRun(s, mid);
  const r = s.run!;
  r.blessings = [2];
  r.health = [0, 0.5, 1, 1];
  r.spent = [1];
  s.team = [2, 3, 4, 5];
  const b = createBattle(clone(s), 0, mid, "Expedition");
  expect(b.ids.slice(0, 4)).toEqual([0, 1, 2, 3]);
  expect(b.frames[0].hp[0]).toBe(0);
  expect(b.frames[0].hp[1]).toBe(Math.round(b.units[1].hp * 0.5));
  while (b.turn) {
    expect(b.turn.actor).not.toBe(0);
    b.advance();
  }
  settle(s, 0, true, [0, 10, 20, 40], [50, 50, 50, 50], [1, 2]);
  expect(s.xp[0]).toBeGreaterThan(0);
  expect(s.xp[5]).toBe(0);
  expect(r.health).toEqual([0, 0.2, 0.4, 0.8]);
  expect(r.spent).toEqual([1, 2]);
  expect(() => createBattle(s, 0, mid, "Expedition")).toThrow();
  claim(r, r.pending![0]);
  expect(accessible(r, 2)).toBe(false);
  r.map[1].reverse();
  const shop = r.map[1].findIndex((x) => x.kind === "Merchant");
  expect(shop).toBeLessThan(2);
  visit(r, shop, -10);
  expect(clone(s).run!.health[0]).toBe(0.55);
  expect(() => clone({ ...s, run: { ...r, health: [0, 0, 0, 0] } })).toThrow();
  settle(s, 0, false, [], [], []);
  expect(s.run).toBeUndefined();
  expect(s.shards).toBe(1200);
});
test("all crossings can be cleared, saved, restored and claimed exactly once", () => {
  let s = fresh();
  s.xp.fill(2900);
  s.gear = s.team.flatMap((owner) =>
    [2, 2, 1, 1, 3, 3, 1].map((set, slot) => ({
      ...makeGear(slot, set, 6, 5, weaponFor(owner)),
      plus: 16,
      owner,
      main: set,
      subs: [],
    })),
  );
  beginRun(s, mid);
  const bosses = new Set<number>();
  for (let i = 0; i < 12; i++) {
    s = clone(s);
    const r = s.run!,
      lane = i % 3 === 2 ? 0 : 1;
    const n = r.map[i][lane];
    if (!n.foes.length) {
      visit(r, lane, n.kind === "Merchant" ? -2 : -1);
      continue;
    }
    if (n.kind === "Boss") bosses.add(n.foes[0] === 64 ? n.foes[1] : n.foes[0]);
    const fight = createBattle(s, lane, mid, "Expedition");
    while (fight.turn) fight.advance();
    expect(fight.won).toBe(true);
    settle(
      s,
      lane,
      true,
      fight.frames.at(-1)!.hp,
      fight.units.map((u) => u.hp),
      fight.spent,
    );
    if (s.run) {
      const pending = clone(s).run!.pending!;
      claim(r, pending[0]);
      expect(r.pending).toBeUndefined();
    }
  }
  expect(bosses.size).toBe(4);
  expect(clone(s)).toMatchObject({
    shards: 1700,
    ore: 45,
    gold: 4000,
    expeditions: 1,
  });
  expect(s.gear[0]).toMatchObject({ rank: 4, tier: 6, owner: null });
  expect(() => settle(s, 0, true, [], [], [])).toThrow();
});
test("treasure, market, and all three event choices have real costs and rewards", () => {
  for (const event of [-2, -1, 0, 1, 2]) {
    const s = fresh();
    beginRun(s, mid);
    const r = s.run!;
    r.floor = 1;
    r.route = [1];
    r.coins = 60;
    r.health = [0.25, 0.25, 0, 1];
    const n = r.map[1][1];
    n.kind = event === -2 ? "Treasure" : event === -1 ? "Merchant" : "Mystery";
    n.event = Math.max(0, event);
    const first = offers(r, n)[0];
    visit(r, 1, event === 1 ? -12 : first);
    expect(r.floor).toBe(2);
    if (event === 0) expect(r.health[0]).toBeCloseTo(0.1);
    if (event === 1) expect(r.health[2]).toBe(0.55);
    else expect(r.blessings).toContain(first);
    expect(r.coins).toBe(event === 2 ? 40 : event === -1 ? 10 : 60);
  }
});

test("blessings, opening pairs and death effects are live in combat", () => {
  const s = fresh();
  beginRun(s, mid);
  const r = s.run!;
  r.blessings = [0, 1, 3, 4, 6, 7, 8];
  s.xp.fill(2900);
  r.map[0][0].foes = [12, 13, 13, 12];
  const b = createBattle(s, 0, () => 0, "Expedition");
  expect(b.units[1].speed).toBeGreaterThan(partyStats(s, 1).speed);
  expect(b.frames[0].statuses[0][0].kind).toBe("shield");
  expect(b.frames.some((f) => f.log === "Blood Pact")).toBe(true);
  while (b.turn) b.advance();
  const s2 = fresh();
  beginRun(s2, mid);
  s2.run!.blessings = [0, 1, 3, 4];
  s2.run!.map[0][0].foes = [12, 13, 13, 12];
  const f = simulate(s2, 0, () => 0, "Expedition").frames;
  expect(
    f.some((x) => x.log.includes("Blood Pact") && x.change.some((v) => v < 0)),
  ).toBe(true);
  expect(
    f.some((x) =>
      x.statuses.some((list) => list.some((e) => e.kind === "freeze")),
    ),
  ).toBe(true);
  expect(f.some((x) => x.log.includes("Chain Reaction"))).toBe(true);
});
test("a fallen knight uses a feather once and cannot spend it again", () => {
  const s = fresh();
  beginRun(s, mid);
  const r = s.run!;
  r.team = [4, 5, 1, 3];
  r.blessings = [2];
  r.health = [0.05, 0.05, 0.05, 0.05];
  r.floor = 2;
  r.route = [1, 1];
  r.level = 24;
  r.map[2][0].foes = [16];
  const b = createBattle(s, 0, mid, "Expedition");
  while (b.turn) b.advance();
  expect(new Set(b.spent).size).toBe(4);
  expect(
    b.frames.filter((f) => f.log.includes("Phoenix Feather")),
  ).toHaveLength(4);
  r.spent = b.spent;
  expect(
    simulate(s, 0, mid, "Expedition").frames.some((f) =>
      f.log.includes("Phoenix Feather"),
    ),
  ).toBe(false);
});
test("Revenant brings the wearer back only once, without borrowing gear on the other side", () => {
  const s = fresh();
  s.team = [4, 5, 1, 3];
  s.gear = [0, 1].map((slot) => ({ ...makeGear(slot, 12, 1, 0), owner: 4 }));
  const frames = simulate(s, 14, mid, "Dragon").frames;
  const res = frames.filter((f) => f.log.includes("Revenant"));
  expect(res).toHaveLength(1);
  expect(res[0].change[0]).toBe(Math.round(frames[0].hp[0] * 0.2));
});
test("dungeon phase changes and every snapshot balance after triggered damage and healing", () => {
  for (const mode of [...dungeons, "Dragon"] as const) {
    const s = fresh();
    s.team = [17, 11, 1, 0];
    s.xp.fill(2000);
    s.gear = s.team.flatMap((owner) =>
      [11, 11, 13, 13, 12, 12, 1].map((set, slot) => ({
        ...makeGear(slot, set, 3, 5, weaponFor(owner)),
        owner,
        main: 1,
        subs: [],
      })),
    );
    const { frames } = simulate(s, 6, () => 0.14, mode);
    expect(frames.some((f) => f.warning?.startsWith("Phase 2"))).toBe(true);
    for (const [j, f] of frames.entries()) {
      if (!j) continue;
      expect(f.hp).toEqual(frames[j - 1].hp.map((v, i) => v + f.change[i]));
      expect(f.totals.reduce((t, v) => t + v.dealt - v.taken, 0)).toBe(0);
    }
  }
});
