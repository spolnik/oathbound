import { frontierWatch, frontierRoutes } from "../src/kingdom/FrontierPanel";
import { it, expect, vi } from "vitest";
import { xpAtLevel } from "../src/game";
import { randomFor } from "../src/kingdom/land";
import {
  startWorld,
  navigation,
  turnSteps,
  makeBattle,
  settle,
  honours,
  encounterAt,
} from "../src/kingdom/world";
import {
  readBookmark,
  snapshot,
  encodeBookmark,
} from "../src/kingdom/archives";
import {
  mapCode,
  readCode,
  frontierDawn,
  frontierOffensive,
  repelSiege,
  validContest,
  keepCount,
  sizeLabel,
  type Geography,
} from "../src/kingdom/epic";
import { regionLabels, regionOf } from "../src/kingdom/chart";
import { victoryScene } from "../src/kingdom/Story";
import { land } from "../src/kingdom/land";
const epic = (chapter = 0, geo: Geography = "downs", count = 2) =>
  startWorld(
    chapter,
    false,
    false,
    undefined,
    "West/1",
    count,
    true,
    geo,
    true,
  );
it("keeps all six campaign openings, district names and victory options after an Epic snapshot", async () => {
  for (let chapter = 0; chapter < 6; chapter++) {
    const w = epic(chapter, "wilds", 8);
    expect(w.sides).toHaveLength(8);
    const board = navigation(w, 0).board;
    expect(board.map).toHaveLength(247);
    expect([board.cols, board.rows]).toEqual([315, 195]);
    const regions = regionLabels(chapter, w.epic);
    expect(regions).toHaveLength(14);
    expect(new Set(board.map.map((_, i) => regionOf(board, i)))).toEqual(
      new Set(regions.map((r) => r.name)),
    );
    for (const id of w.marches!.sites)
      expect(encounterAt(w, 0, id, true)).toBe("neutral");
    const restored = await readBookmark(
      await encodeBookmark(snapshot(w, "Epic")),
    );
    expect(restored.world.marches).toEqual(w.marches);
    expect(navigation(restored.world, 0).board).toBe(board);
    expect(readCode(mapCode(w)!)).toEqual({
      chapter,
      count: 8,
      seed: "West/1",
      contest: true,
      epic: "wilds",
    });
  }
});
it("separates classic, grand, and Epic terrain caches and codes", () => {
  const sizes = [false, true].map((grand) =>
    startWorld(0, false, false, undefined, "West/1", 2, grand),
  );
  expect(sizes.map(sizeLabel)).toEqual(["Classic", "Grand"]);
  expect(sizes.map((w) => w.map.length)).toEqual([45, 135]);
  const boards = (["downs", "wilds", "crags"] as const).map((g) =>
    land(0, "West/1", true, g),
  );
  expect(boards[0].crossings.length - boards[2].crossings.length).toBe(2);
  for (const b of boards)
    expect(b.map.slice(0, 135).map((v) => v.name)).toEqual(
      sizes[1].map.map((v) => v.name),
    );
  expect(boards[1].surface.filter((v) => v === "wood").length).toBeGreaterThan(
    boards[0].surface.filter((v) => v === "wood").length,
  );
  expect(boards[2].surface.filter((v) => v === "rock").length).toBeGreaterThan(
    boards[1].surface.filter((v) => v === "rock").length,
  );
  const w = startWorld(2, false, false, undefined, "", 2, true, "downs");
  expect(w.marches).toBeUndefined();
  expect(navigation(w, 1).board.crossings).toHaveLength(2);
  expect(readCode(mapCode(w)!)).toMatchObject({ seed: "", contest: false });
  expect(readCode("OB1/4/constructor/8/keeps/X")).toBeUndefined();
});
it("counts a majority at dawn and resets an interrupted claim for either ruler", () => {
  for (const winner of [0, 1] as const) {
    const w = epic(),
      sites = w.marches!.sites;
    const advance = () => frontierDawn(w, () => {});
    for (const i of sites.slice(0, 4)) w.map[i].owner = winner;
    expect(keepCount(w, winner)).toBe(4);
    expect(encounterAt(w, winner === 0 ? 1 : 0, sites[0], true)).toBe(
      "neutral",
    );
    expect(encounterAt(w, winner, sites[0], true)).toBeUndefined();
    Array.from(turnSteps(w));
    expect(w.marches!.dawns).toBe(1);
    w.map[sites[0]].owner = 1 - winner;
    w.day++;
    advance();
    expect(w.marches!.dawns).toBe(0);
    w.map[sites[4]].owner = winner;
    w.day++;
    advance();
    w.day++;
    advance();
    expect(w.winner).toBeUndefined();
    w.day++;
    advance();
    expect(w.winner).toBe(winner);
    expect(validContest(w)).toBe(true);
    if (winner === 0) {
      expect(honours(w)).toContain("Warden of the marches");
      expect(victoryScene(w)[0]).toBe("The third dawn");
    }
  }
});
it("rejects malformed or reassigned keeps even with a fresh checksum", async () => {
  for (const field of [
    { epic: "bad" },
    { grand: false },
    { marches: { sites: [18], dawns: 1 } },
  ]) {
    const w = Object.assign(epic(), field);
    await expect(
      readBookmark(await encodeBookmark(snapshot(w, "test"))),
    ).rejects.toThrow("intact");
  }
});

