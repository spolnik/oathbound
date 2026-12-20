import { it, expect, vi } from "vitest";
import {
  fresh,
  equip,
  makeGear,
  summon,
  ranks,
  isHero,
  guarantees,
  heroes,
} from "../src/game";
import { createBattle } from "../src/combat";
import { startWorld } from "../src/kingdom/world";
import { shareVictory, careerOrders } from "../src/kingdom/legacy";
import { promote, promotion, school } from "../src/kingdom/promotions";
import { unlocked } from "../src/kingdom/Story";
import { inscribe, temper, bestMarks } from "../src/kingdom/treasure";
import { campaign } from "../src/kingdom/realms";

it("preserves Adventure guarantees and prioritizes unowned heroes on campaign guarantees", () => {
  expect(guarantees(fresh())).toEqual({ epic: 20, legend: 80 });
  const s = startWorld(0).sides[0].save;
  s.shards = 3000;
  const draws = [];
  const mock = vi.spyOn(Math, "random").mockReturnValue(0.999);
  try {
    for (let i = 0; i < 3; i++) draws.push(...summon(s, 10));
  } finally {
    mock.mockRestore();
  }
  expect(draws.every((d) => isHero(d.id))).toBe(true);
  expect([9, 19, 29].map((i) => ranks[draws[i].id])).toEqual([3, 3, 4]);
  expect(draws[9].id).not.toBe(draws[19].id);
  expect(s.shards).toBe(0);
});
it("links each chronicle to its own seals and ending", () => {
  for (const [id, c] of campaign.entries()) {
    const w = startWorld(id);
    expect(unlocked(w)).toEqual([0]);
    w.sides[0].seals.push(1);
    expect(unlocked(w)).toEqual([0, 1]);
    w.sides[0].seals = Array.from({ length: c.target }, (_, i) => i);
    w.winner = 0;
    expect(unlocked(w)).toEqual([0, 1, 2, 3]);
    w.winner = 1;
    expect(unlocked(w)).toEqual([0, 1, 2, 4]);
  }
});
it("offers both paths to every recruit, pays for retraining and records only participants", () => {
  expect(heroes.every((id) => school(id)?.length === 2)).toBe(true);
  const p = startWorld(0).sides[0],
    s = p.save;
  shareVictory(p, [0, 1]);
  promote(s, 0, 1);
  expect(promotion(s, 0)).toBeUndefined();
  shareVictory(p, [0]);
  promote(s, 0, 1);
  expect(promotion(s, 0)?.name).toBe("Avenger");
  expect(s.service?.[1].wins).toBe(1);
  expect(s.service?.[2]).toBeUndefined();
  expect(careerOrders(p, [0], false)[0]).toMatchObject({
    effects: ["counter"],
    friendly: false,
    turns: 2,
    unit: 0,
  });
  for (let i = 0; i < 5; i++) shareVictory(p, [0]);
  expect(promotion(s, 0)?.turns).toBe(3);
  s.gold = 249;
  promote(s, 0, 0);
  expect(s.service?.[0].path).toBe(1);
  s.gold = 250;
  promote(s, 0, 0);
  expect(s.gold).toBe(0);
  expect(promotion(s, 0)?.name).toBe("Gatekeeper");
});
it("rolls by encounter, tempers to the cap and uses the best copy", () => {
  const s = fresh(),
    a = makeGear(0, 0, 1, 0),
    b = makeGear(3, 0, 2, 1);
  inscribe(a, "D", "Nest", true, () => 0);
  inscribe(b, "D", "Nest", false, () => 0.8);
  expect(b.inscription).toBeUndefined();
  expect(a.inscription).toEqual({ key: "cinder", source: "Nest", value: 12 });
  inscribe(b, "D", "Nest", false, () => 0.4);
  expect(bestMarks([a, b]).cinder).toBe(0.17);
  s.gear = [a, b];
  s.ore = 8;
  temper(s, a.id);
  temper(s, a.id);
  expect(a.inscription?.value).toBe(13);
  s.ore = 160;
  for (let i = 0; i < 14; i++) temper(s, a.id);
  expect(s.ore).toBe(72);
  expect(bestMarks([a, b]).cinder).toBe(0.24);
});
it.each([false, true])(
  "applies marks in mirror battles with manual input %s",
  (manual) => {
    const p = startWorld(0).sides[0],
      s = p.save;
    const bow = makeGear(6, 1, 3, 1, "bow");
    s.gear = [bow];
    equip(s, bow, 1);
    const r = structuredClone(s);
    inscribe(bow, "D", "Nest", true, () => 0);
    inscribe(r.gear[0], "R", "Ruins", true, () => 0);
    const fight = createBattle(s, 0, () => 0, "Campaign", null, {
      foes: r.team,
      rival: r,
      boss: false,
      lv: 1,
      bonus: () => ({ health: 1, attack: 1 }),
    });
    while (fight.turn) {
      const basic = fight.turn.options[0];
      fight.advance(
        manual ? { skill: 0, target: basic.targets[0] } : undefined,
      );
    }
    expect(
      fight.frames.some((f) =>
        f.statuses
          .slice(4)
          .flat()
          .some((x) => x.kind === "burn" && x.source === 1),
      ),
    ).toBe(true);
    expect(
      fight.frames.some((f) =>
        f.statuses
          .slice(0, 4)
          .flat()
          .some((x) => x.kind === "poison" && x.source === 5),
      ),
    ).toBe(true);
  },
);

