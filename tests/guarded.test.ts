import { it, expect, describe } from "vitest";
import {
  startWorld,
  makeBattle,
  finishBattle,
  navigation,
  siteAt,
  threatened,
  approach,
  roadblock,
  march,
  encounterAt,
  type World,
} from "../src/kingdom/world";
import { campaign, home } from "../src/kingdom/realms";
import { land, cell, hallIndex } from "../src/kingdom/land";
import { spoils, dungeons } from "../src/modes";
function unguard(w: World) {
  for (const v of w.map) v.next = 500;
  w.clearedSites = {};
  for (const [id, v] of land(w.chapter).extras)
    if (v.kind !== "P") w.clearedSites[id] = 500;
  for (const p of w.sides) p.seen = w.map.map((_, i) => i);
}
for (const [chapter, c] of campaign.entries())
  describe(c.homeland, () => {
    it("has the dragon and all gear halls on each side before any crossing", () => {
      const w = startWorld(chapter),
        b = land(chapter);
      for (const side of [0, 1] as const) {
        const reach = new Set([b.points[home[side]]]);
        for (const k of reach)
          for (const e of b.exits[k])
            if (b.surface[e.cell] !== "bridge") reach.add(e.cell);
        const modes = new Set<string>();
        for (const k of reach) {
          const at = b.ids[k],
            v = siteAt(w, at);
          if (v?.kind !== "F" && v?.kind !== "D") continue;
          expect(b.finds.has(at)).toBe(false);
          expect(encounterAt(w, side, at)).toBe("neutral");
          const f = makeBattle(w, { type: "neutral", attacker: side, at });
          expect(f.route?.guards).toHaveLength(8);
          modes.add(f.mode);
        }
        expect(modes).toEqual(new Set(["Dragon", ...dungeons]));
      }
    });
    it("blocks both armies at all bridges and opens a crossing only after victory", () => {
      const w = startWorld(chapter),
        b = land(chapter);
      unguard(w);
      const posts = [...b.extras].filter(([, v]) => v.kind === "P");
      expect(posts).toHaveLength(c.passes.length);
      for (const [at, v] of posts) {
        const west = b.ids[cell(53, v.z)],
          east = b.ids[cell(61, v.z)];
        expect(b.surface[b.at(at)]).toBe("bridge");
        for (const side of [0, 1] as const) {
          const copy = structuredClone(w),
            p = copy.sides[side];
          p.position = side ? east : west;
          const goal = side ? west : east;
          const n = navigation(copy, side);
          expect(n.plan(goal)).toBeUndefined();
          expect(march(copy, side, goal)).toBe(false);
          expect(march(copy, side, at)).toBe(true);
          expect(copy.pending).toEqual({ attacker: side, type: "neutral", at });
        }
        const game = structuredClone(w);
        game.sides[0].position = west;
        game.sides[0].save.xp.fill(2900);
        expect(march(game, 0, at)).toBe(true);
        const f = makeBattle(game, game.pending!, () => 0.4);
        expect(f.ids).toHaveLength(8);
        while (f.turn) f.advance();
        expect(f.won).toBe(true);
        finishBattle(game, f);
        game.day += 10;
        expect(threatened(game, at)).toBe(false);
        expect(threatened(w, at)).toBe(true);
        game.sides[0].position = west;
        expect(navigation(game, 0).plan(east)?.steps).toContain(at);
      }
    });
    it("cannot use a free tile to walk through undefeated territory", () => {
      const w = startWorld(chapter),
        b = land(chapter);
      unguard(w);
      const id = w.map.findIndex((v) => v.kind === "B");
      w.map[id].next = 0;
      const near = b.exits[b.at(id)][0].cell;
      const p = w.sides[0];
      p.position = b.ids[near];
      const nav = navigation(w, 0);
      expect(nav.plan(id)).toBeDefined();
      expect(nav.plan(home[0])).toBeUndefined();
      expect(march(w, 0, id)).toBe(true);
      expect(w.pending?.at).toBe(id);
    });
  });