it("breaks an imminent frontier victory on a reserve day when a rival army can reach the keep", () => {
  const rng = vi.spyOn(Math, "random");
  try {
    for (let chapter = 0; chapter < 6; chapter++) {
      rng.mockImplementation(randomFor(75 + chapter));
      const w = startWorld(
        chapter,
        false,
        false,
        undefined,
        "Ash",
        2,
        true,
        "downs",
        true,
      );
      const c = w.marches!,
        keep = c.sites[5];
      w.day = 4;
      c.dawns = 2;
      c.leader = 0;
      for (const i of [...c.sites.slice(0, 3), keep]) w.map[i].owner = 0;
      const rival = w.sides[1];
      for (const id of rival.save.team)
        rival.save.xp[id] = xpAtLevel(rival.save, 35);
      const b = navigation(w, 1).board;
      rival.position = b.ids[b.points[keep] - 1];
      expect(navigation(w, 1).plan(keep)?.today.at(-1)).toBe(keep);
      const trace: number[] = [];
      Array.from(turnSteps(w, trace));
      expect(trace).toContain(keep);
      expect(w.map[keep].owner).toBe(1);
      expect(c.dawns).toBe(0);
      expect(w.winner).toBeUndefined();
    }
  } finally {
    rng.mockRestore();
  }
});

it("compares actual army routes before the deadline and leaves the active command untouched", () => {
  const w = epic(),
    p = w.sides[0],
    c = w.marches!,
    keep = c.sites[0];
  const b = navigation(w, 0).board;
  w.day = 20;
  c.leader = 1;
  c.dawns = 2;
  for (const id of c.sites.slice(0, 5)) w.map[id].owner = 1;
  p.save.roster.push(5);
  p.companies = [
    { id: 1, position: b.ids[b.points[keep] - 1], team: [5], moves: 2 },
  ];
  const before = structuredClone(w);
  expect(frontierWatch(w)).toMatchObject({ theirs: 5, deadline: 21 });
  expect(frontierRoutes(w)?.fastest).toMatchObject({
    at: keep,
    arrival: 20,
    cost: 10,
    army: { id: 1 },
  });
  expect(w).toEqual(before);
  p.companies[0].moves = 0;
  expect(frontierRoutes(w)?.fastest).toBeUndefined();
  c.dawns = 1;
  expect(frontierRoutes(w)?.fastest).toMatchObject({ at: keep, arrival: 21 });
  w.council = { pacts: { "0-1": { status: "Truce", since: 19, expires: 23 } } };
  expect(frontierRoutes(w)?.fastest).toBeUndefined();
  w.map[keep].owner = 0;
  w.map[c.sites[1]].owner = 0;
  expect(frontierWatch(w).leader).toBeUndefined();
  w.map[c.sites[2]].owner = 0;
  w.map[c.sites[3]].owner = 0;
  expect(frontierWatch(w)).toMatchObject({ leader: 0, deadline: 23 });
});

it("warns about a visible march and offers same-day relief without revealing ambushes or stale sightings", () => {
  const w = epic(),
    [p, r] = w.sides,
    at = w.marches!.sites[0],
    b = navigation(w, 0).board;
  w.map[at].owner = 0;
  r.position = b.ids[b.points[at] - 1];
  p.position = b.ids[b.points[at] + 1];
  expect(frontierRoutes(w)?.threats.has(at)).toBe(true);
  expect(frontierRoutes(w)?.fastest).toMatchObject({ at, arrival: w.day });
  p.moves = 0;
  expect(frontierRoutes(w)?.fastest).toBeUndefined();
  r.ambushes = [0];
  expect(frontierRoutes(w)?.threats.size).toBe(0);
  r.ambushes = [];
  w.council = { pacts: { "0-1": { status: "Truce", since: 1, expires: 4 } } };
  expect(frontierRoutes(w)?.threats.size).toBe(0);
  delete w.council;
  r.position = 26;
  expect(frontierRoutes(w)?.threats.size).toBe(0);
});

