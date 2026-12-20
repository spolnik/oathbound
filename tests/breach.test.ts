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
