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

import {
  beamCost,
  canRebuild,
  companyStop,
  returnDay,
} from "../src/kingdom/rowan";
import { muster, reserves } from "../src/kingdom/armies";
import { postGuards } from "../src/kingdom/world";
import { roadBadge } from "../src/kingdom/ironhold";
function riders(epic = false) {
  const w = start(epic),
    p = w.sides[0],
    s = p.save;
  for (let n = 0; n < 3; n++) shareVictory(p, [1, 3]);
  const bow = makeTreasure("thornwake", 5),
    ring = makeTreasure("signet", 5);
  ring.locked = true;
  s.gear.push(bow, ring);
  equip(s, bow, 1);
  equip(s, ring, 3);
  decideOak(w, "writ");
  return w;
}
for (const epic of [false, true])
  it(
    "Real days on the abbey road with reloads and the mill accord. Epic = " +
      epic,
    async () => {
      let w = riders(epic);
      const old = structuredClone(w.sides[0].save);
      expect(decideOak(w, "march")).toBe(true);
      expect(decideOak(w, "march")).toBe(false);
      expect(decideOak(w, "peace")).toBe(false);
      expect(decideOak(w, "accord")).toBe(false);
      expect(returnDay(w)).toBe(6);
      w = await restore(w);
      const s = w.sides[0].save;
      expect(s.away).toEqual([1, 3]);
      expect(s.team).toEqual(old.team.filter((id) => ![1, 3].includes(id)));
      expect(s.roster).toEqual(old.roster);
      expect(reserves(w.sides[0])).not.toContain(3);
      expect(postGuards(w, [1])).toBe(false);
      expect(muster(w, 0, [0, 3], 0)).toBe(false);
      const spare = makeTreasure("signet", 3);
      s.gear.push(spare);
      equip(s, spare, 3);
      expect(spare.owner).toBe(null);
      expect(gateForces(w).company.gear).toHaveLength(2);
      endDay(w);
      expect(w.day).toBe(3);
      expect(companyStop(w)).toBe(w.opening!.abbey);
      expect(roadBadge(w, w.opening!.abbey)).toBe("Rowan");
      const xp = s.xp[1];
      expect(xp - old.xp[1]).toBe(w.oak!.road!.won ? 120 : 0);
      oakDawn(w);
      expect(s.xp[1]).toBe(xp);
      w = await restore(w);
      endDay(w);
      w = await restore(w);
      const p = w.sides[0],
        mill = w.opening!.mill;
      expect(companyStop(w)).toBe(mill);
      p.position = mill;
      w.map[mill].owner = null;
      p.wood = 30;
      expect(canRebuild(w)).toBe(false);
      w.map[mill].owner = 0;
      p.wood = beamCost(w) - 1;
      expect(decideOak(w, "accord")).toBe(false);
      p.wood++;
      expect(decideOak(w, "accord")).toBe(true);
      expect(p.wood).toBe(0);
      expect(decideOak(w, "accord")).toBe(false);
      const next = await restore(w);
      expect(next.sides[0].save.team).toEqual(old.team);
      expect(next.sides[0].save.gear).toHaveLength(old.gear.length + 1);
      expect(next.sides[0].save.gear).toEqual(expect.arrayContaining(old.gear));
      expect(next.sides[0].save.away).toBeUndefined();
      expect(next.oak?.road?.convoy).toBeUndefined();
    },
  );
it("Missing the meeting returns the riders to the blockade once, preserving replacement troops", async () => {
  let w = riders();
  decideOak(w, "march");
  const p = w.sides[0];
  p.save.roster.push(4, 5);
  expect(muster(w, 0, [0, 2, 4, 5], 0)).toBe(true);
  for (let i = 0; i < 4; i++) {
    endDay(w);
    w = await restore(w);
  }
  expect(w.oak?.state).toBe("return");
  expect(w.sides[0].save.team).toEqual([0, 2, 4, 5]);
  expect(reserves(w.sides[0])).toEqual(expect.arrayContaining([1, 3]));
  expect(decideOak(w, "march")).toBe(false);
  endDay(w);
  expect(w.day).toBe(6);
  expect(decideOak(w, "battle")).toBe(true);
  const f = gateFight(w, () => 0.42);
  while (f.turn) f.advance();
  expect(finishGate(w, f)).toBe(true);
  w = await restore(w);
  expect(w.sides[0].save.gear.length + (w.oak?.cache?.length ?? 0)).toBe(2);
});
it("Rebel seats, equipment and time cannot be forged across a save", async () => {
  const w = riders(true);
  decideOak(w, "march");
  for (const change of [
    (x: World) => x.sides[0].save.team.push(1),
    (x: World) => x.sides[0].save.gear.push(x.oak!.road!.convoy!.gear[0]),
    (x: World) => (x.oak!.road!.convoy!.gear[0].owner = 2),
    (x: World) => (x.oak!.road!.won = true),
    (x: World) => (x.sides[0].save.away = [3]),
    (x: World) => (x.oak!.road!.convoy!.posts[0].slot = 99),
  ]) {
    const copy = structuredClone(w);
    change(copy);
    await expect(restore(copy)).rejects.toThrow();
  }
});
it("A lone captain cannot abandon a whole command. A garrison slot can be restored", async () => {
  const w = riders();
  const p = w.sides[0];
  p.save.team = [1];
  expect(decideOak(w, "march")).toBe(false);
  p.save.team = [0, 1, 2];
  p.garrison = [3];
  expect(decideOak(w, "march")).toBe(true);
  expect(p.garrison).toEqual([]);
  for (let i = 0; i < 4; i++) {
    w.day++;
    oakDawn(w);
  }
  expect((await restore(w)).sides[0].garrison).toEqual([3]);
});

