import { expect, it } from "vitest";
import { huntObstacle, huntRoads } from "../src/kingdom/huntRoads";
import { gearSites, navigation, startWorld } from "../src/kingdom/world";

it("shows only discovered, uncleared hunting grounds and keeps the map order intact", () => {
  const w = startWorld(0);
  w.sides[0].destination = 19;
  const before = structuredClone(w);
  expect(huntRoads(w)).toMatchObject([
    { at: 1856, rank: 5, cost: 318, days: 1, ready: false },
  ]);
  expect(w).toEqual(before);
  w.sides[0].firstClears = [1856];
  expect(huntRoads(w)).toEqual([]);
  expect(gearSites(w)).toEqual([1856]);
  expect(huntRoads(startWorld(2))).toEqual([]);
});

it("ranks a reachable hunt ahead of a blocked road and accounts for fatigue and today's MP", () => {
  const w = startWorld(1),
    p = w.sides[0];
  p.save.xp.fill(1000);
  expect(huntRoads(w)).toMatchObject([
    { at: 4064, ready: true, days: 0, cost: 234 },
    { at: 2287, ready: false, blocked: "Road blocked" },
  ]);
  expect(huntObstacle(w, navigation(w, 0), 2287)).toBe(
    "Defeat guards at Upper Bank",
  );
  p.hurt[p.save.team[0]] = w.day + 2;
  expect(huntRoads(w)[0].ready).toBe(false);
  p.hurt = {};
  p.moves = 0;
  expect(huntRoads(w)[0]).toMatchObject({ days: 1, ready: false });
});

it("a visible rival changes the forecast but an ambush stays secret", () => {
  const w = startWorld(3),
    [p, r] = w.sides;
  p.save.xp.fill(600);
  r.save.xp.fill(10000);
  const known = huntRoads(w);
  expect(known[0].ready).toBe(true);
  r.position = 9;
  expect(huntRoads(w)[0]).toMatchObject({ danger: "Outmatched", ready: false });
  r.position = known[0].at;
  expect(huntRoads(w)[0]).toMatchObject({
    blocked: "Rival at the gate",
    ready: false,
  });
  r.ambushes = [0];
  expect(huntRoads(w)).toEqual(known);
});

it("matches the current chart on every campaign and leaves sealed routes unpriced", () => {
  for (const grand of [true, false])
    for (let chapter = 0; chapter < 6; chapter++) {
      const w = startWorld(
        chapter,
        false,
        false,
        undefined,
        "Watchtower",
        2,
        grand,
      );
      const nav = navigation(w, 0);
      const visible = [...nav.sites]
        .filter(([, v]) => v.kind === "D" || v.kind === "F")
        .map(([at]) => at);
      const roads = huntRoads(w, nav);
      expect(new Set(roads.map((r) => r.at))).toEqual(new Set(visible));
      for (const road of roads) {
        expect(road.cost).toBe(nav.plan(road.at)?.cost);
        if (road.cost === undefined) expect(road.blocked).toBeTruthy();
      }
    }
});