it("keeps dungeon loot tied to its hall and respects seven-day clears on the new sites", () => {
  const w = startWorld(0),
    b = land(0);
  for (const [at, v] of b.extras) {
    if (v.kind !== "F") continue;
    const game = structuredClone(w);
    game.sides[0].save.xp.fill(2900);
    game.pending = { at, attacker: 0, type: "neutral" };
    const fight = makeBattle(game, game.pending, () => 0.46);
    while (fight.turn) fight.advance();
    expect(fight.won).toBe(true);
    finishBattle(game, fight);
    expect(spoils[hallIndex(0, at, v)]).toContain(
      game.sides[0].save.gear[0].set,
    );
    expect(threatened(game, at)).toBe(false);
    game.day += 7;
    expect(threatened(game, at)).toBe(true);
  }
});

const frontier = () =>
  startWorld(0, false, true, undefined, "River", 6, true, "downs", true, {
    rival: true,
    ally: 0,
    trials: [],
  });

it("previews only reachable charted ground and requires a real march to scout", () => {
  const w = frontier(),
    p = w.sides[0],
    target = w.mandate!.sites[0];
  const nav = navigation(w, 0),
    before = structuredClone(w);
  expect(nav.plan(target)).toBeUndefined();
  expect(approach(w, nav, home[1])).toBeUndefined();
  expect(approach(w, nav, p.position)).toBeUndefined();
  const next = approach(w, nav, target)!;
  expect(next.kind).toBe("scout");
  const path = nav.plan(next.at)!;
  expect(path.steps.every((id) => nav.allowed[nav.board.at(id)])).toBe(true);
  expect(approach(w, nav, next.at)).toBeUndefined();
  expect(w).toEqual(before);
  expect(march(w, 0, target)).toBe(false);
  expect(march(w, 0, next.at)).toBe(true);
  expect(p.moves).toBeLessThan(before.sides[0].moves);
  expect(p.seen.length).toBeGreaterThan(before.sides[0].seen.length);
});

it("cannot spend exhausted movement or negotiate by previewing a frontier", () => {
  const w = frontier(),
    p = w.sides[0],
    [target, , seat] = w.mandate!.sites;
  p.moves = 0;
  w.map[seat].owner = 4;
  const nav = navigation(w, 0);
  const before = structuredClone(w);
  expect(approach(w, nav, seat)).toEqual({ kind: "border", at: seat });
  const scout = approach(w, nav, target)!;
  expect(nav.plan(scout.at)?.today).toEqual([]);
  expect(march(w, 0, scout.at)).toBe(false);
  expect(march(w, 0, seat)).toBe(false);
  expect(w).toEqual(before);
});

it("offers only known sites or legal waypoints in all six eastern starts", () => {
  for (let chapter = 0; chapter < 6; chapter++) {
    const w = startWorld(
      chapter,
      false,
      true,
      undefined,
      "Charter" + chapter,
      6,
      true,
      "downs",
      true,
      { rival: true, ally: 0, trials: [] },
    );
    for (const side of [0, 1] as const) {
      const nav = navigation(w, side);
      for (const to of w.mandate!.sites) {
        const next = approach(w, nav, to, side);
        if (!next) continue;
        expect(nav.plan(to)).toBeUndefined();
        if (next.kind === "border") expect(nav.sites.has(next.at)).toBe(true);
        else expect(nav.plan(next.at)?.steps.length).toBeGreaterThan(0);
      }
    }
  }
});

it("identifies the castle town holding Aldric outside Winter Throne", () => {
  const w = startWorld(2),
    [p, r] = w.sides,
    b = land(2);
  w.day = 36;
  p.position = b.ids[cell(88, 30)];
  p.moves = 3.4;
  p.wins = 22;
  p.seals = [10, 28];
  p.seen = w.map.map((_, i) => i);
  for (const i of [1, 2, 3, 4, 5, 16]) w.map[i].owner = 0;
  w.map[25].owner = 1;
  w.map[25].fortified = true;
  r.companies = [{ id: 1, team: [11, 4, 2, 3], moves: 2, position: 26 }];
  const nav = navigation(w, 0);
  expect(nav.plan(26)).toBeUndefined();
  expect(roadblock(w, nav, 26)).toBe(25);
  expect(approach(w, nav, 26)).toEqual({ kind: "guard", at: 25 });
  expect(nav.plan(25)?.days).toBe(0);
  w.map[25].owner = 0;
  expect(roadblock(w, navigation(w, 0), 26)).toBeUndefined();
  expect(march(w, 0, 26)).toBe(true);
  expect(w.pending?.type).toBe("gate");
});
