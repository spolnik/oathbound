import { it, expect } from "vitest";
import {
  drillPlan,
  runDrill,
  coachReserve,
  fieldXp,
} from "../src/kingdom/exercises";
import { scoutReach, marchRisk, exposure } from "../src/kingdom/exposure";
import { knightLevel, xpAtLevel } from "../src/game";
import {
  startWorld,
  govern,
  makeBattle,
  navigation,
  rewards,
  settle,
  other,
} from "../src/kingdom/world";
import { armies, moves, selectArmy, left } from "../src/kingdom/armies";
import { home } from "../src/kingdom/realms";
import { recordRetreat } from "../src/kingdom/rally";
const start = (grand = true) =>
  startWorld(0, false, false, undefined, "River", 2, grand);
function reserves(s: 0 | 1, grand = true) {
  const w = start(grand),
    p = w.sides[s];
  p.castleTier = 2;
  p.built.push(2);
  p.upgrades = { 2: 2 };
  p.save.team.forEach((id) => (p.save.xp[id] = xpAtLevel(p.save, 11)));
  p.save.roster.push(19, 20, 21, 22);
  p.companies = [
    {
      id: 1,
      position: home[s],
      moves: 2,
      destination: 10,
      team: [19, 20, 21, 22],
    },
  ];
  p.save.xp[21] = xpAtLevel(p.save, 9);
  p.save.xp[22] = xpAtLevel(p.save, 10);
  return w;
}
for (const s of [0, 1] as const) {
  it(
    "trains only eligible reserves and spends exactly one company’s march for side " +
      s,
    () => {
      const w = reserves(s),
        p = w.sides[s],
        gold = p.save.gold;
      const a = p.companies![0];
      p.hurt[19] = 5;
      p.defeatedOn = { 19: 1 };
      a.moves = moves(p, a.team);
      expect(drillPlan(w, s, 1)).toMatchObject({
        gold: 135,
        benchmark: 10,
        recruits: [
          { id: 19, to: 3 },
          { id: 20, to: 3 },
          { id: 21, to: 10 },
        ],
      });
      const xp = p.save.trainingXp;
      expect(runDrill(w, s, 1)).toBe(true);
      expect(p.save.gold).toBe(gold - 135);
      expect(p.save.trainingXp).toBe(xp);
      expect(p.hurt[19]).toBe(5);
      expect(p.defeatedOn[19]).toBe(1);
      expect(a.team.map((i) => knightLevel(p.save, i))).toEqual([3, 3, 10, 10]);
      expect(a.moves).toBe(0);
      expect(a.destination).toBeUndefined();
      expect(left(p)).toBe(250);
      const copy = structuredClone(w);
      selectArmy(copy, s, 1);
      copy.sides[s].moves = 2;
      expect(runDrill(copy, s, 1)).toBe(false);
      copy.day++;
      expect(runDrill(copy, s, 1)).toBe(true);
      expect(copy.sides[s].moves).toBe(0);
      expect(armies(copy.sides[s])[0].moves).toBe(2);
    },
  );
  it(
    "checks barracks, home, budget, campaign and pending orders for side " + s,
    () => {
      const w = reserves(s),
        p = w.sides[s],
        a = p.companies![0];
      expect(drillPlan(reserves(s, false), s, 1)).toBeUndefined();
      expect(runDrill(w, s, 2)).toBe(false);
      p.built = [];
      expect(runDrill(w, s, 1)).toBe(false);
      p.built = [2];
      a.moves = 1.5;
      expect(runDrill(w, s, 1)).toBe(false);
      a.moves = 2;
      a.position = s ? 15 : 28;
      w.map[a.position].owner = other(s);
      expect(runDrill(w, s, 1)).toBe(false);
      w.map[a.position].owner = s;
      p.save.gold = 134;
      expect(runDrill(w, s, 1)).toBe(false);
      p.save.gold = 500;
      w.pending = { type: "field", at: 22, attacker: 0 };
      expect(runDrill(w, s, 1)).toBe(false);
      delete w.pending;
      w.winner = 0;
      expect(runDrill(w, s, 1)).toBe(false);
      delete w.winner;
      coachReserve(w, s);
      expect(p.drillDay).toBe(1);
    },
  );
  it(
    "projects field XP against the actual company and rewards the winner for side " +
      s,
    () => {
      const w = reserves(other(s)),
        p = w.sides[s],
        r = w.sides[other(s)];
      const at = 19;
      r.companies![0].position = at;
      p.save.xp.fill(xpAtLevel(p.save, 11));
      const battle = { at, type: "field", attacker: s } as const;
      expect(rewards(w, battle)).toMatchObject({ xp: 60, outgrown: true });
      expect(fieldXp(p, r)).toBe(150);
      selectArmy(w, other(s), 1);
      expect(rewards(w, battle, other(s)).xp).toBe(150);
      p.save.xp.fill(xpAtLevel(p.save, 28));
      expect(rewards(w, battle, s).xp).toBe(30);
      expect(rewards({ ...w, grand: false }, battle, s).xp).toBe(150);
    },
  );
  it(
    "after two consecutive routs returns side " +
      s +
      " to its own capital, never a forward death loop",
    () => {
      const w = start(),
        loser = w.sides[s],
        victor = w.sides[other(s)],
        fort = s ? 15 : 28;
      victor.save.xp.fill(xpAtLevel(victor.save, 30));
      w.map[fort].owner = s;
      recordRetreat(w, s);
      function fight(days: number) {
        const copy = structuredClone(w);
        copy.day += days;
        copy.pending = { type: "field", attacker: other(s), at: fort + 1 };
        const match = makeBattle(copy, copy.pending, () => 0.4);
        while (match.turn) match.advance();
        const spoils = settle(copy, match);
        expect(spoils?.xp).toBe(30);
        return copy.sides[s].position;
      }
      expect(fight(6)).toBe(home[s]);
      expect(fight(7)).toBe(fort);
      expect(loser.retreats?.[0]?.lost?.day).toBe(1);
    },
  );
}
it("scouts only visible hostile riders and selects an earlier reachable stop without moving", () => {
  const w = start(),
    [p, r] = w.sides;
  r.save.xp.fill(2000);
  r.position = 9802;
  const snapshot = structuredClone(w),
    nav = navigation(w, 0),
    path = nav.plan(72)!;
  const reach = scoutReach(w, 0, nav);
  const result = marchRisk(w, nav, reach, path);
  expect(result?.threat.report.risk).toBe("Outmatched");
  expect(result?.at).toBe(72);
  expect(path.today).toContain(result?.shorter);
  expect(nav.plan(result!.shorter!)?.days).toBe(0);
  expect(exposure(nav, reach, 0, result!.shorter!)).toBeUndefined();
  expect(exposure(nav, reach, 0, p.position)).toBeUndefined();
  expect(w).toEqual(snapshot);
  r.ambushes = [0];
  expect(scoutReach(w, 0, nav)).toEqual([]);
  r.ambushes = [];
  r.position = home[1];
  expect(scoutReach(w, 0, nav)).toEqual([]);
  expect(scoutReach(start(false), 0, nav)).toEqual([]);
});
it("keeps a field loss separate from weekly rally offers in Blackwood", () => {
  const w = startWorld(1, false, false, undefined, "River", 2, true);
  const [p, r] = w.sides;
  recordRetreat(w, 0);
  expect(p.retreats).toBeUndefined();
  expect(p.fieldLosses?.[0]?.day).toBe(1);
  p.save.xp.fill(xpAtLevel(p.save, 30));
  w.pending = { type: "field", at: 19, attacker: 0 };
  const f = makeBattle(w, w.pending, () => 0.4);
  while (f.turn) f.advance();
  expect(f.won).toBe(true);
  settle(w, f);
  expect(p.fieldLosses?.[0]).toBeUndefined();
  expect(r.fieldLosses?.[0]).toMatchObject({ day: 1, against: 0 });
  expect(r.retreats).toBeUndefined();
});
it("compares reinforced raids under the same building rules without limiting normal governors", () => {
  const w = start(),
    p = w.sides[0];
  p.castleTier = 2;
  p.built = [0, 1, 2, 3, 4, 5];
  p.upgrades = Object.fromEntries(p.built.map((i) => [i, 2]));
  p.wins = 10;
  p.save.gold = 10000;
  p.wood = 100;
  p.stone = 100;
  p.save.shards = 0;
  const raid = structuredClone(w);
  govern(w, 0);
  govern(raid, 0, 2);
  expect(w.sides[0].work?.id).toBe(9);
  expect(raid.sides[0].work?.id).toBe(8);
});
