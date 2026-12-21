import { ascend } from "./awakened";
import { heirlooms } from "../kingdom/heirlooms";
import { castings, type Casting } from "../gems";
import { graphics } from "../graphics";
import { presentation } from "./finish";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { hallWindows } from "./hallWindows";
import { disposeScene } from "./forge";

export async function inspect(
  canvas: HTMLCanvasElement,
  key: string,
  signal: AbortSignal,
  awakened = false,
) {
  const { scene: model } = await new GLTFLoader().loadAsync(
    "/hoard/" + key + ".glb",
  );
  if (signal.aborted) {
    disposeScene(model);
    return;
  }
  canvas.dataset.awakened = String(awakened);
  const mode = graphics();
  const heirloom = key.startsWith("heirloom-")
    ? heirlooms[Number(key.slice(9))]
    : undefined;
  const kind = heirloom?.[1] ?? key;
  const sword = kind === "coalheart",
    ring = kind === "signet" || castings[key as Casting]?.slot === 7;
  const scene = new T.Scene();
  const stand = new T.Group();
  const bounds = new T.Box3().setFromObject(model);
  model.position.sub(bounds.getCenter(new T.Vector3()));
  // Small hammer marks stay on the casting as it turns. Keep cut stones smooth.
  model.traverse((o) => {
    if (
      !(o instanceof T.Mesh) ||
      !(o.material instanceof T.MeshStandardMaterial)
    )
      return;
    const m = o.material;
    m.side = T.DoubleSide;
    if (m.metalness < 0.7 || mode === "Performance") return;
    m.onBeforeCompile = (shader) => {
      shader.vertexShader =
        "varying vec3 casting;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\n casting=position;",
        );
      shader.fragmentShader =
        `varying vec3 casting;
      float pits(vec3 p) {
        vec3 h=fract(p*.1031);
        h+=dot(h,h.yzx+33.33);
        return fract((h.x+h.y)*h.z);
      }
      float grain(vec3 p){
        vec3 i=floor(p),t=smoothstep(vec3(0.),vec3(1.),fract(p));
        vec3 x=vec3(1,0,0),y=x.yxz,z=x.yzx;
        return mix(mix(mix(pits(i),pits(i+x),t.x),mix(pits(i+y),pits(i+y+x),t.x),t.y),
            mix(mix(pits(i+z),pits(i+x+z),t.x),mix(pits(i+y+z),pits(i+y+x+z),t.x),t.y),t.z);
      }
      ` +
        shader.fragmentShader
          .replace(
            "#include <roughnessmap_fragment>",
            `
        #include <roughnessmap_fragment>
        vec3 p=casting*${sword ? "355." : "155."};
        float grit=grain(p);
        float age=grain(p*0.066)+grit*.56;
        roughnessFactor+=.28*(grit-.38);
        diffuseColor.rgb*=1.-.53*smoothstep(.72,1.46,age);
      `,
          )
          .replace(
            "#include <normal_fragment_maps>",
            `
        #include <normal_fragment_maps>
        normal=normalize(normal+vec3(dFdx(grit),dFdy(grit),0.)*.14);
      `,
          );
    };
  });
  const halo =
    awakened && heirloom ? ascend(model, Number(key.slice(9))) : undefined;
  stand.add(model);
  scene.add(stand);
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 12);
  camera.position.z = 6;
  const gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const observer = new ResizeObserver(draw);
  signal.addEventListener(
    "abort",
    () => {
      observer.disconnect();
      disposeScene(scene);
      scene.environment?.dispose();
      display.dispose();
      gl.dispose();
      if (!gl.getContext().isContextLost()) gl.forceContextLoss();
    },
    { once: true },
  );
  const display = presentation(gl, "forge", mode);
  gl.toneMapping = T.ACESFilmicToneMapping;
  gl.toneMappingExposure = 0.83;
  if (gl.extensions.has("EXT_color_buffer_float")) {
    scene.environment = hallWindows();
    scene.environmentIntensity = 0.54;
  }
  scene.add(new T.HemisphereLight(0xffe6d9, 0x684d4b, 0.85));
  for (const [color, power, x, y, z] of [
    [0xffdcc4, 3.8, -3, 4, 3],
    [0xff8029, 3.3, 1, -3, 0],
    [0xd0eeff, 5, 4, 3, -2],
    [0xeafeff, 1.3, 3, 1, 4],
  ]) {
    const light = new T.DirectionalLight(color, power);
    light.position.set(x, y, z);
    scene.add(light);
  }
  let yaw = 0,
    tilt = 0,
    zoom = false;
  const size = new T.Vector2();
  const angles: Record<string, [number, number]> = {
    rimewall: [0.482, 0.06],
    vesper: [1.02, -0.68],
    sunderspark: [0.77, -0.61],
    thornwake: [0.866, -0.57],
  };
  const [span, roll] =
    angles[kind] ??
    (sword ? [0.577, -0.71] : ring ? [1.32, -0.25] : [1.55, 0.06]);
  const pitch = ring ? (heirloom ? -0.51 : 0.56) : 0.088;
  const heading = ring ? (heirloom ? -0.32 : -0.59) : -0.29;
  const facing = heirloom && kind === "thornwake" ? Math.PI : 0;
  const box = new T.Box3(),
    center = new T.Vector3(),
    ext = new T.Vector3();
  function draw() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h || signal.aborted) return;
    gl.getSize(size);
    if (size.x !== w || size.y !== h) display.resize(w, h);
    stand.rotation.set(pitch + tilt, heading + facing + yaw, roll, "ZXY");
    let radius = span * Math.max(1, h / w);
    if (heirloom) {
      // Allow for asymmetrical blades and wing tips in each inspection pose.
      stand.updateMatrixWorld(true);
      // Measure the metal, excluding moving sparks.
      if (halo) model.remove(halo);
      box.setFromObject(stand, true);
      if (halo) model.add(halo);
      box.getCenter(center);
      box.getSize(ext);
      radius = Math.max(ext.y, (ext.x * h) / w) * 0.554;
    }
    const fit = radius * (zoom ? 0.62 : 1);
    camera.top = center.y + fit;
    camera.bottom = center.y - fit;
    camera.right = center.x + (fit * w) / h;
    camera.left = center.x - (fit * w) / h;
    camera.updateProjectionMatrix();
    gl.render(scene, camera);
    display.finish();
  }
  let held: number | undefined,
    x = 0,
    y = 0;
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      canvas.setPointerCapture(e.pointerId);
      held = e.pointerId;
      x = e.clientX;
      y = e.clientY;
    },
    { signal },
  );
  canvas.addEventListener(
    "lostpointercapture",
    () => {
      held = undefined;
    },
    { signal },
  );
  canvas.addEventListener(
    "pointermove",
    (e) => {
      if (held !== e.pointerId) return;
      yaw += (e.clientX - x) * 0.019;
      tilt = T.MathUtils.clamp(tilt + (e.clientY - y) * 0.012, -1.3, 1.1);
      x = e.clientX;
      y = e.clientY;
      draw();
    },
    { signal },
  );
  if (halo && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const timer = setInterval(() => {
      if (!document.hidden && canvas.isConnected && canvas.clientWidth) {
        gl.render(scene, camera);
        display.finish();
      }
    }, 50);
    signal.addEventListener("abort", () => clearInterval(timer), {
      once: true,
    });
  }
  observer.observe(canvas);
  draw();
  return (turn: number | "zoom" | "reset") => {
    if (turn === "zoom") zoom = !zoom;
    else if (turn === "reset") {
      zoom = false;
      yaw = 0;
      tilt = 0;
    } else yaw += turn;
    draw();
  };
}
