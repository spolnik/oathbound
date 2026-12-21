import { describe, it, expect, vi } from "vitest";
import {
  startWorld,
  endDay,
  makeBattle,
  finishBattle,
  navigation,
  march,
  settle,
  ready,
} from "../src/kingdom/world";
import {
  charterWar,
  credit,
  updateBorders,
  barred,
  landmarks,
  reputation,
  discover,
  validWar,
} from "../src/kingdom/renown";
import {
  enterTrial,
  challenger,
  opposition,
  settleTrial,
  restriction,
} from "../src/kingdom/trials";
import {
  readBookmark,
  encodeBookmark,
  snapshot,
} from "../src/kingdom/archives";
import {
  bargain,
  construct,
  deepClaim,
  courtDawn,
} from "../src/kingdom/deepCourt";
import { randomFor } from "../src/kingdom/land";
import { oath, gearName, names, heroes } from "../src/game";

const start = (chapter = 0) => charterWar(startWorld(chapter));
function auto(w: ReturnType<typeof start>, seed = 12) {
  const sim = makeBattle(w, w.pending!, randomFor(seed));
  while (sim.turn) sim.advance();
  return sim;
}
describe("Wars of Renown", () => {
  it("preserves classic saves, blocks both approaches and opens only earned borders", () => {
    const classic = startWorld(0);
    expect(validWar(classic)).toBe(true);
    expect(barred(classic, 0, 26)).toBe(false);
    const w = start();
    for (const s of [0, 1] as const) {
      const r = w.renown![s],
        p = w.sides[s];
      const id = s ? 24 : 20;
      p.seen = w.map.map((_, i) => i);
      expect(barred(w, s, id)).toBe(true);
      expect(navigation(w, s).plan(id)).toBeUndefined();
      expect(march(w, s, id)).toBe(false);
      credit(w, s, "keep", 2, "test");
      credit(w, s, "keep", 2, "test");
      expect(reputation(r)).toBe(250);
      credit(w, s, "keep", 3, "test");
      expect(barred(w, s, id)).toBe(false);
      for (let j = 0; j < 25; j++) credit(w, s, "quest", j, "fixture");
      expect(r.opened.length).toBe(2);
      r.rank = r.best = 75;
      r.chapters[0] = 12;
      r.floor = 10;
      p.castleTier = 2;
      updateBorders(w, s);
      expect(r.opened.length).toBe(3);
      r.rank = r.best = 25;
      r.chapters[1] = r.chapters[2] = 12;
      r.floor = 30;
      updateBorders(w, s);
      expect(r.opened.length).toBe(3);
      r.works = [0];
      updateBorders(w, s);
      expect(r.opened.length).toBe(5);
      expect(ready(w, s)).toBe(false);
    }
  });
  it("spends on entry, keeps real heroes across archive reloads and settles once", async () => {
    const w = start(),
      r = w.renown![0];
    expect(enterTrial(w, 0, 0)).toBe(false);
    expect(march(w, 0, 10)).toBe(true);
    expect(r.discovered).toContain(0);
    const mp = w.sides[0].moves;
    expect(enterTrial(w, 0, 0)).toBe(true);
    const book = await readBookmark(await encodeBookmark(snapshot(w, "Tower")));
    const next = book.world;
    expect(next.pending?.trial).toEqual(w.pending?.trial);
    const fight = auto(next);
    expect(fight.ids.slice(0, 4)).toEqual(w.sides[0].save.team);
    expect(fight.won).toBe(true);
    expect(settle(next, fight)).toBeTruthy();
    expect(settle(next, fight)).toBeUndefined();
    expect(next.renown![0].floor).toBe(1);
    expect(next.sides[0].moves).toBe(mp);
    expect(enterTrial(next, 0, 0)).toBe(false);
    endDay(next);
    expect(enterTrial(next, 0, 0)).toBe(true);
  });
  it("uses mage pairs, awards a guaranteed summit, and respects expedition and arena quotas", () => {
    const w = start(),
      r = w.renown![0];
    for (const site of landmarks(0)) discover(w, 0, site);
    for (let n = 10; n <= 100; n += 10) {
      const t = { venue: 0, step: n };
      expect(opposition(w, 0, t).foes).toEqual([
        64,
        60 + ((n / 10 - 1) % 4),
        64,
      ]);
      expect(settleTrial(w, 0, t, true, () => 0.999)?.gems).toBe(500);
    }
    expect(w.sides[0].save.roster).toContain(17);
    expect(enterTrial(w, 0, 0)).toBe(false);
    for (let i = 0; i < 3; i++) {
      expect(enterTrial(w, 0, 1)).toBe(true);
      settleTrial(w, 0, w.pending!.trial!, false);
    }
    expect(enterTrial(w, 0, 1)).toBe(false);
    expect(enterTrial(w, 0, 2)).toBe(false);
    expect(r.rank).toBe(100);
    expect(validWar(w)).toBe(true);
  });
  it("builds deterministic geared challengers and pays each division once", () => {
    const w = start(),
      r = w.renown![0];
    for (let n = 100; n >= 1; n--) {
      const team = challenger(w, n);
      expect(team).toEqual(challenger(w, n));
      expect(new Set(team.foes).size).toBe(4);
      expect(team.foes.every((id) => heroes.includes(id) && names[id])).toBe(
        true,
      );
      expect(team.rival.gear.length).toBeGreaterThanOrEqual(4);
      if (n < 100) settleTrial(w, 0, { venue: 1, step: n }, true);
    }
    expect(r.champion).toEqual(w.sides[0].save.team);
    expect(reputation(r)).toBe(1200);
    const gear = w.sides[0].save.gear.length;
    settleTrial(w, 0, { venue: 1, step: 2, special: "defence" }, false);
    settleTrial(w, 0, { venue: 1, step: 1 }, true);
    expect(w.sides[0].save.gear.length).toBe(gear);
    expect(reputation(r)).toBe(1200);
  });
  it("locks in story choices on victory and requires actual settlement and lift expenditures", () => {
    const w = start(4),
      r = w.renown![0];
    r.discovered = [2, 7];
    r.chapters[0] = 4;
    expect(enterTrial(w, 0, 2)).toBe(false);
    expect(enterTrial(w, 0, 2, 1)).toBe(true);
    settleTrial(w, 0, w.pending!.trial!, false);
    expect(r.choices[0]).toBe(-1);
    w.day++;
    expect(enterTrial(w, 0, 2, 0)).toBe(true);
    settleTrial(w, 0, w.pending!.trial!, true);
    expect(r.choices[0]).toBe(0);
    for (let n = 1; n <= 12; n++) {
      w.day++;
      if (n === 4) {
        expect(restriction(w, 0, 7)).toContain("settlement");
        expect(construct(w, 0, 0)).toBe(true);
      }
      if (n === 5) expect(construct(w, 0, 1)).toBe(true);
      if (n === 9) {
        expect(restriction(w, 0, 7)).toContain("lift");
        expect(construct(w, 0, 2)).toBe(true);
      }
      expect(enterTrial(w, 0, 7)).toBe(true);
      settleTrial(w, 0, w.pending!.trial!, true);
      courtDawn(w, 0);
    }
    expect(construct(w, 0, 3)).toBe(true);
    r.influence = 10;
    r.amber = 20;
    expect(deepClaim(w, 0)).toBe(false);
    r.opened = [1, 3, 7, 9, 10];
    expect(deepClaim(w, 0)).toBe(true);
    expect(w.winner).toBe(0);
  });
  it.each([0, 1, 2, 3, 4, 5])(
    "rival plays every required activity for real in realm %i",
    (chapter) => {
      const rng = randomFor(42 + chapter);
      const mock = vi.spyOn(Math, "random").mockImplementation(rng);
      try {
        const w = start(chapter),
          r = w.renown![1];
        for (let day = 0; day < 160 && w.winner === undefined; day++) {
          endDay(w);
          while (w.pending && w.winner === undefined)
            finishBattle(w, auto(w, day + chapter));
        }
        expect(r.floor).toBeGreaterThanOrEqual(10);
        expect(r.best).toBeLessThanOrEqual(75);
        expect(r.chapters).toContain(12);
        expect(reputation(r)).toBeGreaterThanOrEqual(7000);
        expect(r.opened).toHaveLength(5);
        expect(w.winner).toBe(1);
        expect(validWar(w)).toBe(true);
      } finally {
        mock.mockRestore();
      }
    },
    30000,
  );
});

