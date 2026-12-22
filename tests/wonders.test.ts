import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { banners } from "../src/kingdom/economy";
import { randomFor } from "../src/kingdom/land";
import { campaign, production, type Side } from "../src/kingdom/realms";
import {
  emptyBook,
  endDay,
  finishBattle,
  makeBattle,
  march,
  navigation,
  other,
  recordWin,
  siegeWins,
  startWorld,
  turnSteps,
} from "../src/kingdom/world";
import { wonderArt } from "../src/kingdom/wonderArt";
import {
  frontierEstate,
  raiseWonder,
  tribute,
  wonderDawn,
  wonderOf,
  wonderWar,
} from "../src/kingdom/wonders";
import {
  encodeBookmark,
  readBookmark,
  snapshot,
} from "../src/kingdom/archives";
beforeEach(() => {
  vi.spyOn(Math, "random").mockImplementation(randomFor(18382));
});
afterEach(() => vi.restoreAllMocks());

function setup(side: Side = 0, chapter = 0) {
  const w = startWorld(chapter),
    p = w.sides[side];
  p.castleTier = 3;
  p.built = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  p.society!.charge = tribute.charge;
  p.society!.tradition = { path: "civic", rank: 2 };
  p.save.gold = tribute.gold;
  p.wins = siegeWins(w, side);
  w.map.forEach((v, i) => {
    if (production[v.kind]) {
      v.owner = side;
      p.seen.push(i);
    }
    if (v.kind === campaign[chapter].aim) p.seals.push(i);
  });
  const at = w.map.findIndex((_, i) => frontierEstate(w, i));
  return { w, p, at };
}

