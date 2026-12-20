import * as T from "three";
import { disposeScene, joint } from "../arena/forge";
import { readSociety } from "./economy";
import { skyline, styleOf } from "./skyline";
import { keepId } from "./town";
import { capitalPlots, keepPlot, type Plot } from "./capital";
import { keep, buildPlot, worksite, type Animation } from "./architecture";
import { grounds } from "./castleGround";
import { campaign } from "./realms";
import type { World } from "./world";

function surface(name: string, loaded: () => void) {
  const texture = new T.TextureLoader().load("/" + name + ".webp", loaded);
  texture.wrapS = texture.wrapT = T.MirroredRepeatWrapping;
  texture.anisotropy = 4;
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}
export function capitalScene(
  canvas: HTMLCanvasElement,
  w: World,
  labels: HTMLElement,
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-12, 12, 6, -6, 0.05, 95);
  const house = readSociety(w, 0).house,
    city = styleOf[house];
  canvas.dataset.house = house;
  const chapter = w.chapter,
    palette = campaign[chapter].land;
  scene.background = new T.Color(
    [0x997d83, 0x697f82, 0xafcfed, 0x8bc4af, 0x949597, 0x873f30][chapter],
  );
  scene.fog = new T.Fog(scene.background, 34, 52);
  const sun = new T.DirectionalLight(
    chapter === 0 ? 0xffbc82 : palette[5],
    2.45,
  );
  sun.position.set(-10, 7, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -12,
    right: 12,
    top: 12,
    bottom: -12,
    near: 0.1,
    far: 40,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.012;
  sun.shadow.bias = -0.00015;
  const rim = new T.DirectionalLight(0xffb261, 1.7);
  rim.position.set(6, 5, -7);
  scene.add(sun, rim, new T.HemisphereLight(0xb7d2ff, 0x6461a2, 1.18));
  for (const z of [-0.12, 2.4, 4.76]) {
    const torch = new T.PointLight(0xff842b, z < 0 ? 8 : 4, 3.8, 1.65);
    torch.position.set(0, 1.12, z);
    scene.add(torch);
  }
  let dirty = true;
  const loaded = () => {
    dirty = true;
  };
  const wall = surface("masonry", loaded),
    paving = surface("court", loaded);
  const turf = surface("atlas/ground", loaded);
  grounds(scene, chapter, paving, turf);
  const sites = new Map<
    number,
    { root: T.Group; stage: number; motions: Animation[] }
  >();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let layouts: Plot[] = [];
  let active = -1;
  let yaw = 0.32,
    pitch = 0.69,
    zoom = 1,
    selected = -1;
  let width = 0,
    height = 0,
    frame = 0,
    last = 0,
    visible = true;
  const focus = new T.Vector3(),
    eye = new T.Vector3(),
    point = new T.Vector3();
  function update(next: World) {
    layouts = capitalPlots(next);
    active = next.sides[0].work?.id ?? -1;
    for (const p of [...layouts, keepPlot(next)]) {
      const old = sites.get(p.id);
      const stage = p.active
        ? p.level * 2 + 1 + p.progress
        : p.complete
          ? p.level * 2
          : -1;
      if ((old?.stage ?? -1) === stage) continue;
      if (old) {
        scene.remove(old.root);
        // The remaining stone buildings still use the same wall texture.
        old.root.traverse((node) => {
          if (node instanceof T.Mesh && node.material.map === wall)
            node.material.map = null;
        });
        disposeScene(old.root);
        sites.delete(p.id);
      }
      if (!p.complete && !p.active) continue;
      const root = joint(scene, p.x, 0, p.z),
        motions: Animation[] = [];
      root.name = p.name + (p.active ? " worksite" : "");
      if (p.id === keepId) {
        keep(root, city, wall, motions, p.level);
        skyline(root, house, motions);
      } else if (p.complete) buildPlot(root, p, city, wall, motions);
      if (p.active) {
        const scaffold =
          p.id === keepId ? joint(root, -1.7, 0.1, -0.67) : joint(root);
        worksite(scaffold, p, motions);
      }
      sites.set(p.id, { stage, root, motions });
    }
    renderer.shadowMap.needsUpdate = true;
    dirty = true;
  }
  function draw(now: number) {
    if (!width || !height) return;
    const aspect = width / height;
    const half = Math.max(6.43, 7.96 / aspect) / zoom;
    camera.top = half;
    camera.bottom = -half;
    camera.left = -half * aspect;
    camera.right = half * aspect;
    const target = layouts[selected];
    focus.set(
      target?.x ?? 0,
      target?.id === 6 ? 0.75 : 1.45,
      target?.z ?? -0.71,
    );
    eye.setFromSphericalCoords(30, Math.PI / 2 - pitch, yaw);
    camera.position.copy(focus).add(eye);
    camera.lookAt(focus);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const t = reduced.matches ? 0 : now / 1000;
    for (const site of sites.values()) for (const fn of site.motions) fn(t);
    renderer.render(scene, camera);
    for (const node of labels.querySelectorAll<HTMLElement>("[data-plot]")) {
      if (node.hidden) continue;
      const p = layouts[Number(node.dataset.plot)];
      point.set(p.x, 0.12, p.z + (p.id === 6 ? 0.51 : 0.85)).project(camera);
      node.style.left =
        T.MathUtils.clamp((point.x + 1) * width * 0.5, 48, width - 48) + "px";
      node.style.top =
        T.MathUtils.clamp(
          (1 - point.y) * height * 0.5 + (width < 550 && p.id === 6 ? 15 : 0),
          4,
          height - 32,
        ) + "px";
    }
    if (!canvas.dataset.terrain) canvas.dataset.terrain = "ready";
    dirty = false;
  }
  function tick(now: number) {
    if (
      visible &&
      (dirty || (!reduced.matches && now - last >= (active === -1 ? 80 : 36)))
    ) {
      draw(now);
      last = now;
    }
    frame = requestAnimationFrame(tick);
  }
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    dirty = true;
  }
  const resizeObserver = new ResizeObserver(resize);
  const visibility = new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    dirty = true;
  });
  resizeObserver.observe(canvas);
  visibility.observe(canvas);

  update(w);
  resize();
  frame = requestAnimationFrame(tick);
  return {
    update,
    view(plot: number) {
      selected = plot;
      zoom =
        plot === -1
          ? 1
          : plot === 6
            ? Math.min(1.23, Math.max(1, width / height))
            : 1.85;
      yaw = 0.16;
      pitch = 0.69;
      dirty = true;
    },
    rotate(dx: number, dy: number) {
      yaw -= dx * 0.009;
      pitch = T.MathUtils.clamp(pitch + dy * 0.007, 0.43, 1.31);
      dirty = true;
    },
    scale(multiplier: number) {
      zoom = T.MathUtils.clamp(zoom * multiplier, 0.83, 2.85);
      dirty = true;
    },
    dispose() {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      visibility.disconnect();
      disposeScene(scene);
      wall.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      delete canvas.dataset.terrain;
    },
  };
}