it("round-trips an older campaign and rejects invalid pending ranks", async () => {
  const classic = startWorld(2);
  const old = await readBookmark(
    await encodeBookmark(snapshot(classic, "Old")),
  );
  expect(old.world.renown).toBeUndefined();
  expect(old.world.map).toEqual(classic.map);
  const w = start(),
    r = w.renown![0];
  r.discovered = [1];
  expect(enterTrial(w, 0, 1)).toBe(true);
  w.pending!.trial!.step = 0;
  await expect(
    readBookmark(await encodeBookmark(snapshot(w, "Invalid"))),
  ).rejects.toThrow();
});
it("retains exclusive forms, status skills, relics and clan deals in the same campaign", async () => {
  const w = start(2),
    r = w.renown![0],
    p = w.sides[0];
  // A pre-anthology save with every original story in progress.
  delete r.inherited;
  r.chapters.fill(1);
  r.discovered = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  for (let i = 2; i <= 6; i++) {
    for (let n = 2; n <= 12; n++) {
      w.day++;
      expect(enterTrial(w, 0, i, 1)).toBe(true);
      const sim = auto(w);
      expect(sim.frames.length).toBeGreaterThan(1);
      expect(sim.ids.every((id) => !!names[id])).toBe(true);
      settleTrial(w, 0, w.pending!.trial!, true, () => 0);
    }
  }
  expect(p.save.roster.every((id) => heroes.includes(id))).toBe(true);
  expect(p.save.roster).toEqual(expect.arrayContaining([11, 7, 17]));
  expect(p.save.gear.map(gearName)).toEqual(
    expect.arrayContaining(["Thornwake", "Rimewall", "Fell Standard"]),
  );
  r.rank = r.best = 11;
  for (let rank = 10; rank >= 1; rank--) {
    w.day++;
    expect(enterTrial(w, 0, 1)).toBe(true);
    settleTrial(w, 0, w.pending!.trial!, true);
  }
  const save = p.save;
  expect(oath(save, 10)?.rank).toEqual(5);
  expect(oath(save, 48)?.name).toBe("Pit Marshal");
  save.team = [10, 48, 7, 11];
  w.day++;
  r.dragon = 1;
  expect(enterTrial(w, 0, 8)).toBe(true);
  const { world: again } = await readBookmark(
    await encodeBookmark(snapshot(w, "Forms")),
  );
  const fight = auto(again);
  expect(fight.hard).toBe(true);
  for (const name of ["Sun Sovereign", "Pit Marshal", "Legion Commander"])
    expect(fight.frames.some((f) => f.log.includes(name))).toBe(true);
  settle(again, fight);
  r.cave = 12;
  delete w.pending;
  const before = r.influence;
  expect(bargain(w, 0, 1)).toBe(true);
  expect(bargain(w, 0, 1)).toBe(false);
  expect(r.influence).toBe(before - 3);
  const ore = save.ore!;
  courtDawn(w, 0);
  expect(save.ore).toBe(ore + 3);
});
it("a lift cannot bypass a locked frontier and visiting the same estate cannot fund a second crossing", () => {
  const w = start(),
    r = w.renown![0],
    p = w.sides[0];
  r.cave = 8;
  r.amber = 20;
  r.works = [0];
  p.position = 36;
  expect(construct(w, 0, 2)).toBe(true);
  expect(navigation(w, 0).plan(33)).toBeUndefined();
  r.opened = [1, 1, 1, 1];
  w.map[36].next = 3;
  expect(navigation(w, 0).plan(33)?.cost).toBe(45);
  const old = reputation(r);
  credit(w, 0, "estate", 33, "Mine");
  credit(w, 0, "estate", 33, "Mine");
  expect(reputation(r)).toBe(old + 30);
});
