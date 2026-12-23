import { it, expect } from "vitest";
import {
  startWorld,
  recallToCastle,
  march,
  scoutClash,
  unsafeReturn,
  navigation,
  makeBattle,
  finishBattle,
  type World,
} from "../src/kingdom/world";
import {
  snapshot,
  encodeBookmark,
  readBookmark,
} from "../src/kingdom/archives";
import { xpAtLevel, maxLevel } from "../src/game";
import { selectArmy } from "../src/kingdom/armies";
import { home } from "../src/kingdom/realms";
import { roadGuard } from "../src/kingdom/warfare";
import { courtTurns } from "../src/kingdom/frontier";
const restore = async (w: World) =>
  (await readBookmark(await encodeBookmark(snapshot(w, "Watch")))).world;
function watch() {
  const w = startWorld(2, false, false, undefined, "", 2, true);
  w.sides[1].seen = w.map.map((_, i) => i);
  w.map.forEach((v) => (v.next = 999));
  // Southern verge of a long westbound road, outside the actual itinerary.
  w.sides[0].position = 13978;
  return w;
}
function regroup() {
  const w = startWorld(4, false, false, undefined, "", 2, true),
    [player, rival] = w.sides;
  rival.seen = w.map.map((_, i) => i);
  w.map.forEach((v) => (v.next = 999));
  player.position = 15662;
  rival.position = 15032;
  player.save.xp.fill(xpAtLevel(player.save, maxLevel));
  rival.fieldLosses = {
    0: { day: 1, against: 0, captain: player.save.team[0] },
  };
  w.day = 4;
  const nav = navigation(w, 1),
    path = nav.plan(16082)!.today;
  return { w, player, rival, nav, path };
}
it("checks the visible guard on a reinforcement route even if the destination is safe", () => {
  const { w, player, nav, path } = regroup();
  expect(scoutClash(w, 1, player.position)?.risk).toBe("Outmatched");
  expect(path).toContain(15452);
  expect(path).not.toContain(player.position);
  expect(unsafeReturn(w, nav, path.slice(0, path.indexOf(15452)))).toBe(false);
  expect(unsafeReturn(w, nav, path)).toBe(true);
  expect(w.pending).toBeUndefined();
  expect(march(w, 1, 16082)).toBe(true);
  expect(w.pending?.at).toBe(player.position);
});
it("limits caution to the defeated company and three dawns, with no warning for unseen guards", () => {
  const { w, player, rival, nav, path } = regroup();
  player.ambushes = [0];
  expect(unsafeReturn(w, nav, path)).toBe(false);
  delete player.ambushes;
  rival.position = home[0];
  w.map.forEach((v) => {
    if (v.owner === 1) v.owner = null;
  });
  expect(scoutClash(w, 1, player.position)).toBeUndefined();
  expect(unsafeReturn(w, nav, path)).toBe(false);
  rival.position = 15032;
  expect(unsafeReturn(w, nav, path)).toBe(true);
  w.day++;
  expect(unsafeReturn(w, nav, path)).toBe(false);
  w.day--;
  rival.fieldLosses = { 1: rival.fieldLosses![0] };
  expect(unsafeReturn(w, nav, path)).toBe(false);
});
it("forces an incoming battle at the first walkable adjacent step, before reaching the target", async () => {
  const w = watch(),
    p = w.sides[0],
    trace: number[] = [];
  const route = navigation(w, 1).plan(13764)!;
  expect(route.steps).not.toContain(p.position);
  expect(march(w, 1, 13764, trace)).toBe(true);
  expect(trace.slice(-2)).toEqual([13769, p.position]);
  expect(w.sides[1].moves).toBe(0);
  expect(w.pending).toEqual({ attacker: 1, at: p.position, type: "field" });
  expect(recallToCastle(w)).toBe(false);
  const saved = await restore(w);
  expect(saved.pending).toEqual(w.pending);
  const fight = makeBattle(saved, saved.pending!, () => 0.4);
  while (fight.turn) fight.advance();
  finishBattle(saved, fight);
  expect(saved.pending).toBeUndefined();
  expect(saved.sides[fight.won ? 0 : 1].position).toBe(p.position);
});
it("an adjacent second company catches the rival even at the start of its march", () => {
  const w = watch(),
    p = w.sides[0];
  p.companies = [
    { id: 1, position: p.position, moves: 0, team: p.save.team.splice(3) },
  ];
  p.position = home[0];
  w.sides[1].position = 13768;
  expect(march(w, 1, 13764)).toBe(true);
  expect(p.command).toBe(1);
  expect(w.pending?.at).toBe(13978);
});
it("respects a truce, winter barriers, concealment and castle siege rules", () => {
  const w = watch(),
    p = w.sides[0],
    nav = navigation(w, 1);
  expect(roadGuard(w, 1, 13768, nav.roads)).toBeTruthy();
  const closed = nav.roads.slice();
  closed[nav.board.at(p.position)] = 0;
  expect(roadGuard(w, 1, 13768, closed)).toBeUndefined();
  p.ambushes = [0];
  expect(roadGuard(w, 1, 13768, nav.roads)).toBeUndefined();
  p.ambushes = [];
  w.council = { pacts: { "0-1": { status: "Truce", since: 1 } } };
  expect(march(w, 1, 13764)).toBe(true);
  expect(w.pending).toBeUndefined();
  expect(w.sides[1].position).toBe(13764);
  delete w.council;
  p.position = home[0];
  const b = nav.board,
    edge = b.exits[b.at(p.position)][0];
  expect(
    roadGuard(w, 1, b.ids[edge.cell], new Uint8Array(b.ids.length).fill(1)),
  ).toBeUndefined();
});
it("another hostile house must fight a road guard on open ground", () => {
  const w = startWorld(0, false, false, undefined, "", 3);
  w.day = 6;
  const b = navigation(w, 0).board,
    source = w.sides[2].position;
  w.sides[0].position = b.ids[b.exits[b.at(source)][0].cell];
  w.council!.pacts["0-2"] = { status: "War", since: 5 };
  w.council!.queue = [2];
  courtTurns(w, () => {});
  expect(w.pending).toMatchObject({
    at: w.sides[0].position,
    type: "border",
    incoming: true,
    foreign: 2,
  });
  const fight = makeBattle(w, w.pending!, () => 0.4);
  while (fight.turn) fight.advance();
  finishBattle(w, fight);
  expect(w.pending).toBeUndefined();
  expect(w.map[w.sides[2].position]).toBeDefined();
});
it("recalls only the active army, clears its march and concealment, and shares the weekly charge across saves", async () => {
  const w = watch(),
    p = w.sides[0];
  p.companies = [
    { id: 1, position: 19, moves: 1, team: p.save.team.splice(3) },
  ];
  p.moves = 0;
  p.destination = 25;
  p.ambushes = [0];
  w.day = 7;
  expect(recallToCastle(w)).toBe(true);
  expect(p.position).toBe(home[0]);
  expect(p.moves).toBe(0);
  expect(p.destination).toBeUndefined();
  expect(p.ambushes).toEqual([]);
  const next = await restore(w);
  expect(selectArmy(next, 0, 1)).toBe(true);
  expect(next.sides[0].position).toBe(19);
  expect(recallToCastle(next)).toBe(false);
  next.day = 8;
  expect(recallToCastle(next)).toBe(true);
  expect(next.sides[0].moves).toBe(1);
  expect(next.sides[0].position).toBe(home[0]);
});
it("never spends a charge at home, after victory, or with an invalid save", async () => {
  const w = startWorld(1);
  expect(recallToCastle(w)).toBe(false);
  expect(w.sides[0].recalledWeek).toBeUndefined();
  w.sides[0].position = 19;
  w.winner = 0;
  expect(recallToCastle(w)).toBe(false);
  delete w.winner;
  w.sides[0].recalledWeek = 3;
  await expect(restore(w)).rejects.toThrow();
});
