import * as T from "three";
import { Forge, joint } from "../arena/forge";
import { glow } from "../arena/effects";
import { coordinate, type ValleyGround, type Chart } from "./valleyGround";
import { yardOffset } from "./estateYard";

// Only create animated details for sites with active work. The same clock
// drives hammers, hot coals and wind so pausing the map freezes all three.
export function estateCrews(
  parent: T.Group,
  v: ValleyGround,
  nav: Chart,
  haze: T.Texture,
) {
  const crews = Array.from(v.places.values()).flatMap((s) => {
    const stage = s.wonder
      ? s.wonder.stage < 6
        ? "framing"
        : undefined
      : s.estate?.stage;
    if (stage !== "ruins" && stage !== "framing") return [];
    const { x, z } = coordinate(v.b, s.id),
      { a, d, scale } = s.wonder
        ? { a: -0.72, d: 0.63, scale: 0.92 }
        : yardOffset(s, nav.sites.get(s.id)!.kind);
    const yard = joint(parent, x + a, v.deck(x, z), z - 1.04 + d);
    yard.scale.setScalar(scale);
    const ember =
      stage === "ruins" ? glow(yard, haze, 0xff5609, 0.68) : undefined;
    ember?.position.set(0, 0.245, 0);
    const smoke = Array.from({ length: ember ? 8 : 0 }, () => {
      const puff = new T.Sprite(
        new T.SpriteMaterial({
          map: haze,
          color: 0x443332,
          depthWrite: false,
          transparent: true,
        }),
      );
      yard.add(puff);
      return puff;
    });
    const f = new Forge(),
      mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.74 });
    const workers = [-1, 1].map((side) => {
      const feet = joint(
        yard,
        side * 0.176,
        stage === "framing" ? 0.37 : 0.05,
        stage === "framing" ? 0.341 : 0.383,
      );
      feet.rotation.y = Math.PI + side * 0.36;
      const waist = joint(feet, 0, 0.103, 0),
        arm = joint(waist, 0.043, 0.073, 0);
      const shirt = side === 1 ? 0x3f79a0 : 0xc07b2a;
      for (const leg of [-1, 1]) {
        f.rod(
          0x443030,
          [0.024 * leg, 0.115, 0],
          [0.033 * leg, 0.015, leg * 0.024],
          0.022,
        );
        f.box(
          0x2b1d17,
          0.033 * leg,
          0.012,
          0.01 + leg * 0.024,
          0.04,
          0.024,
          0.067,
        );
      }
      f.mesh(feet, mat);
      f.rod(shirt, [0, 0, 0], [0, 0.09, 0], 0.044, 0.05);
      f.orb(0xd99d6d, 0, 0.126, 0.009, 0.035, 0.043, 0.037);
      f.orb(0x63442e, 0, 0.151, 0, 0.045, 0.029, 0.046);
      f.rod(shirt, [-0.037, 0.078, 0], [-0.045, 0.003, 0.05], 0.019);
      f.mesh(waist, mat);
      f.rod(shirt, [0, 0, 0], [0, 0, 0.083], 0.021);
      f.rod(0xb28152, [0, -0.023, 0.079], [0, 0.093, 0.079], 0.009);
      f.box(0x423e37, 0, 0.093, 0.079, 0.035, 0.035, 0.078);
      f.mesh(arm, mat);
      return { side, arm, waist };
    });
    return [{ yard, workers, smoke, ember, x, z }];
  });
  return (time: number, cam: { x: number; z: number; zoom: number }) => {
    for (const { yard, workers, smoke, ember, x, z } of crews) {
      yard.visible =
        Math.hypot(x - cam.x, z - cam.z) < Math.min(31, cam.zoom * 1.7 + 4);
      if (!yard.visible) continue;
      const t = time + x;
      if (ember)
        ember.material.opacity =
          0.77 + 0.13 * Math.sin(t * 7) + 0.1 * Math.cos(t * 13);
      smoke.forEach((p, i) => {
        const f = (t * 0.52 + i / smoke.length) % 1;
        p.position.set(
          0.063 * Math.cos(t + i) + f * f * 0.46,
          0.233 + 1.4 * f,
          0.09 * Math.sin(t * 0.7 + i),
        );
        p.scale.setScalar(0.45 + f * 0.95);
        p.material.opacity = (1 - f) * 0.82;
      });
      for (const { side, arm, waist } of workers) {
        const strike = Math.pow((1 + Math.cos(4.4 * t + side * 1.7)) / 2, 2);
        arm.rotation.x = -1.05 + strike * 1.82;
        waist.rotation.x = 0.12 + strike * 0.44;
      }
    }
  };
}
