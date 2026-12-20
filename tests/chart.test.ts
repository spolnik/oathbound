import { it, expect } from "vitest";
import {
  startWorld,
  navigation,
  scoutRoads,
  sightings,
  observed,
} from "../src/kingdom/world";
import { supplyLines, repairRoad, supplyRoute } from "../src/kingdom/supply";
import { regionLabels, regionOf, chartRoads } from "../src/kingdom/chart";
import { home } from "../src/kingdom/realms";

const sample = () => startWorld(0, false, false, undefined, "River", 2, true);
it("reports only witnessed captains, preserves last contact across reload and expires it after a week", () => {
  const w = sample(),
    [p, r] = w.sides,
    at = w.opening!.payroll;
  expect(sightings(w)).toEqual([]);
  r.position = at;
  scoutRoads(w);
  const captain = r.save.team[0];
  expect(sightings(w)).toMatchObject([{ live: true, captain, at }]);
  r.position = home[1];
  r.save.team.reverse();
  w.day = 3;
  scoutRoads(w);
  expect(sightings(JSON.parse(JSON.stringify(w)))).toEqual([
    { live: false, captain, at, company: 0, side: 1, day: 1, departed: true },
  ]);
  w.day = 9;
  expect(sightings(w)).toEqual([]);
  r.position = at;
  r.ambushes = [0];
  expect(observed(w, 0, r.position)).toBe(true);
  expect(sightings(w)).toEqual([]);
  delete r.ambushes;
  p.companies = [{ id: 1, moves: 1, position: w.road!.seats[1], team: [5] }];
  r.companies = [{ id: 1, moves: 1, position: w.road!.seats[1], team: [6] }];
  scoutRoads(w);
  expect(sightings(w)).toHaveLength(2);
  expect(sightings(w).map((r) => r.company)).toEqual([0, 1]);
});

it("assigns every settlement to its named district on all Grand charts", () => {
  for (let chapter = 0; chapter < 6; chapter++) {
    const w = startWorld(chapter, false, false, undefined, "Hollow", 2, true);
    const b = navigation(w, 0).board;
    const labels = regionLabels(chapter);
    expect(new Set(labels.map((x) => x.name)).size).toBe(8);
    expect(new Set(w.map.map((_, id) => regionOf(b, id)))).toEqual(
      new Set(labels.map((x) => x.name)),
    );
    for (const id of b.extras.keys())
      expect(regionOf(b, id)).toBe("River Islands");
  }
});
it("draws supplied roads and identifies the blockade without mutating income or inventing a path through unexplored country", () => {
  const w = sample(),
    at = w.opening!.payroll;
  w.map[at].owner = 0;
  const nav = navigation(w, 0);
  expect(supplyRoute(nav.supply, at)).toEqual([home[0], at]);
  expect(chartRoads(nav).get(at)?.split(" ").length).toBeGreaterThan(10);
  w.sides[1].position = at;
  const n = navigation(w, 0);
  const route = (known: Set<number>) =>
    repairRoad(w, 0, at, n.supply, known, (i) => n.areas.has(i));
  expect(route(new Set([home[0]]))).toBeUndefined();
  expect(route(new Set(n.sites.keys()))).toEqual({
    at,
    reason: "Blockade",
    route: [home[0], at],
  });
  expect(n.supply.isolated).toContain(at);
  w.sides[1].position = home[1];
  expect(navigation(w, 0).supply.isolated).not.toContain(at);
});
it("knows the difference between clearing the bridge and opening a ferry", () => {
  const w = sample();
  const at = w.road!.seats[1];
  w.map[at].owner = 0;
  const noGuards = () => false;
  const b = navigation(w, 0).board;
  const all = new Set([...w.map.keys(), ...b.extras.keys()]);
  const cut = supplyLines(w, 0, noGuards);
  const task = repairRoad(w, 0, at, cut, all, noGuards)!;
  expect(task.reason).toBe("Bridge watch");
  expect(b.extras.get(task.at)?.kind).toBe("P");
  expect(
    repairRoad(w, 0, at, cut, new Set(w.map.keys()), noGuards),
  ).toBeUndefined();
  w.clearedSites = { [task.at]: 1 };
  expect(supplyLines(w, 0, noGuards).linked.has(at)).toBe(true);
  delete w.clearedSites;
  w.opening!.millChoice = "ferry";
  expect(supplyLines(w, 0, noGuards).linked.has(at)).toBe(true);
  w.sides[1].position = w.opening!.docks[0];
  expect(supplyLines(w, 0, noGuards).linked.has(at)).toBe(false);
});
