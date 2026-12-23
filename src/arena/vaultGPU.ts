import * as T from "three/webgpu";
import {
  attribute,
  bumpMap,
  positionView,
  positionWorld,
  cameraProjectionMatrix,
  modelViewMatrix,
  screenSize,
  hash,
  instanceIndex,
  materialColor,
  materialRoughness,
  materialMetalness,
  mx_noise_float,
  normalGeometry,
  normalView,
  pass,
  positionGeometry,
  positionLocal,
  texture,
  uniform,
  uv,
  vec2,
  vec3,
  vec4,
  mix,
  smoothstep,
  float,
} from "three/tsl";
import { bloom } from "three/addons/tsl/display/BloomNode.js";
import type { Preset } from "../graphics";
import { vaultFlame } from "./vaultFlame";
import { renderGateEntrance } from "./gateEntrance";

// Replace shader-only effects before the first frame. Keep the original
// uniform objects so the combat clock, pause and seeking drive both renderers.
function effect(source: T.ShaderMaterial) {
  const u = source.uniforms;
  if (source.name === "dragon-jet") return vaultFlame(source);
  const node = new T.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    side: source.side,
    blending: source.blending,
  });
  node.name = source.name;
  const time = uniform(0).onRenderUpdate(
    () => u.seconds?.value ?? u.time?.value ?? 0,
  );
  const q = uv();
  switch (source.name) {
    case "royal-veil": {
      const phase = uniform(0).onRenderUpdate(() => u.phase.value);
      const alpha = uniform(0).onRenderUpdate(() => u.alpha.value);
      const edge = normalView.dot(positionView.normalize()).abs().oneMinus();
      const band = positionWorld.y.sub(phase.mul(3)).abs().mul(-5).exp();
      const fire = edge.pow(2).add(band.mul(0.45));
      node.depthWrite = true;
      node.colorNode = mix(
        vec3(0.12, 0.026, 0.008),
        vec3(1, 0.64, 0.15),
        fire.mul(1.6).min(1),
      );
      node.opacityNode = alpha
        .mul(positionWorld.y.mul(1.35).clamp(0, 1))
        .mul(fire.mul(0.32).add(0.68));
      break;
    }
    case "aegis":
      node.colorNode = vec3(0.11, 0.76, 1);
      node.opacityNode = normalView.z
        .max(0)
        .oneMinus()
        .pow(3)
        .mul(0.78)
        .add(0.04);
      break;
    case "spell-gem": {
      const core = positionGeometry.y.abs().oneMinus().max(0).pow(3);
      const sheen = normalView.dot(vec3(0.4, 0.1, 0.7).normalize()).abs();
      node.colorNode = uniform(u.tint.value as T.Color)
        .mul(sheen.mul(0.68).add(0.42))
        .add(core.mul(0.42));
      node.opacityNode = uniform(0)
        .onRenderUpdate(() => u.alpha.value)
        .mul(sheen.mul(0.55).add(core.mul(0.36)).add(0.15));
      break;
    }
    case "torch-flame":
    case "torch-smoke": {
      const smoke = source.name === "torch-smoke";
      const p = q
        .mul(vec2(4, 5))
        .sub(vec2(time.mul(0.32), time.mul(smoke ? 1.26 : 3.26)));
      const swirl = mx_noise_float(p.mul(0.55));
      const bank = mx_noise_float(p.add(swirl))
        .mul(0.46)
        .add(mx_noise_float(p.mul(2.2)).mul(0.27))
        .add(0.5);
      const x = q.x.sub(0.5).add(swirl.mul(q.y).mul(0.25)).abs();
      if (smoke) {
        node.colorNode = mix(
          vec3(0.72, 0.19, 0.04),
          vec3(0.08, 0.11, 0.14),
          smoothstep(0.04, 0.44, q.y),
        );
        node.opacityNode = smoothstep(0.02, q.y.mul(0.35).add(0.15), x)
          .oneMinus()
          .mul(smoothstep(0, 0.14, q.y))
          .mul(smoothstep(0.46, 1, q.y).oneMinus())
          .mul(bank)
          .mul(0.58);
      } else {
        const strength = float(1.05)
          .sub(x.mul(2.5))
          .sub(q.y.mul(1.55))
          .add(bank.sub(0.38).mul(1.25))
          .clamp(0, 1)
          .mul(smoothstep(0, 0.13, q.y))
          .mul(smoothstep(0.6, 0.95, q.y).oneMinus());
        node.colorNode = vec3(
          3.2,
          strength.pow(2).mul(1.25).add(0.13),
          strength.pow(5).mul(0.6),
        );
        node.opacityNode = strength;
      }
      break;
    }
    case "cave-mist": {
      const world = positionGeometry.xy;
      const r = world.mul(vec2(0.79, 1.14)).length();
      const p = world.mul(vec2(0.56, 1.26)).sub(vec2(0.18, 0.034).mul(time));
      const gust = mx_noise_float(p.mul(0.58).add(time.mul(0.055)));
      const n = mx_noise_float(p.add(gust))
        .mul(0.52)
        .add(mx_noise_float(p.mul(2.2)).mul(0.24))
        .add(0.5);
      node.colorNode = uniform(u.glow.value as T.Color);
      node.opacityNode = smoothstep(2.15, 5.94, r)
        .mul(smoothstep(8, 12, r).oneMinus())
        .mul(smoothstep(0.15, 0.83, n))
        .mul(0.087);
      break;
    }
    default:
      throw Error("Unsupported vault effect " + source.name);
  }
  return node;
}

