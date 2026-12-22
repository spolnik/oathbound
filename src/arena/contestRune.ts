import * as T from "three";
import { glow, ring } from "./effects";
import { hexPoint } from "../vault";
import type { Rune } from "../contests";

// The host already rotates the entire formation for portrait screens.
export function contestRune(root: T.Group, map: T.Texture) {
  const marker = new T.Group();
  root.add(marker);
  const gold = ring(marker, 0.69, 0.04, 0xffcb74);
  const aura = ring(marker, 0.59, 0.09, 0xffffff);
  const sigil = new T.Group();
  marker.add(sigil);
  const crystal = new T.Mesh(
    new T.OctahedronGeometry(0.2),
    new T.MeshStandardMaterial({
      color: 0xffe6aa,
      emissiveIntensity: 1.55,
      metalness: 0.2,
      roughness: 0.27,
    }),
  );
  crystal.scale.y = 1.8;
  sigil.add(crystal);
  const halo = glow(sigil, map, 0xffffff, 1.35);
  const dust = Array.from({ length: 14 }, () =>
    glow(marker, map, 0xffffff, 0.2),
  );
  const wave = ring(root, 1, 0.09, 0xffffff);
  return (
    rune: Rune,
    taken: Rune | undefined,
    time: number,
    after: number,
    motion: number,
    occupied: boolean,
  ) => {
    const [x, z] = hexPoint(rune.cell);
    marker.position.set(x, 0.082, z);
    const pulse = 0.5 + 0.5 * Math.sin(3.1 * time * motion);
    gold.material.opacity = 0.85;
    aura.material.color.set(rune.color);
    aura.material.opacity = 0.5 + pulse * 0.5;
    aura.scale.setScalar(0.85 + 0.18 * pulse);
    sigil.visible = !occupied;
    sigil.position.y = 0.6 + pulse * 0.15;
    crystal.rotation.y = time * motion * 1.6;
    crystal.material.emissive.set(rune.color);
    halo.material.color.copy(aura.material.color);
    halo.material.opacity = 0.44 + 0.26 * pulse;
    dust.forEach((s, i) => {
      const h = (i * 0.618 + time * motion * 0.63) % 1;
      const a = i * 2.4 + time * motion;
      s.position.set(0.56 * Math.cos(a), 0.04 + 0.85 * h, 0.56 * Math.sin(a));
      s.material.color.copy(aura.material.color);
      s.material.opacity = Math.sin(h * Math.PI);
    });
    wave.visible = !!(motion && taken && after >= 0 && after < 1);
    if (wave.visible && taken) {
      const [u, v] = hexPoint(taken.cell);
      wave.position.set(u, 0.15, v);
      wave.material.color.set(taken.color);
      wave.scale.setScalar(0.48 + after * 4.5);
      wave.material.opacity = 1 - after;
    }
  };
}
