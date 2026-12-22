import * as T from "three";
import { impact, groundContact } from "../battleAudio";
import { drake } from "../game";
import type { Knight } from "./knight";
import { smooth, clamp } from "./effects";

// Absolute times keep the contact, the landing and the sound in phase even
// when a player pauses or changes speed. Leave the final rest pose untouched.
export function fallProgress(p: number) {
  const fall = clamp((p - impact) / (groundContact - impact));
  if (fall < 1)
    return 0.16 * smooth(fall / 0.39) + 0.84 * smooth((fall - 0.29) / 0.71);
  const settle = clamp((p - groundContact) / (1 - groundContact));
  return 1 - 0.045 * Math.sin(Math.PI * settle) * (1 - settle);
}

export function collapse(
  k: Knight,
  id: number,
  p: number,
  side: number,
  ranged: boolean,
) {
  if (p <= impact || p >= 1) return;
  const u = (p - impact) / (groundContact - impact);
  const recoil = smooth(u / 0.24) * (1 - smooth((u - 0.24) / 0.48));
  const buckle = smooth((u - 0.13) / 0.37) * (1 - smooth((u - 0.5) / 0.42));
  const fling = smooth(u / 0.53) * (1 - smooth((u - 0.53) / 0.54));
  const settle = Math.sin(
    Math.PI * clamp((p - groundContact) / (1 - groundContact)),
  );
  if (drake(id)) {
    k.head.rotation.x += 0.55 * buckle - 0.4 * recoil - 0.14 * settle;
    k.head.rotation.y += side * 0.44 * fling;
    k.body.rotation.x -= 0.17 * recoil;
    return;
  }
  // An arrow folds the chest inward. A melee hit drives the shoulders back
  // and twists the body away from the contact before the forward knee gives.
  k.body.rotation.x += recoil * (ranged ? 0.32 : -0.24) + 0.32 * buckle;
  k.body.rotation.y += side * (ranged ? 0.22 : 0.64) * fling;
  k.head.rotation.x += 0.3 * buckle - 0.45 * recoil - 0.085 * settle;
  k.head.rotation.y -= side * 0.37 * fling;
  k.hips.position.y -= 0.14 * buckle;
  k.cape.rotation.x += 0.42 * fling;
  k.legs.forEach(({ thigh, knee }, i) => {
    const stagger = (i === 0) === side > 0 ? 1 : 0.43;
    thigh.rotation.x -= stagger * 0.46 * buckle;
    knee.rotation.x += stagger * 0.73 * buckle;
  });
  k.arms.forEach(({ arm, elbow, hand }, i) => {
    const s = i ? 1 : -1;
    arm.rotation.z += s * (fling * (s === side ? 0.58 : 0.19) + 0.13 * settle);
    arm.rotation.x -= (ranged ? 0.53 : 0.23) * recoil;
    elbow.rotation.x -= 0.48 * recoil;
    hand.rotation.z += s * 0.31 * fling;
  });
}

// Ground-level particles are one shared, depth-tested draw for the entire party.
export function landingDust(scene: T.Scene, map: T.Texture) {
  const count = 21;
  const geometry = new T.BufferGeometry();
  const pos = new T.Float32BufferAttribute(new Float32Array(count * 3), 3);
  geometry.setAttribute("position", pos);
  const material = new T.PointsMaterial({
    color: 0xe9c9a1,
    map,
    transparent: true,
    depthWrite: false,
    size: 0.52,
  });
  const dust = new T.Points(geometry, material);
  dust.frustumCulled = false;
  scene.add(dust);
  return (p: number, start: T.Vector3, end: T.Vector3) => {
    const u = clamp((p - groundContact + 0.018) / (1 - groundContact + 0.018));
    dust.visible = u > 0 && u < 1;
    if (!dust.visible) return;
    const a = Math.atan2(end.x - start.x, end.z - start.z);
    const reach = 1 - (1 - u) ** 3;
    material.size = 0.23 + reach * 0.67;
    material.opacity = 0.42 * (1 - u) ** 1.5;
    for (let i = 0; i < count; i++) {
      const angle = a + i * 2.39996,
        radius = reach * (0.45 + (i % 7) * 0.116);
      pos.setXYZ(
        i,
        end.x + Math.sin(a) * 0.69 + Math.sin(angle) * radius,
        0.062 + 0.19 * reach + 0.03 * (i % 4),
        end.z + Math.cos(a) * 0.69 + Math.cos(angle) * radius,
      );
    }
    pos.needsUpdate = true;
  };
}