function embers(
  seconds: ReturnType<typeof clock>,
  cinematic: boolean,
  dark: boolean,
) {
  const m = new T.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const a = hash(instanceIndex),
    b = hash(instanceIndex.add(60)),
    h = hash(instanceIndex.add(134));
  const age = h.add(seconds.mul(a.mul(0.18).add(0.13))).fract();
  const x = a
    .sub(0.5)
    .mul(18)
    .add(age.mul(1.2))
    .add(age.mul(5).add(b.mul(6)).sin().mul(0.36));
  const z = b
    .sub(0.5)
    .mul(15)
    .add(age.mul(6).add(h.mul(8)).sin().mul(0.53));
  const size = h.mul(0.038).add(0.029);
  m.positionNode = positionLocal.mul(size).add(vec3(x, age.mul(6), z));
  m.colorNode = dark
    ? mix(vec3(0.42, 0.12, 2), vec3(2.4, 0.82, 4.2), b)
    : mix(vec3(2, 0.13, 0.01), vec3(5, 1.4, 0.15), b);
  m.opacityNode = age
    .mul(Math.PI)
    .sin()
    .mul(smoothstep(0.1, 0.5, uv().sub(0.5).length()).oneMinus())
    .mul(
      smoothstep(1.7, 6, vec2(x.mul(0.74), z).length())
        .mul(0.67)
        .add(0.18),
    );
  const dust = new T.InstancedMesh(
    new T.PlaneGeometry(1, 2),
    m,
    cinematic ? 740 : 390,
  );
  dust.frustumCulled = false;
  return dust;
}
const clock = () => uniform(0);
type Chambers = ReturnType<typeof import("./field").fieldFloor>["chambers"];
function surface(
  m: T.MeshStandardMaterial,
  time: ReturnType<typeof clock>,
  route?: Chambers,
) {
  const layer = new T.MeshStandardNodeMaterial();
  T.MeshStandardMaterial.prototype.copy.call(layer, m);
  if (m.name === "battle-floor") {
    const dark = m.map?.name === "obsidian";
    let base = materialColor.rgb;
    if (route && m.map) {
      // The ground follows the formation. Sample the three chambers in
      // the same scrolling UV space on both sides of each threshold.
      const axis = uniform(route.axis);
      const at = uv().mul(uniform(m.map.repeat)).add(uniform(m.map.offset));
      const distance = at.dot(axis);
      const path = texture(route.approach, at).rgb;
      const gate = texture(route.gate, at.sub(axis)).rgb;
      let road = mix(path, gate, smoothstep(0.949, 1.051, distance));
      if (dark) road = mix(road, road.bgr, vec3(0.55, 0.28, 1));
      base = mix(road, base, smoothstep(1.949, 2.051, distance));
      layer.normalNode = bumpMap(
        base.dot(vec3(0.24, 0.62, 0.14)),
        float(m.bumpScale),
      );
    }
    const edge = positionGeometry.xy.mul(vec2(0.9, 1.3)).length();
    const vein = smoothstep(0.04, 0.27, base.r.sub(base.b)).mul(
      smoothstep(0.055, 0.32, base.g),
    );
    const lava = smoothstep(0.105, 0.62, base.r.sub(base.g.mul(1.6)));
    const pulse = positionGeometry.y
      .add(time.mul(2.7))
      .sin()
      .mul(0.42)
      .add(1.54);
    if (dark) {
      const seam = smoothstep(0.029, 0.31, base.b.sub(base.r.max(base.g)));
      const glow = time
        .mul(1.9)
        .add(positionGeometry.y)
        .sin()
        .mul(0.63)
        .add(1.1);
      layer.emissiveNode = vec3(0.55, 0.12, 1).mul(seam).mul(glow);
    } else
      layer.emissiveNode = vec3(1, 0.14, 0.012)
        .mul(lava)
        .mul(pulse)
        .add(vec3(0.18, 0.097, 0.022).mul(vein));
    layer.roughnessNode = materialRoughness
      .sub(vein.mul(0.13))
      .clamp(0.47, 0.95);
    layer.metalnessNode = vein.mul(0.35);
    layer.colorNode = base
      .mul(smoothstep(3.2, 8.35, edge).mul(-0.34).add(0.63))
      .mul(smoothstep(7, 15, edge).mul(-0.85).add(1));
  } else if (m.userData.obsidian && m.map) {
    // Match the WebGL scale relief without reintroducing red pigment.
    const relief = texture(m.map).rgb.dot(vec3(0.69, 0.24, 0.07));
    layer.colorNode = uniform(m.color).mul(relief.mul(1.9).add(0.16));
  } else if (m.name === "cliff" && m.map) {
    const face = normalGeometry.abs().pow(4);
    const blend = face.div(face.x.add(face.y).add(face.z).max(0.001));
    const coord = positionGeometry.mul(0.235);
    const map = texture(m.map);
    const rock = map
      .sample(coord.yz)
      .rgb.mul(blend.x)
      .add(map.sample(coord.xz).rgb.mul(blend.y))
      .add(map.sample(coord.xy).rgb.mul(blend.z));
    layer.map = null;
    layer.bumpMap = null;
    layer.colorNode = rock
      .mul(uniform(m.color))
      .mul(smoothstep(-0.1, 1.3, positionGeometry.y).mul(0.32).add(0.44));
  } else {
    const polish = smoothstep(
      0.04,
      0.53,
      materialColor.rgb.dot(vec3(0.27, 0.65, 0.08)),
    );
    layer.roughnessNode = materialRoughness
      .add(0.088)
      .sub(polish.mul(0.223))
      .clamp(0.24, 0.8);
    layer.metalnessNode = materialMetalness
      .add(polish.mul(0.18))
      .sub(0.054)
      .clamp(0, 0.94);
  }
  return layer;
}

