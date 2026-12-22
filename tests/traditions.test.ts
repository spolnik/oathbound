import { test, expect } from "vitest";
import {
  banners,
  society,
  readSociety,
  census,
  civicDawn,
  schoolPlan,
  specialize,
  governEconomy,
  realmOrders,
  type House,
} from "../src/kingdom/economy";
import {
  startWorld,
  daily,
  usePower,
  makeBattle,
  finishBattle,
} from "../src/kingdom/world";
import { traditions } from "../src/kingdom/traditions";
import { styleOf, styles } from "../src/kingdom/wardStyle";
import {
  encodeBookmark,
  readBookmark,
  snapshot,
} from "../src/kingdom/archives";
const start = (h: House, foe: House = "human", chapter = 0) =>
  startWorld(
    chapter,
    false,
    false,
    h,
    "",
    2,
    false,
    undefined,
    false,
    undefined,
    foe,
  );
test("Each ruler keeps the local campaign geography and original starting teams in all 294 pairings", () => {
  expect(new Set(banners)).toEqual(
    new Set([
      "human",
      "elf",
      "dwarf",
      "goblin",
      "hobgoblin",
      "undead",
      "elemental",
    ]),
  );
  for (let chapter = 0; chapter < 6; chapter++) {
    const local = startWorld(chapter);
    for (const a of banners)
      for (const b of banners) {
        const w = start(a, b, chapter);
        expect(w.sides.map((l) => l.society!.house)).toEqual([a, b]);
        expect(w.sides.map((l) => l.save.team)).toEqual(
          local.sides.map((l) => l.save.team),
        );
        expect(w.map.map((s) => s.kind)).toEqual(local.map.map((s) => s.kind));
        expect(styles[styleOf(chapter, a)].house).toBe(a);
      }
  }
});
for (const h of banners)
  test(
    h +
      " keeps its three-tier economy and martial orders separate on both sides",
    () => {
      const spec = traditions[h];
      for (const path of ["civic", "martial"] as const)
        for (const s of [0, 1] as const) {
          const w = start(h, h),
            p = w.sides[s],
            e = society(w, s);
          const id = spec[path].plot;
          e.science = 31;
          e.charge = 36;
          expect(specialize(w, s, path)).toBe(false);
          p.built = [id];
          const before = census(w, s);
          for (let rank = 1; rank <= 3; rank++) {
            p.castleTier = rank;
            p.upgrades = { [id]: rank };
            const plan = schoolPlan(w, s, path);
            expect(plan.reason).toBeUndefined();
            expect(specialize(w, s, path)).toBe(true);
            expect(e.tradition).toEqual({ path, rank });
            expect(specialize(w, s, path)).toBe(false);
            expect(
              specialize(w, s, path === "civic" ? "martial" : "civic"),
            ).toBe(false);
            if (path === "civic") {
              const c = census(w, s);
              for (const [key, n] of Object.entries(spec.civic.yields)) {
                const k = key as keyof typeof spec.civic.yields;
                expect(c[k] - before[k]).toBe(
                  n * rank + (key === "science" && id === 4 ? rank - 1 : 0),
                );
              }
            } else {
              const order = realmOrders(w, s, 0, s === 0).find(
                (o) => o.label === spec.martial.name,
              );
              expect(order).toEqual({
                label: spec.martial.name,
                friendly: spec.martial.hostile ? s === 1 : s === 0,
                effects: [spec.martial.effect],
                turns: rank,
              });
            }
          }
          expect(e.science).toBe(0);
          expect(e.charge).toBe(0);
        }
    },
  );
test("A hobgoblin taking a mine earns glory once, raises tribute and beats the drums", () => {
  const w = start("hobgoblin"),
    p = w.sides[0],
    e = society(w, 0);
  const at = w.map.findIndex((v) => v.kind === "G" && v.owner === null);
  p.save.xp.fill(100000);
  w.pending = { attacker: 0, type: "neutral", at };
  const f = makeBattle(w, w.pending);
  while (f.turn) f.advance();
  expect(f.won).toBe(true);
  finishBattle(w, f);
  expect(e.charge).toBe(5);
  expect(usePower(w, 0)).toBe(false);
  const before = daily(w, 0);
  w.map[at].fortified = true;
  expect(daily(w, 0).gold).toBe(before.gold + 15);
  civicDawn(w, 0);
  expect(e.charge).toBe(6);
  expect(usePower(w, 0)).toBe(true);
  expect(e.charge).toBe(0);
  const q = { attacker: 0 as const, type: "neutral" as const, at: 0 };
  expect(
    makeBattle(w, q).frames.some(
      (x) =>
        x.log === "War drums" && x.statuses[4]?.some((s) => s.kind === "weak"),
    ),
  ).toBe(true);
  w.day += 3;
  expect(realmOrders(w, 0, 0, true)).toHaveLength(0);
});
test("Rival research obeys plot gates, available resources and pending battle locks", () => {
  for (const h of banners) {
    const w = start("human", h),
      p = w.sides[1],
      e = society(w, 1);
    p.built = [traditions[h].martial.plot];
    p.wins = 4;
    e.charge = 6;
    e.science = 5;
    w.pending = { attacker: 1, at: 2, type: "neutral" };
    governEconomy(w, 1);
    expect(e.tradition).toBeUndefined();
    delete w.pending;
    governEconomy(w, 1);
    expect(e.tradition).toEqual({ path: "martial", rank: 1 });
    expect(e.charge).toBe(0);
    expect(e.science).toBe(0);
  }
});
test("Rulers save for the next available rank before spending glory or mana on powers", () => {
  for (const h of ["hobgoblin", "elemental"] as const) {
    const w = start("human", h),
      p = w.sides[1],
      e = society(w, 1);
    const id = traditions[h].martial.plot;
    p.built = [id];
    p.castleTier = 2;
    p.upgrades = { [id]: 2 };
    e.tradition = { path: "martial", rank: 1 };
    e.charge = 10;
    e.science = 10;
    governEconomy(w, 1);
    expect(e.charge).toBe(10);
    expect(e.powerDay).toBeUndefined();
    e.charge += 2;
    governEconomy(w, 1);
    expect(e.tradition.rank).toBe(2);
    expect(e.charge).toBe(0);
    e.charge = 10;
    governEconomy(w, 1);
    expect(e.powerDay).toBe(w.day);
  }
});
test("Civilizations survive campaign archives, missing legacy government and malformed schools", async () => {
  const w = start("hobgoblin", "elemental"),
    p = w.sides[0],
    e = society(w, 0);
  p.built = [0];
  e.science = 6;
  e.charge = 6;
  expect(specialize(w, 0, "civic")).toBe(true);
  const round = async () =>
    readBookmark(await encodeBookmark(snapshot(w, "Crimson")));
  const restored = (await round()).world;
  expect(restored.sides[0].society).toEqual(e);
  expect(readSociety(restored, 1).house).toBe("elemental");
  e.tradition!.rank = 4;
  await expect(round()).rejects.toThrow();
  delete p.society;
  const old = (await round()).world;
  expect(readSociety(old, 0).house).toBe("human");
  expect(schoolPlan(old, 0, "martial").reason).toContain("Requires");
});
