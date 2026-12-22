import { skyLight } from "../arena/metal";
import { presentation } from "../arena/finish";
import * as T from "three";
import { disposeScene, joint } from "../arena/forge";
import { readSociety } from "./economy";
import { skyline } from "./skyline";
import { styleOf, styles } from "./wardStyle";
import { keepId } from "./town";
import { capitalPlots, keepPlot, type Plot } from "./capital";
import { keep, buildPlot, worksite, type Animation } from "./architecture";
import { capitalKit, blueprint } from "./capitalKit";
import { foundation } from "./capitalGrove";
import { castleLife } from "./castleLife";
import { grounds } from "./castleGround";
import { campaign } from "./realms";
import type { World } from "./world";

export function capitalLighting(scene: T.Scene, chapter: number) {
  const palette = campaign[chapter].land;
  scene.background = new T.Color(
    [0x997d83, 0x697f82, 0xafcfed, 0x8bc4af, 0x949597, 0x873f30][chapter],
  );
  scene.fog = new T.Fog(scene.background, 34, 52);
  const sun = new T.DirectionalLight(
    chapter === 0 ? 0xffdfac : palette[5],
    3.58,
  );
  sun.position.set(-12, 10, 4.5);
  sun.shadow.radius = 2.3;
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
  const rim = new T.DirectionalLight(chapter === 2 ? 0xaacbff : 0xffae57, 1.38);
  rim.position.set(6, 2.6, -7);
  scene.add(sun, rim, new T.HemisphereLight(0xc1dbff, 0xa57e74, 1.36));
  for (const z of [-0.12, 2.4, 4.76]) {
    const torch = new T.PointLight(0xff842b, z < 0 ? 8 : 4, 3.8, 1.65);
    torch.position.set(0, 1.12, z);
    scene.add(torch);
  }
  return sun;
}
export function surface(name: string, loaded: () => void, failed?: () => void) {
  const texture = new T.TextureLoader().load(
    "/" + name + ".webp",
    loaded,
    undefined,
    failed,
  );
  texture.wrapS = texture.wrapT = T.MirroredRepeatWrapping;
  texture.anisotropy = 4;
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}
export function capitalScene(
  canvas: HTMLCanvasElement,
  w: World,
  labels: HTMLElement,
  onFrame: () => void,
  onError: () => void,
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
  });
  const display = presentation(renderer, "castle");
  renderer.toneMapping = T.NeutralToneMapping;
  renderer.toneMappingExposure = 1.09;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-12, 12, 6, -6, 0.05, 95);
  const house = readSociety(w, 0).house,
    city = styleOf(w.chapter, house);
  canvas.dataset.house = house;
  const chapter = w.chapter;
  const sun = capitalLighting(scene, chapter);
  display.shadows(sun);
  if (display.mode !== "Performance") {
    skyLight(scene, renderer, false, chapter === 5);
    scene.environmentIntensity = 0.17;
  }
  const flames = scene.children.filter(
    (item): item is T.PointLight => item instanceof T.PointLight,
  );
  let dirty = true;
  let pendingTextures = 0,
    firstFrame = false;
  function material(path: string) {
    pendingTextures++;
    return surface(
      path,
      () => {
        pendingTextures--;
        dirty = true;
      },
      onError,
    );
  }
  const wall = material("masonry"),
    paving = material("court");
  const turf = material("atlas/ground");
  grounds(scene, chapter, paving, turf, material("atlas/wilds"));
  const life = castleLife(scene, chapter);
  const sites = new Map<
    number,
    {
      root: T.Group;
      stage: number;
      motions: Animation[];
      plot: Plot;
      preview: boolean;
    }
  >();
  let kit: Awaited<ReturnType<typeof capitalKit>> | undefined;
  let disposed = false;
  // A slow optional detail kit must not keep the playable base city hidden.
  let kitReady = false;
  const allowBase = () => {
    kitReady = true;
    dirty = true;
  };
  const timer = window.setTimeout(allowBase, 8000);
  capitalKit(styles[city].name)
    .then((model) => {
      if (disposed) {
        model.dispose();
        return;
      }
      kit = model;
      for (const site of sites.values())
        kit.attach(site.root, site.plot, site.preview);
      canvas.dataset.kit = styles[city].name;
      renderer.shadowMap.needsUpdate = dirty = true;
    })
    .catch(() => {
      if (!disposed) canvas.dataset.kit = "basic";
    })
    .finally(() => {
      clearTimeout(timer);
      if (!disposed) allowBase();
    });
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let layouts: Plot[] = [];
  let active = -1;
  let yaw = 0.17,
    pitch = 0.75,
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
  // Keep the focus clear of the plan sheet, including while resizing.
  const goal = new T.Vector3(),
    right = new T.Vector3();
  let start = 0,
    previousYaw = yaw,
    previousPitch = pitch,
    previousZoom = zoom;
  const from = new T.Vector3();
  const marker = new T.Mesh(
    new T.RingGeometry(1.48, 1.51, 80),
    new T.MeshBasicMaterial({
      color: 0xffdd85,
      transparent: true,
      opacity: 0.91,
      depthWrite: false,
    }),
  );
  marker.rotation.x = -Math.PI / 2;
  marker.visible = false;
  scene.add(marker);
  function update(next: World, show = -1) {
    layouts = capitalPlots(next);
    active = next.sides[0].work?.id ?? -1;
    life.assign(next.sides[0].built.length, active);
    for (const lot of [...layouts, keepPlot(next)]) {
      const preview = show === lot.id && !lot.active && lot.available;
      const p = preview ? { ...lot, level: lot.target, complete: true } : lot;
      const old = sites.get(p.id);
      const stage = p.active
        ? p.level * 2 + 1 + p.progress
        : p.complete
          ? p.level * 2
          : -1;
      if (old && old.stage === stage && old.preview === preview) continue;
      if (old) {
        kit?.detach(old.root);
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
        skyline(root, house, motions, city);
      } else if (p.complete) buildPlot(root, p, city, wall, motions);
      if (p.active) {
        const scaffold =
          p.id === keepId ? joint(root, -1.7, 0.1, -0.67) : joint(root);
        worksite(scaffold, p, motions);
      }
      if (preview) blueprint(root);
      else foundation(root, p.id);
      kit?.attach(root, p, preview);
      sites.set(p.id, {
        stage,
        root,
        motions: preview ? [] : motions,
        plot: p,
        preview,
      });
    }
    renderer.shadowMap.needsUpdate = true;
    dirty = true;
  }
  function draw(now: number) {
    if (!width || !height) return;
    const aspect = width / height;
    const target = layouts[selected];
    const compact = width <= 680;
    const t0 =
      start && !reduced.matches
        ? T.MathUtils.clamp((now - start) / 430, 0, 1)
        : 1;
    const amount = t0 * t0 * (3 - 2 * t0);
    const heading = T.MathUtils.lerp(previousYaw, yaw, amount);
    const tilt = T.MathUtils.lerp(previousPitch, pitch, amount);
    const half =
      Math.max(city === 0 ? 6.65 : 7.29, 7.96 / aspect) /
      T.MathUtils.lerp(previousZoom, zoom, amount);
    camera.top = half;
    camera.bottom = -half;
    camera.left = -half * aspect;
    camera.right = half * aspect;
    goal.set(
      target?.x ?? 0,
      target ? (target.id === 7 ? 1.86 : 1.26) : 1.57,
      target?.z ?? -0.71,
    );
    if (target) {
      // A horizontal offset in camera space stays put through a full orbit.
      right.set(Math.cos(heading), 0, -Math.sin(heading));
      if (compact) goal.y -= half * 0.36;
      else
        goal.addScaledVector(
          right,
          (-half * Math.min(355, width * 0.395)) / height,
        );
      marker.position.set(target.x, 0.042, target.z);
      marker.scale.set(
        target.id === 6 ? 3.9 : 1,
        target.id === 6 ? 0.54 : 0.81,
        1,
      );
    }
    marker.visible = !!target;
    focus.lerpVectors(from, goal, amount);
    eye.setFromSphericalCoords(30, Math.PI / 2 - tilt, heading);
    camera.position.copy(focus).add(eye);
    camera.lookAt(focus);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const t = reduced.matches ? 0 : now / 1000;
    life.draw(t);
    flames.forEach((light, i) => {
      light.intensity =
        (i === 0 ? 8 : 4) *
        (1 + 0.09 * Math.sin(t * 7 + i * 2) + 0.045 * Math.sin(t * 15 + i));
    });
    for (const site of sites.values()) for (const fn of site.motions) fn(t);
    renderer.render(scene, camera);
    display.finish();
    for (const node of labels.querySelectorAll<HTMLElement>("[data-plot]")) {
      if (node.hidden) continue;
      const p = layouts[Number(node.dataset.plot)];
      point
        .set(
          p.x,
          0.12,
          p.z +
            (node.classList.contains("plotPin") ? 0 : p.id === 6 ? 0.51 : 0.85),
        )
        .project(camera);
      node.style.left =
        T.MathUtils.clamp((point.x + 1) * width * 0.5, 48, width - 48) + "px";
      node.style.top =
        T.MathUtils.clamp(
          (1 - point.y) * height * 0.5 + (width < 550 && p.id === 6 ? 15 : 0),
          4,
          height - 32,
        ) + "px";
    }
    if (!firstFrame) {
      firstFrame = true;
      canvas.dataset.terrain = "ready";
      onFrame();
    }
    dirty = amount < 1;
    if (!dirty) start = 0;
  }
  function tick(now: number) {
    if (
      visible &&
      !pendingTextures &&
      kitReady &&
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
    display.resize(width, height);
    dirty = true;
  }
  const resizeObserver = new ResizeObserver(resize);
  const visibility = new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    dirty = true;
  });
  resizeObserver.observe(canvas);
  visibility.observe(canvas);

  const ray = new T.Raycaster(),
    cursor = new T.Vector2(),
    ground = new T.Plane(new T.Vector3(0, 1, 0), 0);
  update(w);
  resize();
  frame = requestAnimationFrame(tick);
  return {
    update,
    pick(x: number, y: number) {
      if (selected !== -1 || !width || !height) return;
      const rect = canvas.getBoundingClientRect();
      cursor.set(
        (2 * (x - rect.left)) / rect.width - 1,
        1 - (2 * (y - rect.top)) / rect.height,
      );
      ray.setFromCamera(cursor, camera);
      // The visible roof wins over any vacant ground behind it.
      const roots = [...sites.values()].map((s) => s.root);
      const hit = ray
        .intersectObjects(roots, true)
        .find((h) => h.object instanceof T.Mesh);
      if (hit) {
        let root: T.Object3D = hit.object;
        while (root.parent && root.parent !== scene) root = root.parent;
        for (const [id, site] of sites)
          if (root === site.root) return id === keepId ? undefined : id;
      }
      if (!ray.ray.intersectPlane(ground, point)) return;
      return layouts.find(
        (p) =>
          Math.abs(p.x - point.x) < (p.id === 6 ? 6.6 : 1.44) &&
          Math.abs(p.z - point.z) < (p.id === 6 ? 0.62 : 1.1),
      )?.id;
    },
    view(plot: number) {
      if (plot === selected && plot !== -1) return;
      from.copy(focus);
      previousYaw =
        T.MathUtils.euclideanModulo(yaw + Math.PI, 2 * Math.PI) - Math.PI;
      previousPitch = pitch;
      previousZoom = zoom;
      start = performance.now();
      selected = plot;
      zoom = plot === -1 ? 1 : plot === 6 ? 1 : width <= 680 ? 2.45 : 2.16;
      yaw = plot === -1 ? 0.17 : 0.31;
      pitch = plot === -1 ? 0.75 : plot === 6 ? 0.84 : 0.68;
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
      disposed = true;
      clearTimeout(timer);
      kit?.dispose();
      delete canvas.dataset.kit;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      visibility.disconnect();
      disposeScene(scene);
      wall.dispose();
      scene.environment?.dispose();
      display.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      delete canvas.dataset.terrain;
    },
  };
}
