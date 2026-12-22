import * as T from "three";
import type { Frame } from "../combat";
import { hexPoint } from "../vault";
import { glow, ring, sparks } from "./effects";

// All geometry lives under the hex field. Rotating the camera on phones
// rotates the arc and its splash along with the water.
export function reactionEffects(root: T.Group, map: T.Texture) {
  // Up to six opponents. Share a pulse per origin, even when oil and
  // venom ignite together, and still draw every electrical connection.
  const pulses = Array.from({ length: 6 }, () => ({
    core: glow(root, map, 0xffffff, 1),
    wake: ring(root, 1, 0.05, 0xffffff),
    embers: sparks(root, 32, 0xffffff, 3),
  }));
  const crystals = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshStandardMaterial({
      color: 0xbceeff,
      emissive: 0x28739d,
      metalness: 0.15,
      roughness: 0.2,
    }),
    108,
  );
  crystals.frustumCulled = false;
  const shard = new T.Object3D();
  root.add(crystals);
  const vertex = new T.BufferAttribute(new Float32Array(24 * 2 * 3 * 6 * 2), 3);
  const lines = new T.BufferGeometry();
  lines.setAttribute("position", vertex);
  const arcs = new T.LineSegments(
    lines,
    new T.LineBasicMaterial({
      color: 0xc2fbff,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  );
  arcs.frustumCulled = false;
  root.add(arcs);
  const seen = new Set<number>();
  const origins = new Set<number>();
  return (frame: Frame, progress: number, scalar: number) => {
    const board = frame.vault!;
    const events =
      scalar && progress >= 0 && progress < 1 ? frame.reactions : undefined;
    const fade = 1 - progress;
    let vertices = 0,
      count = 0;
    seen.clear();
    function bolt(source: number, to: number) {
      if (seen.has(to)) return;
      seen.add(to);
      const [a, b] = hexPoint(board.positions[source]),
        [x, z] = hexPoint(board.positions[to]);
      for (let branch = 0; branch < 2; branch++) {
        let u = a,
          h = 1,
          v = b;
        for (let i = 1; i <= 24; i++) {
          const t = i / 24,
            phase = Math.floor(progress * 14) * 4.7 + branch * 31 + i * 75.17;
          const spread = Math.sin(t * Math.PI) * 0.34;
          vertex.setXYZ(vertices++, u, h, v);
          u = a + (x - a) * t + spread * Math.sin(phase);
          h = 1 + spread * (Math.cos(phase * 3.3) + 2.4);
          v = b + (z - b) * t + spread * Math.cos(phase * 5.2);
          vertex.setXYZ(vertices++, u, h, v);
        }
      }
    }
    origins.clear();
    if (events)
      for (const e of events) {
        origins.add(e.origin);
        if (e.kind === "storm")
          for (const hit of e.hits) bolt(e.origin, hit.unit);
      }
    const unique = origins.values();
    pulses.forEach(({ core, wake, embers: { points, positions } }) => {
      const current = unique.next().value;
      const event = events?.find((e) => e.origin === current);
      core.visible = wake.visible = points.visible = !!event;
      if (!event) return;
      const { origin, kind } = event;
      const [x, z] = hexPoint(board.positions[origin]);
      const ice = kind === "ice",
        storm = kind === "storm";
      const color = storm
        ? 0x56deff
        : ice
          ? 0x7dacf9
          : kind === "venom"
            ? 0xb2ee34
            : 0xff5414;
      core.material.color.setHex(color);
      core.position.set(x, 1, z);
      core.scale.setScalar(4 * fade);
      core.material.opacity = fade;
      wake.material.color.setHex(color);
      wake.position.set(x, 0.09, z);
      wake.scale.setScalar((ice ? 0.8 : 2.1) * (1 - fade ** 3));
      wake.material.opacity = fade ** 2;
      points.material.color.setHex(ice || storm ? 0xc1faff : 0xffc15c);
      points.material.opacity = fade;
      for (let j = 0; j < positions.count; j++) {
        const angle = j * 2.399,
          r = (0.52 + (j % 8) * 0.21) * (1 - fade ** 3);
        const dx = x + Math.sin(angle) * r,
          dz = z + Math.cos(angle) * r;
        const y =
          0.53 + progress * (1.9 + (j % 7) * 0.51) - progress * progress * 3.9;
        positions.setXYZ(j, dx, y, dz);
        if (ice && j < 18) {
          shard.position.set(dx, y, dz);
          shard.rotation.set(angle, angle * fade, j + progress * 5);
          shard.scale.set(0.057 * fade, 0.28 * fade, 0.068 * fade);
          shard.updateMatrix();
          crystals.setMatrixAt(count++, shard.matrix);
        }
      }
      positions.needsUpdate = true;
    });
    arcs.visible = vertices > 0;
    if (vertices) {
      lines.setDrawRange(0, vertices);
      vertex.needsUpdate = true;
      arcs.material.opacity = fade ** 0.5;
    }
    crystals.visible = count > 0;
    if (count) {
      crystals.count = count;
      crystals.instanceMatrix.needsUpdate = true;
    }
  };
}
