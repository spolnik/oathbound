import { it, expect } from "vitest";
import { makeGear, weaponFor, xpAtLevel } from "../src/game";
import {
  startWorld,
  makeBattle,
  settle,
  catchUp,
  type World,
} from "../src/kingdom/world";
import {
  assignRecruit,
  musterRoll,
  spareKit,
  signRoll,
} from "../src/kingdom/roll";
import { enlist, rescue, refreshHall } from "../src/kingdom/tavern";
import {
  snapshot,
  encodeBookmark,
  readBookmark,
} from "../src/kingdom/archives";
import { inherit } from "../src/kingdom/relief";

function start() {
  return startWorld(0, false, false, undefined, "River", 2, true);
}
function captive(w: World) {
  w.hall!.freed = true;
  const id = rescue(w)[0];
  expect(enlist(w, "rescue", id)).toBe(true);
  return id;
}
function fight(w: World) {
  const f = makeBattle(w, w.pending!, () => 0.48);
  while (f.turn) f.advance();
  settle(w, f);
  return f;
}
it("dates new arrivals without crediting the starting veteran or the rival", () => {
  const w = startWorld(0, false, true, undefined, "River", 2, true);
  expect(musterRoll(w).entries).toEqual([]);
  w.day = 7;
  const id = captive(w);
  w.rivalHall = {};
  expect(enlist(w, "rescue", rescue(w, 1)[0], 1)).toBe(true);
  expect(musterRoll(w).entries).toHaveLength(1);
  w.day = 21;
  refreshHall(w);
  w.sides[0].wins = 10;
  const oath = w.hall!.oaths![2];
  expect(enlist(w, "oath", oath)).toBe(true);
  expect(musterRoll(w)).toMatchObject({
    epic: { id, origin: "rescue", joined: 7 },
    legend: { id: oath, origin: "oath", joined: 21 },
    fielded: 0,
  });
  const s = w.sides[0].save,
    old = [...s.roster];
  s.roster.push(4, 5);
  catchUp(w.sides[0], old, w);
  const roll = structuredClone(w.roll);
  w.day++;
  signRoll(w, id, "summon");
  catchUp(w.sides[0], [...s.roster], w);
  expect(w.roll).toEqual(roll);
  expect(
    musterRoll(w)
      .entries.slice(-2)
      .map((e) => e.origin),
  ).toEqual(["summon", "summon"]);
});
it("only counts participants in resolved battles, including a defeat and a gear hunt", () => {
  const w = start(),
    p = w.sides[0],
    r = w.sides[1];
  const id = captive(w);
  w.day = 4;
  r.save.team = [id, 5, 6, 7];
  r.save.xp.fill(xpAtLevel(r.save, 30));
  w.pending = { type: "neutral", at: 19, attacker: 1, replay: true };
  fight(w);
  expect(w.roll!.knights[id]!.battles).toBe(0);
  expect(assignRecruit(w, id, 0, 1)).toBe(true);
  w.pending = { type: "field", at: 19, attacker: 1 };
  const trial = makeBattle(w, w.pending, () => 0.4);
  expect(trial.turn).toBeTruthy();
  settle(w, trial);
  expect(w.roll!.knights[id]!.battles).toBe(0);
  const f = fight(w);
  expect(f.won).toBe(false);
  settle(w, f);
  expect(w.roll!.knights[id]).toMatchObject({
    first: 4,
    battles: 1,
    victories: 0,
  });
  w.day = 12;
  p.save.xp.fill(xpAtLevel(p.save, 30));
  w.pending = {
    type: "neutral",
    at: w.map.findIndex((v) => v.kind === "F"),
    attacker: 0,
    replay: true,
  };
  const hunt = fight(w);
  expect(w.roll!.knights[id]).toMatchObject({
    first: 4,
    battles: 2,
    victories: Number(hunt.won),
  });
});
it("credits the gate defenders, never a marching company left outside", () => {
  const w = start(),
    id = captive(w),
    p = w.sides[0],
    next = w.hall!.board!.ids[0];
  expect(enlist(w, "tavern", next)).toBe(true);
  expect(assignRecruit(w, next, 0, 2)).toBe(true);
  p.garrison = [id];
  w.pending = { attacker: 1, type: "gate", at: 18 };
  fight(w);
  expect(w.roll!.knights[id]!.battles).toBe(1);
  expect(w.roll!.knights[next]!.battles).toBe(0);
});
it("preserves classic games and starts older Grand records at the first new arrival", async () => {
  const w = start();
  delete w.roll;
  w.day = 11;
  const id = captive(w);
  expect(w.roll).toMatchObject({ since: 11 });
  const data = await encodeBookmark(snapshot(w, "Before battle"));
  expect((await readBookmark(data)).world.roll).toEqual(w.roll);
  w.roll!.knights[id]!.first = 7;
  await expect(
    readBookmark(await encodeBookmark(snapshot(w, "Invalid"))),
  ).rejects.toThrow();
  const classic = startWorld(0);
  captive(classic);
  expect(classic.roll).toBeUndefined();
});
it("records a treaty arrival separately from the other Blackwood starters", () => {
  const w = startWorld(1, false, false, undefined, "River", 2, true);
  expect(inherit(w, "freeTowns")).toBe(true);
  expect(musterRoll(w).entries).toMatchObject([
    { origin: "inheritance", joined: 1 },
  ]);
});
it("fills vacancies from compatible unclaimed spares and preserves held items, sets and orders", () => {
  const w = start(),
    p = w.sides[0],
    id = captive(w);
  const held = { ...makeGear(0, 1, 1, 1), owner: id },
    better = makeGear(0, 1, 6, 4),
    saved = makeGear(1, 1, 6, 4),
    taken = { ...makeGear(2, 1, 6, 4), owner: 0 },
    wrong = makeGear(6, 1, 6, 4, weaponFor(id) === "axe" ? "sword" : "axe"),
    weapon = makeGear(6, 1, 2, 2, weaponFor(id)),
    choice = makeGear(3, 1, 4, 1),
    weak = makeGear(3, 1, 2, 3);
  p.save.gear = [better, held, saved, taken, wrong, weapon, weak, choice];
  p.save.loadouts = { 0: { Trial: [saved.id] } };
  p.companies = [{ id: 1, position: p.position, moves: 1, team: [6] }];
  expect(spareKit(w, id)).toEqual([choice, weapon]);
  expect(assignRecruit(w, id, 1, 3, true)).toBe(false);
  expect(assignRecruit(w, id, 1, 1, true)).toBe(true);
  expect(p.companies[0]).toMatchObject({ moves: 1, team: [6, id] });
  expect(p.save.gear.map((g) => g.owner)).toEqual([
    null,
    id,
    null,
    0,
    null,
    id,
    null,
    id,
  ]);
  expect(assignRecruit(w, id, 0, 0, true)).toBe(false);
});
it("rejects reassignment during encounters or after victory and leaves a garrison intact", () => {
  const w = start(),
    id = captive(w),
    s = w.sides[0].save;
  s.gear = [makeGear(0, 1, 2, 1)];
  w.pending = { attacker: 0, type: "neutral", at: 19 };
  expect(assignRecruit(w, id, 0, 0, true)).toBe(false);
  delete w.pending;
  w.winner = 0;
  expect(assignRecruit(w, id, 0, 0, true)).toBe(false);
  delete w.winner;
  w.sides[0].garrison = [id];
  expect(assignRecruit(w, id, 0, 0, true)).toBe(false);
  expect(s.gear[0].owner).toBeNull();
  delete w.sides[0].garrison;
  expect(assignRecruit(w, id, 0, 0)).toBe(true);
  expect(s.gear[0].owner).toBeNull();
});
