import { it, expect } from "vitest";
import {
  startWorld,
  makeBattle,
  finishBattle,
  rewards,
  threatened,
} from "../src/kingdom/world";
import {
  accept,
  earnMap,
  conclude,
  auguries,
  envoyDawn,
  patron,
  patronage,
} from "../src/kingdom/tales";
import { society } from "../src/kingdom/economy";
it("holds an omen through reload then draws a different week", () => {
  const w = startWorld(0);
  w.day = 8;
  auguries(
    w,
    () => {},
    () => 0.16,
  );
  expect(rewards(w, { type: "neutral", attacker: 0, at: 1 }).ore).toBe(10);
  const next = structuredClone(w);
  next.day++;
  auguries(
    next,
    () => {},
    () => 0.66,
  );
  expect(next.portents?.index).toBe(w.portents?.index);
  next.day = 15;
  auguries(
    next,
    () => {},
    () => 0.16,
  );
  expect(next.portents?.index).not.toBe(w.portents?.index);
});
it("hunts the dragon away from its lair, waits a week to respawn and awards the seal once", () => {
  const w = startWorld(0);
  w.day = 8;
  auguries(
    w,
    () => {},
    () => 0.5,
  );
  const first = w.portents!.boss!.at;
  w.day = 10;
  auguries(
    w,
    () => {},
    () => 0.5,
  );
  const at = w.portents!.boss!.at;
  expect(first).not.toBe(at);
  expect(threatened(w, at)).toBe(true);
  w.sides[0].save.xp.fill(2900);
  w.pending = { type: "neutral", attacker: 0, at };
  const f = makeBattle(w, w.pending, () => 0.46);
  expect(f.ids.slice(4)).toEqual([16]);
  while (f.turn) f.advance();
  expect(finishBattle(w, f)?.relic).toBe(4);
  expect(w.portents?.boss).toBeUndefined();
  w.day = 16;
  auguries(w, () => {});
  expect(w.portents?.boss).toBeUndefined();
  w.day = 17;
  auguries(w, () => {});
  expect(w.portents?.boss).toBeDefined();
});
it("takes the supplies once and reveals a reachable relic site in each realm", () => {
  for (let i = 0; i < 6; i++) {
    const w = startWorld(i),
      p = w.sides[0];
    p.save.xp.fill(2900);
    expect(accept(w, 0, 0, "aid")).toBe(true);
    expect(accept(w, 0, 1, "arms")).toBe(false);
    expect(earnMap(w, 0)).toBe(true);
    expect(earnMap(w, 0)).toBe(false);
    expect(p.wood).toBe(1);
    expect(conclude(w, 0, "alliance")).toBe(true);
    expect(conclude(w, 0, "coin")).toBe(false);
    const at = p.contract!.target!;
    expect(p.seen).toContain(at);
    expect(p.legacy?.artifacts[3]).toBeUndefined();
    w.pending = { type: "neutral", attacker: 0, at };
    const f = makeBattle(w, w.pending, () => 0.48);
    while (f.turn) f.advance();
    expect(finishBattle(w, f)?.relic).toBe(3);
    expect(p.legacy?.artifacts[3]).toBe(null);
    const before = society(w, 0).science;
    envoyDawn(w, 0);
    expect(society(w, 0).science).toBe(before + 6);
  }
});
it("counts new wins, locks payment and keeps neutral patronage contestable", () => {
  const w = startWorld(0),
    p = w.sides[0];
  p.wins = 4;
  accept(w, 0, 1, "arms");
  expect(earnMap(w, 0)).toBe(false);
  p.wins += 2;
  earnMap(w, 0);
  conclude(w, 0, "coin");
  expect(p.save.gold).toBe(980);
  expect(patron(w, 1)).toBeUndefined();
  const mines = w.map.filter((v) => v.kind === "O");
  mines[0].owner = 0;
  expect(patron(w, 1)).toBe(0);
  patronage(w, () => {});
  expect(p.save.trainingXp).toBe(100);
  mines[1].owner = 1;
  expect(patron(w, 1)).toBeUndefined();
});
it("freezes towers and keeps the debuff independent of rendering", () => {
  const w = startWorld(0);
  w.portents = { week: 2, index: 7 };
  const f = makeBattle(w, { type: "gate", at: 26, attacker: 0 });
  expect(f.frames.some((x) => x.volley === "tower")).toBe(false);
  expect(f.frames.at(-1)?.statuses[0].some((x) => x.kind === "slow")).toBe(
    true,
  );
});
