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
  navigation,
  allowance,
  left,
  postGuards,
  swapCompanies,
  gateTeam,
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
    const plan = navigation(w, 0).plan(20)!;
    expect(plan.steps).toContain(19);
    expect(march(w, 0, 20)).toBe(true);
    expect(holdings(w, 0)).toEqual(2);
    expect(daily(w, 0)).toMatchObject({ gold: 145, ore: 3 });
    expect(left(p)).toBe(allowance(p) - plan.spent);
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
  it("saves a ride across days, with honest terrain costs and a chest rolled only once on arrival", () => {
    const w = startWorld(0),
      p = w.sides[0],
      nav = navigation(w, 0);
    delete p.scouted;
    const route = nav.plan(0)!;
    expect(route.days).toBe(1);
    expect(route.ends[0]).toBe(route.today.at(-1));
    expect(march(w, 0, route.ends[0])).toBe(true);
    const copy = structuredClone(w);
    endDay(copy);
    expect(march(copy, 0, 0)).toBe(true);
    expect(copy.pending?.at).toBe(0);
    const game = startWorld(0),
      n = navigation(game, 0);
    const chest = [...n.board.finds].find((i) => n.plan(i)?.days === 0)!;
    const plan = n.plan(chest)!;
    expect(game.taken ?? []).toEqual([]);
    expect(game.opened).toBeUndefined();
    expect(game.sides[0].save.runeBook).toBeUndefined();
    const before = game.sides[0].save.gold;
    vi.mocked(Math.random).mockReturnValue(0);
    expect(march(game, 0, chest)).toBe(true);
    expect(game.opened?.at(-1)).toEqual({ id: chest, prize: "120 gold" });
    expect(game.sides[0].save.gold).toBeGreaterThanOrEqual(before + 120);
    const again = structuredClone(game);
    delete again.opened;
    again.sides[0].position = plan.steps.at(-2)!;
    again.sides[0].moves = 2;
    expect(march(again, 0, chest)).toBe(true);
    expect(again.opened).toBeUndefined();
    expect(again.sides[0].save.runeBook).toEqual(["wind"]);
  });
  it("posts separate guards, swaps at home and fights a real rival siege with the guards' gear", () => {
    const w = startWorld(0),
      [p, r] = w.sides;
    const guards = [4, 5, 6, 7];
    p.save.roster.push(...guards);
    expect(postGuards(w, [0])).toBe(false);
    expect(postGuards(w, [8])).toBe(false);
    expect(postGuards(w, [4, 4])).toBe(false);
    expect(postGuards(w, [4])).toBe(true);
    expect(gateTeam(p)).toEqual([4, 14, 13, 12]);
    expect(swapCompanies(w)).toBe(false);
    postGuards(w, guards);
    expect(swapCompanies(w)).toBe(true);
    trainVeterans(w);
    p.save.xp.fill(1000);
    swapCompanies(w);
    p.built = [6];
    p.position = 20;
    expect(swapCompanies(w)).toBe(false);
    r.position = 19;
    r.wins = requiredWins(w);
    r.seals = [10, 28];
    for (const v of w.map) if (production[v.kind]) v.owner = 1;
    r.seen = w.map.map((_, i) => i);
    endDay(w);
    expect(w.pending).toEqual({ type: "gate", at: 18, attacker: 1 });
    expect(postGuards(w, [])).toBe(false);
    const copy = structuredClone(w);
    const f = fight(copy);
    expect(f.ids.slice(0, 4)).toEqual(guards);
    expect(f.units[0].hp).toBe(
      Math.round(partyStats(p.save, 4, guards).hp * 1.25),
    );
    expect(f.gear[0]).toHaveLength(7);
    expect(f.won).toBe(true);
    const [player, rival] = copy.sides;
    expect(player.position).toBe(20);
    expect(player.save.xp[4]).toBe(1150);
    expect(player.save.xp[0]).toBe(1000);
    expect(rival.position).toBe(26);
    expect(copy.day).toBe(2);
    expect(copy.pending).toBeUndefined();
    expect(postGuards(copy, [])).toBe(true);
  });
  it("calls the marching party home only after a breach and wounds only the posted knights", () => {
    const w = startWorld(0),
      [p, r] = w.sides;
    p.save.roster.push(4);
    postGuards(w, [4]);
    p.position = 20;
    p.destination = 9;
    r.save.xp.fill(2900);
    w.pending = { type: "gate", attacker: 1, at: 18 };
    expect(fight(w).won).toBe(false);
    expect(w.pending?.type).toBe("last");
    expect(p.position).toBe(18);
    expect(p.destination).toBeUndefined();
    expect(Object.keys(p.hurt)).toEqual(["4"]);
    expect(w.day).toBe(1);
    expect(makeBattle(w, w.pending!).ids.slice(0, 4)).toEqual(p.save.team);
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
    const kept = { ...makeGear(1, 2, 3, 2), owner: null };
    const spare = { ...makeGear(3, 3, 4, 1), owner: 10 };
    const equipped = r.save.gear.map((g) => ({ ...g, owner: null }));
    r.save.gear.push(kept, spare);
    const spoils = finishBattle(w, f);
    expect(spoils?.captured).toEqual(equipped.map((g) => g.id));
    expect(r.save.gear).toEqual([kept, spare]);
    expect(p.save.gear).toEqual(expect.arrayContaining(equipped));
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
    expect(w.sides[0].save.gear.filter((g) => !g.treasure)).toHaveLength(30);
    expect(
      w.sides[0].save.gear.filter((g) => g.treasure).map((g) => g.treasure),
    ).toEqual(["signet", "vesper"]);
    expect(w.sides[0].save.hoard?.wins).toBe(1);
    expect(w.sides[0].save.vaults?.[0]?.wins).toBe(1);
  });
  for (const [chapter, c] of campaign.entries()) {
    describe(chapters[chapter], () => {
      it("has connected roads, valid sites, enough goals and independent companies", () => {
        const w = startWorld(chapter);
        expect(w.map).toHaveLength(45);
        const { board } = navigation(w, 0);
        const reachable = new Set([board.points[18]]);
        for (const k of reachable)
          for (const edge of board.exits[k]) reachable.add(edge.cell);
        expect(board.points.every((i) => reachable.has(i))).toBe(true);
        expect(board.crossings.length).toBe(c.passes.length);
        expect(
          [...board.finds].every((id) => reachable.has(board.at(id))),
        ).toBe(true);
        expect(board.finds.size).toBe(62);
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
