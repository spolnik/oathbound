import { it, expect } from "vitest";
import { climate, district } from "../src/kingdom/climate";
import { startWorld } from "../src/kingdom/world";
import { found } from "../src/kingdom/economy";
it("keeps weather consistent across saves, seasons and omens in all six realms", () => {
  for (let i = 0; i < 6; i++) {
    const w = startWorld(i, false, false, "human", "map");
    expect(
      [1, 8, 15, 22, 29].map((day) => {
        w.day = day;
        expect(climate(w)).toEqual(climate(structuredClone(w)));
        return climate(w).season;
      }),
    ).toEqual(["Spring", "Summer", "Autumn", "Winter", "Spring"]);
    w.portents = { week: 5, index: 4 };
    expect(climate(w).weather).toBe("Ashfall");
    w.portents.index = 7;
    expect(climate(w).weather).toBe("Snow");
  }
});
it("reflects actual construction, prosperity and ownership without mutating the world", () => {
  const w = startWorld(0),
    p = w.sides[0];
  expect(district(w, 18)?.homes).toBe(0);
  p.work = { id: 1, ready: 4 };
  p.castleTier = 3;
  p.built = [0, 1, 2, 3, 4, 5];
  expect(district(w, 18)).toMatchObject({ homes: 4, defenses: 2, works: true });
  const v = w.map.findIndex((v) => v.kind === "V");
  expect(district(w, v)).toBeUndefined();
  w.map[v].owner = 0;
  w.map[v].fortified = true;
  p.society = found("human");
  p.society.prosperity = 90;
  p.society.loyalty = 20;
  expect(district(w, v)).toMatchObject({ homes: 2, unrest: true, defenses: 2 });
  w.map[v].owner = 1;
  expect(district(w, v)?.homes).toBe(0);
});
