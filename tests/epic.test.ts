import { frontierWatch, frontierRoutes } from "../src/kingdom/FrontierPanel";
import { it, expect, vi } from "vitest";
import { xpAtLevel } from "../src/game";
import { randomFor } from "../src/kingdom/land";
import {
  startWorld,
  navigation,
  turnSteps,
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
