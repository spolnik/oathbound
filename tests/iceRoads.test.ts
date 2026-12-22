import { valleyGround } from "../src/kingdom/valleyGround";
import { convoyArrival } from "../src/kingdom/valleyTraffic";
import { trade } from "../src/kingdom/warfare";
import { test, expect } from "vitest";
import { navigation, startWorld, march } from "../src/kingdom/world";
import { boardFor } from "../src/kingdom/land";
import { iceRoads, iceFare, thawDay } from "../src/kingdom/iceRoads";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { left, stride } from "../src/kingdom/armies";
function surveyed(chapter = 0) {
  const w = startWorld(chapter),
    b = boardFor(w);
  w.day = 22;
  w.patrols = [];
  w.map.forEach((v) => {
    if (v.kind !== "C") v.next = 30;
  });
  w.clearedSites = Object.fromEntries(
    [...b.extras].map(([id, v]) => [id, v.kind === "P" ? 1 : 29]),
  );
  const mask = new Uint8Array(b.ids.length).fill(1);
  return { w, b, mask };
}
test("winter exposes stable crossings between land cells on every surveyed realm", () => {
  for (let chapter = 0; chapter < 6; chapter++) {
    const { w, b, mask } = surveyed(chapter);
    const links = iceRoads(w, b, mask);
    expect(links.length).toBeGreaterThan(0);
    for (const { west, east } of links) {
      expect(b.exits[b.at(west)].length).toBeGreaterThan(0);
      expect(b.exits[b.at(east)].length).toBeGreaterThan(0);
      expect(
        b.surface.slice(b.at(west) + 1, b.at(east)).every((v) => v === "water"),
      ).toBe(true);
    }
    w.day = 28;
    expect(iceRoads(w, b, mask)).toEqual(links);
    expect(thawDay(w.day)).toBe(29);
    w.day = 29;
    expect(iceRoads(w, b, mask)).toEqual([]);
    w.day = 50;
    expect(iceRoads(w, b, mask)).toEqual(links);
    w.clearedSites = {};
    expect(iceRoads(w, b, mask)).toEqual([]);
  }
});
test("both armies pay for the whole crossing at once, with no overnight stop on the river", () => {
  for (const side of [0, 1] as const) {
    const { w, b, mask } = surveyed();
    const { west, east } = iceRoads(w, b, mask)[0],
      p = w.sides[side];
    const start = side ? east : west,
      end = side ? west : east;
    p.position = start;
    p.moves = iceFare / stride;
    p.seen = w.map.map((_, i) => i);
    const plan = navigation(w, side).plan(end);
    expect(plan?.today).toEqual([end]);
    expect(plan?.spent).toBe(iceFare);
    p.moves = (iceFare - 1) / stride;
    expect(navigation(w, side).plan(end)?.today).not.toContain(end);
    expect(march(w, side, end)).toBe(false);
    p.moves = iceFare / stride;
    expect(march(w, side, end)).toBe(true);
    expect(p.position).toBe(end);
    expect(left(p)).toBe(0);
  }
});
test("a missing bank, closed pass or reputation border prevents discovery", () => {
  const { w, b, mask } = surveyed();
  const { east, bridge } = iceRoads(w, b, mask)[0];
  mask[b.at(east)] = 0;
  expect(iceRoads(w, b, mask).some((r) => r.bridge === bridge)).toBe(false);
  const pass = newCampaign(2, "grand", false, "Winter");
  const board = boardFor(pass);
  pass.day = 22;
  pass.clearedSites = Object.fromEntries(
    [...board.extras].map(([id]) => [id, 1]),
  );
  pass.sides[0].seen = pass.map.map((_, i) => i);
  expect(navigation(pass, 0).ice).toHaveLength(0);
  const known = new Uint8Array(board.ids.length).fill(1);
  pass.day = 23;
  expect(
    iceRoads(pass, board, known).some(
      (r) => r.bridge === pass.winter!.lanes[0].bridge,
    ),
  ).toBe(true);
  pass.day = 22;
  const roads = iceRoads(pass, board, known);
  expect(roads.some((r) => r.bridge === pass.winter!.lanes[0].bridge)).toBe(
    false,
  );
});

test("live freight respects supply cuts and enemy journeys stay inside current sight", () => {
  const w = startWorld(0, false, false, undefined, "Highroad", 2, true);
  const gold = w.opening!.payroll;
  w.map[gold].owner = 0;
  w.map[19].owner = 0;
  w.sides[0].seen.push(19);
  const read = () => valleyGround(w, navigation(w, 0));
  trade(
    w,
    () => false,
    () => {},
  );
  const initial = read();
  expect(initial.traffic).toHaveLength(2);
  const prev = { day: w.day, caravans: initial.caravans };
  const first = initial.caravans.find((c) => !c.side)!;
  expect(first.preview).toHaveLength(7);
  w.day++;
  trade(
    w,
    () => false,
    () => {},
  );
  const next = read();
  const c = next.caravans.find((c) => !c.side)!;
  expect(convoyArrival(next, prev, w.day, c)).toEqual(first.preview);
  expect(convoyArrival(next, prev, w.day + 1, c)).toEqual([c.position]);
  w.sides[1].position = gold;
  expect(read().traffic).toHaveLength(0);
  const enemy = { ...c, side: 1 as const },
    prior = { day: prev.day, caravans: [{ ...first, side: 1 as const }] };
  next.lit.fill(1);
  expect(convoyArrival(next, prior, w.day, enemy)).toEqual(first.preview);
  next.lit[next.b.at(first.preview[2])] = 0;
  expect(convoyArrival(next, prior, w.day, enemy)).toEqual([enemy.position]);
  const far = w.sides[1].seen.find((id) => !initial.lit[initial.b.at(id)])!;
  expect(far).toBeDefined();
  w.convoys = [{ source: far, side: 1, position: far, road: [] }];
  expect(read().caravans).toEqual([]);
});
