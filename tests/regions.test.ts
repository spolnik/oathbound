import { expect, it } from "vitest";
import {
  startWorld,
  endDay,
  type World,
  navigation,
} from "../src/kingdom/world";
import { district, grandMap } from "../src/kingdom/grand";
import {
  carterTip,
  episodes,
  errandEnds,
  firstDeal,
  localPriority,
  optionsFor,
  resolveStory,
  seatOfStory,
  stories,
  destination,
  localService,
  storyDawn,
  type Story,
} from "../src/kingdom/valleys";
import { production, weekly, home } from "../src/kingdom/realms";
import { selectArmy, left, allowance } from "../src/kingdom/armies";
import { gateStats } from "../src/kingdom/citadels";
import { buyGrain, imported } from "../src/kingdom/relief";
import { ferryStatus } from "../src/kingdom/ironhold";
import { fieldOrders } from "../src/kingdom/warfare";
import { canEquip } from "../src/game";

import { compareRoutes } from "../src/kingdom/CouncilRoutes";

const sample = () => startWorld(0, false, false, undefined, "River", 2, true);
function secure(w: World, id: number) {
  const v = w.map[id];
  if (production[v.kind]) v.owner = 0;
  else v.next = w.day + 7;
  if (!w.sides[0].seen.includes(id)) w.sides[0].seen.push(id);
}
it("only reveals the carter once, after taking a Highcastle supply village", () => {
  const w = sample(),
    p = w.sides[0],
    seat = seatOfStory(
      w,
      episodes.find((e) => e.key === "estates")!,
    ),
    notes: string[] = [];
  p.seen = p.seen.filter((id) => id !== seat);
  const log = (msg: string) => notes.push(msg);
  carterTip(w, w.road!.supply[0][0], log);
  expect(p.seen).not.toContain(seat);
  for (const id of w.road!.supply[1]) {
    secure(w, id);
    carterTip(w, id, log);
  }
  expect(p.seen.filter((id) => id === seat)).toHaveLength(1);
  expect(notes).toHaveLength(1);
  expect(notes[0]).toContain(w.map[seat].name);
});
it("compares visible routes without changing armies or exploring unknown ground", () => {
  const w = sample(),
    p = w.sides[0],
    c = w.road!;
  const at = c.supply[1][0];
  p.seen = [p.position];
  const before = structuredClone(w);
  expect(compareRoutes(w, at)).toMatchObject([
    { task: "Scout the road", arrival: undefined },
  ]);
  expect(w).toEqual(before);
  expect(compareRoutes(w, home[1])).toEqual([]);
  for (const [i, v] of w.map.entries()) if (v.kind !== "C") secure(w, i);
  p.seen = w.map.map((_, i) => i);
  const seat = c.seats.at(-1)!;
  const day = navigation(w, 0).plan(seat)!.days + w.day;
  expect(day).toBeGreaterThan(w.day);
  c.ceremony = { side: 1, dawn: day };
  expect(compareRoutes(w, seat)).toMatchObject([
    { arrival: day, warning: "After coronation" },
  ]);
  c.ceremony.dawn++;
  expect(compareRoutes(w, seat)[0].warning).toBe("");
  w.winner = 1;
  expect(compareRoutes(w, seat)).toEqual([]);
});
function arrived(e: Story) {
  const w = sample(),
    p = w.sides[0];
  p.save.gold = p.save.ore = p.stone = p.wood = 900;
  const seat = seatOfStory(w, e);
  secure(w, seat);
  expect(resolveStory(w, e.key, "invest")).toBe(true);
  expect(p.seen).toContain(e.errand);
  expect(destination(w, e)).toBe(e.errand);
  expect(resolveStory(w, e.key, "invest")).toBe(false);
  expect(resolveStory(w, e.key, "help")).toBe(false);
  p.position = e.errand;
  secure(w, e.errand);
  return w;
}
it("keeps all 16 story stops separate and in their own districts across 100 maps", () => {
  const w = sample();
  for (let seed = 0; seed < 100; seed++) {
    w.map = grandMap(0, seed ? "Highroad" + seed : "");
    const names = new Set<string>(),
      stops = new Set<number>();
    for (const e of episodes) {
      const site = seatOfStory(w, e),
        a = w.map[site],
        b = w.map[e.errand];
      names.add(district(0, a.x, a.z));
      expect(district(0, a.x, a.z)).toBe(district(0, b.x, b.z));
      expect(production[a.kind] || weekly.includes(a.kind)).toBeTruthy();
      expect(production[b.kind] || weekly.includes(b.kind)).toBeTruthy();
      stops.add(site);
      stops.add(e.errand);
    }
    expect(names.size).toBe(8);
    expect(stops.size).toBe(16);
  }
});
it("never introduces Ironhold episodes on Classic, other realms or sites under fog", () => {
  const w = sample();
  for (const x of [
    startWorld(0),
    startWorld(1, false, false, undefined, "River", 2, true),
  ]) {
    expect(stories(x)).toEqual([]);
    expect(resolveStory(x, "courier", "collect")).toBe(false);
  }
  expect(
    stories(w).every((e) => w.sides[0].seen.includes(seatOfStory(w, e))),
  ).toBe(true);
  expect(resolveStory(w, "courier", "collect")).toBe(false);
});
for (const e of episodes) {
  it(
    e.title + " grants the quoted gear exactly once after dawn and persists it",
    () => {
      const w = arrived(e);
      expect(resolveStory(w, e.key, "help")).toBe(true);
      expect(resolveStory(w, e.key, "gear")).toBe(false);
      w.day++;
      const restored = structuredClone(w),
        p = restored.sides[0];
      const quote = optionsFor(restored, e).find((x) => x.order === "gear")!;
      expect(resolveStory(restored, e.key, "gear")).toBe(true);
      expect(restored.regions![e.key]?.award).toBe(quote.label);
      expect(resolveStory(restored, e.key, "service")).toBe(false);
      expect(resolveStory(restored, e.key, "gear")).toBe(false);
      const item = p.save.gear.at(-1)!;
      expect(item).toMatchObject({
        rank: 3,
        slot: e.heirloom[0],
        set: e.heirloom[1],
        inscription: { key: e.heirloom[2], source: e.title },
      });
      expect(quote.detail).toContain(item.inscription!.value + "%");
      expect(canEquip(item, p.save.team[0])).toBe(true);
    },
  );
  it(
    e.title +
      " suspends a service on capture and restores it on retaking the seat",
    () => {
      const w = arrived(e),
        seat = seatOfStory(w, e);
      expect(resolveStory(w, e.key, "salvage")).toBe(true);
      w.day++;
      expect(resolveStory(w, e.key, "service")).toBe(true);
      expect(localService(w, e.key)).toBe(true);
      expect(localPriority(w, seat)).toBeGreaterThan(0);
      w.map[seat].owner = 1;
      expect(localService(w, e.key)).toBe(false);
      expect(resolveStory(w, e.key, "visit")).toBe(false);
      secure(w, seat);
      expect(localService(w, e.key)).toBe(true);
    },
  );
}
it("changes costs in response to all three opening decisions", () => {
  const w = sample(),
    [courier, abbey, mill] = episodes;
  w.opening!.purse = "seized";
  w.opening!.millChoice = "lumber";
  expect(firstDeal(w, courier)[2]).toBe(-200);
  expect(firstDeal(w, mill)[2]).toBe(-10);
  w.opening!.purse = "delivered";
  w.opening!.millChoice = "ferry";
  w.hall!.freed = true;
  for (const e of [courier, abbey, mill]) expect(firstDeal(w, e)[2]).toBe(0);
});
it("lets the second company help on the last afternoon, without skipping a guard", () => {
  const [e] = episodes,
    w = sample(),
    p = w.sides[0];
  secure(w, e.home);
  resolveStory(w, e.key, "collect");
  w.day = errandEnds(w.regions!.courier!);
  p.companies = [{ id: 1, team: [7], position: e.errand, moves: 1 }];
  expect(selectArmy(w, 0, 1)).toBe(true);
  expect(resolveStory(w, e.key, "salvage")).toBe(false);
  secure(w, e.errand);
  expect(resolveStory(w, e.key, "salvage")).toBe(true);
  expect(selectArmy(w, 0, 0)).toBe(true);
  endDay(w);
  expect(resolveStory(w, e.key, "gear")).toBe(true);
  expect(p.save.gear.at(-1)?.rank).toBe(2);
});
it("recovers from a missed rendezvous with exactly one payment to Darius", () => {
  const [e] = episodes,
    w = arrived(e);
  w.day += 7;
  const gold = w.sides[1].save.gold;
  for (let i = 0; i < 2; i++) storyDawn(w, () => {});
  expect(w.sides[1].save.gold).toBe(gold + 180);
  expect(resolveStory(w, e.key, "help")).toBe(false);
  w.sides[0].save.gold = 249;
  expect(resolveStory(w, e.key, "service")).toBe(false);
  w.sides[0].save.gold++;
  expect(resolveStory(w, e.key, "service")).toBe(true);
  expect(w.sides[0].save.gold).toBe(0);
});
it("does not allow remote, repeated, pending or postwar services", () => {
  const [e] = episodes,
    w = arrived(e),
    p = w.sides[0];
  resolveStory(w, e.key, "help");
  w.day++;
  resolveStory(w, e.key, "service");
  p.moves = 0;
  expect(resolveStory(w, e.key, "visit")).toBe(false);
  p.position = e.home;
  expect(resolveStory(w, e.key, "visit")).toBe(true);
  expect(left(p)).toBe(100);
  expect(resolveStory(structuredClone(w), e.key, "visit")).toBe(false);
  w.day += 7;
  p.moves = 1.6;
  expect(resolveStory(w, e.key, "visit")).toBe(true);
  expect(left(p)).toBe(allowance(p));
  w.day += 7;
  p.moves = 0;
  w.pending = { at: e.home, type: "field", attacker: 1 };
  expect(resolveStory(w, e.key, "visit")).toBe(false);
  delete w.pending;
  w.winner = 1;
  expect(resolveStory(w, e.key, "visit")).toBe(false);
});
it("applies the hospice, water saw and exchange to real injuries, jobs and currency", () => {
  for (const e of episodes.slice(1, 4)) {
    const w = arrived(e),
      p = w.sides[0];
    resolveStory(w, e.key, "help");
    w.day++;
    resolveStory(w, e.key, "service");
    p.position = seatOfStory(w, e);
    p.hurt[0] = 6;
    p.work = { id: 0, ready: 5 };
    const gems = p.save.shards,
      xp = p.save.trainingXp ?? 0;
    expect(resolveStory(w, e.key, "visit")).toBe(true);
    expect(p.work.ready).toBe(e.key === "mill" ? 4 : 5);
    expect(p.hurt[0]).toBe(e.key === "abbey" ? undefined : 6);
    expect((p.save.trainingXp ?? 0) - xp).toBe(e.key === "abbey" ? 60 : 0);
    expect(p.save.shards - gems).toBe(e.key === "city" ? 100 : 0);
  }
});
it("applies the pilots, beacons, grain embargo and gate sabotage only on the correct side", () => {
  const w = sample(),
    [islands, moor, estates, gate] = episodes.slice(4);

  const source = w.road!.seats[2];
  w.map[w.road!.supply[1][0]].owner = 0;
  secure(w, gate.home);
  const original = gateStats(w, 0, 0, home[1], true);
  expect(buyGrain(w, 1, source)).toBe(true);
  expect(imported(w, 1)).toBeDefined();
  for (const e of [islands, moor, estates, gate]) {
    secure(w, e.home);
    (w.regions ??= {})[e.key] = {
      opened: 1,
      first: 0,
      second: 0,
      close: "service",
    };
  }
  expect(ferryStatus(w, 0)).toBe("Sailing today");
  expect(ferryStatus(w, 1)).toBeUndefined();
  expect(navigation(w, 0).board.cols).toBe(210);
  w.sides[1].position = w.opening!.docks[1];
  expect(ferryStatus(w, 0)).toMatch(/enemy/);
  const boost = (at: number) =>
    fieldOrders(w, { type: "field", attacker: 1, at }, 0, true).find(
      (o) => o.label === "Beacon watch",
    );
  expect(boost(15)).toMatchObject({
    friendly: true,
    turns: 2,
    effects: ["haste"],
  });
  expect(boost(10)).toBeUndefined();
  expect(imported(w, 1)).toBeUndefined();
  expect(gateStats(w, 0, 0, home[1], true).max).toBe(original.max - 70);
  w.map[estates.home].owner = 1;
  expect(imported(w, 1)).toBeDefined();
});
