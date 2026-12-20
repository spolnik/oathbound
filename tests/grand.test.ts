import { it, expect } from "vitest";
import { land, search, hallIndex } from "../src/kingdom/land";
import { district } from "../src/kingdom/grand";
import { navigation, startWorld, endDay } from "../src/kingdom/world";
import { home, campaign } from "../src/kingdom/realms";

it("keeps all eight Grand regions connected behind guarded crossings in every realm", () => {
  for (let c = 0; c < campaign.length; c++) {
    const b = land(c, "Highroad", true);
    expect([b.cols, b.rows, b.map.length]).toEqual([210, 130, 135]);
    expect(new Set(b.map.map((v) => district(c, v.x, v.z))).size).toBe(8);
    expect(b.finds.size).toBe(165);
    const gates = new Set(b.extras.keys());
    const open = new Uint8Array(b.ids.length).fill(1);
    const attempt = search(b, home[0], open, new Set(), -1, gates);
    expect(attempt.course(home[1], 250, 250)).toBeUndefined();
    for (const id of gates) expect(attempt.course(id, 250, 250)).toBeDefined();
    const free = search(b, home[0], open, new Set(), -1);
    for (const [i, v] of b.map.entries()) {
      expect(free.course(i, 250, 250)).toBeDefined();
      for (const j of v.links) {
        expect(b.map[j].links).toContain(i);
        expect(
          Math.abs((b.points[i] % b.cols) - (b.points[j] % b.cols)),
        ).toBeLessThan(19);
        expect(
          Math.abs(
            Math.floor(b.points[i] / b.cols) - Math.floor(b.points[j] / b.cols),
          ),
        ).toBeLessThan(19);
      }
    }
    for (const side of [true, false]) {
      const sites = b.map
        .map((v, i) => ({ v, i }))
        .filter(({ v }) => v.x > 7 === side);
      expect(sites.some(({ v }) => v.kind === "D")).toBe(true);
      expect(
        new Set(
          sites
            .filter(({ v }) => v.kind === "F")
            .map(({ i, v }) => hallIndex(c, i, v)),
        ),
      ).toEqual(new Set([0, 1, 2]));
    }
  }
});
it("keeps the original scale and isolates Grand saves from shared terrain", () => {
  const w = startWorld(0, false, false, undefined, "Ash", 2, true);
  const b = navigation(w, 0).board;
  expect(w.hall?.rescueAt).toBeDefined();
  expect(navigation(w, 0).plan(w.hall!.rescueAt!)!.days).toBeLessThanOrEqual(2);
  expect(w.map).not.toBe(b.map);
  expect(land(0, "Ash").points.length).toBe(45);
  for (let i = 0; i < 5; i++) endDay(w);
  expect(w.day).toBe(6);
  expect(w.sides[1].seen.length).toBeGreaterThan(2);
  expect(navigation(JSON.parse(JSON.stringify(w)), 0).board.points).toEqual(
    b.points,
  );
});

import { keepId, project } from "../src/kingdom/town";
import { rewards } from "../src/kingdom/world";
it("offers both rulers a choice of five timber buildings and six reinforced buildings with a regional feat", () => {
  for (const p of startWorld(0, false, false, undefined, "", 2, true).sides) {
    p.built = [0, 1, 3, 7];
    expect(project(p, keepId).available).toBe(false);
    p.built.push(8);
    expect(project(p, keepId).available).toBe(true);
    p.castleTier = 2;
    p.built.push(2);
    p.upgrades = Object.fromEntries(p.built.map((i) => [i, 2]));
    expect(project(p, keepId).available).toBe(false);
    p.seals = [10];
    expect(project(p, keepId).available).toBe(true);
    p.seals = [];
    p.wins = 10;
    expect(project(p, keepId).available).toBe(true);
  }
  const w = startWorld(0, false, false, undefined, "", 2, true);
  const q = {
    type: "neutral",
    attacker: 0,
    at: w.map.findIndex((v) => v.kind === "R"),
  } as const;
  expect(rewards(w, q).xp).toBeGreaterThan(30);
  w.sides[0].firstClears = [q.at];
  expect(rewards(w, q).xp).toBe(30);
  expect(rewards(w, { ...q, attacker: 1 }).xp).toBeGreaterThan(30);
});
