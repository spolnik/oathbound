import * as T from "three";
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
  const key = lights(scene);
  Object.assign(key.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2 });
  key.shadow.camera.updateProjectionMatrix();
  const model = knight(scene, id);
  const camera = new T.PerspectiveCamera(32, 1, 0.1, 30);
  const stand = new Forge();
  stand.plate(0x3c4047, 0, -0.116, 0, 0.81, 0.9, 0.16, 1, 0, 0, 48);
  stand.plate(0xc69b59, 0, -0.056, 0, 0.84, 0.84, 0.026, 1, 0, 0, 48);
  stand.plate(0x545664, 0, -0.021, 0, 0.79, 0.82, 0.042, 1, 0, 0, 48);
  stand.mesh(
    scene,
    new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.34 }),
  );
  let angle = -0.19,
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
    zoom = zoom === 1 ? 1.55 : 1;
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
    camera.position.set(0, 1.56, Math.max(4.94, 4.02 / camera.aspect) / zoom);
    camera.lookAt(0, zoom === 1 ? 1.13 : 1.55, 0);
    renderer.render(scene, camera);
  }
  draw(0);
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
