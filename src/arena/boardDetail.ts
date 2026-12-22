import * as T from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";

// The GLB contains a second index accessor on selected Blender primitives.
// Store it by geometry so a template clone shares it, but a reshaped item
// or a replacement mesh can never inherit a stale triangle list.
const indices = new WeakMap<T.BufferGeometry, T.BufferAttribute>();
export async function readBoardDetail({ scene, parser }: GLTF) {
  const tasks: Promise<void>[] = [];
  scene.traverse((node) => {
    if (!(node instanceof T.Mesh)) return;
    const g = node.geometry;
    if (node instanceof T.SkinnedMesh && !g.userData.boardCape) return;
    const index = g.userData.boardIndex;
    if (!Number.isInteger(index) || !g.index) return;
    tasks.push(
      parser
        .getDependency("accessor", index)
        .then((short: T.BufferAttribute) => {
          if (
            short.itemSize !== 1 ||
            !short.count ||
            short.count % 3 ||
            short.count >= g.index.count
          )
            return;
          indices.set(g, short);
        })
        .catch(() => {
          // The primary index already loaded. A bad optional accessor
          // must never replace a playable model with a missing one.
          console.warn("Using full detail for", node.name);
        }),
    );
  });
  await Promise.all(tasks);
}

// Orthographic projection gives every position the same pixels per metre.
// The gap between thresholds prevents repeated swaps during camera motion.
export function boardDetail(roots: T.Object3D[]) {
  const compact = new Map<T.BufferGeometry, T.BufferGeometry>();
  const entries: {
    mesh: T.Mesh;
    full: T.BufferGeometry;
    low: T.BufferGeometry;
  }[] = [];
  for (const root of roots)
    root.traverse((mesh) => {
      if (!(mesh instanceof T.Mesh)) return;
      const full = mesh.geometry,
        index = indices.get(full);
      if (!index) return;
      let low = compact.get(full);
      if (!low) {
        low = new T.BufferGeometry();
        low.attributes = { ...full.attributes };
        low.setIndex(index);
        low.boundingBox = full.boundingBox;
        low.boundingSphere = full.boundingSphere;
        compact.set(full, low);
      }
      entries.push({ mesh, full, low });
    });
  let board = false;
  return {
    update(pixels: number, zoom: number, close: number) {
      const next =
        entries.length > 0 &&
        zoom < 3 &&
        pixels < (board ? 125 : 110) &&
        close < (board ? 0.35 : 0.22);
      if (next !== board) {
        for (const e of entries) e.mesh.geometry = next ? e.low : e.full;
        board = next;
      }
      return board ? "board" : "full";
    },
    dispose() {
      // Restore originals for the scene's normal geometry cleanup.
      for (const e of entries) e.mesh.geometry = e.full;
      for (const low of compact.values()) low.dispose();
    },
  };
}
