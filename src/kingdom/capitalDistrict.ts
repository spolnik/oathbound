import * as T from "three";
import { disposeScene, joint } from "../arena/forge";
import type { Plot } from "./capital";
import type { House } from "./economy";
import { skyline } from "./skyline";
import { keepId } from "./town";
import { keep, buildPlot, worksite, type Animation } from "./architecture";
import { capitalKit, blueprint } from "./capitalKit";
import { foundation } from "./capitalGrove";

// Both the valley and the dedicated castle view install the same district.
// Detail meshes are owned by the kit and survive preview swaps.
export function capitalDistrict(
  scene: T.Object3D,
  city: number,
  house: House,
  wall: T.Texture,
) {
  const sites = new Map<
    number,
    {
      root: T.Group;
      stage: number;
      motions: Animation[];
      plot: Plot;
      preview: boolean;
    }
  >();

  let kit: Awaited<ReturnType<typeof capitalKit>> | undefined;
  function update(lots: Plot[], show = -1) {
    for (const lot of lots) {
      const preview = show === lot.id && !lot.active && lot.available;
      const p = preview
        ? { ...lot, level: lot.target, complete: true, repair: 0 as const }
        : lot;
      const old = sites.get(p.id);
      const stage = p.active
        ? p.level * 2 + 1 + p.progress
        : p.complete
          ? p.level * 2
          : -1;
      if (
        old &&
        old.stage === stage &&
        old.preview === preview &&
        old.plot.repair === p.repair &&
        old.plot.district === p.district
      )
        continue;
      if (old) {
        kit?.detach(old.root);
        scene.remove(old.root);
        // The remaining stone buildings still use the same wall texture.
        old.root.traverse((node) => {
          if (node instanceof T.Mesh && node.material.map === wall)
            node.material.map = null;
        });
        disposeScene(old.root);
        sites.delete(p.id);
      }
      if (!p.complete && !p.active) continue;
      const root = joint(scene, p.x, 0, p.z),
        motions: Animation[] = [];
      root.name =
        p.name +
        (p.repair === 2
          ? " ruins"
          : p.repair === 1
            ? " repairs"
            : p.active
              ? " worksite"
              : "");
      if (p.id === keepId) {
        keep(root, city, wall, motions, p.level, p.repair);
        skyline(root, house, motions, city);
      } else if (p.complete) buildPlot(root, p, city, wall, motions);
      if (p.active || p.repair === 1) {
        const scaffold =
          p.id === keepId
            ? joint(root, p.repair ? 1.7 : -1.7, 0.1, -0.67)
            : joint(root);
        worksite(scaffold, p.active ? p : { ...p, progress: 0.5 }, motions);
      }
      if (preview) blueprint(root);
      else foundation(root, p.id);
      kit?.attach(root, p, preview);
      sites.set(p.id, {
        stage,
        root,
        motions: preview ? [] : motions,
        plot: p,
        preview,
      });
    }
  }
  return {
    update,
    install(model: Awaited<ReturnType<typeof capitalKit>>) {
      kit = model;
      for (const site of sites.values())
        kit.attach(site.root, site.plot, site.preview);
    },
    draw(t: number) {
      for (const site of sites.values()) for (const fn of site.motions) fn(t);
    },
    dispose() {
      kit?.dispose();
    },
    hit(ray: T.Raycaster) {
      // The visible roof wins over any vacant ground behind it.
      const roots = [...sites.values()].map((s) => s.root);
      const hit = ray
        .intersectObjects(roots, true)
        .find((h) => h.object instanceof T.Mesh);
      if (hit) {
        let root: T.Object3D = hit.object;
        while (root.parent && root.parent !== scene) root = root.parent;
        for (const [id, site] of sites) if (root === site.root) return id;
      }
    },
  };
}
