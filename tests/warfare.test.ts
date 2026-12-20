import { describe, expect, it } from "vitest";
import { muster } from "../src/kingdom/armies";
import { land, offset, range } from "../src/kingdom/land";
import { home } from "../src/kingdom/realms";
import {
  startWorld,
  makeBattle,
  finishBattle,
  encounterAt,
  threatened,
  march,
  endDay,
  navigation,
  type World,
} from "../src/kingdom/world";
import {
  fortify,
  support,
  hidden,
  woodland,
  within,
  conceal,
  trade,
  payCargo,
  cargo,
  escort,
} from "../src/kingdom/warfare";
function win(w: World) {
  const fight = makeBattle(w, w.pending!, () => 0.37);
  for (let i = 0; fight.turn && i < 500; i++) fight.advance();
  finishBattle(w, fight);
  return fight;
}
function clearing(w: World) {
  const nav = navigation(w, 0),
    b = nav.board;
  return b.ids.find(
    (id) =>
      id >= offset &&
      woodland(w, id) &&
      nav.plan(id)?.days === 0 &&
      nav.plan(id)!.steps.length > 3,
  )!;
}
describe("Territorial warfare", () => {
  it("hides the defending company and springs an ambush on the approach", () => {
    const w = startWorld(0),
      [p, r] = w.sides;
    expect(conceal(w, 0)).toBe(false);
    const at = clearing(w);
    expect(at).toBeDefined();
    r.position = at;
    expect(conceal(w, 1)).toBe(true);
    expect(r.moves).toBe(0);
    expect(encounterAt(w, 0, at)).toBeUndefined();
    expect(march(w, 0, at)).toBe(true);
    expect(w.pending).toMatchObject({ type: "field", ambush: true });
    expect(within(w, w.pending!.at, at, 2)).toBe(true);
    expect(hidden(r)).toBe(false);
    const copy = structuredClone(w),
      battle = makeBattle(copy, copy.pending!);
    expect(
      battle.frames.some(
        (f) =>
          f.log === "Forest ambush" &&
          f.statuses[4].some((x) => x.kind === "haste"),
      ),
    ).toBe(true);
    expect(p.moves).toBe(0);
  });
  it("blocks only the invader, then removes the fort on capture", () => {
    const w = startWorld(0),
      [p, r] = w.sides;
    const site = 19;
    w.map[site].owner = 1;
    expect(fortify(w, 0, site)).toBe(false);
    expect(fortify(w, 1, site)).toBe(true);
    expect(r.save.gold).toBe(320);
    expect(fortify(w, 1, site)).toBe(false);
    expect(threatened(w, site, 0)).toBe(true);
    expect(threatened(w, site, 1)).toBe(false);
    expect(navigation(w, 0).areas.has(site)).toBe(true);
    p.save.xp.fill(2900);
    expect(march(w, 0, site)).toBe(true);
    const battle = win(w);
    expect(
      battle.frames.some(
        (f) =>
          f.log === "Fortified estate" &&
          f.statuses[4].some((x) => x.kind === "shield"),
      ),
    ).toBe(true);
    expect(w.map[site].owner).toBe(0);
    expect(w.map[site].fortified).toBeUndefined();
    expect(w.map[site].repairsUntil).toBe(w.day + 2);
  });
  it("counts walkable steps to supporting commanders and respects cliffs", () => {
    const w = startWorld(0),
      p = w.sides[0],
      b = land(0);
    p.castleTier = 2;
    p.save.roster.push(4);
    muster(w, 0, [4]);
    const from = home[0];
    const near = b.ids.find(
      (id) => within(w, from, id, 7) && !within(w, from, id, 6),
    )!;
    const far = b.ids.find(
      (id) => within(w, from, id, 8) && !within(w, from, id, 7),
    )!;
    expect(support(w, 0, near)).toHaveLength(1);
    expect(support(w, 0, far)).toHaveLength(0);
    // A short geometric distance need not imply a walkable path.
    const separated = b.ids.some(
      (id, k) =>
        b.exits[k].length &&
        b.ids
          .slice(k + 1, k + 7)
          .some(
            (to) =>
              b.exits[b.at(to)].length &&
              range(k, b.at(to)) < 6 &&
              !within(w, id, to, 7),
          ),
    );
    expect(separated).toBe(true);
  });
  it("sends a saved caravan home on real roads and pays it only once", () => {
    let w = startWorld(0);
    w.day = 8;
    w.map[19].owner = 0;
    const run = () =>
      trade(
        w,
        (s, id) => threatened(w, id, s),
        () => {},
      );
    run();
    expect(w.convoys).toHaveLength(1);
    w = JSON.parse(JSON.stringify(w));
    const c = w.convoys![0],
      gold = w.sides[0].save.gold;
    expect(c.road.at(-1)).toBe(home[0]);
    for (let i = 0; i < 6 && w.convoys?.length; i++) {
      w.day++;
      run();
    }
    expect(w.convoys).toHaveLength(0);
    expect(w.sides[0].save.gold).toBe(gold + cargo.gold);
    expect(payCargo(w, c, 1)).toBeUndefined();
  });
  it("can seize a lone caravan but must defeat a nearby escort", () => {
    for (const guarded of [true, false]) {
      const w = startWorld(0),
        [p, r] = w.sides;
      const at = clearing(w);
      const c = { side: 1 as const, source: 25, position: at, road: [26] };
      w.convoys = [c];
      const route = navigation(w, 0).plan(at)!;
      if (guarded)
        r.position =
          land(0).ids[
            land(0).exits[land(0).at(at)].find(
              (k) => !route.steps.includes(land(0).ids[k.cell]),
            )!.cell
          ];
      expect(!!escort(w, c)).toBe(guarded);
      p.save.xp.fill(2900);
      expect(march(w, 0, at)).toBe(true);
      if (guarded) {
        expect(w.pending?.escort).toBe(true);
        expect(w.convoys).toHaveLength(1);
        expect(win(w).won).toBe(true);
      } else expect(w.pending).toBeUndefined();
      expect(w.convoys).toHaveLength(0);
      expect(p.save.gold).toBeGreaterThanOrEqual(500 + cargo.gold);
    }
  });
  it("fortifies income and posts reserve defenders when the enemy approaches", () => {
    const w = startWorld(0),
      [p, r] = w.sides;
    w.day = 10;
    r.save.gold = 4000;
    r.stone = r.wood = 50;
    r.save.roster.push(0, 1, 2, 3);
    w.map[25].owner = 1;
    p.position = 25;
    endDay(w);
    expect(w.map[25].fortified).toBe(true);
    expect(r.garrison).toHaveLength(4);
    expect(new Set([...r.garrison!, ...r.save.team]).size).toBe(8);
  });
});
