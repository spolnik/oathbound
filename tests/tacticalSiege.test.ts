import { expect, test } from "vitest";
import { fieldTrial, siegeTrial } from "../src/trialParty";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { makeBattle } from "../src/kingdom/world";
import { home } from "../src/kingdom/realms";
import { castleTown } from "../src/kingdom/citadels";
import { randomFor } from "../src/kingdom/land";
import { edgeOpen, paths, gateHex } from "../src/vault";
import { sight } from "../src/skirmish";

test("the gate blocks both movement and sight, while ladder landings end a move", () => {
  const f = siegeTrial(true, "Ram", randomFor(1));
  const b = f.frames[0].vault!;
  expect(edgeOpen(b, 12, 13)).toBe(false);
  expect(edgeOpen(b, 14, 13)).toBe(true);
  expect(sight(b, 20, 24, "Archer")).toBe(false);
  expect(sight(b, 4, 6, "Archer")).toBe(true);
  expect(edgeOpen(b, 21, gateHex)).toBe(false);
  const routes = paths({ ...b, positions: [2] }, 0, [10]);
  expect(routes.has(4)).toBe(true);
  expect(routes.has(5)).toBe(false);
  f.advance({ walk: 4 });
  expect(f.turn?.moves).toEqual([]);
  expect(f.turn?.crew).toBe("Ram");
  f.advance({ crew: true });
  expect(f.frames.at(-1)?.siege?.gate).toBe(175);
  expect(f.turn?.crew).toBeUndefined();
  expect(() => f.advance({ crew: true })).toThrow("No crew available");
  while (f.turn) f.advance();
  const breach = f.frames.find((x) => x.siege?.gate === 0)!.vault!;
  expect(sight(breach, 20, 24, "Archer")).toBe(true);
  expect(edgeOpen(breach, 21, gateHex)).toBe(true);
  expect(b.wall?.closed).toBe(true);
  expect(() => fieldTrial().advance({ crew: true })).toThrow(
    "No crew available",
  );
});

test("defenders can spend a turn to fire the towers without damaging their own gate", () => {
  const f = siegeTrial(false, "Catapult", randomFor(2));
  expect(f.turn?.crew).toBe("Volley");
  expect(edgeOpen(f.frames[0].vault!, 12, 13)).toBe(true);
  expect(edgeOpen(f.frames[0].vault!, 14, 13)).toBe(false);
  f.advance({ crew: true });
  const shot = f.frames.find((x) => x.volley === "tower")!;
  expect(shot.siege?.gate).toBe(275);
  expect(shot.affected).toEqual([4, 5]);
  expect(f.turn?.crew).toBeUndefined();
});

for (const size of ["classic", "renown", "grand", "epic"] as const)
  for (let chapter = 0; chapter < 6; chapter++) {
    test(
      size +
        " " +
        chapter +
        " loads assaults at both capitals and fortified towns",
      () => {
        const w = newCampaign(chapter, size, false, "Ember");
        for (const attacker of [0, 1] as const) {
          const d = 1 - attacker;
          w.sides[d].garrison = [5];
          const f = makeBattle(
            w,
            { type: "gate", at: home[d], attacker },
            randomFor(47),
          );
          expect(f.frames[0].vault?.wall).toEqual({
            closed: true,
            attackFromLeft: attacker === 0,
          });
          while (f.turn) f.advance();
          expect(f.frames.at(-1)!.round).toBeLessThan(40);
        }
        const at = w.map.findIndex((_, i) => castleTown(chapter, i));
        if (at >= 0) {
          w.map[at].owner = null;
          const town = makeBattle(
            w,
            { type: "neutral", at, attacker: 0 },
            randomFor(3),
          );
          expect(town.frames[0].vault?.wall?.closed).toBe(true);
        }
      },
    );
  }
