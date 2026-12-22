import * as T from "three/webgpu";
import {
  atan,
  hash,
  instanceIndex,
  materialColor,
  materialEmissive,
  materialRoughness,
  mix,
  mx_noise_float,
  normalView,
  pass,
  positionLocal,
  positionWorld,
  smoothstep,
  uniform,
  uv,
  vec2,
  vec3,
  vec4,
} from "three/tsl";
import { bloom } from "three/addons/tsl/display/BloomNode.js";
import { resolution, type Preset } from "../graphics";
import { hallWindows } from "./hallWindows";
import { heirloomLight } from "./awakened";

const colors: Record<string, number> = {
  coalheart: 0xff682c,
  signet: 0xff962f,
  reliquary: 0xfab858,
  ashes: 0xfa2443,
  rimewall: 0x61dbff,
  vesper: 0xc2a3ff,
  thornwake: 0x75ed83,
  sunderspark: 0xff492b,
  adder: 0x53fac6,
  polaris: 0x70c5ff,
  solstice: 0xff882c,
  lunette: 0xb39cff,
  vigil: 0x54ddff,
  laurel: 0x70eca8,
};

// Draw the seal in camera space. An inlaid chapter ring, twelve lozenges
// and two fine trails remain circular on both tall and wide screens.
export async function relicLight(
  canvas: HTMLCanvasElement,
  scene: T.Scene,
  model: T.Group,
  camera: T.OrthographicCamera,
  key: string,
  mode: Preset,
  signal: AbortSignal,
  lost: () => void,
) {
  const gl = new T.WebGPURenderer({ canvas, antialias: true, alpha: true });
  let disposed = false;
  const release = () => {
    disposed = true;
    gl.dispose();
  };
  gl.onDeviceLost = () => {
    if (!disposed && !signal.aborted) lost();
  };
  try {
    await gl.init();
    if (signal.aborted) {
      release();
      return;
    }
    canvas.dataset.backend =
      "isWebGPUBackend" in gl.backend ? "WebGPU" : "WebGL 2 fallback";
    gl.toneMapping = T.ACESFilmicToneMapping;
    gl.toneMappingExposure = 0.83;
    const tint = colors[key] ?? heirloomLight[Number(key.slice(9))] ?? 0xffac55;
    const time = uniform(0),
      reveal = uniform(0),
      spark = uniform(0);
    const tone = uniform(new T.Color(tint));
    const aspect = uniform(new T.Vector2(1, 1));
    const scale = uniform(1);
    const backdrop = new T.MeshBasicNodeMaterial({
      depthWrite: false,
      depthTest: false,
    });
    const q = uv().sub(0.5).mul(aspect).mul(2);
    const r = q.length(),
      theta = atan(q.y, q.x);
    const field = q.mul(2.2);
    const curl = mx_noise_float(
      field.add(vec2(time.mul(0.054), time.mul(-0.073))),
    );
    const turbulence = mx_noise_float(
      field.mul(2.6).add(curl.mul(1.7)).add(time.mul(0.094)),
    );
    const smoke = mx_noise_float(
      field.mul(6.6).add(turbulence).sub(time.mul(0.095)),
    );
    const veils = curl
      .mul(0.61)
      .add(turbulence.mul(0.36))
      .add(smoke.mul(0.22))
      .add(0.55)
      .max(0.08);
    const falloff = smoothstep(0.12, 1.28, r).oneMinus();
    const atmosphere = tone
      .mul(veils)
      .mul(falloff)
      .mul(spark.mul(0.2).add(0.115));
    const shade = vec3(0.003, 0.005, 0.012)
      .add(vec3(0.012, 0.015, 0.029).mul(falloff))
      .add(atmosphere);
    const angle = theta.add(time.mul(0.018));
    const radius = r.add(reveal.oneMinus().mul(0.19));
    const edge = (at: number, width: number) =>
      smoothstep(width, width + 0.006, radius.sub(at).abs()).oneMinus();
    const ruler = angle.mul(72).cos().abs().pow(10).mul(edge(0.694, 0.017));
    const ornament = angle
      .mul(6)
      .sin()
      .abs()
      .mul(0.112)
      .add(radius.sub(0.72).abs());
    const jewel = smoothstep(0.018, 0.026, ornament).oneMinus();
    const seal = edge(0.668, 0.001)
      .add(edge(0.72, 0.002))
      .add(edge(0.757, 0.0009).mul(0.46))
      .add(ruler)
      .add(jewel.mul(2.6));
    const glint = theta.mul(2).sub(time.mul(0.49)).cos().add(1).mul(0.5).pow(6);
    const gilding = vec3(1, 0.57, 0.21).mul(
      glint.mul(0.28).add(0.065).add(spark.mul(0.43)),
    );
    const rays = theta
      .mul(20)
      .sin()
      .abs()
      .pow(16)
      .mul(falloff)
      .mul(0.08)
      .mul(spark);
    backdrop.colorNode = shade
      .add(gilding.mul(seal).mul(reveal))
      .add(tone.mul(rays));
    const plane = new T.Mesh(new T.PlaneGeometry(1, 1), backdrop);
    plane.renderOrder = -20;
    plane.frustumCulled = false;
    scene.add(plane);
    // Each ember drifts around the seal with its own lifetime and angular velocity.
    const dust = new T.MeshBasicNodeMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    });
    const i = hash(instanceIndex),
      j = hash(instanceIndex.add(60)),
      h = hash(instanceIndex.add(103));
    const age = time.mul(j.mul(0.16).add(0.08)).add(i).fract();
    const a = h.mul(6.28318).add(time.mul(i.mul(0.15).add(0.04)));
    const orbit = age
      .mul(0.56)
      .add(j.mul(0.77))
      .add(0.29)
      .add(spark.mul(0.135));
    const size = j.pow(4).mul(0.024).add(0.009).mul(spark.add(1));
    dust.positionNode = positionLocal
      .mul(size)
      .add(
        vec3(
          a.cos().mul(orbit),
          a.sin().mul(orbit).add(age.mul(0.21)),
          i.sub(0.5).mul(0.62),
        ),
      );
    dust.colorNode = mix(tone, vec3(1, 0.52, 0.161), j).mul(5.5);
    dust.opacityNode = age
      .mul(Math.PI)
      .sin()
      .pow(2)
      .mul(uv().sub(0.5).length().mul(-2).add(1).max(0).pow(2));
    const swarm = new T.InstancedMesh(
      new T.PlaneGeometry(1, 1.5),
      dust,
      mode === "Cinematic" ? 364 : 182,
    );
    swarm.frustumCulled = false;
    scene.add(swarm);
    // Keep the bevels, stone settings and textured inlays. The narrow heated
    // edge travels in world space so it stays continuous over separate meshes.
    const layers = new Map<
      T.MeshStandardMaterial,
      T.MeshStandardNodeMaterial
    >();
    model.traverse((o) => {
      if (
        !(o instanceof T.Mesh) ||
        !(o.material instanceof T.MeshStandardMaterial)
      )
        return;
      const m = o.material;
      let layer = layers.get(m);
      if (!layer) {
        layer = new T.MeshStandardNodeMaterial();
        T.MeshStandardMaterial.prototype.copy.call(layer, m);
        const p = positionLocal.mul(key === "coalheart" ? 355 : 155);
        const grain = mx_noise_float(p);
        if (m.metalness > 0.69) {
          layer.roughnessNode = materialRoughness
            .add(grain.mul(0.145))
            .clamp(0.19, 0.89);
          layer.colorNode = materialColor.mul(grain.mul(0.135).add(0.93));
        }
        const edge = normalView.z.abs().oneMinus().pow(3);
        const band = positionWorld.y
          .mul(scale)
          .sub(reveal.mul(2.64).sub(1.32))
          .abs();
        const sweep = smoothstep(0.015, 0.144, band).oneMinus().mul(1.62);
        layer.emissiveNode = materialEmissive.add(
          tone.mul(sweep.add(edge.mul(0.15))),
        );
        layers.set(m, layer);
      }
      o.material = layer;
    });
    const strip = new T.DirectionalLight(tint, 1.6);
    scene.add(strip);
    scene.environment = hallWindows();
    scene.environmentIntensity = 0.5;
    const pipeline = new T.RenderPipeline(gl);
    const base = pass(scene, camera),
      source = base.getTextureNode("output");
    const glow = bloom(source, 0.17, 0.22, 1.34);
    pipeline.outputNode = vec4(source.rgb.add(glow.rgb), 1);
    return {
      resize(w: number, h: number) {
        const ratio = resolution(mode, "forge", w, h, window.devicePixelRatio);
        gl.setDrawingBufferSize(w, h, ratio);
        aspect.value.set(w / Math.min(w, h), h / Math.min(w, h));
      },
      render(t: number, phase: number) {
        time.value = t;
        reveal.value = phase;
        spark.value = Math.sin(phase * Math.PI) ** 4;
        const w = camera.right - camera.left,
          h = camera.top - camera.bottom;
        const x = (camera.right + camera.left) * 0.5,
          y = (camera.top + camera.bottom) * 0.5;
        plane.scale.set(w, h, 1);
        plane.position.set(x, y, -4.2);
        swarm.scale.setScalar(Math.min(w, h) * 0.5);
        swarm.position.set(x, y, -0.15);
        scale.value = 2 / h;
        strip.position.set(-2 + 4 * phase, 1.7 + Math.sin(t * 0.73), 0.87);
        strip.intensity = 1.42 + spark.value * 3.1 + Math.sin(t * 1.41) * 0.32;
        pipeline.render();
      },
      dispose() {
        pipeline.dispose();
        glow.dispose();
        base.dispose();
        layers.forEach((_, m) => m.dispose());
        release();
      },
    };
  } catch (error) {
    release();
    throw error;
  }
}
