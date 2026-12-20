import { it, expect } from "vitest";
import {
  startWorld,
  navigation,
  march,
  supplies,
  type World,
} from "../src/kingdom/world";
import { land } from "../src/kingdom/land";
import { landmarks } from "../src/kingdom/landmarks";
import { production } from "../src/kingdom/realms";
import {
  createWinter,
  openPass,
  brace,
  switchDay,
  sendSleds,
  dusk,
  recruits,
  enlistGuide,
  winterOrders,
  footholds,
  winterCamp,
  siegeWeather,
  waitingOn,
} from "../src/kingdom/winter";
import {
  snapshot,
  encodeBookmark,
  readBookmark,
} from "../src/kingdom/archives";
const start = () => startWorld(2, false, false, undefined, "", 2, true);
const restore = async (w: World) =>
  (await readBookmark(await encodeBookmark(snapshot(w, "Watch")))).world;
it("assigns two villages and four distinct beacons across 64 generated maps", () => {
  for (let n = 0; n < 64; n++) {
    const b = land(2, "Winter " + n, true);
    const { lanes } = createWinter(b);
    expect(lanes).toHaveLength(2);
    const beacons = lanes.flatMap((l) => l.beacons),
      villages = lanes.map((l) => l.village);
    const tiles = landmarks(b, { beacons, villages });
    expect(new Set(beacons).size).toBe(4);
    for (const id of beacons) {
      expect(b.map[id]?.kind).toBe("T");
      expect(tiles.get(id)).toBe(0);
    }
    for (const l of lanes) {
      expect(b.map[l.village].kind).toBe("V");
      expect(b.extras.get(l.bridge)?.kind).toBe("P");
      expect(tiles.get(l.village)).toBe(2);
    }
  }
}, 15000);
it("leaves Classic and saves made before the forecast playable and rejects malformed lanes", async () => {
  const w = start();
  expect(startWorld(2).winter).toBeUndefined();
  const bad = structuredClone(w);
  bad.winter!.lanes[1].beacons[0] = bad.winter!.lanes[0].beacons[0];
  await expect(restore(bad)).rejects.toThrow();
  delete w.winter;
  expect((await restore(w)).winter).toBeUndefined();
});
it("forecasts an eight day cycle and charges once to brace a crossing for both rulers", async () => {
  const w = start(),
    p = w.sides[0],
    [a, s] = w.winter!.lanes;
  for (let d = 1; d <= 16; d++) {
    expect(openPass(w, a.bridge, d)).toBe([1, 2, 3, 7, 0].includes(d % 8));
    expect(openPass(w, s.bridge, d)).toBe([4, 5, 6, 7, 0].includes(d % 8));
  }
  expect(switchDay(w, s.bridge)).toBe(4);
  p.wood = 8;
  p.stone = 3;
  expect(brace(w, s.bridge)).toBe(false);
  p.stone++;
  expect(brace(w, s.bridge)).toBe(true);
  expect([p.wood, p.stone]).toEqual([0, 0]);
  expect(brace(w, s.bridge)).toBe(false);
  expect(switchDay(w, s.bridge)).toBe(3);
  expect(openPass(await restore(w), s.bridge, 2)).toBe(true);
});
for (const side of [0, 1] as const)
  it("keeps crossing guards when the ice clears for army " + side, () => {
    const w = start(),
      e = w.sides[side],
      b = land(2, "", true);
    const { bridge } = w.winter!.lanes[1],
      at = b.at(bridge),
      delta = side ? -2 : 2;
    e.seen = w.map.map((_, i) => i);
    e.moves = 8;
    e.position = b.ids[at - delta];
    const to = b.ids[at + delta];
    w.map.forEach((v) => (v.next = 999));
    expect(navigation(w, side).plan(bridge)).toBeUndefined();
    expect(march(w, side, bridge)).toBe(false);
    w.day = 4;
    const nav = navigation(w, side);
    expect(nav.plan(bridge)?.steps).toContain(bridge);
    expect(nav.plan(to)).toBeUndefined();
    const assault = structuredClone(w);
    expect(march(assault, side, bridge)).toBe(true);
    expect(assault.pending?.type).toBe("neutral");
    w.clearedSites = { [bridge]: 1 };
    expect(navigation(w, side).plan(to)?.steps).toContain(bridge);
  });
it("snow also cuts wagon roads after a bridge victory", () => {
  const w = start(),
    n = w.winter!.lanes[0];
  w.map.forEach((v) => {
    if (production[v.kind]) v.owner = 0;
    v.next = 999;
  });
  w.clearedSites = { [n.bridge]: 1 };
  expect(supplies(w, 0).linked.has(n.village)).toBe(true);
  w.day = 4;
  expect(supplies(w, 0).linked.has(n.village)).toBe(false);
});
it("pauses a raided convoy, pays once, recruits a guide and ends with both villages safe", async () => {
  const w = start(),
    p = w.sides[0],
    [north, south] = w.winter!.lanes;
  expect(sendSleds(w, 0)).toBe(false);
  for (const l of [north, south]) {
    p.seals.push(...l.beacons);
    w.map[l.village].owner = 0;
    (w.clearedSites ??= {})[l.bridge] = 1;
  }
  const q = { at: north.bridge, type: "neutral", attacker: 0 } as const;
  expect(winterOrders(w, q, 0)[0].effects).toContain("shield");
  expect(sendSleds(w, 0)).toBe(true);
  expect(sendSleds(w, 1)).toBe(false);
  const gems = p.save.shards;
  w.map[north.village].owner = 1;
  dusk(w);
  expect(north.stage).toBe(1);
  w.day++;
  w.map[north.village].owner = 0;
  dusk(w);
  expect(north.stage).toBe(2);
  w.map[north.village].owner = 1;
  w.day++;
  dusk(w);
  expect(north.stage).toBe(3);
  expect(p.save.shards).toBe(gems + 200);
  expect(enlistGuide(w, recruits(w)[0])).toBe(true);
  expect(recruits(w)).toEqual([]);
  expect(winterOrders(w, q, 0)).toHaveLength(2);
  w.day++;
  expect(waitingOn(w, south)).toBeUndefined();
  expect(sendSleds(w, 1)).toBe(true);
  const saved = await restore(w);
  dusk(saved);
  saved.day++;
  dusk(saved);
  expect(saved.sides[0].save.shards).toBe(gems + 400);
  expect(saved.winner).toBe(0);
  expect(saved.winter!.ending).toBe("Exodus");
});
it("requires a three-day foothold and destroys the siege camp when the player retakes the village", async () => {
  const w = start(),
    at = footholds[0];
  w.map[at].owner = 1;
  winterCamp(w, at);
  w.day = 3;
  expect(siegeWeather(w, 1)).toBe(false);
  const saved = await restore(w);
  saved.day++;
  expect(siegeWeather(saved, 1)).toBe(true);
  saved.map[at].owner = 0;
  winterCamp(saved, at);
  expect(siegeWeather(saved, 1)).toBe(false);
  saved.map[at].owner = 1;
  winterCamp(saved, at);
  saved.day = 7;
  expect(siegeWeather(saved, 1)).toBe(false);
  expect(siegeWeather(saved, 0)).toBe(true);
  saved.day = 9;
  expect(siegeWeather(saved, 1)).toBe(true);
  expect(siegeWeather(saved, 0)).toBe(false);
});
