import { describe, it, expect } from "vitest";
import {
  muster,
  selectArmy,
  armies,
  activeId,
  assigned,
  reserves,
  disband,
  left,
} from "../src/kingdom/armies";
import {
  startWorld,
  makeBattle,
  finishBattle,
  postGuards,
  endDay,
  march,
  observed,
  navigation,
  build,
  hireBuilders,
  laborCost,
  foes,
  encounterAt,
  requiredWins,
  type World,
} from "../src/kingdom/world";
import { home, production } from "../src/kingdom/realms";
function game() {
  const w = startWorld(0),
    [p, r] = w.sides;
  p.save.roster.push(4, 5, 6, 7, 8, 9, 10, 11);
  r.save.roster.push(0, 1, 2, 3, 5, 9, 10, 11);
  return w;
}
function win(w: World) {
  const fight = makeBattle(w, w.pending!, () => 0.42);
  while (fight.turn) fight.advance();
  finishBattle(w, fight);
  return fight;
}
describe("Independent companies", () => {
  it("keeps an existing company and uses each new capacity slot only once", () => {
    const w = game(),
      p = w.sides[0];
    expect(armies(p)).toEqual([
      { id: 0, team: [0, 1, 2, 3], moves: 2, position: home[0] },
    ]);
    expect(muster(w, 0, [4])).toBe(false);
    p.castleTier = 2;
    expect(postGuards(w, [5])).toBe(true);
    for (const team of [[], [4, 4], [12], [0], [5], [6, 7, 8, 9, 10]])
      expect(muster(w, 0, team)).toBe(false);
    expect(muster(w, 0, [4, 6])).toBe(true);
    expect(muster(w, 0, [7])).toBe(false);
    expect(postGuards(w, [6])).toBe(false);
    p.castleTier = 3;
    expect(muster(w, 0, [7, 8, 9, 10])).toBe(true);
    expect(muster(w, 0, [4], 2)).toBe(false);
    expect(muster(w, 0, [11], 1)).toBe(true);
    expect(reserves(p)).toEqual([4, 6]);
    expect(selectArmy(w, 0, 1)).toBe(true);
    expect(disband(w, 0, 0)).toBe(false);
    expect(disband(w, 0, 1)).toBe(true);
    expect(activeId(p)).toBe(0);
    expect(armies(p).map((a) => a.id)).toEqual([0, 2]);
    expect(muster(w, 0, [4, 6, 11])).toBe(true);
    expect(new Set(assigned(p)).size).toBe(12);
  });
  it("saves separate locations, routes, fog and movement through selection and dawn", () => {
    let w = game(),
      p = w.sides[0];
    p.castleTier = 2;
    p.destination = 2;
    p.moves = 0;
    muster(w, 0, [4, 5]);
    selectArmy(w, 0, 1);
    const nav = navigation(w, 0),
      dest = [...nav.board.finds].find((i) => nav.plan(i)?.days === 0)!;
    expect(march(w, 0, dest)).toBe(true);
    const remaining = left(p);
    expect(remaining).toBeLessThan(250);
    p.destination = 9;
    expect(disband(w, 0, 1)).toBe(false);
    w = JSON.parse(JSON.stringify(w));
    p = w.sides[0];
    selectArmy(w, 0, 0);
    expect(p.destination).toBe(2);
    expect(p.moves).toBe(0);
    expect(navigation(w, 0).plan(dest)).toBeUndefined();
    expect(observed(w, 0, dest)).toBe(true);
    selectArmy(w, 0, 1);
    expect(p.destination).toBe(9);
    expect(p.position).toBe(dest);
    expect(left(p)).toBe(remaining);
    endDay(w);
    expect(armies(p).map(left)).toEqual([250, 250]);
    expect(armies(p).map((a) => a.destination)).toEqual([2, 9]);
  });
  it("intercepts the army on the selected tile and only wounds that defender", () => {
    const w = game(),
      [p, r] = w.sides;
    p.castleTier = r.castleTier = 2;
    muster(w, 0, [4]);
    muster(w, 1, [0, 1, 2, 3]);
    selectArmy(w, 0, 1);
    const at = [...navigation(w, 0).board.finds].find(
      (id) => navigation(w, 0).plan(id)?.days === 0,
    )!;
    r.companies![0].position = at;
    expect(encounterAt(w, 0, at)).toBe("field");
    expect(foes(w, { at, type: "field", attacker: 0 })).toEqual([0, 1, 2, 3]);
    p.save.xp[4] = 2500;
    expect(march(w, 0, at)).toBe(true);
    expect(selectArmy(w, 1, 0)).toBe(false);
    expect(muster(w, 0, [5], 1)).toBe(false);
    const copy = structuredClone(w),
      [a, b] = copy.sides;
    const fight = win(copy);
    expect(fight.ids).toEqual([4, 14, 13, 12, 0, 1, 2, 3]);
    expect(fight.won).toBe(true);
    expect(a.save.xp[4]).toBe(2650);
    expect(a.save.xp[14]).toBe(0);
    expect(a.save.xp[0]).toBe(75); // Army I provided nearby support.
    expect(fight.frames.some((f) => f.log.includes("Aldric reinforces"))).toBe(
      true,
    );
    expect(b.position).toBe(home[1]);
    expect(armies(b)[0].moves).toBe(2);
    expect(b.hurt[8]).toBeUndefined();
  });
  it("plays each rival company and pauses the turn for a human defense", () => {
    const w = game(),
      [p, r] = w.sides;
    p.castleTier = r.castleTier = 2;
    p.save.xp.fill(2900);
    muster(w, 0, [4, 5, 6, 7]);
    muster(w, 1, [0, 1, 2, 3]);
    r.position = 19;
    p.companies![0].position = 20;
    r.seen = w.map.map((_, i) => i);
    r.wins = requiredWins(w);
    r.seals = [10, 28];
    for (const v of w.map) if (production[v.kind]) v.owner = 1;
    // Test an attack directly against Army II, then resume the saved rival orders.
    r.wins = 0;
    expect(march(w, 1, 20)).toBe(true);
    expect(activeId(p)).toBe(1);
    w.rivalQueue = [1];
    const copy = structuredClone(w);
    expect(win(copy).ids.slice(0, 4)).toEqual([4, 5, 6, 7]);
    expect(copy.day).toBe(2);
    expect(copy.rivalQueue).toBeUndefined();
    expect(armies(copy.sides[1])[1].position).not.toBe(home[1]);
    expect(copy.sides[0].save.xp[0]).toBe(2900);
  });
  it("lets a rival muster and send out a second force without stealing assigned knights", () => {
    const w = game(),
      r = w.sides[1];
    r.castleTier = 2;
    endDay(w);
    const list = armies(r);
    expect(list).toHaveLength(2);
    expect(new Set(assigned(r)).size).toBe(8);
    expect(list[0].position).not.toBe(list[1].position);
    for (let i = 0; i < 5; i++) {
      endDay(w);
      while (w.pending) win(w);
    }
    expect(new Set(assigned(r)).size).toBe(8);
  });
  it("accelerates a normal project once with an explicit payment and leaves the keep alone", () => {
    const w = game(),
      p = w.sides[0];
    p.save.gold = 1000;
    p.wood = p.stone = 99;
    build(w, 0, 4);
    expect(laborCost(w, 0)).toBe(195);
    expect(hireBuilders(w, 0)).toBe(true);
    expect(hireBuilders(w, 0)).toBe(false);
    expect(p.save.gold).toBe(305);
    endDay(w);
    expect(p.built).toEqual([4]);
    p.built = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    p.save.gold = 2000;
    expect(build(w, 0, 9)).toBe(true);
    expect(hireBuilders(w, 0)).toBe(false);
  });
});
