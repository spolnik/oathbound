import { test, expect } from "vitest";
import { heirlooms } from "../src/kingdom/heirlooms";
import { temperHeirlooms, awake, gifts } from "../src/awakening";
import { kit } from "../src/abilities";
import { createBattle } from "../src/combat";
import { parseBackup } from "../src/backup";
import {
  fresh,
  makeTreasure,
  xpAtLevel,
  heroes,
  canEquip,
  roles,
  type Save,
} from "../src/game";
import {
  choose,
  socket,
  corrupt,
  combatKit,
  validBuild,
  bossGem,
  stones,
  schools,
} from "../src/builds";
import { randomFor } from "../src/kingdom/land";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { replaySite, makeBattle, settle } from "../src/kingdom/world";
import {
  snapshot,
  readBookmark,
  encodeBookmark,
} from "../src/kingdom/archives";
function trained(s: Save, lv = 18) {
  for (const id of s.roster) s.xp[id] = xpAtLevel(s, lv);
  return s;
}
test("every playable unit has four branches, uses learned kits and leaves the shared kit unchanged", () => {
  const s = trained({ ...fresh(), roster: [...heroes] });
  for (const id of heroes) {
    expect(schools[roles[id]]).toHaveLength(6);
    const original = structuredClone(kit(id));
    for (const root of [0, 1] as const)
      for (const fork of [0, 1] as const) {
        choose(s, id, root);
        choose(s, id, root, fork);
        const book = combatKit(s, id);
        expect(book[root].trait).toBe(roles[id] + (root * 2 + fork));
        expect(book[0].cooldown).toBe(0);
        expect(book.slice(1).every((a) => a.cooldown > 0)).toBe(true);
      }
    expect(kit(id)).toEqual(original);
  }
  expect(validBuild(s)).toBe(true);
});
test("socket unlocks, exclusive drops, corruptions and legacy backup", () => {
  const s = fresh();
  expect(parseBackup(JSON.stringify(s)).builds).toBeUndefined();
  choose(s, 1, 1);
  choose(s, 1, 1, 0);
  expect(s.builds!.paths[1].fork).toBeUndefined();
  expect(socket(s, 1, 0, "starter0")).toBe(false);
  expect(socket(s, 1, 1, "starter1")).toBe(true);
  expect(socket(s, 1, 2, "starter2")).toBe(false);
  expect(socket(s, 0, 1, "starter1")).toBe(false);
  trained(s);
  choose(s, 1, 1, 0);
  expect(socket(s, 1, 2, "starter2")).toBe(true);
  expect(combatKit(s, 1)[1]).toMatchObject({ group: true, cooldown: 2 });
  for (let h = -1; h <= 2; h++) {
    for (let j = 0; j < 5; j++)
      expect(bossGem(s, h, () => 0.79)).toBeUndefined();
    expect(bossGem(s, h, () => 0.79)).toBe(stones[h + 4][0]);
  }
  s.ore = 24;
  const rare = s.builds!.stones.slice(3);
  expect(socket(s, 1, 1, rare[0].key)).toBe(true);
  const before = combatKit(s, 1)[1].power;
  expect(corrupt(s, rare[0].key, () => 0.8)).toBe("Radiant");
  expect(corrupt(s, rare[0].key, () => 0.1)).toBeUndefined();
  expect(combatKit(s, 1)[1].power).toBe(Math.round(before * 1.35));
  expect(corrupt(s, rare[1].key, () => 0.45)).toBe("Fractured");
  expect(corrupt(s, rare[2].key, () => 0.15)).toBe("Shattered");
  expect(s.builds!.stones).not.toContain(rare[2]);
  expect(s.ore).toBe(0);
  expect(parseBackup(JSON.stringify(s)).builds).toEqual(s.builds);
  s.builds!.stones[2].skill = 99;
  expect(() => parseBackup(JSON.stringify(s))).toThrow();
});
test("a manual modified attack and its mirrored automatic attack use independent sockets", () => {
  const s = trained(fresh()),
    enemy = trained(fresh());
  bossGem(s, -1, () => 0);
  bossGem(enemy, 2, () => 0);
  for (const a of [s, enemy]) socket(a, 1, 1, a.builds!.stones.at(-1)!.key);
  const fight = createBattle(s, 0, randomFor(25), "Campaign", null, {
    foes: enemy.team,
    lv: 1,
    rival: enemy,
    boss: false,
    bonus: () => ({ health: 1.6, attack: 1 }),
  });
  while (fight.turn) {
    const t = fight.turn;
    const o = t.options[1];
    if (t.actor === 1 && !o.remaining && o.targets.length)
      fight.advance({ skill: 1, target: o.targets[0] });
    else fight.advance();
  }
  expect(fight.frames.some((f) => f.actor === 1 && f.skill?.burn === 2)).toBe(
    true,
  );
  expect(
    fight.frames.some(
      (f) => f.actor === 5 && f.skill?.stone === 6 && f.affected.length > 1,
    ),
  ).toBe(true);
});
function artifact(index: number, owner: number) {
  const [regalia, key] = heirlooms[index];
  return {
    ...makeTreasure(key, 4, randomFor(index + 17)),
    regalia,
    owner,
    awakening: 5,
  };
}
test("a fifth equipped victory awakens an heirloom and a dragon replay grants its guaranteed gem once", async () => {
  const w = newCampaign(0, "grand", false, "Reed"),
    p = w.sides[0],
    s = trained(p.save, 50);
  const axe = artifact(2, 2);
  axe.awakening = 4;
  const staff = artifact(0, 3);
  staff.awakening = 1;
  s.gear.push(axe, staff);
  const at = w.map.findIndex((v) => v.kind === "D");
  p.firstClears = [at];
  for (let i = 0; i < 5; i++) bossGem(s, -1, () => 0.9);
  expect(replaySite(w, at)).toBe(true);
  const fight = makeBattle(w, w.pending!, randomFor(68));
  while (fight.turn) fight.advance();
  const r = settle(w, fight);
  expect(r?.awakened).toEqual(["Legion’s End"]);
  expect(r?.skillGem).toBe("Dragonfire");
  expect(settle(w, fight)).toBeUndefined();
  expect(staff.awakening).toBe(2);
  const next = (await readBookmark(await encodeBookmark(snapshot(w, "Weapon"))))
    .world;
  expect(next.sides[0].save.gear.find((g) => g.id === axe.id)?.awakening).toBe(
    5,
  );
  expect(next.sides[0].save.builds).toEqual(s.builds);
});
test("all thirty individual powers activate in combat with real wearable items", () => {
  const missing: string[] = [];
  expect(gifts.length).toBe(30);
  expect(new Set(gifts).size).toBe(30);
  for (let n = 0; n < heirlooms.length; n++) {
    const [name] = heirlooms[n];
    const s = trained(fresh()),
      owner = s.roster.find((i) => canEquip(artifact(n, i), i))!;
    s.team = [owner, ...s.team.filter((i) => i !== owner).slice(0, 3)];
    const g = artifact(n, owner);
    s.gear = [g];
    g.awakening = 0;
    temperHeirlooms(s, []);
    expect(g.awakening).toBe(0);
    for (let j = 0; j < 5; j++) temperHeirlooms(s, s.team);
    expect(awake(g)).toBe(true);
    let seen = false;
    for (let j = 0; j < 12 && !seen; j++) {
      const enemy = trained(fresh(), j === 0 ? 18 : j + 12);
      const fight = createBattle(s, 0, randomFor(137 + j), "Campaign", null, {
        foes: enemy.team,
        rival: enemy,
        lv: 16,
        boss: false,
        initialHealth: [
          n === 4 ? 0.05 : 1,
          n === 2 ? 0 : 0.35,
          0.4,
          0.7,
          [2, 5, 29].includes(n) ? 0.02 : 1,
          0.8,
          1,
          1,
        ],
        orders: [
          {
            friendly: true,
            label: "Watch",
            effects: ["crit", "haste", "shield"],
            turns: 3,
          },
          {
            friendly: false,
            label: "Vow",
            effects: ["shield", "counter"],
            turns: 3,
          },
        ],
        bonus: (id, us) => ({
          health: j === 0 ? 1.3 : 2,
          attack: us ? 1 : 1 + j * 0.16,
        }),
      });
      while (fight.turn) fight.advance();
      seen = fight.frames.some((f) => f.log.includes(name));
      if (n === 1 && seen)
        expect(
          fight.frames.find((f) => f.volleyTargets)?.volleyTargets,
        ).toHaveLength(5);
      if (n === 2 && seen)
        expect(
          fight.frames.some((f) => f.log.includes("returns")),
        ).toBeTruthy();
      if (n === 4 && seen)
        expect(fight.frames.some((f) => f.rebirth)).toBeTruthy();
      if (n === 17 && seen)
        expect(fight.frames.some((f) => f.swarm)).toBeTruthy();
      const last = fight.frames.at(-1)!;
      expect(last.hp.every((v) => Number.isFinite(v) && v >= 0)).toBe(true);
      expect(last.totals.reduce((n, t) => n + t.dealt - t.taken, 0)).toBe(0);
    }
    if (!seen) missing.push(name);
  }
  expect(missing).toEqual([]);
});
