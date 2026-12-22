// Compare identical field deployments, changing only the arrival-round
// decision. These positions force nearby reserves and do not estimate how
// often a player or the strategic rival will bring them in a campaign.
import { test, vi, expect } from "vitest";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { makeBattle } from "../src/kingdom/world";
import { randomFor } from "../src/kingdom/land";
import { layouts, deploy } from "../src/kingdom/tactics";
import { xpAtLevel } from "../src/game";
import type { LiveBattle } from "../src/combat";
import * as cavalry from "../src/cavalry";

function report() {
  const totals = {
    fights: 0,
    west: 0,
    arrivals: 0,
    changed: 0,
    charges: 0,
    damage: 0,
    relief: 0,
    healed: 0,
    helped: 0,
    stopped: 0,
    noHP: 0,
  };
  return {
    totals,
    add(f: LiveBattle) {
      totals.fights++;
      if (f.won) totals.west++;
      for (const { ride, change } of f.frames) {
        if (!ride) continue;
        totals.arrivals++;
        if (ride.redirected) totals.changed++;
        if (ride.stoppedAt !== undefined) totals.stopped++;
        const swing = change.reduce((n, x) => n + Math.abs(x), 0);
        if (!swing) totals.noHP++;
        if (ride.relief) {
          totals.relief++;
          totals.healed += swing;
          if (swing) totals.helped++;
        } else {
          totals.charges++;
          totals.damage += swing;
        }
      }
    },
  };
}

test("Cavalry orders in matched field battles", () => {
  const original = cavalry.reviewRide;
  const review = vi.spyOn(cavalry, "reviewRide");
  const rng = vi.spyOn(Math, "random");
  try {
    for (const [index, scale] of (["grand", "epic"] as const).entries()) {
      const fixed = report(),
        adaptive = report();
      const seed = index ? "Fairwater" : "Irongate";
      for (let chapter = 0; chapter < 6; chapter++) {
        rng.mockImplementation(randomFor(1320 + chapter));
        const w = newCampaign(chapter, scale, false, seed);
        const sites = w.map.flatMap((v, i) =>
          v.owner === null && ["G", "W", "V", "O", "T"].includes(v.kind)
            ? [i]
            : [],
        );
        expect(sites.length).toBeGreaterThan(0);
        const teams: number[][] = [];
        for (const side of [0, 1] as const) {
          const lord = w.sides[side];
          lord.castleTier = 2;
          for (const id of lord.save.team)
            lord.save.xp[id] = xpAtLevel(lord.save, 10);
          const team = Array.from({ length: 12 }, (_, i) => i)
            .filter((i) => !lord.save.team.includes(i))
            .slice(-4);
          lord.save.roster = [...new Set([...lord.save.roster, ...team])];
          teams.push(team);
          lord.companies = [{ id: 1, position: 0, moves: 2, team }];
        }
        for (const [layout, slots] of Object.values(layouts).entries()) {
          w.sides[0].formations = { 0: deploy(w.sides[0].save.team, slots) };
          for (let n = 0; n < 16; n++) {
            const key = 100000 * index + chapter * 1000 + layout * 100 + n;
            const at = sites[(key * 7 + n * 4) % sites.length];
            for (const [side, lord] of w.sides.slice(0, 2).entries()) {
              lord.position = at;
              const reserve = lord.companies![0];
              reserve.position = at;
              reserve.team = teams[side].slice(-(1 + ((n + layout) % 4)));
            }
            for (const policy of [fixed, adaptive]) {
              rng.mockImplementation(randomFor(key));
              review.mockImplementation(
                policy === fixed ? (_b, _hp, _max, _effects, r) => r : original,
              );
              const f = makeBattle(
                w,
                { type: "field", at, attacker: n % 2 ? 1 : 0 },
                randomFor(1987 + key * 193),
              );
              expect(f.frames[0].riders).toHaveLength(2);
              while (f.turn) f.advance();
              policy.add(f);
            }
          }
        }
      }
      console.log(
        seed,
        scale,
        JSON.stringify({ fixed: fixed.totals, adaptive: adaptive.totals }),
      );
      expect(adaptive.totals.fights).toBe(288);
      expect(adaptive.totals.noHP / adaptive.totals.arrivals).toBeLessThan(
        fixed.totals.noHP / fixed.totals.arrivals,
      );
      expect(adaptive.totals.helped).toBeGreaterThan(fixed.totals.helped);
    }
  } finally {
    vi.restoreAllMocks();
  }
}, 90000);
