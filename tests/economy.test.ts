import { describe, expect, it } from "vitest";
import {
  startWorld,
  endDay,
  daily,
  makeBattle,
  finishBattle,
  march,
  usePower,
  threatened,
} from "../src/kingdom/world";
import {
  banners,
  census,
  civicDawn,
  exchange,
  goods,
  prices,
  readSociety,
  society,
  study,
  taxPolicy,
} from "../src/kingdom/economy";
import { fortCost } from "../src/kingdom/warfare";
import { left } from "../src/kingdom/armies";
describe("Government", () => {
  it("restores old saves according to their existing realm and preserves starting teams", () => {
    for (let chapter = 0; chapter < 6; chapter++) {
      const w = startWorld(chapter),
        [p, r] = w.sides;
      delete p.society;
      delete r.society;
      expect(readSociety(w, 0).house).toBe(
        ["human", "human", "human", "elf", "dwarf", "goblin"][chapter],
      );
      endDay(w);
      expect(p.society?.science).toBe(1);
      for (const h of banners)
        expect(startWorld(chapter, false, false, h).sides[0].save.team).toEqual(
          p.save.team,
        );
    }
  });
  it("balances growth and policies, and lets loyalty recover after sustained tribute", () => {
    const w = startWorld(0);
    const e = society(w, 0);
    w.map.find((v) => v.kind === "V")!.owner = 0;
    expect(daily(w, 0).gold).toBe(120);
    expect(taxPolicy(w, 0, 2)).toBe(true);
    expect(daily(w, 0).gold).toBe(162);
    for (let i = 0; i < 10; i++) civicDawn(w, 0);
    expect(e.loyalty).toBe(20);
    expect(census(w, 0).growth).toBe(-5);
    const before = e.residents;
    civicDawn(w, 0);
    expect(e.residents).toBe(before - 5);
    taxPolicy(w, 0, 0);
    for (let i = 0; i < 4; i++) civicDawn(w, 0);
    expect(e.loyalty).toBe(35);
    expect(census(w, 0).growth).toBeGreaterThan(0);
    expect(usePower(w, 0)).toBe(true);
    expect(e.loyalty).toBe(53);
    expect(usePower(w, 0)).toBe(false);
  });
  it("never profits on a round trip, including with all guild discounts", () => {
    for (const h of banners)
      for (const good of goods) {
        const w = startWorld(0, false, false, h),
          p = w.sides[0],
          e = society(w, 0);
        e.studies = [0, 1];
        e.prosperity = 100;
        const rates = prices(w, 0, good);
        expect(rates.buy).toBeGreaterThan(rates.sell);
        expect(exchange(w, 0, good, true)).toBe(true);
        expect(exchange(w, 0, good, false)).toBe(true);
        expect(p.save.gold).toBe(500 - rates.buy + rates.sell);
        expect([p.wood, p.stone, p.save.ore]).toEqual([6, 6, 12]);
        p.save.gold = 0;
        expect(exchange(w, 0, good, true)).toBe(false);
      }
  });
  it("enforces research prerequisites and shares studies across armies", () => {
    const w = startWorld(0),
      p = w.sides[0],
      e = society(w, 0);
    expect(study(w, 0, 0)).toBe(false);
    p.built = [4];
    e.prosperity = 80;
    expect(census(w, 0).science).toBe(3);
    e.science = 62;
    expect(study(w, 0, 1)).toBe(false);
    for (const id of [0, 1, 2, 3, 4, 5]) {
      expect(study(w, 0, id)).toBe(true);
      expect(study(w, 0, id)).toBe(false);
    }
    expect(e.science).toBe(0);
    expect(daily(w, 0).xp).toBe(20);
    expect(census(w, 0).capacity).toBe(200);
  });
  for (const h of ["elf", "dwarf"] as const)
    it("connects owned outposts for the " + h + " ruler", () => {
      const w = startWorld(0, false, false, h),
        p = w.sides[0];
      const id = w.map.findIndex((v) => v.kind === (h === "elf" ? "W" : "O"));
      expect(usePower(w, 0, id)).toBe(false);
      w.map[id].owner = 0;
      expect(h === "elf" ? daily(w, 0).wood : daily(w, 0).ore).toBe(
        h === "elf" ? 6 : 5,
      );
      expect(usePower(w, 0, id)).toBe(true);
      expect(p.position).toBe(id);
      expect(left(p)).toBe(190);
      expect(p.seen).toContain(id);
      expect(usePower(w, 0, 18)).toBe(false);
    });
  it("raids the rival treasury and triggers spike traps only once", () => {
    const w = startWorld(0, false, false, "goblin"),
      [p, r] = w.sides;
    w.map[19].owner = 1;
    expect(march(w, 0, 19)).toBe(true);
    expect(p.save.gold).toBe(640);
    expect(r.save.gold).toBe(360);
    expect(fortCost(w, 0)).toBe(90);
    expect(usePower(w, 0, 19)).toBe(true);
    expect(threatened(w, 19, 1)).toBe(true);
    w.pending = { type: "field", at: 19, attacker: 1 };
    const f = makeBattle(w, w.pending);
    expect(
      f.frames.some(
        (x) =>
          x.log === "Spike traps" &&
          x.statuses[4].some((y) => y.kind === "poison"),
      ),
    ).toBe(true);
    while (f.turn) f.advance();
    finishBattle(w, f);
    expect(w.map[19].trap).toBeUndefined();
  });
  for (const h of ["undead", "elemental"] as const)
    it("uses and expires the " + h + " combat power", () => {
      const w = startWorld(0, false, false, h),
        p = w.sides[0],
        e = society(w, 0);
      p.hurt[0] = 4;
      expect(usePower(w, 0)).toBe(true);
      expect(e.charge).toBe(0);
      if (h === "undead") expect(p.hurt).toEqual({});
      const q = { type: "neutral" as const, attacker: 0 as const, at: 0 };
      const label = h === "undead" ? "Raise the fallen" : "Storm winds";
      expect(makeBattle(w, q).frames.some((x) => x.log === label)).toBe(true);
      w.day = 4;
      expect(makeBattle(w, q).frames.some((x) => x.log === label)).toBe(false);
      p.save.xp.fill(2900);
      w.pending = q;
      const f = makeBattle(w, q);
      while (f.turn) f.advance();
      finishBattle(w, f);
      civicDawn(w, 0);
      expect(e.charge).toBeGreaterThan(0);
    });
});
