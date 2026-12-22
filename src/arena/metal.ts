import * as T from "three";

// The armor atlases bake polished ornament into the same texture as the
// darker field. Recover a continuous polish mask from the untinted sample.
// Keep the map attached to the rig when the player recolors a plate.
export function burnish(m: T.MeshStandardMaterial) {
  if (
    !m.map ||
    m.metalness < 0.4 ||
    !/^(Plate|Cuirass|Honed|Gorget|Spaulder|Harness)/.test(m.name)
  )
    return;
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <metalnessmap_fragment>",
      `
      #include <metalnessmap_fragment>
      #ifdef USE_MAP
        float shine=dot(sampledDiffuseColor.rgb,vec3(.27,.65,.08));
        float burnished=smoothstep(.04,.53,shine);
        // Tarnish diffuses the reflection in recesses. Bright edges catch
        // narrow streaks. Fade the detail before subpixel edges sparkle.
        float coverage=1.-smoothstep(.085,.45,fwidth(shine));
        roughnessFactor=clamp(roughnessFactor+.088-.223*burnished*coverage,.24,.8);
        metalnessFactor=clamp(metalnessFactor+(.18*burnished-.054)*coverage,0.,.94);
      #endif
    `,
    );
  };
}

// A small HDR sky for the moving reflections on armor, blades and masonry.
// High windows admit a cool key while fire catches lower edges in the hall.
// It only supplies lighting. The actual field and horizon remain visible.
export function skyLight(
  scene: T.Scene,
  gl: T.WebGLRenderer | import("three/webgpu").WebGPURenderer,
  night: boolean,
  fire: boolean,
) {
  if (
    gl instanceof T.WebGLRenderer &&
    !gl.extensions.has("EXT_color_buffer_float")
  )
    return;
  const w = 256,
    h = 128;
  const data = new Float32Array(w * h * 4);
  const sky = new T.Color(night ? 0x879bd8 : 0xaac6f4);
  const sun = new T.Color(fire ? 0xff7a31 : night ? 0xc0e2ff : 0xffe6ba);
  const c = new T.Color();
  for (let x = 0; x < w; x++) {
    const a = (x * Math.PI * 2) / w,
      wall =
        0.55 +
        0.05 * Math.sin(5 * a) +
        0.02 * Math.cos(23 * a) +
        (x % 12 < 5 ? 0.024 : 0);
    for (let y = 0; y < h; y++) {
      const v = y / h;
      const high = v > wall;
      c.copy(sky).multiplyScalar(
        high ? (night ? 0.2 : 0.8) * (0.58 + v) : 0.065,
      );
      if (high) {
        const line = Math.exp(-((v - 0.7) ** 2) * 550);
        const key = Math.pow(Math.max(0, Math.cos(a + 0.86)), 54);
        const light = line * (key * 7 + (x % 15 < 3 ? 1.64 : 0));
        c.r += sun.r * light;
        c.g += sun.g * light;
        c.b += sun.b * light;
      } else if (v > 0.41 && v < wall - 0.021 && (x + 5) % 27 < 2) {
        c.setRGB(fire ? 6 : 2.9, fire ? 1 : 0.92, 0.18);
      }
      c.toArray(data, 4 * (x + y * w));
      data[4 * (x + y * w) + 3] = 1;
    }
  }
  const map = new T.DataTexture(data, w, h, T.RGBAFormat, T.FloatType);
  map.mapping = T.EquirectangularReflectionMapping;
  map.needsUpdate = true;
  scene.environment = map;
  scene.environmentIntensity = night ? 0.29 : 0.21;
}
