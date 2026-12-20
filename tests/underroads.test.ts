import { scoutReach } from "../src/kingdom/exposure";
import { it, expect } from "vitest";
import { weaponFor, weaponSlot } from "../src/game";
import { left, stride } from "../src/kingdom/armies";
import {
  encodeBookmark,
  readBookmark,
  snapshot,
} from "../src/kingdom/archives";
import {
  passages,
  descend,
  railRoute,
  rideRail,
  validDepths,
} from "../src/kingdom/depths";
import {
  chooseRoadwork,
  crossings,
  lineRooms,
  mouths,
  roadTitle,
  tolls,
  tradeRoutes,
  type Crossing,
} from "../src/kingdom/underroads";
import {
  startWorld,
  daily,
  emerge,
  makeBattle,
  finishBattle,
  march,
  navigation,
  rewards,
  type World,
} from "../src/kingdom/world";

const grand = (chapter = 0, seed = "River") =>
  startWorld(chapter, false, false, undefined, seed, 2, true);
const reload = (w: World) =>
  encodeBookmark(snapshot(w, "below"))
    .then(readBookmark)
    .then((x) => x.world);
function clear(line: Crossing, w = grand()) {
  const p = w.sides[0];
  p.save.xp.fill(10000);
  expect(descend(w)).toBe(true);
  expect(rideRail(w, line === "north" ? 0 : 10)).toBe(true);
  for (const id of lineRooms(line)) {
    expect(chooseRoadwork(w, line, "trade")).toBe(false);
    expect(rideRail(w, id)).toBe(true);
    if (w.pending) {
      expect(w.pending.underground).toBe(id);
      expect(rideRail(w, id + 1)).toBe(false);
      const battle = makeBattle(w, w.pending, () => 0.5);
      while (battle.turn) battle.advance();
      expect(battle.won).toBe(true);
      finishBattle(w, battle);
    }
  }
  expect(left(p)).toBe(40);
  return w;
}
it("connects both banks through guarded rooms only and retains the old three lifts", () => {
  for (const chapter of [0, 1, 2, 3, 5])
    for (const seed of ["River", "Winter", ""]) {
      const w = grand(chapter, seed),
        rooms = passages(w);
      expect(rooms.length).toBe(25);
      const exits = rooms.filter((c) => c.kind === "exit");
      expect(new Set(exits.map((c) => c.surface)).size).toBe(7);
      expect(exits.slice(0, 3).map((c) => c.id)).toEqual([5, 9, 10]);
      const reachable = new Set([5]);
      for (const id of reachable)
        for (const link of rooms[id].links)
          if (rooms[link].kind !== "guard") reachable.add(link);
      for (const c of exits) expect(reachable.has(c.id)).toBe(c.id % 5 === 0);
      for (const line of crossings) {
        const [a, b] = mouths(w, line);
        expect(w.map[a].x).toBeLessThan(7);
        expect(w.map[b].x).toBeGreaterThan(8);
      }
    }
  expect(passages(startWorld(1))).toHaveLength(15);
});
it("quotes explored paths without looting twice, skipping rooms or overspending", async () => {
  const w = grand(),
    p = w.sides[0];
  descend(w);
  expect(railRoute(w, 17)).toBeUndefined();
  for (const n of [0, 15, 16]) expect(rideRail(w, n)).toBe(true);
  const gold = p.save.gold,
    ore = p.save.ore;
  expect(railRoute(w, 5)?.spent).toBe(45);
  p.moves = 44 / stride;
  expect(rideRail(w, 5)).toBe(false);
  expect(w.depths?.party?.node).toBe(16);
  expect(left(p)).toBe(44);
  expect(emerge(w, true)).toBe(true);
  descend(w);
  p.moves = 1;
  expect(rideRail(w, 17)).toBe(true);
  expect(left(p)).toBe(45);
  expect(p.save.gold).toBe(gold);
  expect(p.save.ore).toBe(ore);
  expect((await reload(w)).pending?.underground).toBe(17);
  expect(chooseRoadwork(w, "north", "salvage")).toBe(false);
  const q = w.pending!;
  expect(rewards(w, q)).toEqual(
    rewards(w, { ...q, at: w.map.findIndex((v) => v.kind === "T") }),
  );
});
it("opens a toll road to both kingdoms, respects guards and follows changes of ownership", async () => {
  const first = clear("north");
  expect(chooseRoadwork(first, "north", "trade")).toBe(true);
  const w = await reload(first);
  expect(chooseRoadwork(w, "north", "salvage")).toBe(false);
  expect(emerge(w, true)).toBe(true);
  const [a, b] = mouths(w, "north"),
    p = w.sides[0],
    r = w.sides[1];
  p.position = a;
  p.moves = 2;
  expect(navigation(w, 0).plan(b)).toMatchObject({ steps: [b], cost: 55 });
  const defended = structuredClone(w);
  expect(march(defended, 0, b)).toBe(true);
  expect(defended.pending).toMatchObject({ at: b, type: "neutral" });
  w.map[a].owner = w.map[b].owner = 0;
  const cut = structuredClone(w);
  delete cut.depths!.roads;
  expect(daily(w, 0).gold - daily(cut, 0).gold).toBe(45);
  expect(march(w, 0, b)).toBe(true);
  expect(left(p)).toBe(195);
  expect(p.position).toBe(b);
  const danger = structuredClone(w);
  danger.sides[1].position = a;
  const nav = navigation(danger, 0);
  expect(scoutReach(danger, 0, nav)[0]?.dist[nav.board.at(b)]).toBe(55);
  w.map[b].owner = 1;
  expect(tolls(w, 0)).toBe(0);
  p.position = w.map.findIndex((v) => v.kind === "C");
  r.position = b;
  r.moves = 2;
  w.map[a].owner = 1;
  expect(tolls(w, 1)).toBe(45);
  expect(navigation(w, 1).plan(a)).toMatchObject({ steps: [a], cost: 55 });
  expect(march(w, 1, a)).toBe(true);
  expect(r.position).toBe(a);
  w.map[a].owner = w.map[b].owner = 0;
  expect(tolls(w, 0)).toBe(45);
  expect(tolls(w, 1)).toBe(0);
});
it("salvages once for the current captain and remembers the decision after selling", async () => {
  for (const line of crossings) {
    const w = clear(line);
    const save = w.sides[0].save,
      len = save.gear.length;
    expect(chooseRoadwork(w, line, "salvage")).toBe(true);
    expect(save.gear.length).toBe(len + 1);
    expect(save.gear[0]).toMatchObject({
      slot: weaponSlot,
      rank: 3,
      tier: line === "north" ? 3 : 4,
      weapon: weaponFor(save.team[0]),
      inscription: { source: roadTitle(w, line) },
    });
    save.gear.shift();
    const copy = await reload(w);
    expect(chooseRoadwork(copy, line, "trade")).toBe(false);
    expect(chooseRoadwork(copy, line, "salvage")).toBe(false);
    expect(tradeRoutes(copy)).toHaveLength(0);
  }
});
it("rejects forged roads, impossible encounters and invalid room numbers", async () => {
  const w = grand();
  descend(w);
  w.depths!.roads = { north: { choice: "trade" } };
  expect(tradeRoutes(w)).toHaveLength(0);
  await expect(reload(w)).rejects.toThrow();
  delete w.depths!.roads;
  w.pending = {
    type: "neutral",
    attacker: 0,
    at: w.sides[0].position,
    underground: 17,
  };
  expect(validDepths(w)).toBe(false);
  delete w.pending;
  w.depths!.cleared.push(400);
  expect(validDepths(w)).toBe(false);
});

it("retreats through the capital and reopens a lost shaft without a second payout", () => {
  const w = clear("south"),
    p = w.sides[0];
  expect(chooseRoadwork(w, "south", "salvage")).toBe(true);
  const [a, b] = mouths(w, "south");
  expect(emerge(w, true)).toBe(true);
  w.map[a].owner = w.map[b].owner = 1;
  w.map[b].fortified = true;
  p.moves = 2;
  expect(descend(w)).toBe(true);
  const items = p.save.gear.length;
  expect(rideRail(w, 24)).toBe(true);
  expect(p.save.gear.length).toBe(items);
  expect(emerge(w)).toBe(true);
  expect(w.pending).toMatchObject({ at: b, attacker: 0, type: "neutral" });
  expect(w.map[b].owner).toBe(1);
  const fight = makeBattle(w, w.pending!, () => 0.5);
  while (fight.turn) fight.advance();
  expect(fight.won).toBe(true);
  finishBattle(w, fight);
  expect(w.map[b].owner).toBe(0);
  expect(descend(w)).toBe(true);
  expect(chooseRoadwork(w, "south", "trade")).toBe(false);
});
