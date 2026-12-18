import * as T from "three";
export { prepareKnights } from "./company";
import { knight, pose } from "./knight";
import { disposeScene, lights, Forge } from "./forge";

export function viewer(canvas: HTMLCanvasElement, id: number) {
  const scene = new T.Scene();
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.toneMappingExposure = 0.85;
  const key = lights(scene);
  key.intensity = 2.2;
  Object.assign(key.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2 });
  key.shadow.camera.updateProjectionMatrix();
  if (id === 16 || id === 15) {
    const forge = new T.PointLight(0xff631e, id === 16 ? 2.4 : 0.95, 4);
    forge.position.set(-0.6, 0.32, 1.52);
    scene.add(forge);
    const moon = new T.DirectionalLight(0xb2d1ff, 3);
    moon.position.set(-2, 4, -3);
    scene.add(moon);
    if (id === 15) {
      const fill = new T.DirectionalLight(0xffe6ce, 1.65);
      fill.position.set(-1, 2, 4);
      scene.add(fill);
    }
  }
  if (id < 12) {
    const soft = new T.DirectionalLight(0xfff0de, 1.25);
    soft.position.set(1, 0.5, 4);
    scene.add(soft);
  }
  const model = knight(scene, id);
  const camera = new T.PerspectiveCamera(32, 1, 0.1, 30);
  const stand = new Forge();
  stand.plate(0x3c4047, 0, -0.116, 0, 0.81, 0.9, 0.16, 1, 0, 0, 48);
  stand.plate(0xc69b59, 0, -0.056, 0, 0.84, 0.84, 0.026, 1, 0, 0, 48);
  stand.plate(0x242630, 0, -0.021, 0, 0.79, 0.82, 0.042, 1, 0, 0, 48);
  for (const r of [0.62, 0.67, 0.78]) {
    stand.add(
      new T.TorusGeometry(r, 0.004, 5, 72),
      0x99713d,
      0,
      0.001,
      0,
      Math.PI / 2,
    );
  }
  const plinth = stand.mesh(
    scene,
    new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.34 }),
  );
  if (id === 16) plinth.scale.set(1.72, 1, 1.72);
  let angle = id === 16 ? 0.46 : [6, 8, 9, 10].includes(id) ? 0.29 : -0.055,
    dragging = false,
    prev = 0,
    zoom = 1;
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  function down(e: PointerEvent) {
    canvas.setPointerCapture(e.pointerId);
    dragging = true;
    prev = e.clientX;
  }
  function move(e: PointerEvent) {
    if (dragging) {
      angle += (e.clientX - prev) * 0.015;
      prev = e.clientX;
    }
  }
  function release() {
    dragging = false;
  }
  function keydown(e: KeyboardEvent) {
    if (e.key === "ArrowRight") angle += 0.25;
    if (e.key === "ArrowLeft") angle -= 0.25;
  }
  function closeUp() {
    zoom = zoom === 1 ? 1.82 : 1;
  }
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("lostpointercapture", release);
  canvas.addEventListener("keydown", keydown);
  canvas.addEventListener("dblclick", closeUp);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let last = -100;
  function draw(ms: number) {
    if (ms - last < 32) return;
    last = ms;
    const t = still ? 0 : ms * 0.001;
    model.root.rotation.y = angle + 0.045 * Math.sin(t);
    pose(model, t);
    const portrait = canvas.dataset.framing === "portrait";
    if (id === 16) {
      const close = portrait || zoom > 1;
      camera.position.set(
        0,
        close ? 1.94 : 1.19,
        close
          ? Math.max(portrait && zoom > 1 ? 2.04 : 2.62, 1.8 / camera.aspect)
          : Math.max(5.2, 6.05 / camera.aspect),
      );
      camera.lookAt(
        close ? 0.655 * Math.sin(angle) : -0.08 * Math.sin(angle),
        close ? 1.864 : 1.02,
        close ? 0.655 * Math.cos(angle) : 0,
      );
    } else if (portrait) {
      camera.position.set(
        0,
        1.68,
        Math.max(1.19, 1.11 / camera.aspect) / (zoom === 1 ? 1 : 1.42),
      );
      camera.lookAt(0, zoom === 1 ? (id < 12 ? 1.865 : 1.88) : 1.94, 0);
    } else {
      camera.position.set(
        0,
        zoom === 1 ? 1.21 : 1.75,
        Math.max(id === 0 ? 4.25 : 4.11, 2.28 / camera.aspect) / zoom,
      );
      camera.lookAt(0, zoom === 1 ? 1.09 : 1.69, 0);
    }
    renderer.render(scene, camera);
  }
  draw(0);
  canvas.dataset.model = "rest" in model ? "blender" : "fallback";
  renderer.setAnimationLoop(draw);
  return () => {
    renderer.setAnimationLoop(null);
    canvas.removeEventListener("pointerdown", down);
    canvas.removeEventListener("pointermove", move);
    canvas.removeEventListener("lostpointercapture", release);
    canvas.removeEventListener("keydown", keydown);
    canvas.removeEventListener("dblclick", closeUp);
    observer.disconnect();
    disposeScene(scene);
    renderer.dispose();
  };
}
