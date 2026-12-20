import { it, expect } from "vitest";
import {
  makeBattle,
  settle,
  startWorld,
  scoutClash,
  navigation,
  type World,
} from "../src/kingdom/world";
import {
  readBookmark,
  encodeBookmark,
  snapshot,
} from "../src/kingdom/archives";
import { planAt, recordFieldPlan } from "../src/kingdom/countermarch";
import { scoutReach, marchRisk } from "../src/kingdom/exposure";
import { xpAtLevel } from "../src/game";

const start = (grand = true) =>
  startWorld(0, false, false, undefined, "River", 2, grand);
const resume = async (w: World) =>
  (await readBookmark(await encodeBookmark(snapshot(w, "Riders")))).world;
const at = 19;
for (const victor of [0, 1] as const) {
  const other = victor === 0 ? 1 : 0;
  it(
    "turns a successful attack by " +
      victor +
      " into a local counter for the displaced ruler",
    async () => {
      const w = start();
      const p = w.sides[victor];
      const r = w.sides[other];
      p.save.xp.fill(xpAtLevel(p.save, 30));
      r.position = at;
      w.pending = { at, type: "field", attacker: victor };
      const f = makeBattle(w, w.pending, () => 0.42);
      while (f.turn) f.advance();
      expect(f.won).toBe(victor === 0);
      settle(w, f);
      const copy = await resume(w);
      const plan = planAt(copy, at);
      expect(plan).toMatchObject({
        victor,
        captain: p.save.team[0],
        day: w.day,
      });
      expect(planAt(copy, 20)).toBeUndefined();
      copy.day += 6;
      copy.sides[other].save.team.reverse();
      const clash = { at, type: "field" as const, attacker: other };
      copy.pending = clash;
      const next = makeBattle(copy, clash, () => 0.42);
      const shock = next.frames.find((f) => f.log.startsWith("Countermarch"))!;
      expect(shock.affected).toEqual([0, 1, 2, 3].map((i) => 4 * victor + i));
      for (const slot of shock.affected)
        expect(shock.statuses[slot]).toEqual(
          expect.arrayContaining(
            ["slow", "shock"].map((kind) =>
              expect.objectContaining({ kind, turns: 2 }),
            ),
          ),
        );
      while (next.turn) next.advance();
      settle(copy, next);
      if (next.won === (victor === 0))
        expect(planAt(copy, at)?.day).toBe(copy.day);
      else expect(planAt(copy, at)).toBeUndefined();
      w.day += 7;
      expect(planAt(w, at)).toBeUndefined();
      expect(
        makeBattle(w, clash).frames.some((f) =>
          f.log.startsWith("Countermarch"),
        ),
      ).toBe(false);
    },
  );
  it(
    "lets a different captain foil the plan against side " +
      victor +
      " and keeps the scout honest",
    () => {
      const w = start();
      const p = w.sides[victor],
        r = w.sides[other];
      const site = w.road!.seats[1];
      p.position = r.position = site;
      r.save = structuredClone(p.save);
      const q = { at: site, type: "field" as const, attacker: victor };
      expect(scoutClash(w, victor, site)?.risk).toBe("Even match");
      recordFieldPlan(w, victor, site);
      expect(scoutClash(w, victor, site)?.risk).toBe("Outmatched");
      expect(scoutClash(w, other, site)?.plan).toBeDefined();
      expect(scoutClash(w, victor, site, site + 1)?.plan).toBeUndefined();
      p.ambushes = [0];
      expect(scoutClash(w, other, site)).toBeUndefined();
      delete p.ambushes;
      p.save.team.reverse();
      expect(scoutClash(w, other, site)?.plan).toBeUndefined();
      expect(scoutClash(w, victor, site)?.risk).toBe("Even match");
      const f = makeBattle(w, q);
      expect(
        f.frames.some((frame) => frame.log.startsWith("Countermarch")),
      ).toBe(false);
      expect(planAt(w, site)).toBeDefined();
      recordFieldPlan(w, victor, site);
      expect(planAt(w, site)).toBeUndefined();
    },
  );
}
it("predicts the counter on the stopping tile, not the rival's starting tile", () => {
  const w = start();
  w.sides[1].position = 9802;
  const nav = navigation(w, 0),
    path = nav.plan(72)!;
  const forecast = () =>
    marchRisk(w, nav, scoutReach(w, 0, nav), path)?.threat.report;
  recordFieldPlan(w, 1, 9802);
  expect(forecast()).toBeDefined();
  expect(forecast()?.plan).toBeUndefined();
  recordFieldPlan(w, 0, 72);
  expect(forecast()?.plan).toEqual(planAt(w, 72));
});
it("keeps classic campaigns and neutral fights outside the mechanic", async () => {
  const classic = start(false);
  recordFieldPlan(classic, 0, at);
  expect(classic.fieldPlans).toBeUndefined();
  const w = await resume(start());
  expect(w.fieldPlans).toBeUndefined();
  recordFieldPlan(w, 1, at);
  const f = makeBattle(w, { type: "neutral", attacker: 0, at });
  expect(f.frames.some((frame) => frame.log.startsWith("Countermarch"))).toBe(
    false,
  );
  w.fieldPlans!.push({ ...w.fieldPlans![0] });
  await expect(resume(w)).rejects.toThrow();
  w.fieldPlans!.pop();
  w.fieldPlans![0].at = -10;
  await expect(resume(w)).rejects.toThrow();
});

it("renews only if the expected captain holds the ground", () => {
  const w = start();
  recordFieldPlan(w, 1, at);
  recordFieldPlan(w, 1, 20);
  w.day++;
  recordFieldPlan(w, 1, at);
  expect(planAt(w, at)?.day).toBe(2);
  expect(planAt(w, 20)?.day).toBe(1);
  recordFieldPlan(w, 0, at);
  expect(planAt(w, at)).toBeUndefined();
  w.day += 7;
  recordFieldPlan(w, 0, at);
  expect(w.fieldPlans).toHaveLength(1);
  expect(planAt(w, at)?.victor).toBe(0);
});
