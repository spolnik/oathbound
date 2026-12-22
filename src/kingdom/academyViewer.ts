import * as T from "three";
import { buildPlot, type Animation } from "./architecture";
import { disposeScene } from "../arena/forge";
import type { Path } from "./traditions";

// Isolated inspection camera. Keep the kingdom and its main renderer alive.
export async function inspectAcademy(
  canvas: HTMLCanvasElement,
  city: number,
  district: Path,
  level: number,
  signal: AbortSignal,
  classic = false,
  lit = false,
  recovery?: { forceWebGL: boolean; lost: () => void },
) {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 60),
    root = new T.Group();
  const animations: Animation[] = [];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const stone = await new T.TextureLoader().loadAsync("/masonry.webp");
  if (signal.aborted) {
    stone.dispose();
    return;
  }
  stone.wrapS = stone.wrapT = T.MirroredRepeatWrapping;
  stone.colorSpace = T.SRGBColorSpace;
  const settings = { canvas, antialias: true, alpha: true };
  let renderer:
    T.WebGLRenderer | import("three/webgpu").WebGPURenderer | undefined;
  let lighting:
    ReturnType<typeof import("./academyLight").lanternLight> | undefined;
  let frame = 0,
    stopped = false;
  function dispose() {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(frame);
    lighting?.dispose();
    disposeScene(scene);
    stone.dispose();
    renderer?.dispose();
  }
  try {
    const gold = 0xe5b573,
      tint = district === "civic" ? 0x6eedff : 0xff7842;
    if (classic) renderer = new T.WebGLRenderer(settings);
    else {
      const { WebGPURenderer } = await import("three/webgpu");
      if (signal.aborted) {
        dispose();
        return;
      }
      const gpu = new WebGPURenderer({
        ...settings,
        forceWebGL: recovery?.forceWebGL ?? false,
      });
      renderer = gpu;
      if (recovery)
        gpu.onDeviceLost = () => {
          if (!stopped && !signal.aborted) recovery.lost();
        };
      await gpu.init();
    }
    if (signal.aborted) {
      dispose();
      return;
    }
    const backend =
      renderer instanceof T.WebGLRenderer
        ? "WebGL 2"
        : "isWebGPUBackend" in renderer.backend
          ? "WebGPU"
          : "WebGL 2 fallback";
    renderer.setSize(520, 536, false);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    buildPlot(root, { id: 4, level, district }, city, stone, animations);
    const box = new T.Box3().setFromObject(root);
    const height = box.max.y;
    const r = Math.max(2.12, height * 0.57 + 0.44);
    camera.left = -r;
    camera.right = r;
    camera.top = (r * 536) / 520;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    camera.position.set(0, 5.8, 11);
    camera.lookAt(0, height * 0.46, 0);
    const sun = new T.DirectionalLight(0xffe6bf, 3.8);
    sun.position.set(-4, 7, 5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.normalBias = 0.007;
    const rim = new T.DirectionalLight(tint, 3.5);
    rim.position.set(3, 3, -4);
    const fire = new T.PointLight(0xff9a41, 1.3, 1.65);
    fire.position.set(0, 0.54, 1.28);
    root.add(fire);
    scene.add(root, sun, rim, new T.HemisphereLight(0xc3deff, 0x936a53, 1.55));
    const base = new T.Mesh(
      new T.CylinderGeometry(1.46, 1.52, 0.17, 64),
      new T.MeshStandardMaterial({ color: 0x35404d, roughness: 0.65 }),
    );
    base.receiveShadow = true;
    base.position.y = -0.09;
    root.add(base);
    for (const radius of [1.32, 1.435]) {
      const ring = new T.Mesh(
        new T.TorusGeometry(radius, 0.016, 8, 90),
        new T.MeshStandardMaterial({
          color: gold,
          metalness: 0.55,
          roughness: 0.26,
        }),
      );
      ring.rotation.x = Math.PI / 2;
      root.add(ring);
    }
    if (lit && !(renderer instanceof T.WebGLRenderer)) {
      const { lanternLight } = await import("./academyLight");
      if (signal.aborted) {
        dispose();
        return;
      }
      lighting = lanternLight(renderer, scene, camera, tint);
      sun.intensity = 2.65;
      rim.intensity = 5.8;
      const beacon = new T.PointLight(tint, 2.4, 2.65);
      beacon.position.set(0, height * 0.85, 1);
      root.add(beacon);
      animations.push((t) => {
        beacon.intensity = 1.1 + 0.23 * Math.sin(t * 1.6);
      });
    }
    let grab: number | undefined,
      yaw = -0.48;
    canvas.addEventListener(
      "pointerdown",
      (e) => {
        canvas.setPointerCapture(e.pointerId);
        grab = e.clientX;
      },
      { signal },
    );
    canvas.addEventListener(
      "pointermove",
      (e) => {
        if (grab !== undefined) {
          yaw += (e.clientX - grab) * 0.018;
          grab = e.clientX;
        }
      },
      { signal },
    );
    canvas.addEventListener(
      "lostpointercapture",
      () => {
        grab = undefined;
      },
      { signal },
    );
    const start = performance.now();
    function draw(now: number) {
      if (stopped) return;
      if (!reduced) frame = requestAnimationFrame(draw);
      if (canvas.dataset.paused || document.hidden) return;
      const t = reduced ? 0 : (now - start) * 0.001;
      root.rotation.y = yaw + Math.sin(t * 0.44) * 0.47;
      for (const fn of animations) fn(t);
      fire.intensity = 1.35 + 0.09 * Math.sin(t * 7);
      if (lighting) lighting.render(t);
      else renderer!.render(scene, camera);
      if (!canvas.dataset.backend) canvas.dataset.backend = backend;
    }
    signal.addEventListener("abort", dispose, { once: true });
    if (reduced) {
      const redraw = () => draw(start);
      canvas.addEventListener("pointermove", redraw, { signal });
      document.addEventListener("visibilitychange", redraw, { signal });
    }
    draw(start);
    return backend;
  } catch (error) {
    dispose();
    throw error;
  }
}
