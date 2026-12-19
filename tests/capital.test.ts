import { describe, expect, it } from "vitest";
import { build, buildings, endDay, startWorld } from "../src/kingdom/world";
import { capitalPlots } from "../src/kingdom/capital";

describe("Capital construction", () => {
  it("leaves unbuilt plots empty, regardless of holdings and rival buildings", () => {
    const w = startWorld(0);
    w.sides[1].built = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    w.sides[0].built = [2, 5];
    const plots = capitalPlots(w);
    expect(plots).toHaveLength(buildings.length);
    expect(new Set(plots.map((p) => [p.x, p.z].join(","))).size).toBe(
      buildings.length,
    );
    expect(plots.filter((p) => p.complete).map((p) => p.id)).toEqual([2, 5]);
    expect(plots.every((p) => !p.active)).toBe(true);
  });
  for (const [id, [name, , , , , days]] of buildings.entries()) {
    it(
      "stages " + name + " on its own plot until the scheduled morning",
      () => {
        let w = startWorld(id % 6);
        w.sides[0].stone = w.sides[0].wood = 100;
        const original = capitalPlots(w)[id];
        expect(original).toMatchObject({
          progress: 0,
          active: false,
          complete: false,
        });
        expect(build(w, 0, id)).toBe(true);
        for (let i = 0; i < days; i++) {
          w = structuredClone(w);
          const plots = capitalPlots(w);
          expect(plots.filter((p) => p.active).map((p) => p.id)).toEqual([id]);
          expect(plots.some((p) => p.complete)).toBe(false);
          expect(plots[id]).toMatchObject({
            days: days - i,
            x: original.x,
            z: original.z,
          });
          expect(plots[id].progress).toBeCloseTo(i / days);
          endDay(w);
        }
        expect(capitalPlots(w)[id]).toMatchObject({
          x: original.x,
          z: original.z,
          active: false,
          complete: true,
          progress: 1,
          days: 0,
        });
      },
    );
  }
});
