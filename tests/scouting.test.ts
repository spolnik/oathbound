import { it, expect } from "vitest";
import {
  govern,
  difficulty,
  startWorld,
  scoutClash,
  avoidClash,
  rewards,
} from "../src/kingdom/world";
import { makeGear, xpAtLevel, maxLevel } from "../src/game";

const start = () => startWorld(0, false, false, undefined, "River", 2, true);
for (const s of [0, 1] as const) {
  it("only scouts visible encounters for ruler " + s, () => {
    const w = start(),
      other = s ? 0 : 1,
      p = w.sides[s],
      enemy = w.sides[other],
      at = w.road!.seats[0];
    enemy.position = at;
    expect(scoutClash(w, s, at)).toBeUndefined();
    p.position = at;
    enemy.ambushes = [0];
    expect(scoutClash(w, s, at)).toBeUndefined();
    delete enemy.ambushes;
    enemy.save.xp.fill(xpAtLevel(enemy.save, maxLevel));
    enemy.save.gear = [{ ...makeGear(2, 0, 3, 2), owner: enemy.save.team[0] }];
    p.hurt[p.save.team[0]] = w.day + 1;
    expect(scoutClash(w, s, at)).toMatchObject({
      risk: "Outmatched",
      ours: { hurt: 1 },
      theirs: { level: 30, gear: 1 },
    });
    expect(avoidClash(w, s, at)).toBe(true);
    w.road!.ceremony = { side: other, dawn: w.day + 2 };
    w.road!.pledges[other] = [at];
    expect(avoidClash(w, s, at)).toBe(true);
    w.road!.ceremony.dawn--;
    expect(avoidClash(w, s, at)).toBe(false);
    expect(scoutClash(w, other, at)?.risk).toBe("Advantage");
  });
}
it("pays full rewards to recruits and on dangerous expeditions, less XP for overlevelled patrols", () => {
  const w = start(),
    save = w.sides[0].save;
  const at = w.map.findIndex((v) => v.kind === "R");
  const patrol = { type: "neutral", attacker: 0, at } as const;
  const dragon = { ...patrol, at: w.map.findIndex((v) => v.kind === "D") };
  const full = rewards(w, patrol),
    lair = rewards(w, dragon);
  save.xp.fill(2900);
  save.xp[save.team[0]] = 0;
  expect(rewards(w, patrol)).toEqual({ ...full, xp: 35, outgrown: true });
  expect(rewards(w, dragon)).toEqual(lair);
  expect(rewards(w, { ...patrol, attacker: 1 })).toEqual(full);
});

import { rivalContracts, refreshHall } from "../src/kingdom/tavern";
import { ranks } from "../src/game";
it("Darius pays once, earns his oath and leaves the player's contracts intact", () => {
  const w = start(),
    p = w.sides[1];
  w.day = 6;
  p.save.gold = 450;
  expect(rivalContracts(w)).toBe(false);
  w.day = 7;
  p.save.gold = 449;
  expect(rivalContracts(w)).toBe(false);
  p.save.gold = 450;
  expect(rivalContracts(w)).toBe(true);
  expect(p.save.gold).toBe(0);
  expect(ranks[w.rivalHall!.rescued!]).toBe(3);
  expect(w.hall!.rescued).toBeUndefined();
  w.day = 8;
  refreshHall(w);
  const player = structuredClone(w.hall);
  p.wins = 10;
  expect(rivalContracts(w)).toBe(false);
  w.day = 21;
  p.wins = 9;
  expect(rivalContracts(w)).toBe(false);
  p.wins++;
  expect(rivalContracts(w)).toBe(true);
  expect(w.rivalHall!.sworn).toBe(w.rivalHall!.oaths![2]);
  expect(ranks[w.rivalHall!.sworn!]).toBe(4);
  expect(w.hall).toEqual(player);
  p.save.gold = 500;
  expect(rivalContracts(w)).toBe(false);
  expect(p.save.gold).toBe(500);
  expect(rivalContracts({ ...w, road: undefined, rivalHall: undefined })).toBe(
    false,
  );
});

