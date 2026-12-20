import { it, expect } from "vitest";
import { makeGear, weaponFor } from "../src/game";
import { startWorld, makeBattle, settle } from "../src/kingdom/world";
import { campHealing, siegeCamp } from "../src/kingdom/relief";
import { home } from "../src/kingdom/realms";
import { fortify } from "../src/kingdom/warfare";

const sample = () => startWorld(0, false, false, undefined, "River", 2, true);
for (const s of [0, 1] as const) {
  const d = s ? 0 : 1;
  for (const garrison of [false, true])
    for (const camp of [false, true]) {
      it(`keeps ruler ${s}'s assault losses across reload (garrison ${garrison}, surgeons ${camp})`, () => {
        const w = sample(),
          p = w.sides[s],
          a = p.save;
        a.xp.fill(2900);
        a.gear = a.team.flatMap((owner) =>
          [2, 2, 1, 1, 3, 3, 1].map((set, slot) => ({
            ...makeGear(slot, set, 6, 5, weaponFor(owner)),
            owner,
            plus: 16,
          })),
        );
        if (garrison) w.sides[d].garrison = [5];
        const site = w.road!.supply[d][0];
        if (camp) {
          w.map[site].owner = s;
          p.stone = p.wood = 30;
          a.gold = 2000;
          expect(fortify(w, s, site)).toBe(true);
          expect(siegeCamp(w, s)).toBe(site);
        }
        w.pending = { type: "gate", at: home[d], attacker: s };
        const gate = makeBattle(w, w.pending, () => 0.4);
        while (gate.turn) gate.advance();
        const offset = garrison ? s * 4 : 0;
        expect(
          gate.frames.find((f) => f.volley === "tower")!.affected,
        ).toHaveLength(camp ? 2 : 3);
        // Standardize gate casualties after playing the full encounter.
        const hp = gate.frames.at(-1)!.hp;
        hp[offset] = 0;
        hp[offset + 1] = Math.floor(gate.units[offset + 1].hp / 2);
        hp[offset + 2] = gate.units[offset + 2].hp;
        settle(w, gate);
        expect(w.pending?.type).toBe("last");
        const resume = JSON.parse(JSON.stringify(w));
        const last = makeBattle(resume, resume.pending, () => 0.4);
        const start = last.frames[0].hp;
        const bonus = camp ? campHealing / 100 : 0;
        for (let i = 0; i < 4; i++) {
          const expected = Math.min(
            1,
            hp[offset + i] / gate.units[offset + i].hp + bonus,
          );
          expect(start[s * 4 + i]).toBe(
            Math.round(last.units[s * 4 + i].hp * expected),
          );
          expect(start[d * 4 + i]).toBe(last.units[d * 4 + i].hp);
        }
        while (last.turn) last.advance();
        expect(last.frames.length).toBeGreaterThan(1);
      });
    }
}
it("loses the forward camp when a grain village changes sides", () => {
  const w = sample(),
    site = w.road!.supply[1][0];
  Object.assign(w.map[site], { owner: 0, fortified: true });
  expect(siegeCamp(w, 0)).toBe(site);
  w.map[site].owner = 1;
  expect(siegeCamp(w, 0)).toBeUndefined();
  expect(siegeCamp(w, 1)).toBeUndefined();
});

import { prepareCover, mantletCost, gateStats } from "../src/kingdom/citadels";
import { createBattle } from "../src/combat";
import { fresh } from "../src/game";