// WebGPU point primitives are one pixel. Expand the battle's existing
// positions as instanced quads and preserve screen vs world particle sizes.
function sparkQuads(points: T.Points, m: T.PointsMaterial) {
  const base = new T.PlaneGeometry(1, 1);
  const geo = new T.InstancedBufferGeometry();
  geo.setIndex(base.index);
  geo.setAttribute("position", base.attributes.position);
  geo.setAttribute("uv", base.attributes.uv);
  const positions = points.geometry.getAttribute("position");
  const centers = new T.InstancedBufferAttribute(
    new Float32Array(positions.count * 3),
    3,
  );
  geo.setAttribute("sparkCenter", centers);
  const mat = new T.NodeMaterial();
  mat.transparent = true;
  mat.blending = m.blending;
  mat.depthWrite = false;
  const size = uniform(m.size),
    opacity = uniform(m.opacity);
  const start = modelViewMatrix.mul(vec4(attribute("sparkCenter", "vec3"), 1));
  const clip = cameraProjectionMatrix.mul(start);
  // A fixed pixel diameter must survive the perspective divide. World
  // particles use the viewport height and lose size with distance.
  const scale = m.sizeAttenuation
    ? size.mul(screenSize.y)
    : size.mul(2).mul(clip.w);
  mat.vertexNode = clip.add(
    vec4(positionGeometry.xy.mul(scale).div(screenSize), 0, 0),
  );
  mat.fragmentNode = vec4(uniform(m.color), opacity).mul(
    m.map ? texture(m.map) : vec4(1),
  );
  const mesh = new T.Mesh(geo, mat);
  mesh.frustumCulled = false;
  points.parent!.add(mesh);
  points.removeFromParent();
  return {
    mesh,
    update() {
      mesh.visible = points.visible && points.geometry.drawRange.count > 0;
      if (!mesh.visible) return;
      mesh.position.copy(points.position);
      mesh.rotation.copy(points.rotation);
      mesh.scale.copy(points.scale);
      size.value = m.size;
      opacity.value = m.opacity;
      centers.array.set(positions.array);
      centers.needsUpdate = true;
      geo.instanceCount = Math.min(
        points.geometry.drawRange.count,
        positions.count,
      );
    },
    dispose() {
      points.geometry.dispose();
      m.dispose();
    },
  };
}

