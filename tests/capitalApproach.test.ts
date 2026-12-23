import { expect, test } from "vitest";
import * as T from "three";
import { Forge, disposeScene } from "../src/arena/forge";
import { roadside } from "../src/kingdom/capitalApproach";
import { streets } from "../src/kingdom/castleGround";
import { roadSeals } from "../src/kingdom/capital";
import { campaign, home } from "../src/kingdom/realms";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { navigation } from "../src/kingdom/world";
import { valleySites } from "../src/kingdom/valleySites";

for (const [chapter, realm] of campaign.entries()) {
  if (!chapter) continue;
  test(
    realm.homeland + " ornaments stay between the workshop, tower and gate",
    () => {
      for (const s of [-1, 1]) {
        const f = new Forge(),
          parent = new T.Group();
        roadside(f, chapter, s);
        const mesh = f.mesh(parent, new T.MeshStandardMaterial());
        const box = new T.Box3().setFromObject(mesh);
        expect(Math.min(s * box.min.x, s * box.max.x)).toBeGreaterThan(3.69);
        expect(Math.max(s * box.min.x, s * box.max.x)).toBeLessThan(5.71);
        expect(box.min.z).toBeGreaterThan(3.1);
        expect(box.max.z).toBeLessThan(4.79);
        expect(box.max.y).toBeGreaterThan(2.5);
        expect(mesh.geometry.attributes.position.count / 3).toBeLessThan(1400);
        disposeScene(parent);
      }
    },
  );
  test(
    realm.homeland +
      " gate stones and guide agree after a saved campaign is restored",
    () => {
      const world = newCampaign(chapter, "grand", false, "Briarleaf");
      const ids = world.map.flatMap((m, i) =>
        m.kind === realm.aim ? [i] : [],
      );
      const parent = new T.Group();
      const update = streets(parent, chapter, new T.Texture(), 6.11)!;
      const marks = parent.getObjectByName("Campaign seals") as T.Mesh;
      const vertices = marks.geometry.attributes.position.count;
      const total = realm.target;
      const nav = navigation(world, 0);
      for (const n of [0, 1, total, total + 1, 0]) {
        const w = structuredClone(world);
        w.sides[0].seals = ids.slice(0, n);
        if (w.cinder) {
          w.sides[0].seals = ids;
          if (n > 0) w.cinder.bonds[0].fate = "Freed";
          if (n > 1) w.cinder.bonds[1].fate = "Slain";
        }
        update(roadSeals(w));
        expect(marks.visible).toBe(n > 0);
        expect(marks.geometry.drawRange.count).toBe(
          (vertices * Math.min(n, total)) / total,
        );
        const sites = valleySites(w, nav, [home[0], home[1]]);
        expect(sites.get(home[0])?.notes.join(" ")).toContain(
          Math.min(n, total) + "/" + total + " stones lit",
        );
        expect(sites.get(home[1])?.notes.join(" ")).not.toContain("stones lit");
      }
      disposeScene(parent);
    },
  );
}
test("Ironhold has no seal inlays on the council road", () => {
  const group = new T.Group();
  expect(streets(group, 0, new T.Texture())).toBeUndefined();
  expect(group.getObjectByName("Campaign seals")).toBeUndefined();
  disposeScene(group);
});
