import { it, expect } from "vitest";
import { makeTreasure, equip, xpAtLevel } from "../src/game";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import {
  decideOak,
  oakDue,
  oakDawn,
  oakArrival,
  gateForces,
  gateFight,
  finishGate,
  validOak,
  oakAvailable,
} from "../src/kingdom/rowan";
import {
  daily,
  endDay,
  makeBattle,
  finishBattle,
  march,
  type World,
} from "../src/kingdom/world";
import { shareVictory } from "../src/kingdom/legacy";
import {
  snapshot,
  encodeBookmark,
  readBookmark,
} from "../src/kingdom/archives";
function start(epic = false) {
  const w = newCampaign(0, epic ? "epic" : "grand", false, "Ember");
  w.day = 2;
  return w;
}
async function restore(w: World) {
  return (await readBookmark(await encodeBookmark(snapshot(w, "West gate"))))
    .world;
}
it("Rowan offers the petition on day two only in the two large Ironhold campaigns", async () => {
  for (const size of ["grand", "epic", "classic", "renown"] as const) {
    const w = newCampaign(0, size, false, "Ember");
    expect(decideOak(w, "writ")).toBe(false);
    w.day++;
    expect(oakAvailable(w)).toBe(size === "grand" || size === "epic");
  }
  expect((await restore(start())).oak).toBeUndefined();
});
it("Holding the actual mill with Rowan secures income only while owned", () => {
  const w = start(),
    p = w.sides[0],
    at = w.opening!.mill;
  const wood = p.wood;
  expect(decideOak(w, "pledge")).toBe(true);
  expect(decideOak(w, "writ")).toBe(false);
  expect(p.wood).toBe(wood);
  p.moves = 30;
  expect(march(w, 0, at)).toBe(true);
  if (w.pending) {
    const fight = makeBattle(w, w.pending, () => 0.4);
    while (fight.turn) fight.advance();
    finishBattle(w, fight);
  }
  expect(w.oak?.state).toBe("saved");
  const comparison = structuredClone(w);
  delete comparison.oak;
  expect(daily(w, 0).wood).toBe(daily(comparison, 0).wood + 1);
  w.map[at].owner = comparison.map[at].owner = null;
  expect(daily(w, 0).wood).toBe(daily(comparison, 0).wood);
});
it("A missed deadline brings the company back. Friendship and reparations survive a reload", async () => {
  let w = start(true);
  decideOak(w, "pledge");
  w.day = oakDue(w);
  oakDawn(w);
  expect(w.oak?.state).toBe("pledge");
  for (let i = 0; i < 3; i++) shareVictory(w.sides[0], [1, 3]);
  w.day++;
  oakDawn(w);
  expect(w.oak?.state).toBe("broken");
  w = await restore(w);
  expect(gateForces(w).away).toEqual([1, 3]);
  const day = w.day;
  endDay(w);
  expect(w.day).toBe(day);
  w.sides[0].save.gold = 279;
  expect(decideOak(w, "peace")).toBe(false);
  w.sides[0].save.gold++;
  expect(decideOak(w, "peace")).toBe(true);
  expect(w.sides[0].save.gold).toBe(0);
  expect(decideOak(w, "peace")).toBe(false);
  expect((await restore(w)).oak?.state).toBe("peace");
});
for (const win of [true, false])
  it(
    "The company uses real gear and returns it exactly once, crown wins = " +
      win,
    async () => {
      let w = start();
      const p = w.sides[0],
        s = p.save;
      for (let i = 0; i < 3; i++) shareVictory(p, [1, 3]);
      for (const id of win ? [0, 2] : [1, 3]) s.xp[id] = xpAtLevel(s, 45);
      const bow = makeTreasure("thornwake", 5),
        ring = makeTreasure("signet", 5);
      ring.locked = true;
      s.gear.push(bow, ring);
      equip(s, bow, 1);
      equip(s, ring, 3);
      expect(decideOak(w, "writ")).toBe(true);
      expect(decideOak(w, "writ")).toBe(false);
      expect(decideOak(w, "battle")).toBe(true);
      w = await restore(w);
      const { guard, company } = gateForces(w);
      expect(company.gear.map((g) => g.id)).toEqual([bow.id, ring.id]);
      expect(guard.gear).toHaveLength(0);
      expect(guard.team).not.toContain(1);
      expect(guard.team).not.toContain(3);
      const f = gateFight(w, () => 0.42);
      expect(f.skirmish).toBe(true);
      expect(finishGate(w, f)).toBe(false);
      while (f.turn) f.advance();
      expect(f.won).toBe(win);
      expect(finishGate(w, f)).toBe(true);
      expect(finishGate(w, f)).toBe(false);
      expect(w.oak?.state).toBe(win ? "victory" : "defeat");
      w = await restore(w);
      const lord = w.sides[0];
      expect(lord.save.gear.find((g) => g.id === ring.id)?.locked).toBe(true);
      expect(lord.hurt[win ? 1 : 0]).toBeGreaterThan(w.day);
      if (!win) {
        expect(w.oak?.cache?.[0].id).toBe(bow.id);
        const tampered = structuredClone(w);
        tampered.sides[0].save.gear.push(bow);
        expect(validOak(tampered)).toBe(false);
        await expect(restore(tampered)).rejects.toThrow();
        expect(lord.save.gear.some((g) => g.id === bow.id)).toBe(false);
        lord.position = w.opening!.mill;
        w.map[lord.position].owner = 0;
        oakArrival(w);
        oakArrival(w);
      }
      expect(lord.save.gear.filter((g) => g.id === bow.id)).toEqual([
        { ...bow, owner: null },
      ]);
      expect((await restore(w)).oak?.cache).toBeUndefined();
    },
  );

import { carryStory, validInheritance } from "../src/kingdom/dynasty";
import { oakLetters, type OakEnding } from "../src/kingdom/rowanLines";
it("each completed choice follows the dynasty letter to Blackwood once", async () => {
  for (const key of Object.keys(oakLetters) as OakEnding[]) {
    const w = start(),
      next = newCampaign(1, "grand", false, "Ash");
    w.winner = 0;
    w.oak = { state: key, start: 2, companion: false, signed: key !== "saved" };
    const before = structuredClone(next.sides[0].save);
    expect(carryStory(next, w, before.team[0])).toBe(true);
    expect(carryStory(next, w, before.team[0])).toBe(false);
    expect(next.sides[0].save).toEqual(before);
    expect((await restore(next)).dynasty?.oak).toBe(key);
    Object.assign(next.dynasty!, { oak: "invalid" });
    expect(validInheritance(next)).toBe(false);
  }
});
it("unresolved petitions never change Ironhold's other dynasty letters", () => {
  const w = start(),
    next = newCampaign(1, "grand", false, "Ash");
  decideOak(w, "pledge");
  w.winner = 0;
  expect(carryStory(next, w, next.sides[0].save.team[0])).toBe(true);
  expect(next.dynasty).not.toHaveProperty("oak");
});