import { enlist, refreshHall, pin, rescue, terms } from "../src/kingdom/tavern";
import { navigation } from "../src/kingdom/world";
it("can rescue or ransom one Epic and earn one of three oaths across the six realms", () => {
  for (let i = 0; i < 6; i++)
    for (const seed of ["", "Moon", "Star", "North"]) {
      const w = startWorld(i, false, false, undefined, seed);
      const s = w.sides[0].save,
        hall = w.hall!;
      const choices = rescue(w);
      expect(choices).toHaveLength(3);
      expect(choices.every((id) => isHero(id) && ranks[id] === 3)).toBe(true);
      expect(enlist(w, "rescue", choices[0])).toBe(false);
      expect(hall.rescueAt).toBeDefined();
      expect(navigation(w, 0).plan(hall.rescueAt!)!.days).toBeLessThan(7);
      w.day = 7;
      expect(enlist(w, "rescue", choices[0])).toBe(true);
      expect(s.gold).toBe(50);
      expect(enlist(w, "rescue", choices[1])).toBe(false);
      w.day = 8;
      refreshHall(w);
      expect(hall.oaths).toHaveLength(3);
      w.sides[0].wins = 10;
      expect(terms(w, "oath", hall.oaths![2])).toBeUndefined();
      w.day = 21;
      refreshHall(w);
      expect(enlist(w, "oath", hall.oaths![2])).toBe(true);
      expect(enlist(w, "oath", hall.oaths![2])).toBe(false);
      expect(s.roster.at(-1)).toBe(hall.oaths![2]);
    }
});
it("pins a weekly offer, recruits at median catch-up XP and prevents double spending", () => {
  const w = startWorld(0),
    s = w.sides[0].save;
  const id = w.hall!.board!.ids[2];
  pin(w, id);
  w.day = 8;
  refreshHall(w);
  expect(w.hall?.board?.ids[0]).toBe(id);
  s.team.forEach((hero, i) => (s.xp[hero] = i * 200));
  expect(enlist(w, "tavern", id)).toBe(true);
  expect(s.xp[id]).toBe(255);
  expect(enlist(w, "tavern", id)).toBe(false);
  expect(w.hall?.board?.pin).toBeUndefined();
});

import { march, makeBattle, finishBattle } from "../src/kingdom/world";
it("can rescue the captives in play and field the recruit in the same war as a Legendary oath", () => {
  for (let chapter = 0; chapter < 6; chapter++) {
    const w = startWorld(chapter),
      p = w.sides[0],
      h = w.hall!;
    const dest = h.rescueAt!;
    const trip = navigation(w, 0).plan(dest)!;
    p.moves += trip.days * 5;
    p.save.xp.fill(2500);
    expect(march(w, 0, dest)).toBe(true);
    if (w.pending) {
      const battle = makeBattle(w, w.pending, () => 0.47);
      while (battle.turn) battle.advance();
      expect(battle.won).toBe(true);
      finishBattle(w, battle);
    }
    expect(h.freed).toBe(true);
    const epic = rescue(w)[0],
      gold = p.save.gold;
    expect(enlist(w, "rescue", epic)).toBe(true);
    expect(p.save.gold).toBe(gold);
    p.save.team[0] = epic;
    w.day = 21;
    p.wins = 10;
    refreshHall(w);
    expect(enlist(w, "oath", h.oaths![2])).toBe(true);
    expect(p.save.roster).toContain(epic);
  }
});