export type VaultGPU = Awaited<ReturnType<typeof vaultGPU>>;
export async function vaultGPU(canvas: HTMLCanvasElement, lost: () => void) {
  const renderer = new T.WebGPURenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  let closed = false;
  const time = clock();
  const originals = new Set<T.Material>();
  const sparks: ReturnType<typeof sparkQuads>[] = [];
  let draw: () => void, release: (() => void) | undefined;
  let failed = false;
  function recover() {
    if (closed || failed) return;
    failed = true;
    lost();
  }
  renderer.onDeviceLost = recover;
  try {
    await renderer.init();
    if (!("isWebGPUBackend" in renderer.backend))
      throw Error("Native adapter unavailable");
  } catch (e) {
    renderer.dispose();
    throw e;
  }
  return {
    renderer,
    async firstFrameReady() {
      if (closed || failed) return false;
      // Three submits the initial materials and light probes with the first
      // draw. Only wait here, never between animation frames.
      const backend = renderer.backend as T.WebGPUBackend & {
        device: { queue: { onSubmittedWorkDone(): Promise<void> } };
      };
      await backend.device.queue.onSubmittedWorkDone();
      return !closed && !failed;
    },
    prepare(
      scene: T.Scene,
      camera: T.Camera,
      mode: Preset,
      route?: Chambers,
      guards: T.Object3D[] = [],
    ) {
      // Submit rare effect layouts once during first paint, in the real
      // lighting and bloom pass. These probes are beyond the far plane and
      // share the effect buffers, so they cannot appear or advance combat.
      const probes = new T.Group();
      probes.position.y = -1000;
      function prime(mesh: T.Mesh | T.LineSegments) {
        const sample =
          mesh instanceof T.LineSegments
            ? new T.LineSegments(mesh.geometry, mesh.material)
            : mesh instanceof T.InstancedMesh
              ? new T.InstancedMesh(mesh.geometry, mesh.material, 1)
              : new T.Mesh(mesh.geometry, mesh.material);
        if (
          sample instanceof T.InstancedMesh &&
          mesh instanceof T.InstancedMesh
        )
          sample.instanceMatrix = mesh.instanceMatrix;
        sample.frustumCulled = false;
        probes.add(sample);
      }
      const layers = new Map<
        T.MeshStandardMaterial,
        T.MeshStandardNodeMaterial
      >();
      const effects = new Map<T.ShaderMaterial, ReturnType<typeof effect>>();
      const torches: T.Mesh[] = [];
      let dark = false;
      let stream: T.Points | undefined;
      const sprites: T.Points<T.BufferGeometry, T.PointsMaterial>[] = [];
      scene.traverse((obj) => {
        if (obj instanceof T.LineSegments) prime(obj);
        if (!(obj instanceof T.Mesh || obj instanceof T.Points)) return;
        if (
          obj instanceof T.Mesh &&
          (obj.name === "blade-trail" ||
            obj.name === "basalt-chip" ||
            obj.name === "spell-circle")
        )
          prime(obj);
        const m = obj.material;
        if (obj instanceof T.Points && m instanceof T.PointsMaterial)
          sprites.push(obj as T.Points<T.BufferGeometry, T.PointsMaterial>);
        if (m instanceof T.ShaderMaterial) {
          if (m.name === "cave-motes" && obj instanceof T.Points) {
            stream = obj;
            return;
          }
          if (!effects.has(m)) effects.set(m, effect(m));
          obj.material = effects.get(m)!;
          if (m.name === "spell-gem" && obj instanceof T.InstancedMesh)
            prime(obj);
          if (m.name === "dragon-jet" && obj instanceof T.Mesh) {
            obj.geometry.instanceCount = 1;
            prime(obj);
          }
          if (
            (m.name === "torch-flame" || m.name === "torch-smoke") &&
            obj instanceof T.Mesh
          )
            torches.push(obj);
          originals.add(m);
        } else if (
          m instanceof T.MeshStandardMaterial &&
          (m.name === "battle-floor" ||
            m.name === "cliff" ||
            m.userData.obsidian ||
            /^(Plate|Cuirass|Honed|Gorget|Spaulder|Harness)/.test(m.name))
        ) {
          if (m.userData.obsidian) dark = true;
          if (!layers.has(m)) layers.set(m, surface(m, time, route));
          obj.material = layers.get(m)!;
          originals.add(m);
        }
      });
      for (const points of sprites)
        sparks.push(sparkQuads(points, points.material));
      if (stream) {
        stream.removeFromParent();
        stream.geometry.dispose();
        if (!Array.isArray(stream.material)) stream.material.dispose();
        scene.add(embers(time, mode === "Cinematic", dark));
      }
      for (const { mesh } of sparks) {
        mesh.geometry.instanceCount = 1;
        prime(mesh);
      }
      scene.add(probes);
      const pipeline = new T.RenderPipeline(renderer);
      const main = pass(scene, camera);
      const source = main.getTextureNode("output");
      // The composite evaluates source first. Read its HDR texture directly
      // in bloom's nested high-pass render. Passing the scene node here
      // would dispatch the entire battlefield a second time per pose.
      const halo = bloom(
        texture(main.getTexture("output")),
        mode === "Cinematic" ? 0.24 : 0.15,
        0.23,
        1.29,
      );
      // Turn changes and manual seeking can issue two draws in one display frame.
      main.updateBeforeType = T.NodeUpdateType.RENDER;
      halo.updateBeforeType = T.NodeUpdateType.RENDER;
      pipeline.outputNode = vec4(source.rgb.add(halo.rgb), 1);
      draw = () => {
        try {
          renderGateEntrance(guards, torches, () => pipeline.render());
        } finally {
          probes.removeFromParent();
        }
        draw = () => pipeline.render();
      };
      release = () => {
        pipeline.dispose();
        halo.dispose();
        main.dispose();
      };
    },
    render(t: number) {
      if (closed || failed) return;
      try {
        time.value = t;
        for (const s of sparks) s.update();
        draw();
      } catch (error) {
        console.warn("Switching the vault to WebGL 2", error);
        recover();
      }
    },
    dispose() {
      if (closed) return;
      closed = true;
      release?.();
      for (const s of sparks) s.dispose();
      for (const m of originals) m.dispose();
      renderer.dispose();
    },
  };
}
