import { it, expect } from "vitest";
import {
  makeBattle,
  settle,
  startWorld,
  type World,
  type Challenge,
} from "../src/kingdom/world";
import { siegeSignals } from "../src/kingdom/relief";
import { home } from "../src/kingdom/realms";
import {
  readBookmark,
  encodeBookmark,
  snapshot,
} from "../src/kingdom/archives";

const road = () => startWorld(0, false, false, undefined, "River", 2, true);
const resume = async (w: World) =>
  (await readBookmark(await encodeBookmark(snapshot(w, "Watch")))).world;
for (const defender of [0, 1] as const) {
  const attacker = defender ? 0 : 1;
  const gate: Challenge = { at: home[defender], type: "gate", attacker };
  const last: Challenge = {
    ...gate,
    type: "last",
    breach: { health: [1, 1, 1, 1] },
  };
  const play = (w: World, q: Challenge) => makeBattle(w, q, () => 0.48);
  it(
    "lights only the supplied beacons of court " +
      defender +
      " during the first last stand",
    async () => {
      const w = await resume(road());
      const [a, b] = w.road!.supply[defender];
      const storm = () =>
        play(w, last).frames.find((f) => f.log.startsWith("Storm beacons"));
      expect(
        play(w, gate).frames.some((f) => f.log.startsWith("Storm beacons")),
      ).toBe(false);
      const full = storm()!;
      expect(full.affected).toEqual([0, 1, 2, 3].map((i) => 4 * attacker + i));
      for (const i of full.affected)
        expect(full.statuses[i]).toEqual(
          expect.arrayContaining([
            expect.objectContaining({ kind: "shock", turns: 2 }),
            expect.objectContaining({ kind: "slow", turns: 2 }),
          ]),
        );
      w.map[a].owner = attacker;
      expect(full.statuses[4 * attacker]).toContainEqual(
        expect.objectContaining({ kind: "rend", turns: 2 }),
      );
      const single = storm()!.statuses[4 * attacker];
      expect(single).toContainEqual(
        expect.objectContaining({ kind: "shock", turns: 2 }),
      );
      expect(single.some((s) => s.kind === "rend")).toBe(false);
      w.map[b].owner = attacker;
      expect(storm()).toBeUndefined();
      expect(w.road!.repulses).toBeUndefined();
      w.map[a].owner = defender;
      expect(storm()).toBeDefined();
    },
  );
  it(
    "tracks each failed expedition once and only supports sappers from a held camp against court " +
      defender,
    async () => {
      let w = road();
      const village = w.road!.supply[defender][0];
      w.map[village].owner = attacker;
      function resolve(q: Challenge, attackWon: boolean) {
        w.pending = q;
        const fight = play(w, q);
        while (fight.turn) fight.advance();
        const friendlyAttack =
          (q.type === "gate" && !w.sides[defender].garrison?.length) ||
          attacker === 0;
        settle(w, { ...fight, won: attackWon === friendlyAttack });
      }
      resolve(gate, true);
      expect(w.pending?.type).toBe("last");
      expect(siegeSignals(w, defender).repulses).toBe(0);
      resolve(w.pending!, false);
      expect(w.pending).toBeUndefined();
      w = await resume(w);
      expect(siegeSignals(w, defender)).toMatchObject({
        beacon: 0,
        repulses: 1,
        sappers: false,
      });
      expect(
        play(w, last).frames.some((f) => f.log.startsWith("Storm beacons")),
      ).toBe(false);
      resolve(gate, false);
      expect(siegeSignals(w, defender)).toMatchObject({
        repulses: 2,
        sappers: false,
      });
      expect(siegeSignals(w, attacker).repulses).toBe(0);
      w.map[village].fortified = true;
      w = await resume(w);
      const strike = (q: Challenge) =>
        play(w, q).frames.find((f) => f.log.startsWith("Sappers"));
      expect(strike(gate)?.affected).toEqual([4, 5, 6, 7]);
      const slots = [0, 1, 2, 3].map((i) => defender * 4 + i);
      expect(strike(last)?.affected).toEqual(slots);
      w.sides[defender].garrison = [5];
      const guard = strike(gate)!;
      expect(guard.affected).toEqual(slots);
      expect(guard.statuses[slots[0]]).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ kind: "shock", turns: 2 }),
          expect.objectContaining({ kind: "rend", turns: 2 }),
        ]),
      );
      resolve(gate, false);
      expect(w.road!.repulses![defender]).toBe(2);
      w.map[village].owner = defender;
      expect(strike(gate)).toBeUndefined();
      expect(strike(last)).toBeUndefined();
    },
  );
  it(
    "keeps the assault company's wounds when attacking court " +
      defender +
      " with either garrison type",
    () => {
      const w = road(),
        p = w.sides[attacker],
        d = w.sides[defender];
      p.fieldHealth = { [p.save.team[0]]: 0.4 };
      d.fieldHealth = { 5: 0.6 };
      const militia = play(w, gate);
      expect(militia.frames[0].hp[0]).toBe(
        Math.round(militia.units[0].hp * 0.4),
      );
      expect(militia.frames[0].hp[4]).toBe(militia.units[4].hp);
      d.garrison = [5];
      const guards = play(w, gate);
      for (const [side, h] of [
        [attacker, 0.4],
        [defender, 0.6],
      ])
        expect(guards.frames[0].hp[side * 4]).toBe(
          Math.round(guards.units[side * 4].hp * h),
        );
    },
  );
}
it("rejects malformed repulse records and leaves classic campaigns unchanged", async () => {
  const w = road();
  w.road!.repulses = [3, 0];
  await expect(resume(w)).rejects.toThrow("intact");
  const classic = startWorld(0);
  expect(siegeSignals(classic, 1)).toMatchObject({
    repulses: 0,
    beacon: 0,
    sappers: false,
  });
});
