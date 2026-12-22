import { test, expect } from "vitest";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { navigation } from "../src/kingdom/world";
import { valleyGround } from "../src/kingdom/valleyGround";
import { valleySites } from "../src/kingdom/valleySites";
import { landmarks } from "../src/kingdom/renown";

for (const [chapter, landmark] of [
  "abbey",
  "bell",
  "beacon",
  "oak",
  "lift",
  "belfry",
].entries()) {
  test("Guide shows only known sites and tracks " + landmark, () => {
    const w = newCampaign(chapter, "grand", false, "GoldRoad");
    const nav = navigation(w, 0),
      v = valleyGround(w, nav);
    expect([...v.places.keys()]).toEqual(v.sights);
    expect([...v.places.values()].some((s) => s.building === landmark)).toBe(
      true,
    );
    const [tower, arena] = landmarks(0);
    expect(v.places.get(tower)?.building).toBe("tower");
    if (!chapter)
      expect(v.places.get(arena)).toMatchObject({
        title: "Council seat",
        venue: 1,
        building: "arena",
      });
    w.renown![0].floor = 21;
    w.renown![0].discovered.push(0);
    const sites = valleySites(w, nav, [tower]);
    expect(sites.size).toBe(1);
    expect(sites.get(tower)).toMatchObject({
      tower: 2,
      record: "Floor 21/100",
      glowing: true,
    });
  });
}
