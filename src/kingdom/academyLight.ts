import * as T from "three/webgpu";
import {
  mix,
  vec2,
  vec3,
  vec4,
  uniform,
  uv,
  mx_noise_float,
  instanceIndex,
  hash,
  positionLocal,
  pass,
  smoothstep,
} from "three/tsl";
import { bloom } from "three/addons/tsl/display/BloomNode.js";

// A single GPU-driven particle draw. No per-frame instance uploads.
// A low-frequency cloud field bends the finer ribbons behind the roof.
export function lanternLight(
  renderer: T.WebGPURenderer,
  scene: T.Scene,
  camera: T.OrthographicCamera,
  tint: number,
) {
  const clock = uniform(0),
    glow = uniform(new T.Color(tint));
  const mist = new T.MeshBasicNodeMaterial({
    depthWrite: false,
    depthTest: false,
  });
  const q = uv().sub(0.5),
    p = q.mul(4);
  const drift = vec2(clock.mul(-0.073), clock.mul(-0.032));
  const cloud = mx_noise_float(p.add(drift));
  const fine = mx_noise_float(p.mul(2.9).add(cloud).add(drift.mul(1.67)));
  const wisp = mx_noise_float(p.mul(7).add(fine).add(drift.mul(3.2)));
  const plume = cloud
    .add(fine.mul(0.51))
    .add(wisp.mul(0.19))
    .add(0.44)
    .max(0.08);
  const falloff = smoothstep(0.04, 0.57, q.length()).oneMinus();
  const strength = plume.mul(0.36).add(0.12).mul(falloff);
  mist.colorNode = mix(
    vec3(0.002, 0.005, 0.014),
    glow.mul(0.47).add(0.02),
    strength,
  );
  const plane = new T.Mesh(
    new T.PlaneGeometry(camera.right * 2, camera.top * 2),
    mist,
  );
  plane.position.copy(camera.position);
  plane.quaternion.copy(camera.quaternion);
  plane.translateZ(-20);
  plane.renderOrder = -2;
  scene.add(plane);
  const flecks = new T.MeshBasicNodeMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const seed = hash(instanceIndex),
    speed = hash(instanceIndex.add(456)),
    phase = seed.mul(78).add(clock.mul(0.16));
  const life = seed.add(clock.mul(speed.mul(0.18).add(0.045))).fract();
  const spread = speed.mul(1.36).add(0.99);
  const x = phase.cos().mul(spread).add(life.mul(1.15)).sub(0.44);
  const y = life.mul(4.6).sub(0.21);
  const z = phase.sin().mul(spread);
  flecks.positionNode = positionLocal
    .mul(speed.mul(0.034).add(0.016))
    .add(vec3(x, y, z));
  const flare = life
    .mul(Math.PI)
    .sin()
    .pow(2)
    .mul(uv().sub(0.5).length().mul(-2).add(1).max(0).pow(2));
  flecks.colorNode = mix(
    glow,
    vec3(1, 0.52, 0.11),
    hash(instanceIndex.add(53)),
  ).mul(5);
  flecks.opacityNode = flare;
  const sparks = new T.InstancedMesh(new T.PlaneGeometry(1, 1.8), flecks, 225);
  sparks.frustumCulled = false;
  scene.add(sparks);
  const pipeline = new T.RenderPipeline(renderer);
  const base = pass(scene, camera);
  const source = base.getTextureNode("output");
  const halo = bloom(source, 0.45, 0.45, 0.83);
  const color = source.rgb.add(halo.rgb);
  pipeline.outputNode = vec4(color, 1);
  return {
    render(t: number) {
      clock.value = t;
      pipeline.render();
    },
    dispose() {
      pipeline.dispose();
      halo.dispose();
      base.dispose();
    },
  };
}
