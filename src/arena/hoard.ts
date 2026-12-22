import { treasureCue } from "../music";
import { ascend } from "./awakened";
import { heirlooms } from "../kingdom/heirlooms";
import { castings, type Casting } from "../gems";
import { graphics } from "../graphics";
import { presentation } from "./finish";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { hallWindows } from "./hallWindows";
import { disposeScene } from "./forge";

function classic(
  canvas: HTMLCanvasElement,
  scene: T.Scene,
  camera: T.OrthographicCamera,
) {
  const gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const display = presentation(gl, "forge", graphics());
  canvas.dataset.backend = "WebGL 2";
  gl.toneMapping = T.ACESFilmicToneMapping;
  gl.toneMappingExposure = 0.83;
  if (gl.extensions.has("EXT_color_buffer_float")) {
    scene.environment = hallWindows();
    scene.environmentIntensity = 0.54;
  }
  return {
    resize: display.resize,
    render() {
      gl.render(scene, camera);
      display.finish();
    },
    dispose() {
      display.dispose();
      gl.dispose();
      if (!gl.getContext().isContextLost()) gl.forceContextLoss();
    },
  };
}
export async function inspect(
  canvas: HTMLCanvasElement,
  key: string,
  signal: AbortSignal,
  awakened: boolean,
  discovery: boolean,
  simple: boolean,
  onLoss: () => void,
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
  const enhanced = mode !== "Performance" && !simple;
  canvas.dataset.graphics = mode;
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
    if (enhanced || m.metalness < 0.7 || mode === "Performance") return;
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
  const sparks = halo?.children.find((child) => child instanceof T.Points);
  stand.add(model);
  scene.add(stand);
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 12);
  camera.position.z = 6;
  let film;
  try {
    if (enhanced) {
      const { relicLight } = await import("./relicLight");
      if (!signal.aborted)
        film = await relicLight(
          canvas,
          scene,
          model,
          camera,
          key,
          mode,
          signal,
          onLoss,
        );
    } else film = classic(canvas, scene, camera);
  } catch (error) {
    console.warn("Treasure lighting unavailable", error);
    disposeScene(scene);
    scene.environment?.dispose();
    onLoss();
    return;
  }
  if (!film || signal.aborted) {
    film?.dispose();
    disposeScene(scene);
    scene.environment?.dispose();
    return;
  }
  const display = film;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let frame = 0,
    previous = 0,
    time = 0,
    phase = reduced ? 1 : 0,
    visible = true;
  let sound = discovery,
    stop: (() => void) | undefined;
  const observer = new ResizeObserver(() => paint());
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) start();
  });
  signal.addEventListener(
    "abort",
    () => {
      observer.disconnect();
      visibility.disconnect();
      cancelAnimationFrame(frame);
      stop?.();
      disposeScene(scene);
      scene.environment?.dispose();
      display.dispose();
    },
    { once: true },
  );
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
  const roll =
    (
      {
        rimewall: 0.06,
        vesper: -0.68,
        sunderspark: -0.61,
        thornwake: -0.57,
      } as Record<string, number>
    )[kind] ?? (sword ? -0.71 : ring ? -0.25 : 0.06);
  let measuredYaw = NaN,
    measuredTilt = NaN;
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
    if (size.x !== w || size.y !== h) {
      size.set(w, h);
      display.resize(w, h);
    }
    const arrival = 1 - (1 - phase) ** 3;
    if (yaw !== measuredYaw || tilt !== measuredTilt) {
      measuredYaw = yaw;
      measuredTilt = tilt;
      stand.rotation.set(pitch + tilt, heading + facing + yaw, roll, "ZXY");
      // Allow for asymmetrical blades and wing tips in each inspection pose.
      stand.updateMatrixWorld(true);
      // Measure the metal, excluding moving sparks.
      if (halo && sparks) halo.remove(sparks);
      box.setFromObject(stand, true);
      if (halo && sparks) halo.add(sparks);
      box.getCenter(center);
      box.getSize(ext);
    }
    stand.rotation.set(
      pitch + tilt + (1 - arrival) * 0.34,
      heading + facing + yaw - (1 - arrival) * 1.57,
      roll + (1 - arrival) * 0.17,
      "ZXY",
    );
    const radius = Math.max(ext.y, (ext.x * h) / w) * 0.554;
    const fit = radius * (zoom ? 0.62 : 1) * (1 + 0.37 * (1 - arrival));
    camera.top = center.y + fit;
    camera.bottom = center.y - fit;
    camera.right = center.x + (fit * w) / h;
    camera.left = center.x - (fit * w) / h;
    camera.updateProjectionMatrix();
    display.render(time, phase);
    const state = phase < 1 ? "arriving" : "ready";
    if (canvas.dataset.reveal !== state) canvas.dataset.reveal = state;
    if (sound && visible && !document.hidden && (phase >= 0.34 || reduced)) {
      sound = false;
      stop = treasureCue(kind);
    }
  }
  let held: number | undefined,
    x = 0,
    y = 0;
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      canvas.setPointerCapture(e.pointerId);
      held = e.pointerId;
      phase = 1;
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
      paint();
    },
    { signal },
  );
  function paint() {
    try {
      draw();
    } catch (error) {
      console.warn("Treasure draw failed", error);
      onLoss();
    }
  }
  function tick(now: number) {
    frame = 0;
    if (signal.aborted || !visible || document.hidden) return;
    const dt = previous ? now - previous : 0;
    if (!previous || dt >= (phase < 1 ? 15 : mode === "Cinematic" ? 24 : 40)) {
      previous = now;
      time += Math.min(0.075, dt / 1000);
      phase = Math.min(1, phase + Math.min(0.075, dt / 1000) / 1.34);
      paint();
    }
    start();
  }
  function start() {
    if (
      !frame &&
      !signal.aborted &&
      visible &&
      !document.hidden &&
      !reduced &&
      (enhanced || halo || phase < 1)
    )
      frame = requestAnimationFrame(tick);
  }
  document.addEventListener(
    "visibilitychange",
    () => {
      previous = 0;
      if (!document.hidden) {
        paint();
        start();
      }
    },
    { signal },
  );
  observer.observe(canvas);
  visibility.observe(canvas);
  paint();
  start();
  return (turn: number | "zoom" | "reset" | "replay") => {
    phase = 1;
    if (turn === "replay") {
      stop?.();
      sound = true;
      phase = reduced ? 1 : 0;
      yaw = tilt = time = previous = 0;
      zoom = false;
      paint();
      start();
      return;
    }
    if (turn === "zoom") zoom = !zoom;
    else if (turn === "reset") {
      zoom = false;
      yaw = 0;
      tilt = 0;
    } else yaw += turn;
    paint();
  };
}
