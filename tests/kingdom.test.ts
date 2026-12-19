import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { makeGear, weaponFor, chapters, names } from "../src/game";
import { partyStats } from "../src/talents";
import { campaign, home, sites, production } from "../src/kingdom/realms";
import {
  startWorld,
  makeBattle,
  finishBattle,
  ready,
  holdings,
  endDay,
  march,
  paths,
  reach,
  build,
  daily,
  emptyBook,
  recordWin,
  requiredWins,
  threatened,
  week,
  type World,
} from "../src/kingdom/world";
beforeEach(() => {
  let seed = 782;
  vi.spyOn(Math, "random").mockImplementation(
    () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
  );
});
afterEach(() => {
  vi.restoreAllMocks();
});
function fight(w: World) {
  const f = makeBattle(w, w.pending!);
  while (f.turn) f.advance();
  finishBattle(w, f);
  return f;
}
function trainVeterans(w: World) {
  const save = w.sides[0].save;
  save.xp.fill(2900);
  save.gear = save.team.flatMap((owner) =>
    [2, 2, 1, 1, 3, 3, 1].map((set, slot) => ({
      ...makeGear(slot, set, 6, 5, weaponFor(owner)),
      owner,
      plus: 16,
    })),
  );
}
describe("Kingdoms", () => {
  it("discovers roads, takes estates on the path and builds through upkeep", () => {
    const w = startWorld(0),
      p = w.sides[0];
    expect(march(w, 0, 26)).toBe(false);
    expect(march(w, 0, 24)).toBe(false);
    expect(march(w, 0, 20)).toBe(true);
    expect(holdings(w, 0)).toEqual(2);
    expect(daily(w, 0)).toMatchObject({ gold: 145, ore: 3 });
    expect(p.moves).toBe(0);
    expect(march(w, 0, 19)).toBe(false);
    expect(build(w, 0, 0)).toBe(true);
    expect(build(w, 0, 1)).toBe(false);
    endDay(w);
    expect(p.save.gold).toBe(425);
    expect(p.moves).toBe(2);
    endDay(w);
    expect(p.save.gold).toBe(660);
    expect(build(w, 0, 0)).toBe(false);
    expect(p.built).toEqual([0]);
  });
  it("holds the day for a field battle and applies each side's own gear, injuries and castle bonuses", () => {
    const w = startWorld(0),
      [p, r] = w.sides;
    trainVeterans(w);
    r.position = 19;
    r.built = [4];
    const id = r.save.team[0];
    r.save.gear = [{ ...makeGear(2, 1, 4, 3), owner: id }];
    r.hurt[id] = 3;
    expect(march(w, 0, 19)).toBe(true);
    expect(w.pending?.type).toBe("field");
    const f = makeBattle(w, w.pending!);
    const rival = partyStats(r.save, id);
    expect(f.units[4].hp).toBe(Math.round(rival.hp * 0.7));
    expect(f.units[4].atk).toBe(Math.round(rival.atk * 1.1));
    expect(f.gear[4]).toEqual(r.save.gear);
    expect(build(w, 0, 0)).toBe(false);
    endDay(w);
    expect(w.day).toBe(1);
    while (f.turn) f.advance();
    expect(finishBattle(w, f)).toBeDefined();
    expect(finishBattle(w, f)).toBeUndefined();
    expect(p.wins).toBe(1);
    expect(r.position).toBe(26);
    expect(w.map[19].owner).toBe(0);
  });
  it("resolves one day for an enemy ambush and never pays the same defense twice", () => {
    const w = startWorld(0);
    trainVeterans(w);
    w.sides[0].position = 19;
    w.pending = { type: "field", at: 19, attacker: 1 };
    const f = fight(w);
    expect(f.won).toBe(true);
    expect(w.day).toBe(2);
    finishBattle(w, f);
    expect(w.day).toBe(2);
  });
  it("saves pending travel and only credits personal clears of respawning objectives", () => {
    const w = startWorld(1);
    const p = w.sides[0];
    p.position = 1;
    p.seen.push(1, 2);
    w.map[2].next = 4;
    expect(march(w, 0, 2)).toBe(true);
    expect(p.seals).toEqual([]);
    p.position = 1;
    w.day = 4;
    expect(threatened(w, 2)).toBe(true);
    trainVeterans(w);
    expect(march(w, 0, 2)).toBe(true);
    const copy = structuredClone(w);
    expect(fight(copy).won).toBe(true);
    expect(copy.map[2].next).toBe(11);
    expect(copy.sides[0].seals).toEqual([2]);
    expect(w.sides[0].seals).toEqual([]);
  });
  it("spawns weekly patrols and grants construction and event income in both realms", () => {
    const w = startWorld(0);
    expect(build(w, 0, 2)).toBe(true);
    for (let i = 0; i < 7; i++) endDay(w);
    expect(week(w)).toBe(2);
    expect(w.sides[0].save.gold).toBe(500 - 240 + 7 * 55 + 200);
    expect(w.sides[0].save.trainingXp).toBe(6 * 30);
    expect(w.patrols.length).toBeGreaterThan(0);
  });
  it("routes lairs and dungeons through successive waves and rewards only the final win", () => {
    const w = startWorld(0);
    trainVeterans(w);
    for (const at of [3, 4]) {
      w.pending = { type: "neutral", attacker: 0, at };
      const f = fight(w);
      expect(f.route?.guards).toHaveLength(8);
      expect(f.won).toBe(true);
    }
    expect(w.sides[0].wins).toBe(2);
    expect(w.sides[0].save.gear).toHaveLength(30);
  });
  for (const [chapter, c] of campaign.entries()) {
    describe(chapters[chapter], () => {
      it("has connected roads, valid sites, enough goals and independent companies", () => {
        const w = startWorld(chapter);
        expect(w.map).toHaveLength(45);
        expect(reach(w.map, [18], 45).size).toBe(45);
        expect(
          w.map.filter((v) => v.kind === c.aim).length,
        ).toBeGreaterThanOrEqual(c.target);
        for (const [i, v] of w.map.entries()) {
          expect(sites[v.kind]).toBeTruthy();
          for (const j of v.links) expect(w.map[j].links).toContain(i);
        }
        for (const p of w.sides) {
          expect(new Set(p.save.team).size).toBe(4);
          expect(p.save.team.every((id) => names[id])).toBe(true);
          expect(p.save.roster).toEqual(p.save.team);
        }
        expect(w.sides[0].save).not.toBe(w.sides[1].save);
        expect(w.sides[0].seen.length).toBeLessThan(45);
      });
      it("can win only after meeting the objectives, breaking the gate and defeating the army", () => {
        const w = startWorld(chapter),
          [p, r] = w.sides;
        trainVeterans(w);
        p.position = 25;
        p.seen = w.map.map((_, i) => i);
        expect(paths(w, 0).has(home[1])).toBe(false);
        p.seals = w.map.flatMap((v, i) => (v.kind === c.aim ? [i] : []));
        p.wins = requiredWins(w);
        for (const v of w.map) if (production[v.kind]) v.owner = 0;
        expect(ready(w, 0)).toBe(true);
        expect(march(w, 0, 26)).toBe(true);
        expect(w.pending?.type).toBe("gate");
        expect(fight(w).ids[4]).toBe(c.enemy);
        expect(w.winner).toBeUndefined();
        expect(w.pending?.type).toBe("last");
        expect(fight(w).ids.slice(4)).toEqual(r.save.team);
        expect(w.winner).toBe(0);
        expect(march(w, 0, 25)).toBe(false);
        const b = emptyBook();
        recordWin(b, w);
        expect(b.records[chapter]).toMatchObject({ wins: 1, best: w.day });
        expect(b.records[chapter].honours).toContain("Conqueror");
        expect(b.records[chapter].honours).toContain("High steward");
        const next = startWorld(chapter, true, true);
        expect(next.sides[0].save.roster).toContain(c.bonus);
        expect(next.sides[0].save.gear).toEqual([]);
        expect(requiredWins(next)).toBe(requiredWins(w) + 4);
      });
      it("lets a rival grow, fight and conquer an idle realm", () => {
        const w = startWorld(chapter);
        while (w.day < 90 && w.winner === undefined) {
          endDay(w);
          while (w.pending) fight(w);
        }
        const r = w.sides[1];
        expect(w.winner).toBe(1);
        expect(r.built.length).toBeGreaterThan(1);
        expect(r.save.gear.some((g) => g.owner !== null)).toBe(true);
        expect(new Set(r.save.team).size).toBe(4);
        expect(r.seals.length).toBeGreaterThanOrEqual(c.target);
        expect(r.wins).toBeGreaterThanOrEqual(requiredWins(w));
      });
    });
  }
});
