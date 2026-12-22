import { test, expect } from "vitest";
import { names, xpAtLevel } from "../src/game";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { sky, hunt, wings } from "../src/kingdom/cinder";
import { makeBattle, attackPoints, finishBattle } from "../src/kingdom/world";
import { auguries } from "../src/kingdom/tales";
import { randomFor } from "../src/kingdom/land";
import { seatOf } from "../src/kingdom/diplomacy";
import { frontierBattle } from "../src/kingdom/frontier";

for (const [i, wing] of wings.entries())
  test(
    wing.name +
      " telegraphs inferno outdoors without consuming the site's reward",
    () => {
      const w = newCampaign(5, i ? "epic" : "grand", false, "Ember"),
        p = w.sides[0];
      p.position = sky(w, i).at;
      const ap = attackPoints(w);
      const tile = structuredClone(w.map[p.position]);
      p.save.xp.fill(xpAtLevel(p.save, 15));
      expect(hunt(w, i)).toBe(true);
      const battle = makeBattle(w, w.pending!, randomFor(27));
      expect(battle.hard).toBe(!!i);
      expect(battle.ids.slice(4)).toEqual([16]);
      expect(battle.route).toBeFalsy();
      expect(battle.labels?.[16]).toBe(wing.name);
      expect(names[16]).toBe("Ashwing");
      expect(battle.frames[0].vault?.basalt.length).toBe(i ? 3 : 2);
      expect(battle.frames[0].goal).toBeUndefined();
      while (battle.turn) battle.advance();
      const hits = battle.frames.filter((f) => f.fracture);
      expect(hits[2].log).toContain(wing.name + " · Vault inferno");
      expect(hits[2].fracture!.hit.length).toBe(45);
      expect(battle.won).toBe(true);
      expect(finishBattle(w, battle)).toMatchObject({
        gold: 500,
        gems: 200,
        ore: 14,
        xp: 225,
      });
      expect(w.cinder!.bonds[i].fate).toBe("Slain");
      expect(w.map[p.position]).toEqual(tile);
      expect(attackPoints(w)).toBe(ap);
      expect(finishBattle(w, battle)).toBeUndefined();
    },
  );

test("a weekly roaming dragon gives the seal once with no approach waves", () => {
  const w = newCampaign(0, "grand", false, "Ember");
  w.day = 8;
  auguries(w, () => {}, randomFor(31));
  w.pending = { type: "neutral", attacker: 0, at: w.portents!.boss!.at };
  w.sides[0].save.xp.fill(2900);
  const b = makeBattle(w, w.pending, randomFor(5));
  expect(b.vault).toBe(true);
  expect(b.route).toBeFalsy();
  while (b.turn) b.advance();
  expect(finishBattle(w, b)?.relic).toBe(4);
  expect(w.portents!.boss).toBeUndefined();
});

test("foreign courts use the wall for attacks and defenses", () => {
  const w = newCampaign(1, "epic", false, "Ash");
  for (const incoming of [false, true]) {
    const f = frontierBattle(
      w,
      0,
      2,
      seatOf(w, incoming ? 0 : 2),
      incoming,
      randomFor(1),
    );
    expect(f.frames[0].vault?.wall).toEqual({
      attackFromLeft: !incoming,
      closed: true,
    });
  }
});
