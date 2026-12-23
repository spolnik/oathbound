import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { keepId } from "./town";
import type { Plot } from "./capital";

export function blueprint(root: T.Object3D) {
  root.traverse((node) => {
    if (node instanceof T.Sprite || node instanceof T.Points)
      node.visible = false;
    if (!(node instanceof T.Mesh)) return;
    node.castShadow = false;
    const material = node.material as T.MeshStandardMaterial;
    material.transparent = true;
    material.opacity = 0.62;
    material.emissive?.set(0x27758a);
    material.needsUpdate = true;
  });
}

// Each city is a single download. A module is installed at most once in the
// city, so reparent it when the site changes instead of cloning geometry.
export async function capitalKit(name: string) {
  const { scene } = await new GLTFLoader().loadAsync("/atlas/" + name + ".glb");
  const parts = new Map<string, T.Mesh>();
  scene.traverse((node) => {
    if (node instanceof T.Mesh) parts.set(node.name, node);
  });
  const finish = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.74,
  });
  const ghost = finish.clone();
  ghost.transparent = true;
  ghost.opacity = 0.62;
  ghost.emissive.set(0x27758a);
  const oldMaterials = new Set<T.Material>();
  for (const mesh of parts.values()) {
    for (const material of [mesh.material].flat()) oldMaterials.add(material);
    mesh.material = finish;
    mesh.receiveShadow = true;
  }
  for (const material of oldMaterials) material.dispose();
  return {
    attach(site: T.Group, plot: Plot, preview: boolean) {
      const names =
        plot.id === keepId
          ? Array.from({ length: plot.level }, (_, i) => "Keep" + (i + 1))
          : ["Plot" + plot.id];
      if (
        !plot.complete ||
        plot.district ||
        (plot.repair && plot.id !== keepId)
      )
        return;
      for (const name of names) {
        const part = parts.get(name);
        if (!part) continue;
        part.material = preview ? ghost : finish;
        part.castShadow = !preview;
        site.add(part);
      }
    },
    detach(site: T.Group) {
      for (const mesh of parts.values())
        if (mesh.parent === site) mesh.removeFromParent();
    },
    dispose() {
      for (const mesh of parts.values()) {
        mesh.removeFromParent();
        mesh.geometry.dispose();
      }
      finish.dispose();
      ghost.dispose();
    },
  };
}
