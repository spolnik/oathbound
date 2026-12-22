import { expect, test } from "vitest";
import { castleTown } from "../src/kingdom/citadels";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { valleyGround } from "../src/kingdom/valleyGround";
import { landmark } from "../src/kingdom/valleyBuildings";
import { daily, navigation } from "../src/kingdom/world";
import { memorials, heightOf, type Sight } from "../src/kingdom/valleySites";
import { auguries } from "../src/kingdom/tales";

const read = (w: ReturnType<typeof newCampaign>) =>
  valleyGround(w, navigation(w, 0)).places;
function model(site: Sight) {
  const parts: Parameters<Parameters<typeof landmark>[0]>[] = [];
  expect(
    landmark((...p) => parts.push(p), site, 0, 0, 0, 0x195893, 0x32bbed),
  ).toBe(true);
  for (const [, x, y, z, w, h, d] of parts) {
    expect(Math.max(Math.abs(x), Math.abs(z))).toBeLessThan(1.05);
    expect(y + h / 2).toBeLessThanOrEqual(heightOf(site));
    expect(Math.min(w, h, d)).toBeGreaterThan(0);
  }
  expect(parts.length).toBeLessThan(64);
  return parts;
}
for (const size of ["classic", "grand", "epic"] as const)
  test(
    "Whole towns rebuild across six realms on " +
      size +
      " boards with distinct monuments",
    () => {
      const models = new Set<string>();
      for (const [chapter, memorial] of memorials.entries()) {
        const w = newCampaign(chapter, size, false, "Gatehouse");
        w.sides[0].seen = w.map.map((_, i) => i);
        const known = read(w);
        const at = w.map.findIndex(
          (v, i) =>
            v.kind === "V" &&
            [undefined, "council", "fort"].includes(known.get(i)?.building),
        );
        expect(at).toBeGreaterThanOrEqual(0);
        const site = w.map[at];
        site.owner = 0;
        expect(read(w).get(at)?.town).toBeUndefined();
        const income = daily(w, 0);
        site.repairsUntil = w.day + 2;
        const steps = [];
        for (const stage of ["ruins", "framing", "restored"]) {
          const loaded = JSON.parse(JSON.stringify(w));
          const info = read(loaded).get(at)!;
          expect(daily(loaded, 0)).toEqual(income);
          expect(info.estate?.stage).toBe(stage);
          expect(info.town).toEqual({ memorial, hall: true });
          expect(info.notes.join(" ").includes(memorial)).toBe(
            stage === "restored",
          );
          const shapes = model(info).map((p) => p.slice(0, 7));
          steps.push(JSON.stringify(shapes));
          if (stage === "restored") models.add(steps.at(-1)!);
          w.day++;
        }
        expect(new Set(steps).size).toBe(3);
        delete site.repairsUntil;
        expect(daily(w, 0)).toEqual(income);
        expect(read(w).get(at)?.town).toBeUndefined();
      }
      expect(models.size).toBe(6);
    },
  );
test("A real raid ruins a village hall again, and fog hides reconstruction", () => {
  const w = newCampaign(0, "grand", false, "Gatehouse");
  const visible = read(w);
  const at = w.map.findIndex(
    (s, i) =>
      s.kind === "V" &&
      !castleTown(0, i) &&
      !visible.has(i) &&
      s.links.length > 0 &&
      i > 30,
  );
  expect(at).toBeGreaterThan(0);
  w.sides[0].seen.push(at);
  const site = w.map[at];
  w.day = 10;
  Object.assign(site, { owner: 1, repairsUntil: 4 });
  expect(read(w).get(at)?.town).toBeUndefined();
  site.owner = 0;
  expect(read(w).get(at)?.town).toBeDefined();
  w.portents = { week: 2, index: 1, boss: { id: 16, at: site.links[0] } };
  auguries(
    w,
    () => {},
    () => 0,
  );
  expect(site.scorchedOn).toBe(10);
  expect(read(w).get(at)?.estate?.stage).toBe("ruins");
  expect(read(w).get(at)?.notes.join(" ")).not.toContain("Memorial");
});
