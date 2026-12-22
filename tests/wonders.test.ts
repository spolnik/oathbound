import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { muster } from "../src/kingdom/armies";
import { banners } from "../src/kingdom/economy";
import { supplyRoute } from "../src/kingdom/supply";
import { riverTrial } from "../src/kingdom/riverTrial";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { courtObjective, courtSteps } from "../src/kingdom/frontier";
import { key } from "../src/kingdom/pacts";
import { charterWar } from "../src/kingdom/renown";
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
  wonderPlan,
  wonderCut,
  wonderIntercepts,
  worksRoad,
  commissionWonder,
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
test("Duel and expanded maps offer wonders outside the frontier contest and reversed campaign", () => {
  expect(wonderWar(startWorld(2, false, false, undefined, "", 2, true))).toBe(
    true,
  );
  expect(
    wonderWar(
      startWorld(2, false, false, undefined, "", 2, true, "downs", true),
    ),
  ).toBe(false);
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

function expanded(
  side: Side = 0,
  chapter = 0,
  epic?: "downs" | "crags" | "wilds",
  renown = false,
) {
  const w = startWorld(
    chapter,
    false,
    false,
    "elf",
    "Fairwater",
    2,
    true,
    epic,
  );
  if (renown) charterWar(w);
  const p = w.sides[side];
  w.day = 97;
  p.castleTier = 3;
  p.built = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  p.society!.charge = 16;
  p.society!.tradition = { path: "civic", rank: 2 };
  p.save.gold = 1600;
  p.wins = siegeWins(w, side);
  p.seen = w.map.map((_, i) => i);
  w.map.forEach((v, i) => {
    if (production[v.kind]) v.owner = side;
    if (v.kind !== "C") v.next = 150;
    if (v.kind === campaign[chapter].aim) p.seals.push(i);
  });
  if (w.bells) w.bells.rescued = w.bells.shrines.slice(0, 2);
  if (w.winter) {
    w.winter.cracks = [1, 1];
    if (side) {
      w.map[19].owner = 1;
      w.winter.camps = { 19: 80 };
    }
  }
  if (w.emerald) {
    if (side) w.map[9].owner = 1;
    else for (const road of w.emerald.roads) road.oath = "Cut";
  }
  if (w.karth) w.karth.cannon = true;
  if (w.cinder) {
    w.cinder.crown = 200;
    w.cinder.voices = 200;
    w.cinder.bonds = [{ fate: "Freed" }, { fate: "Slain" }];
  }
  return w;
}

for (const chapter of [0, 1, 2, 3, 4, 5])
  test(
    "Both crowns can defend a river wonder in expanded chapter " +
      (chapter + 1),
    () => {
      for (const epic of [undefined, "downs", "crags", "wilds"] as const)
        for (const side of [0, 1] as const) {
          const w = expanded(side, chapter, epic);
          const plan = wonderPlan(w, side);
          expect(plan.siege, chapter + " " + epic + " " + side).toBe(true);
          expect(
            plan.plots.length,
            chapter + " " + epic + " " + side,
          ).toBeGreaterThan(0);
          for (const i of plan.plots) {
            expect(w.map[i].x).toBeGreaterThanOrEqual(6);
            expect(w.map[i].x).toBeLessThanOrEqual(9);
            expect(w.road?.seats ?? []).not.toContain(i);
          }
          if (side) commissionWonder(w, side);
          else expect(raiseWonder(w, side, plan.plots[0])).toBe(true);
          expect(w.wonder?.side).toBe(side);
          w.day += side;
          for (let d = 0; d < 7; d++) {
            expect(w.winner).toBeUndefined();
            w.day++;
            wonderDawn(w);
          }
          expect(w.winner).toBe(side);
        }
    },
    20000,
  );

test("Renown keeps an unreachable wonder off the board for either builder", () => {
  for (const side of [0, 1] as const) {
    const w = expanded(side, 0, undefined, true);
    const p = w.sides[side];
    w.renown![side].opened = [1, 8, 17, 28, 40];
    const site = wonderPlan(w, side).estates[0];
    expect(raiseWonder(w, side, site)).toBe(false);
    expect(p.save.gold).toBe(1600);
    w.renown![other(side)].opened = [1, 8, 17];
    const [at] = wonderPlan(w, side).plots;
    expect(raiseWonder(w, side, at)).toBe(true);
  }
});
test("A cut road pauses the final dawn, survives archiving and resumes when the road reopens", async () => {
  const w = expanded();
  const at = wonderPlan(w, 0).plots[0];
  const roads = w.map[at].links;
  const previous = roads.map((id) => w.map[id].owner);
  const block = () => roads.forEach((id) => (w.map[id].owner = 1));
  const free = () => roads.forEach((id, i) => (w.map[id].owner = previous[i]));
  block();
  expect(raiseWonder(w, 0, at)).toBe(false);
  free();
  expect(worksRoad(w, at)?.path.length).toBeGreaterThan(0);
  expect(raiseWonder(w, 0, at)).toBe(true);
  block();
  expect(wonderCut(w)).toBe(true);
  expect(worksRoad(w, at)?.cut).toBe(true);
  w.day += 7;
  wonderDawn(w);
  expect(w.winner).toBeUndefined();
  expect(w.wonder?.dawn).toBe(w.day + 1);
  const restored = (
    await readBookmark(await encodeBookmark(snapshot(w, "Cut road")))
  ).world;
  expect(wonderCut(restored)).toBe(true);
  for (const [i, id] of roads.entries()) restored.map[id].owner = previous[i];
  restored.day++;
  wonderDawn(restored);
  expect(restored.winner).toBe(0);
  expect(restored.wonder?.complete).toBe(true);
});

test("Only a visible chokepoint can be offered as a cut, and a detour removes it", () => {
  for (const s of [0, 1] as const) {
    const w = expanded(s);
    const enemy = other(s),
      scout = w.sides[enemy];
    const lines = navigation(w, s).supply;
    const at = wonderPlan(w, s).plots.find((id) => {
      const road = supplyRoute(lines, id);
      const prev = road.at(-2)!;
      return production[w.map[prev].kind] && w.map[id].links.length > 1;
    })!;
    const stop = supplyRoute(lines, at).at(-2)!;
    expect(raiseWonder(w, s, at)).toBe(true);
    const links = w.map[at].links.filter((i) => i !== stop);
    const owners = links.map((i) => w.map[i].owner);
    links.forEach((id) => (w.map[id].owner = enemy));
    expect(wonderIntercepts(w, enemy)).toEqual([]);
    scout.seen.push(stop);
    const b = navigation(w, s).board;
    scout.position = b.ids[b.at(stop) + 1];
    expect(wonderIntercepts(w, enemy)).toContain(stop);
    expect(wonderIntercepts(w, s)).toEqual([]);
    const previous = w.map[stop].owner;
    w.map[stop].owner = enemy;
    expect(wonderCut(w)).toBe(true);
    links.forEach((id, i) => (w.map[id].owner = owners[i]));
    expect(wonderCut(w)).toBe(false);
    w.map[stop].owner = previous;
    expect(wonderIntercepts(w, enemy)).not.toContain(stop);
  }
});

test("Rival morning after the order never consumes a defender reply, even during a blockade", () => {
  const w = expanded(1);
  const at = wonderPlan(w, 1).plots[0];
  expect(raiseWonder(w, 1, at)).toBe(true);
  for (const id of w.map[at].links) w.map[id].owner = 0;
  for (let d = 0; d < 3; d++) {
    w.day++;
    wonderDawn(w);
    expect(w.wonder!.dawn - w.day).toBe(7);
  }
});
test("A Grand assault on the final day cancels a player wonder at the site", () => {
  const w = expanded();
  const at = wonderPlan(w, 0).plots.find((i) => w.map[i].kind !== "T")!;
  expect(raiseWonder(w, 0, at)).toBe(true);
  const r = w.sides[1];
  w.day = w.wonder!.dawn - 1;
  const b = navigation(w, 1).board;
  r.position = b.ids[b.at(at) + 1];
  r.moves = 3;
  r.seen = w.map.map((_, i) => i);
  endDay(w);
  expect(w.map[at].owner).toBe(1);
  expect(w.wonder).toBeUndefined();
  expect(w.winner).toBeUndefined();
});

test("Quick Start courts respect treaties, then destroy rival works by taking the estate", () => {
  const w = newCampaign(0, "grand", false, "Fairwater");
  expect(w.sides).toHaveLength(4);
  expect(wonderWar(w)).toBe(true);
  w.day = 36;
  const p = w.sides[0];
  p.castleTier = 3;
  p.built = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  p.society!.charge = 16;
  p.society!.tradition = { path: "civic", rank: 2 };
  p.save.gold = 1600;
  p.seen = w.map.map((_, i) => i);
  for (const r of w.renown!) r.opened = [1, 6, 15, 23, 32];
  w.map.forEach((v) => {
    if (production[v.kind] && v.owner === null) v.owner = 0;
    if (v.kind !== "C") v.next = 80;
  });
  const at = wonderPlan(w, 0).plots.find(
    (id) => w.map[id].x < 8 && w.map[id].links.some((j) => w.map[j].x < 8),
  )!;
  expect(raiseWonder(w, 0, at)).toBe(true);
  const court = w.sides[2];
  court.position = w.map[at].links.find((id) => w.map[id].x < 8)!;
  for (const status of ["Truce", "Alliance", "Neutral", "War"] as const) {
    w.council!.pacts[key(0, 2)] = { status, since: 35 };
    expect(courtObjective(w, 2)).toBe(status === "War" ? at : undefined);
  }
  w.council!.queue = [2];
  const turns = [...courtSteps(w, () => {})];
  expect(turns[0].action).toContain("Grand Cathedral");
  expect(w.map[at].owner).toBe(2);
  expect(w.wonder).toBeUndefined();
  expect(w.log[0]).toContain("is lost");
});

test("River trial · both sides have seven turns, a supplied estate and a crossable route", () => {
  for (const house of banners)
    for (const side of [0, 1] as const) {
      const w = riverTrial(house, side);
      expect(w.wonder!.dawn).toBe(43);
      expect(wonderCut(w)).toBe(false);
      expect(w.sides[side].society!.house).toBe(house);
      const nav = navigation(w, other(side));
      const trip = nav.plan(w.wonder!.at);
      expect(w.sides[0].save.gear.every((g) => g.owner !== null)).toBe(true);
      expect(trip?.days).toBeLessThan(7);
    }
}, 15000);

test("The main company can leave a stalled wonder to reopen a visible supply road even with a reserve", () => {
  const w = expanded(1),
    p = w.sides[1];
  const at =
    wonderPlan(w, 1).plots.find((id) =>
      w.map[id].links.every((j) => production[w.map[j].kind]),
    ) ?? wonderPlan(w, 1).plots[0];
  expect(raiseWonder(w, 1, at)).toBe(true);
  p.position = at;
  p.moves = 3;
  const recruit = Array.from({ length: 12 }, (_, i) => i).find(
    (i) => !p.save.roster.includes(i),
  )!;
  p.save.roster.push(recruit);
  expect(muster(w, 1, [recruit])).toBe(true);
  p.companies![0].moves = 0;
  for (const link of w.map[at].links) w.map[link].owner = 0;
  expect(wonderCut(w)).toBe(true);
  const trace: number[] = [];
  endDay(w, trace);
  expect(trace.length).toBeGreaterThan(0);
});