import { vi } from "vitest";
import { home } from "../src/kingdom/realms";
import { endDay } from "../src/kingdom/world";
import { randomFor } from "../src/kingdom/land";
it("Darius develops the Veteran opening instead of routing against the grain garrison every other day", () => {
  const rng = vi.spyOn(Math, "random").mockImplementation(randomFor(9862));
  try {
    const w = startWorld(0, true, false, undefined, "", 2, true);
    for (let i = 0; i < 10 && !w.pending; i++) endDay(w);
    expect(w.sides[1].wins).toBeGreaterThan(0);
    expect(w.map.some((v) => v.owner === 1 && v.kind !== "C")).toBe(true);
  } finally {
    rng.mockRestore();
  }
});

it("Darius keeps the militia until he has a full, fit watch of comparable level", () => {
  const w = start(),
    [player, rival] = w.sides,
    at = home[1];
  w.day = 10;
  player.position = at;
  const save = rival.save;
  save.gold = save.shards = 0;
  const candidates = Array.from({ length: 12 }, (_, i) => i)
    .filter((i) => !save.team.includes(i))
    .slice(0, 5);
  save.roster = [...save.team, ...candidates];
  for (const id of candidates) save.xp[id] = 0;
  govern(w, 1);
  expect(rival.garrison?.length ?? 0).toBe(0);
  for (const id of candidates.slice(1))
    save.xp[id] = xpAtLevel(save, difficulty(w, at));
  rival.hurt[candidates[1]] = w.day + 1;
  govern(w, 1);
  expect(rival.garrison?.length ?? 0).toBe(0);
  w.day += 2;
  govern(w, 1);
  expect(rival.garrison).toEqual(candidates.slice(1));
});

import { march, navigation, observed, encounterAt } from "../src/kingdom/world";
import { left } from "../src/kingdom/armies";

for (const s of [0, 1] as const) {
  it(
    "halts on new contact, preserves remaining movement and allows a deliberate attack for " +
      s,
    () => {
      const w = start(),
        p = w.sides[s],
        rival = w.sides[1 - s],
        at = s ? 25 : 19;
      p.built = [8];
      p.moves = 3;
      p.seen = w.map.map((_, i) => i);
      for (const v of w.map)
        if (v.kind !== "C") {
          v.next = 18;
          v.owner = null;
        }
      rival.position = at;
      const nav = navigation(w, s),
        route = nav.plan(at)!;
      expect(route.days).toBe(0);
      expect(observed(w, s, at)).toBe(false);
      expect(encounterAt(w, s, at, true)).toBeUndefined();
      const before = left(p),
        steps: number[] = [],
        contacts: number[] = [];
      expect(march(w, s, at, steps, (id) => contacts.push(id))).toBe(true);
      expect(contacts).toEqual([at]);
      expect(steps).toEqual(route.steps.slice(0, steps.length));
      expect(steps.at(-1)).toBe(p.position);
      expect(p.position).not.toBe(at);
      expect(w.pending).toBeUndefined();
      expect(left(p)).toBe(before - nav.plan(p.position)!.cost);
      expect(left(p)).toBeGreaterThan(before - route.cost);
      expect(scoutClash(w, s, at)).toBeDefined();
      const copy = structuredClone(w);
      expect(march(copy, s, at, [], (id) => contacts.push(id))).toBe(true);
      expect(contacts).toEqual([at]);
      expect(copy.pending).toMatchObject({ attacker: s, type: "field", at });
    },
  );
}

import { marchRisk, scoutReach } from "../src/kingdom/exposure";

