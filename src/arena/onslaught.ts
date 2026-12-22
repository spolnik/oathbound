import * as T from "three";
import type { Frame } from "../combat";
import { glow, ring } from "./effects";
import { impact } from "../battleAudio";

// Four independent impact centres follow the victims, including those
// standing above street level or spread across both ranks.
export function fullBoardCast(
  scene: T.Scene,
  map: T.Texture,
  homes: T.Vector3[],
) {
  const root = new T.Group();
  scene.add(root);
  const sigils = Array.from({ length: 4 }, () => {
    const base = new T.Group();
    root.add(base);
    const outer = ring(base, 0.78, 0.045, 0xffffff);
    const inner = ring(base, 0.58, 0.022, 0xffffff);
    const shaft = glow(base, map, 0xffffff, 1);
    const embers = Array.from({ length: 12 }, () =>
      glow(base, map, 0xffffff, 0.25),
    );
    return { base, outer, inner, shaft, embers };
  });
  return (frame: Frame, p: number, scalar: number) => {
    const tint = frame.skill?.fullBoard;
    root.visible = !!(tint && p < 1);
    if (!root.visible || !tint) return;
    const before = Math.min(1, p / impact);
    const after = Math.max(0, (p - impact) / (1 - impact));
    const burst = scalar ? Math.sin(Math.PI * after) : 0;
    for (const [i, { base, outer, inner, shaft, embers }] of sigils.entries()) {
      base.visible = frame.affected.includes(i);
      if (!base.visible) continue;
      base.position.copy(homes[i]);
      base.position.y += 0.08;
      outer.material.color.setHex(tint);
      outer.material.opacity = inner.material.opacity =
        (scalar ? before : 1) * (1 - after);
      outer.scale.setScalar(scalar ? 1.6 - 0.6 * before + after * 0.6 : 1);
      shaft.material.color.setHex(tint);
      shaft.material.opacity = 0.85 * burst;
      shaft.scale.set(0.9, 5, 1);
      shaft.position.y = 1.3;
      for (const [k, s] of embers.entries()) {
        const a = (Math.PI * k) / 6 + 1.6 * p,
          r = 0.57 + 0.38 * after;
        s.material.color.setHex(k % 3 ? tint : 0xffe6c1);
        s.position.set(
          r * Math.cos(a),
          0.04 + ((k % 4) + 1) * 0.52 * after,
          r * Math.sin(a),
        );
        s.scale.setScalar(0.12 + 0.37 * burst);
        s.material.opacity = scalar * before * (1 - after);
      }
    }
  };
}