test("Classic keeps the second day muster, then marches every day", () => {
  for (const day of [2, 4, 6, 8, 12]) {
    const w = startWorld(0);
    w.day = day;
    expect([...turnSteps(w)].some((s) => s.action.includes("Marching"))).toBe(
      day !== 2,
    );
  }
});
test("A Classic wonder cannot replace a regional campaign or an independent court victory", () => {
  expect(wonderWar(startWorld(2, false, false, undefined, "", 2, true))).toBe(
    false,
  );
  expect(wonderWar(startWorld(1, false, false, undefined, "", 4))).toBe(false);
  const { w, p, at } = setup();
  const inland = w.map.findIndex(
    (v, i) => v.owner === 0 && v.kind !== "C" && !frontierEstate(w, i),
  );
  expect(inland).toBeGreaterThanOrEqual(0);
  expect(raiseWonder(w, 0, inland)).toBe(false);
  p.castleTier = 2;
  expect(raiseWonder(w, 0, at)).toBe(false);
  p.castleTier = 3;
  p.society!.charge--;
  expect(raiseWonder(w, 0, at)).toBe(false);
  p.society!.charge++;
  p.save.gold--;
  expect(raiseWonder(w, 0, at)).toBe(false);
  p.save.gold++;
  p.wins--;
  expect(raiseWonder(w, 0, at)).toBe(false);
  p.wins++;
  w.pending = { at, type: "neutral", attacker: 0 };
  expect(raiseWonder(w, 0, at)).toBe(false);
  delete w.pending;
  expect(p.save.gold).toBe(tribute.gold);
  expect(p.society!.charge).toBe(tribute.charge);
  expect(raiseWonder(w, 0, at)).toBe(true);
  expect(p.save.gold).toBe(0);
  expect(p.society!.charge).toBe(0);
  expect(raiseWonder(w, 0, at)).toBe(false);
});
test("Both builders allow seven replies across all chapters and the winning house earns its own honour", () => {
  for (const h of banners)
    for (const side of [0, 1] as const)
      for (let chapter = 0; chapter < 6; chapter++) {
        const { w, p, at } = setup(side, chapter);
        p.society!.house = h;
        expect(at).toBeGreaterThanOrEqual(0);
        expect(raiseWonder(w, side, at)).toBe(true);
        expect(w.sides[other(side)].seen).toContain(at);
        w.day += side;
        for (let d = 0; d < 7; d++) {
          wonderDawn(w);
          expect(w.winner).toBeUndefined();
          w.day++;
        }
        wonderDawn(w);
        expect(w.winner).toBe(side);
        expect(w.wonder?.complete).toBe(true);
        const b = emptyBook();
        recordWin(b, w);
        if (!side)
          expect(b.records[chapter]?.honours).toContain(wonderOf(w, side)[0]);
        else expect(b.records[chapter]).toBeFalsy();
      }
});
test("Archives remember the deadline and reject a moved, overdue or falsely completed wonder", async () => {
  const { w, at } = setup(1);
  const arch = () => encodeBookmark(snapshot(w, "Wonder")).then(readBookmark);
  expect((await arch()).world.wonder).toBeUndefined();
  expect(raiseWonder(w, 1, at)).toBe(true);
  w.day = 5;
  expect((await arch()).world.wonder).toEqual({ side: 1, at, dawn: 9 });
  w.wonder!.at = 26;
  await expect(arch()).rejects.toThrow();
  w.wonder!.at = at;
  w.wonder!.complete = true;
  await expect(arch()).rejects.toThrow();
  delete w.wonder!.complete;
  w.day = 9;
  await expect(arch()).rejects.toThrow();
  wonderDawn(w);
  expect((await arch()).world.wonder?.complete).toBe(true);
});
test("A last-day occupation cancels the rival's construction immediately, including after a siege of its guards", () => {
  for (const fort of [false, true]) {
    const { w, at } = setup(1);
    expect(raiseWonder(w, 1, at)).toBe(true);
    const [p, r] = w.sides;
    w.day = w.wonder!.dawn - 1;
    w.map[at].fortified = fort;
    p.save.xp.fill(100000);
    p.seen = w.map.map((_, i) => i);
    p.moves = 3;
    const b = navigation(w, 0).board;
    p.position = b.ids[b.at(at) + 1];
    expect(march(w, 0, at)).toBe(true);
    if (fort) {
      expect(w.wonder).toBeDefined();
      const f = makeBattle(w, w.pending!);
      while (f.turn) f.advance();
      finishBattle(w, f);
    }
    expect(w.map[at].owner).toBe(0);
    expect(w.wonder).toBeUndefined();
    expect(r.save.gold).toBe(0);
    w.day++;
    wonderDawn(w);
    expect(w.winner).toBeUndefined();
  }
});
test("Rival captures an exposed wonder using the real movement budget", () => {
  const { w, at } = setup();
  const r = w.sides[1];
  expect(raiseWonder(w, 0, at)).toBe(true);
  const b = navigation(w, 1).board;
  r.position = b.ids[b.at(at) + 1];
  r.moves = 2;
  endDay(w);
  expect(w.map[at].owner).toBe(1);
  expect(w.wonder).toBeUndefined();
});
test("The computer can fund and defend its own project", () => {
  const { w, p, at } = setup(1);
  w.day = 33;
  p.position = at;
  w.map[at].fortified = true;
  endDay(w);
  expect(w.wonder).toEqual({ side: 1, at, dawn: 41 });
  expect(p.position).toBe(at);
  for (let d = 0; d < 7; d++) endDay(w);
  expect(w.winner).toBe(1);
  expect(w.wonder?.complete).toBe(true);
});
test("Each house has distinct geometry and its parts fit inside the site at every build stage", () => {
  const forms = new Set<string>();
  for (const h of banners)
    for (let stage = 0; stage < 7; stage++) {
      const parts: unknown[] = [];
      wonderArt(
        (shape, x, y, z, width, height, depth, color, ...angles) => {
          parts.push([shape, x, y, z, width, height, depth]);
          if (
            ![x, y, z, width, height, depth, color, ...angles].every(
              Number.isFinite,
            ) ||
            Math.abs(x) > 1.1 ||
            Math.abs(z) > 1.1 ||
            y > 3.1 ||
            Math.min(width, height, depth) <= 0 ||
            Math.max(width, height, depth) > 3
          )
            throw Error(
              h + " has an invalid part " + JSON.stringify(parts.at(-1)),
            );
        },
        h,
        stage,
        true,
      );
      if (stage === 6) forms.add(JSON.stringify(parts));
    }
  expect(forms.size).toBe(banners.length);
});
