import { it, expect } from "vitest";
import {
  startWorld,
  makeBattle,
  finishBattle,
  emerge,
  siteAt,
  threatened,
  march,
  endDay,
} from "../src/kingdom/world";
import { passages, descend, travelBelow } from "../src/kingdom/depths";
import { home } from "../src/kingdom/realms";
import { land, hallIndex } from "../src/kingdom/land";
import { left } from "../src/kingdom/armies";
it("preserves handcrafted worlds and reconstructs seeded maps across cache eviction", () => {
  const a = startWorld(0),
    b = startWorld(0, false, false, "human", "brass");
  expect(a.seed).toBeUndefined();
  expect(a.map.map((v) => v.kind)).not.toEqual(b.map.map((v) => v.kind));
  const old = land(0, b.seed);
  for (let i = 0; i < 14; i++) land(1, "n" + i);
  const copy = land(0, b.seed);
  expect(copy).not.toBe(old);
  expect(copy.surface).toEqual(old.surface);
  expect(copy.finds).toEqual(old.finds);
  expect(copy.surface).not.toEqual(land(0).surface);
  expect(b.map).toEqual(startWorld(0, false, false, "human", "brass").map);
});
it("connects every generated site, preserves guarded banks, objectives, loot and all dungeons", () => {
  for (let chapter = 0; chapter < 6; chapter++)
    for (const seed of ["brass", "7", "mist", "北"]) {
      const w = startWorld(chapter, false, false, "human", seed),
        b = land(chapter, seed);
      const original = startWorld(chapter);
      expect(w.map.map((v) => v.kind).sort()).toEqual(
        original.map.map((v) => v.kind).sort(),
      );
      const together = new Set<number>();
      for (const s of [0, 1] as const) {
        const reach = new Set([b.points[home[s]]]);
        for (const k of reach)
          for (const e of b.exits[k])
            if (b.surface[e.cell] !== "bridge") reach.add(e.cell);
        const modes = new Set<number>();
        for (const k of reach) {
          together.add(k);
          const id = b.ids[k],
            v = siteAt(w, id);
          if (v?.kind === "F") modes.add(hallIndex(chapter, id, v));
          if (v?.kind === "D") modes.add(-1);
        }
        expect(modes.size, chapter + " / " + seed + " / " + s).toBe(4);
        expect(reach.has(b.points[home[1 - s]])).toBe(false);
      }
      for (const id of [...w.map.keys(), ...b.extras.keys()])
        if (siteAt(w, id)?.kind !== "P")
          expect(together.has(b.at(id))).toBe(true);
      expect([...b.finds].some((id) => b.extras.has(id))).toBe(false);
      expect(passages(w).filter((x) => x.kind === "exit")).toHaveLength(3);
    }
}, 20000);
it("keeps a trip and guarded battle through reload without taking a surface site", () => {
  const w = startWorld(0);
  w.sides[0].save.xp.fill(2900);
  expect(descend(w)).toBe(true);
  expect(travelBelow(w, 8)).toBe(false);
  expect(march(w, 0, 19)).toBe(false);
  endDay(w);
  expect(w.day).toBe(1);
  travelBelow(w, 6);
  expect(left(w.sides[0])).toBe(215);
  travelBelow(w, 7);
  expect(w.pending?.underground).toBe(7);
  const next = structuredClone(w);
  const f = makeBattle(next, next.pending!, () => 0.5);
  expect(f.frames[0].siege).toBeUndefined();
  while (f.turn) f.advance();
  expect(f.won).toBe(true);
  finishBattle(next, f);
  expect(next.depths?.party?.node).toBe(7);
  expect(next.map).toEqual(w.map);
  expect(emerge(next)).toBe(false);
  travelBelow(next, 8);
  travelBelow(next, 9);
  const exit = passages(next)[9].surface!;
  const guard = threatened(next, exit);
  expect(emerge(next)).toBe(true);
  expect(next.depths?.party).toBeUndefined();
  if (guard) expect(next.pending?.at).toBe(exit);
  else expect(next.sides[0].position).toBe(exit);
});
it("does not refill underground treasures after retreat or overspend movement", () => {
  const w = startWorld(0);
  descend(w);
  travelBelow(w, 0);
  const p = w.sides[0],
    gold = p.save.gold;
  expect(emerge(w, true)).toBe(true);
  descend(w);
  travelBelow(w, 0);
  expect(p.save.gold).toBe(gold);
  p.moves = 0.1;
  expect(travelBelow(w, 1)).toBe(false);
});