it("Classic forecasts a visible interception without spending movement or exposing an ambush", () => {
  const w = startWorld(0);
  const [player, rival] = w.sides;
  rival.position = 2273;
  rival.save.xp.fill(10000);
  const before = structuredClone(w);
  const nav = navigation(w, 0);
  const reach = scoutReach(w, 0, nav);
  const risk = marchRisk(w, nav, reach, nav.plan(9));
  expect(risk?.threat.report.risk).toBe("Outmatched");
  expect(avoidClash(w, 0, rival.position)).toBe(true);
  expect(risk?.shorter).toBeDefined();
  const shorter = nav.plan(risk!.shorter!)!;
  expect(shorter.cost).toBeLessThan(nav.plan(9)!.cost);
  expect(marchRisk(w, nav, reach, shorter)).toBeUndefined();
  expect(left(player)).toBe(left(before.sides[0]));
  expect(w.pending).toBeUndefined();
  rival.ambushes = [0];
  expect(scoutReach(w, 0, navigation(w, 0))).toEqual([]);
  expect(scoutClash(w, 0, rival.position)).toBeUndefined();
});

import { recordRetreat } from "../src/kingdom/rally";
import { exposure, exposedApproach } from "../src/kingdom/exposure";

it("rechecks the home guard and supporting companies at each prospective camp", () => {
  const w = start();
  const [p, rival] = w.sides;
  rival.position = 9802;
  recordRetreat(w, 0);
  p.companies = [{ id: 1, position: 12115, team: [7, 8], moves: 2 }];
  const nav = navigation(w, 0);
  const reach = scoutReach(w, 0, nav);
  const captain = reach[0];
  expect(captain.report).toMatchObject({
    guard: 0,
    risk: "Even match",
    exposed: true,
    rematch: { supported: false },
  });
  const stop = marchRisk(w, nav, reach, nav.plan(72));
  expect(stop?.threat.report).toMatchObject({
    guard: 0,
    risk: "Even match",
    exposed: false,
    rematch: { supported: true },
  });
  expect(exposedApproach(nav, reach, 0, 72)).toBe(false);
  expect(captain.reportAt(75).guard).toBeUndefined();
  expect(captain.reportAt(75)).toEqual(scoutClash(w, 0, 9802, 75));
  p.ambushes = [1];
  expect(exposedApproach(nav, scoutReach(w, 0, nav), 0, 72)).toBe(true);
  w.day += 7;
  expect(exposedApproach(nav, scoutReach(w, 0, nav), 0, 72)).toBe(false);
});

it("offers the first reachable withdrawal toward home outside all visible threats", () => {
  const w = start();
  const [p, rival] = w.sides;
  p.position = 72;
  rival.position = 9802;
  const before = structuredClone(w);
  const nav = navigation(w, 0),
    reach = scoutReach(w, 0, nav);
  const stop = marchRisk(w, nav, reach)!.fallback!;
  const route = nav.plan(stop)!;
  expect(route.days).toBe(0);
  expect(route.steps).toEqual(
    nav.plan(home[0])!.today.slice(0, route.steps.length),
  );
  expect(encounterAt(w, 0, stop, true)).toBeUndefined();
  expect(exposure(nav, reach, 0, stop)).toBeUndefined();
  expect(
    route.steps.slice(0, -1).every((i) => exposure(nav, reach, 0, i)),
  ).toBe(true);
  expect(w).toEqual(before);
  p.moves = 0;
  const empty = navigation(w, 0);
  expect(
    marchRisk(w, empty, scoutReach(w, 0, empty))?.fallback,
  ).toBeUndefined();
});

it("warns about an unsupported rematch even when a stronger rival is also in range", () => {
  const w = start(),
    [p, rival] = w.sides;
  p.position = 72;
  rival.position = 9802;
  rival.companies = [{ id: 1, team: [0, 1, 2, 3], moves: 2, position: 11276 }];
  p.fieldLosses = { 0: { day: 1, against: 1, captain: 0 } };
  const nav = navigation(w, 0),
    reach = scoutReach(w, 0, nav);
  expect(reach.map((r) => r.a.id)).toEqual([0, 1]);
  expect(marchRisk(w, nav, reach)?.threat.a.id).toBe(1);
  rival.ambushes = [1];
  expect(marchRisk(w, nav, scoutReach(w, 0, nav))?.threat.a.id).toBe(0);
});
