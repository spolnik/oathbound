import * as T from "three";
import { hasEffect, type Status } from "../status";
import { ring } from "./effects";

// Keep persistent effects outside the rig so they cannot intercept a tap.
export function conditionAura(scene: T.Scene, scalar: number) {
  const group = new T.Group();
  scene.add(group);
  const frost = new T.Group();
  const ice = new T.MeshPhongMaterial({
    color: 0xb997ff,
    emissive: 0x502e99,
    transparent: true,
    opacity: 0.57,
    depthWrite: false,
    flatShading: true,
    shininess: 85,
  });
  const crystal = new T.OctahedronGeometry(1);
  for (let i = 0; i < 8; i++) {
    const spike = new T.Mesh(crystal, ice);
    const a = (Math.PI * i) / 4;
    spike.position.set(0.48 * Math.cos(a), 0.38, 0.48 * Math.sin(a));
    spike.scale.set(0.19, 0.62 + 0.41 * (i % 3), 0.19);
    spike.rotation.set(0.24 * Math.sin(a), a, -0.25 * Math.cos(a));
    frost.add(spike);
  }
  const shell = new T.Mesh(
    new T.SphereGeometry(1, 28, 18),
    new T.ShaderMaterial({
      name: "aegis",
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `varying float facing;
     void main(){vec4 p=modelViewMatrix*vec4(position,1.); facing=max(0.,dot(normalize(normalMatrix*normal),vec3(0.,0.,1.)));gl_Position=projectionMatrix*p;}`,
      fragmentShader: `varying float facing;
     void main(){float rim=pow(1.-facing,3.);gl_FragColor=vec4(.26,.86,1.,.04+.78*rim);}`,
    }),
  );
  shell.position.y = 1.08;
  shell.scale.set(0.84, 1.26, 0.84);
  const shock = new T.Group();
  const halo = ring(shock, 0.55, 0.035, 0xce79ff);
  halo.position.y = 1.69;
  const filament = new T.MeshBasicMaterial({
    color: 0xe8a9ff,
    transparent: true,
    opacity: 0.9,
    blending: T.AdditiveBlending,
  });
  for (let i = 0; i < 3; i++) {
    const points = Array.from({ length: 11 }, (_, n) => {
      const a = (i * Math.PI * 2) / 3 + 0.18 * n;
      const r = 0.55 + (n % 2) * 0.14;
      return new T.Vector3(
        r * Math.cos(a),
        1.69 - 0.12 * n + 0.07 * Math.sin(n * 2),
        r * Math.sin(a),
      );
    });
    shock.add(
      new T.Mesh(
        new T.TubeGeometry(new T.CatmullRomCurve3(points), 21, 0.013, 4, false),
        filament,
      ),
    );
  }
  group.add(shell, shock, frost);
  // Effects live alongside the rig and must follow its wave visibility.
  group.visible = false;
  return {
    hide() {
      group.visible = false;
    },
    update(pos: T.Vector3, scale: number, statuses: Status[], time: number) {
      shell.visible = hasEffect(statuses, "shield");
      shock.visible = hasEffect(statuses, "shock");
      frost.visible = hasEffect(statuses, "freeze");
      group.visible = shell.visible || shock.visible || frost.visible;
      if (!group.visible) return;
      group.position.copy(pos);
      group.scale.setScalar(scale);
      shock.rotation.y = scalar * time * 3.5;
      shock.position.y = 0.07 * Math.sin(time * scalar * 9);
    },
  };
}