it("counts a repelled invasion only once and preserves the two-week order in a bookmark", async () => {
  const w = epic();
  w.day = 22;
  const p = w.sides[0];
  p.save.xp.fill(100000);
  p.save.roster.push(4, 5, 6, 7);
  const win = (type: "gate" | "last") => {
    w.pending = { type, attacker: 1, at: 18 };
    const battle = makeBattle(w, w.pending, () => 0.42);
    while (battle.turn) battle.advance();
    settle(w, battle);
    expect(w.winner).toBeUndefined();
    expect(w.pending).toBeUndefined();
  };
  win("gate"); // automatic militia, opponent in the first four slots
  expect(w.marches?.repulsed).toBe(22);
  expect(frontierOffensive(w)).toBe(false);
  w.day = 36; // an older defeat no longer counts
  p.garrison = [4, 5, 6, 7];
  win("gate");
  expect(w.marches?.repulsed).toBe(36);
  expect(frontierOffensive(w)).toBe(false);
  w.day = 40;
  win("last");
  expect(frontierOffensive(w)).toBe(true);
  expect(w.log.join(" ")).toContain("through day 54");
  const restored = (
    await readBookmark(await encodeBookmark(snapshot(w, "frontier")))
  ).world;
  expect(restored.marches).toEqual(w.marches);
  restored.day = 54;
  expect(repelSiege(restored)).toBe(false);
  expect(frontierOffensive(restored)).toBe(true);
  restored.day = 55;
  frontierDawn(restored, () => {});
  expect(restored.marches?.repulsed).toBeUndefined();
  expect(frontierOffensive(restored)).toBe(false);
  expect(repelSiege(restored)).toBe(false);
  w.marches!.campaignUntil = 999;
  await expect(
    readBookmark(await encodeBookmark(snapshot(w, "bad"))),
  ).rejects.toThrow("intact");
  const classic = startWorld(0);
  expect(repelSiege(classic)).toBe(false);
  expect(classic.marches).toBeUndefined();
});

it("redirects the main company from an open capital to a reachable keep only during the offensive", () => {
  const rng = vi.spyOn(Math, "random");
  try {
    for (const shift of [false, true]) {
      rng.mockImplementation(randomFor(22));
      const w = startWorld(
          0,
          false,
          true,
          undefined,
          "River",
          2,
          true,
          "downs",
          true,
          { rival: true, trials: [] },
        ),
        r = w.sides[1];
      w.day = 22;
      const b = navigation(w, 1).board;
      const c = w.marches!,
        east = c.sites[5];
      for (const v of w.map)
        if (v.kind !== "C") {
          v.owner = 1;
          v.next = 45;
        }
      for (const i of [c.sites[0], c.sites[1], east]) w.map[i].owner = 0;
      r.seen = w.map.map((_, i) => i);
      r.position = b.ids[b.points[18] - 2];
      r.companies = [{ id: 1, position: 26, moves: 0, team: [4, 5, 6, 7] }];
      r.save.roster.push(4, 5, 6, 7);
      r.save.xp.fill(100000);
      r.wins = 30;
      r.seals = [1, 2, 3, 4];
      if (shift) Object.assign(c, { repulsed: 21, campaignUntil: 35 });
      const trace: number[] = [],
        before = navigation(w, 1);
      expect(before.plan(18)?.today.at(-1)).toBe(18);
      const road = before.plan(east)!;
      expect(road.days).toBeGreaterThan(0);
      Array.from(turnSteps(w, trace));
      if (!shift) expect(trace).toContain(18);
      else {
        expect(trace).not.toContain(18);
        expect(trace.at(-1)).toEqual(road.today.at(-1));
        expect(navigation(w, 1).plan(east)!.cost).toBeLessThan(road.cost);
      }
    }
  } finally {
    rng.mockRestore();
  }
});

it("suggests a reply alongside local relief only when the rival keep can be taken legally", () => {
  const w = epic(),
    [p, r] = w.sides,
    c = w.marches!,
    west = c.sites[0],
    east = c.sites[5];
  const b = navigation(w, 0).board;
  w.day = 24;
  w.map[west].owner = 0;
  w.map[east].owner = 1;
  p.position = b.ids[b.points[west] + 1];
  r.position = b.ids[b.points[west] - 1];
  p.save.roster.push(5);
  p.companies = [
    { id: 1, position: b.ids[b.points[east] - 1], team: [5], moves: 2 },
  ];
  expect(frontierRoutes(w)?.alternative).toBeUndefined();
  Object.assign(c, { repulsed: 23, campaignUntil: 37 });
  const options = frontierRoutes(w)!;
  expect(options.fastest).toMatchObject({
    at: west,
    attack: false,
    army: { id: 0 },
  });
  expect(options.alternative).toMatchObject({
    at: east,
    attack: true,
    army: { id: 1 },
  });
  w.council = { pacts: { "0-1": { status: "Truce", since: 24, expires: 31 } } };
  expect(frontierRoutes(w)?.fastest).toBeUndefined();
  delete w.council;
  p.companies[0].moves = 0;
  w.day = 37;
  expect(frontierRoutes(w)?.alternative).toBeUndefined();
});
