import { it, expect, vi } from "vitest";
import * as antiquity from "../src/antiquity";
import * as game from "../src/game";
import {
  attackPoints,
  gearSites,
  startWorld,
  makeBattle,
  finishBattle,
  replaySite,
  siteAt,
  endDay,
  type World,
} from "../src/kingdom/world";
import { land, hallIndex } from "../src/kingdom/land";
import {
  makeGear,
  weaponFor,
  treasurePool,
  trackFor,
  nextTreasure,
} from "../src/game";
import { hallPattern } from "../src/runework";
import { spoils } from "../src/modes";
import { selectArmy } from "../src/kingdom/armies";
function fight(w: World) {
  const f = makeBattle(w, w.pending!, () => 0.4);
  while (f.turn) f.advance();
  return finishBattle(w, f);
}
for (const grand of [false, true])
  for (const kind of ["F", "D"]) {
    it(
      "unlocks " +
        kind +
        " by clearing it in person and replays after reload at zero movement, Grand " +
        grand,
      () => {
        const w = startWorld(0, false, false, undefined, "River", 2, grand);
        const b = land(0, w.seed, grand);
        const at =
          [...b.extras].find(([, v]) => v.kind === kind)?.[0] ??
          w.map.findIndex((v) => v.kind === kind);
        const p = w.sides[0],
          s = p.save;
        expect(attackPoints(w)).toBe(1);
        expect(replaySite(w, at)).toBe(false);
        s.xp.fill(2900);
        s.gear = s.team.flatMap((owner) =>
          [2, 2, 1, 1, 3, 3, 1].map((set, slot) => ({
            ...makeGear(slot, set, 6, 5, weaponFor(owner)),
            owner,
            plus: 16,
          })),
        );
        w.pending = { type: "neutral", attacker: 0, at };
        const clear = fight(w)!;
        expect(clear.item).toBeDefined();
        expect(s.goldsmith?.wins).toBe(1);
        s.goldsmith = { wins: 3, target: "vigil" };
        const hall =
          kind === "D" ? -1 : hallIndex(w.chapter, at, siteAt(w, at)!);
        expect(clear.hoard).toBeDefined();
        expect(clear.recipe).toBe(hall < 0 ? "ember" : hallPattern[hall]);
        expect(s.runeBook).toEqual([clear.recipe]);
        expect(s.gear.find((g) => g.id === clear.hoard)?.treasure).toBe(
          treasurePool(hall)[0],
        );
        if (kind === "D")
          expect(s.gear.find((g) => g.id === clear.hoard)?.treasure).toBe(
            "signet",
          );
        expect(gearSites(w)).toContain(at);
        expect(gearSites(w, 1)).not.toContain(at);
        p.position = 18;
        p.destination = 19;
        p.moves = 0;
        const site = siteAt(w, at)!,
          next = site.next;
        expect(next).toBeGreaterThan(w.day);
        expect(replaySite(w, at)).toBe(true);
        expect(replaySite(w, at)).toBe(false);
        expect(attackPoints(w)).toBe(0);
        endDay(w);
        expect(w.day).toBe(1);
        const restored: World = JSON.parse(JSON.stringify(w));
        expect(attackPoints(restored)).toBe(0);
        const nextBonus = nextTreasure(restored.sides[0].save, hall);
        const helm = game.rollEquipment(0, 0, 5, 4);
        const drop = vi.spyOn(game, "drop").mockReturnValueOnce(helm);
        const ancient = antiquity.rollAncient;
        const roll = vi
          .spyOn(antiquity, "rollAncient")
          .mockImplementationOnce((g, hard) => ancient(g, hard, () => 0.11));
        const loot = (() => {
          try {
            return fight(restored)!;
          } finally {
            drop.mockRestore();
            roll.mockRestore();
          }
        })();
        expect(loot.recipe).toBeUndefined();
        expect(loot.item).toBe(helm.id);
        expect(helm.ancient).toBe(true);
        const a = restored.sides[0];
        expect(loot.item).toBeDefined();
        expect(a.save.gear.find((g) => g.id === loot.jewel)).toMatchObject({
          jewel: "vigil",
          tier: 4,
        });
        expect(a.save.gear.length).toBe(
          s.gear.length + 1 + Number(!!loot.hoard) + Number(!!loot.jewel),
        );
        expect(a.save.hoard?.wins).toBe(kind === "D" ? 2 : undefined);
        expect(trackFor(a.save, hall)?.wins).toBe(2);
        if (loot.hoard)
          expect(a.save.gear.find((g) => g.id === loot.hoard)?.treasure).toBe(
            nextBonus,
          );
        if (kind === "F")
          expect(spoils[hallIndex(w.chapter, at, site)]).toContain(
            a.save.gear[0].set,
          );
        expect([a.position, a.moves, a.destination, a.wins]).toEqual([
          18,
          0,
          19,
          p.wins,
        ]);
        expect(siteAt(restored, at)!.next).toBe(next);
        expect(replaySite(restored, at)).toBe(false);
        a.castleTier = 2;
        expect(attackPoints(restored)).toBe(1);
        a.companies = [{ id: 1, team: [5], position: 18, moves: 2 }];
        expect(selectArmy(restored, 0, 1)).toBe(true);
        expect(attackPoints(restored)).toBe(1);
        expect(replaySite(restored, 18)).toBe(false);
        a.castleTier = 3;
        expect(attackPoints(restored)).toBe(2);
        endDay(restored);
        expect(attackPoints(restored)).toBe(3);
        expect(attackPoints(restored, 1)).toBe(1);
      },
    );
  }
it("spends AP on defeat and preserves position, MP, weekly claims and turn order", () => {
  const w = startWorld(5, true),
    p = w.sides[0];
  const at = w.map.findIndex((v) => v.kind === "D");
  p.firstClears = [at];
  p.save.gear = [];
  p.save.team = [1];
  w.day = 65;
  p.position = 20;
  p.moves = 0.5;
  expect(replaySite(w, at)).toBe(true);
  expect(fight(w)).toBeUndefined();
  expect(p.save.gear.length).toBe(0);
  expect([attackPoints(w), p.position, p.moves, w.day, w.pending]).toEqual([
    0,
    20,
    0.5,
    65,
    undefined,
  ]);
});