it("The same route starts after a broken seal and can end on the final night", async () => {
  let w = start();
  decideOak(w, "pledge");
  w.day = oakDue(w) + 1;
  oakDawn(w);
  expect(decideOak(w, "march")).toBe(true);
  for (let n = 0; n < 3; n++) {
    w.day++;
    oakDawn(w);
    w = await restore(w);
  }
  const p = w.sides[0];
  p.position = w.opening!.mill;
  p.wood = 12;
  w.map[p.position].owner = 0;
  expect(decideOak(w, "accord")).toBe(true);
  expect((await restore(w)).oak?.state).toBe("accord");
  delete w.oak!.road;
  await expect(restore(w)).rejects.toThrow();
});

import {
  lanternOffer,
  watchCompany,
  hospitalReady,
} from "../src/kingdom/rowan";
import { injure } from "../src/kingdom/injuries";
import { left } from "../src/kingdom/armies";

function lampRoad(epic = false) {
  const w = riders(epic);
  expect(decideOak(w, "march")).toBe(true);
  expect(decideOak(w, "lantern")).toBe(false);
  endDay(w);
  expect(lanternOffer(w)).toBe(true);
  expect(decideOak(w, "lantern")).toBe(true);
  expect(decideOak(w, "lantern")).toBe(false);
  return w;
}
for (const epic of [false, true])
  it(
    "Elara can keep the last watch, recover the company and open a hospital. Epic = " +
      epic,
    async () => {
      let w = await restore(lampRoad(epic));
      const seat = w.road!.seats[0];
      expect(returnDay(w)).toBe(10);
      expect(roadBadge(w, w.opening!.abbey)).toBe("Elara");
      const carried = w.oak!.road!.convoy!.gear;
      expect(carried.length).toBe(2);
      endDay(w);
      expect(companyStop(w)).toBe(w.opening!.mill);
      w.sides[0].position = w.opening!.mill;
      w.map[w.opening!.mill].owner = 0;
      w.sides[0].wood = 100;
      expect(decideOak(w, "accord")).toBe(false);
      endDay(w);
      expect(companyStop(w)).toBe(w.opening!.payroll);
      w.sides[0].position = seat;
      w.map[seat].owner = 0;
      expect(decideOak(w, "watch")).toBe(false);
      endDay(w);
      w = await restore(w);
      expect(companyStop(w)).toBe(seat);
      expect(watchCompany(w)?.id).toBe(0);
      expect(decideOak(w, "watch")).toBe(true);
      expect(decideOak(w, "watch")).toBe(false);
      w.sides[0].position = w.opening!.mill;
      endDay(w);
      expect(w.oak?.state).toBe("march");
      expect(w.oak?.road?.lantern?.watch).toBeUndefined();
      for (let n = 0; n < 2; n++) endDay(w);
      expect(w.day).toBe(9);
      w.sides[0].position = seat;
      w.map[seat].owner = 0;
      injure(w.sides[0], 0, w.day, true, false);
      expect(decideOak(w, "watch")).toBe(true);
      w = await restore(w);
      endDay(w);
      expect(w.oak?.state).toBe("hospital");
      expect(w.sides[0].save.gear).toEqual(expect.arrayContaining(carried));
      expect(w.sides[0].save.away).toBeUndefined();
      expect(w.sides[0].hurt[0]).toBeUndefined();
      expect(w.sides[0].defeatedOn?.[0]).toBeUndefined();
      expect(left(w.sides[0])).toBeGreaterThanOrEqual(250);
      expect(hospitalReady(w)).toBe(17);
      expect(roadBadge(w, seat)).toBe("Hospital");
      w = await restore(w);
      const p = w.sides[0];
      w.day = 16;
      injure(p, 2, 16, true, false);
      oakDawn(w);
      expect(p.hurt[2]).toBeGreaterThan(16);
      w.day = 17;
      w.map[seat].owner = 1;
      oakDawn(w);
      expect(p.hurt[2]).toBeGreaterThan(17);
      w.map[seat].owner = 0;
      w.day = 18;
      oakDawn(w);
      expect(p.hurt[2]).toBeUndefined();
      expect(hospitalReady(w)).toBe(25);
      w.winner = 0;
      const next = newCampaign(1, "grand", false, "Ash");
      expect(carryStory(next, w, next.sides[0].save.team[0])).toBe(true);
      expect((await restore(next)).dynasty?.oak).toBe("hospital");
    },
  );
it("the failed vigil returns the same two riders once without free treatment", async () => {
  const w = lampRoad();
  const seat = w.road!.seats[0];
  w.day = 9;
  w.map[seat].owner = 0;
  w.sides[0].position = seat;
  expect(decideOak(w, "watch")).toBe(true);
  w.map[seat].owner = 1;
  w.day++;
  oakDawn(w);
  oakDawn(w);
  expect(w.oak?.state).toBe("return");
  expect(hospitalReady(w)).toBeUndefined();
  expect(w.sides[0].save.gear.length).toBe(2);
  expect(decideOak(w, "march")).toBe(false);
  expect(decideOak(w, "peace")).toBe(true);
  expect((await restore(w)).oak?.state).toBe("peace");
});
it("rejects forged watch orders and cannot divert Rowan without Elara", async () => {
  const w = start();
  decideOak(w, "writ");
  decideOak(w, "march");
  endDay(w);
  expect(lanternOffer(w)).toBe(false);
  expect(decideOak(w, "lantern")).toBe(false);
  const road = lampRoad();
  for (const lantern of [
    { opened: 2 },
    { treated: 3 },
    { watch: { command: 0, day: 3 } },
    false,
    [],
  ]) {
    const copy = structuredClone(road);
    Object.assign(copy.oak!.road!, { lantern });
    await expect(restore(copy)).rejects.toThrow();
  }
});