for (const side of [0, 1] as const) {
  it(
    "pays for a single capital assault, persists the cover through save and spends it after battle for side " +
      side,
    () => {
      const w = sample(),
        p = w.sides[side],
        at = home[1 - side];
      p.wood = mantletCost.wood;
      p.save.ore = mantletCost.ore - 1;
      expect(prepareCover(w, side)).toBe(false);
      p.save.ore++;
      expect(prepareCover(w, side)).toBe(true);
      expect(prepareCover(w, side)).toBe(false);
      expect([p.wood, p.save.ore]).toEqual([0, 0]);
      const covered = gateStats(w, side, side, at, true);
      expect(covered).toMatchObject({ tower: 10, covered: true, reserves: 2 });
      expect(gateStats(w, side, side, 15, false).covered).toBeUndefined();
      expect(gateStats(w, 1 - side, side, home[side], true).tower).toBe(18);
      w.pending = { type: "gate", at, attacker: side };
      const copy = structuredClone(w);
      const battle = makeBattle(copy, copy.pending!, () => 0.5);
      expect(battle.frames[0].siege).toEqual(covered);
      while (battle.turn) battle.advance();
      settle(copy, battle);
      expect(gateStats(copy, side, side, at, true).covered).toBeUndefined();
      expect(prepareCover(startWorld(0), side)).toBe(false);
    },
  );
}
function exposed(reserves: number, tower: number) {
  const p = fresh();
  p.xp.fill(2900);
  const f = createBattle(p, 0, () => 0.4, "Campaign", null, {
    foes: [12],
    lv: 1,
    boss: false,
    bonus: () => ({ health: 1, attack: 10 }),
    siege: {
      friendly: true,
      engine: "Ram",
      max: 650,
      gate: 650,
      force: 100,
      tower,
      archers: 3,
      reserves,
    },
  });
  while (f.turn) f.advance();
  return f;
}
it("keeps supplied village archers firing after a one-round rout without inventing living guards", () => {
  const f = exposed(2, 8);
  expect(f.won).toBe(true);
  const arrows = f.frames.filter((frame) => frame.volley === "tower");
  expect(arrows).toHaveLength(6);
  expect(arrows[1].hp[4]).toBe(0);
  expect(arrows[1].affected).toHaveLength(2);
  expect(arrows[1].log).toContain("Village archers");
  expect(arrows[2].affected).not.toEqual(arrows[1].affected);
  const end = f.frames.at(-1)!;
  expect(end.siege?.gate).toBe(0);
  expect(end.siege?.towerDamage).toBe(
    arrows.flatMap((frame) => frame.change).reduce((sum, d) => sum - d, 0),
  );
  expect(end.totals.reduce((sum, t) => sum + t.dealt - t.taken, 0)).toBe(0);
  expect(
    exposed(0, 8).frames.filter((frame) => frame.volley === "tower"),
  ).toHaveLength(1);
});
it("the gate holds if reserve archers kill the last attackers", () => {
  const f = exposed(2, 75);
  expect(f.won).toBe(false);
  expect(f.frames.at(-1)!.siege!.gate).toBeGreaterThan(0);
  expect(f.frames.at(-1)!.hp.every((x) => x === 0)).toBe(true);
});

for (const defender of [0, 1] as const) {
  it(
    "keeps defender " +
      defender +
      "'s wounds between same-day assaults without healing the attackers",
    () => {
      const w = sample(),
        p = w.sides[defender],
        attacker = defender ? 0 : 1;
      const [captain, second] = p.save.team;
      p.fieldHealth = { [captain]: 0.4, [second]: 0.75 };
      w.pending = {
        attacker,
        type: "last",
        at: home[defender],
        breach: { health: [0.5, 0.5, 0.5, 0.5] },
      };
      const first = makeBattle(w, w.pending, () => 0.4);
      const check = (slot: number, fraction: number) =>
        expect(first.frames[0].hp[slot]).toBe(
          Math.round(first.units[slot].hp * fraction),
        );
      check(defender * 4, 0.4);
      check(defender * 4 + 1, 0.75);
      check(defender * 4 + 2, 1);
      check(attacker * 4, 0.5);
      while (first.turn) first.advance();
      const end = first.frames.at(-1)!;
      end.hp[4 * defender] = 0;
      end.hp[4 * defender + 1] = Math.floor(
        first.units[4 * defender + 1].hp / 2,
      );
      settle(w, { ...first, won: defender === 0 });
      expect(p.fieldHealth?.[captain]).toBe(0.25);
      expect(p.fieldHealth?.[second]).toBeCloseTo(0.5, 2);
      const next = JSON.parse(JSON.stringify(w));
      const again = makeBattle(
        next,
        {
          attacker,
          type: "last",
          at: home[defender],
          breach: { health: [1, 1, 1, 1] },
        },
        () => 0.4,
      );
      const slot = defender * 4;
      expect(again.frames[0].hp[slot]).toBe(
        Math.round(again.units[slot].hp / 4),
      );
    },
  );
}
