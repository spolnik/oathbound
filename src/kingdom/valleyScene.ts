import * as T from "three";
import { disposeScene } from "../arena/forge";
import { haze } from "../arena/effects";
import { presentation } from "../arena/finish";
import { mountedUnits } from "../arena/mount";
import { graphics, resolution, shadowSize } from "../graphics";
import { playHoofbeat } from "../music";
import { capitalDistrict } from "./capitalDistrict";
import { citySurvey } from "./citySurvey";
import { keepId } from "./town";

import { streets } from "./castleGround";
import { estateCrews } from "./estateCrews";
import { castleLife } from "./castleLife";

import { capitalKit } from "./capitalKit";
import { capitalPlots, keepPlot, roadSeals } from "./capital";
import { readSociety } from "./economy";
import { styleOf, styles } from "./wardStyle";
import { valleyTraffic, type CargoSnapshot } from "./valleyTraffic";
import { crossing } from "./iceRoads";
import { activeId } from "./armies";
import { sunlight, riverAir } from "./valleyAir";
import { home } from "./realms";
import { ride, steer } from "./canter";
import { heightOf } from "./valleySites";
import { landmarkVisibility } from "./valleyVisibility";
import { terrain, landmarks } from "./valleyArt";
import {
  clamp,
  mix,
  coordinate,
  homeSetback,
  type ValleyGround,
  type Chart,
} from "./valleyGround";
import type { World } from "./world";
import type { Journey } from "./Atlas";
import type { Itinerary } from "./land";

export type Vista = { x: number; z: number; zoom: number; yaw: number };
// One renderer per mounted canvas. A new day or order replaces the world
// snapshot and its meshes, while the context and shadow programs stay live.
export function valleySurface(canvas: HTMLCanvasElement) {
  const level = graphics();
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: level !== "Performance",
    powerPreference: "high-performance",
  });
  const display = presentation(renderer, "castle", level);
  renderer.toneMapping = T.NeutralToneMapping;
  renderer.toneMappingExposure = 1.07;
  return {
    canvas,
    renderer,
    display,
    level,
    dispose() {
      display.dispose();
      renderer.dispose();
      // Effect cleanup may run while the canvas is still mounted. Never
      // invalidate a context that a subsequent effect can draw into.
      if (
        !canvas.isConnected &&
        !renderer.getContext().isContextLost() &&
        renderer.extensions.has("WEBGL_lose_context")
      )
        renderer.forceContextLoss();
    },
  };
}
export function valleyScene(
  target: ReturnType<typeof valleySurface>,
  w: World,
  nav: Chart,
  v: ValleyGround,
  view: Vista,
  arrive: () => void,
  pick: (id: number) => void,
  failed: () => void,
  previousCargo?: CargoSnapshot,
  visit?: (id: number) => void,
) {
  const { b } = v;
  const { canvas, renderer, display, level } = target;
  delete canvas.dataset.valley;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(42, 1, 0.08, 160);
  const { weather } = v.sky;
  const cold = weather === "Snow",
    storm = weather === "Rain" || weather === "Ashfall",
    red = weather === "Blood moon",
    night = red || weather === "Eclipse" || weather === "Starfall";
  const light = sunlight(w.sides[0]);
  const evening = light.dusk,
    dark = night ? 1 : light.dark;
  canvas.dataset.phase = night ? "night" : light.phase;
  const horizon = red
    ? 0x462429
    : night
      ? 0x12182f
      : cold
        ? 0x5c768e
        : storm
          ? 0x3e5362
          : 0x172b3b;
  scene.background = new T.Color(horizon);
  const fog = new T.Fog(horizon, 16, 34);
  scene.fog = fog;
  const sky = new T.HemisphereLight(0xc8ddff, 0xac9297, 1.36);
  const sun = new T.DirectionalLight(0xffe6bf, 3.32);
  if (night || cold || storm) {
    sky.color.set(night ? 0xa2b8ff : 0xd9edff);
    sun.color.set(red ? 0xff8167 : night ? 0x8db0ff : 0xfff8ec);
    sun.intensity = night ? 1.13 : storm ? 1.48 : 2;
  } else sun.color.lerp(new T.Color(0xff9a62), evening * evening);
  if (!night) {
    sun.color.lerp(new T.Color(0x9dafff), dark);
    sun.intensity = mix(sun.intensity * (1 - evening * 0.19), 1.26, dark);
    sky.color.lerp(new T.Color(0x899bdc), dark);
    sky.intensity = mix(sky.intensity, 1.08, dark);
    fog.color.lerp(new T.Color(0x17203e), dark);
    scene.background.copy(fog.color);
  }
  const bounce = new T.DirectionalLight(
    new T.Color(0xffe6c1).lerp(new T.Color(0xacc6ff), dark),
    0.68 + dark * 0.4,
  );
  bounce.position.set(6, 2, 5);
  scene.add(bounce);
  sun.castShadow = level !== "Performance";
  renderer.shadowMap.enabled = sun.castShadow;
  renderer.shadowMap.type = T.PCFShadowMap;
  const size = Math.min(
    renderer.capabilities.maxTextureSize,
    shadowSize(level, 1536),
  );
  canvas.dataset.shadows = String(sun.castShadow ? size : 0);
  sun.shadow.mapSize.set(size, size);
  // Reuse the depth texture while only the foliage, carts and riders idle.
  // This is local to this sun. The shared renderer stays fully automatic.
  sun.shadow.autoUpdate = false;
  const shadowInterval = level === "Cinematic" ? 64 : 125;
  let lastShadow = -Infinity;
  sun.shadow.radius = level === "Cinematic" ? 3.8 : 2.1;
  sun.shadow.normalBias = 0.011;
  sun.shadow.bias = -0.00032;
  Object.assign(sun.shadow.camera, {
    left: -14,
    right: 14,
    top: 14,
    bottom: -14,
    near: 0.5,
    far: 70,
  });
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(sky, sun, sun.target);
  const ground = terrain(scene, v, dark);
  const air =
    level === "Performance"
      ? undefined
      : riverAir(scene, v, dark, storm || cold);
  const towns = new T.Group();
  scene.add(towns);
  const buildings = landmarks(towns, v, nav, ground.grain);
  const showLandmarks = landmarkVisibility(towns);
  const mount = mountedUnits();
  const traffic = valleyTraffic(scene, w, v, previousCargo, mount);
  canvas.dataset.freight = String(v.traffic.length);
  canvas.dataset.caravans = String(v.caravans.length);
  if (v.delivery) canvas.dataset.unloading = String(v.delivery.source);
  else delete canvas.dataset.unloading;
  const pos = (id: number) => coordinate(b, id);
  let alive = true;
  const city = new T.Group();
  const castle = pos(home[0]);
  city.position.set(
    castle.x,
    v.deck(castle.x, castle.z) + 0.006,
    castle.z - 2.22,
  );
  city.scale.setScalar(0.344);
  scene.add(city);
  // One warm pool for the torch-lit gate, in the same units as the keep.
  const gateFire =
    level === "Performance"
      ? undefined
      : new T.PointLight(0xff842b, 0.78, 1.38, 1.65);
  if (gateFire) {
    gateFire.position.set(0, 1.1, 0.18);
    city.add(gateFire);
  }
  const house = readSociety(w, 0).house,
    design = styleOf(w.chapter, house),
    style = styles[design].name;

  let dirty = true;
  function invalidate() {
    dirty = true;
  }
  const wall = new T.TextureLoader().load("/masonry.webp", invalidate);
  wall.colorSpace = T.SRGBColorSpace;
  wall.wrapS = wall.wrapT = T.MirroredRepeatWrapping;
  const paving = new T.TextureLoader().load("/court.webp", invalidate);
  paving.wrapS = paving.wrapT = T.MirroredRepeatWrapping;
  paving.colorSpace = T.SRGBColorSpace;
  streets(city, w.chapter, paving, 6.11)?.(roadSeals(w));
  const crowd = castleLife(city, w.chapter);
  crowd.assign(w.sides[0].built.length, w.sides[0].work?.id ?? -1);
  const lots = [...capitalPlots(w), keepPlot(w)];
  const district = capitalDistrict(city, design, house, wall);
  district.update(lots);
  const survey = citySurvey(city, lots, district, canvas);
  const occupied = lots.filter((p) => p.complete || p.active);
  canvas.dataset.plots = [
    keepId,
    ...occupied.filter((p) => p.id !== keepId).map((p) => p.id),
  ].join(",");
  capitalKit(style)
    .then((model) => {
      if (!alive) {
        model.dispose();
        return;
      }
      district.install(model);
      invalidate();
      canvas.dataset.city = style;
    })
    .catch(() => {
      /* The outer fort and town controls work without the city kit. */
    });
  const ray = new T.Raycaster();
  const footprints = v.sights.map((id) => {
    const { x, z } = pos(id),
      kind = nav.sites.get(id)!.kind;
    const place = v.places.get(id)!;
    const r =
      kind === "C"
        ? 2.36
        : kind === "P"
          ? 0.42
          : place.estate
            ? 1.09
            : place.building
              ? 0.91
              : 0.74;
    const y = v.deck(x, z);
    return {
      id,
      bounds: new T.Box3(
        new T.Vector3(x - r, y - 0.14, z - r * 2),
        new T.Vector3(
          x + r,
          y +
            ((place.wonder || place.building || place.town?.hall) &&
            kind !== "C"
              ? heightOf(place)
              : r),
          z + 0.17,
        ),
      ),
    };
  });
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const company = mount(scene, false),
    enemy = mount(scene, true);
  const horses = [company, enemy];
  if (dark > 0.2 && level !== "Performance") {
    const lantern = new T.PointLight(0xffbc73, 0.55 * dark, 2.1, 1.5);
    lantern.position.set(0.66, 2.33, 1.05);
    company.root.add(lantern);
  }
  const hoofShade = haze();
  const crews = estateCrews(towns, v, nav, hoofShade);
  for (const h of horses) {
    const contact = new T.Mesh(
      new T.PlaneGeometry(1.54, 2.4),
      new T.MeshBasicMaterial({
        map: hoofShade,
        transparent: true,
        color: 0x100e13,
        opacity: 0.88,
        depthWrite: false,
      }),
    );
    contact.rotation.x = -Math.PI / 2;
    contact.position.y = 0.045;
    h.root.add(contact);
  }
  function camp(i: number, id: number) {
    const { x, z } = pos(id);
    const node = horses[i].root;
    node.position.set(x, v.deck(x, z), z);
    node.rotation.y = i ? -1.08 : 1.04;
  }
  camp(0, w.sides[0].position);
  camp(1, w.sides[1].position);
  enemy.root.visible = v.enemies.some((a) => a.id === activeId(w.sides[1]));
  const circle = (r: number, tint: number) => {
    const m = new T.Mesh(
      new T.RingGeometry(r * 0.92, r, 64),
      new T.MeshBasicMaterial({
        color: tint,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    );
    m.rotation.x = -Math.PI / 2;
    scene.add(m);
    return m;
  };
  const halo = circle(0.51, 0x68ddff),
    goal = circle(0.44, 0xffdc74);
  const trail = new T.Group();
  scene.add(trail);
  const stride = (a: number, b: number) =>
    crossing(nav.ice, a, b) ? Math.abs(pos(a).x - pos(b).x) : 1;
  const surface = (x: number, z: number, ice: boolean) =>
    ice ? Math.max(v.deck(x, z), v.river(x, z) + 0.108) : v.deck(x, z);
  function route(id: number, path?: Itinerary) {
    trail.clear();
    const dest = pos(id);
    trail.visible = !survey.enabled();
    goal.visible = !survey.enabled() && id !== w.sides[0].position;
    goal.position.set(dest.x, v.deck(dest.x, dest.z) + 0.095, dest.z);
    if (!path?.steps.length) return;
    const dots = new T.InstancedMesh(
      new T.ConeGeometry(0.115, 0.26, 4),
      new T.MeshBasicMaterial({ depthTest: false }),
      path.steps.reduce(
        (sum, id, i) =>
          sum + 2 * stride(path.steps[i - 1] ?? w.sides[0].position, id),
        0,
      ),
    );
    const o = new T.Object3D();
    let prev = pos(w.sides[0].position),
      count = 0;
    path.steps.forEach((at, index) => {
      const next = pos(at),
        dx = next.x - prev.x,
        dz = next.z - prev.z;
      const jump = Math.hypot(dx, dz) > 1.5;
      const width = stride(path.steps[index - 1] ?? w.sides[0].position, at);
      const n = width > 1 ? width * 2 : jump ? 1 : 2;
      for (let j = 1; j <= n; j++) {
        const f = j / n;
        const x = mix(prev.x, next.x, f),
          z = mix(prev.z, next.z, f);
        o.position.set(x, surface(x, z, width > 1) + 0.13, z);
        o.rotation.set(Math.PI / 2, Math.atan2(dx, dz), 0, "YXZ");
        o.updateMatrix();
        dots.setMatrixAt(count, o.matrix);
        dots.setColorAt(
          count++,
          new T.Color(
            jump ? 0x84f2ee : index < path.today.length ? 0x6fff92 : 0xffd671,
          ),
        );
      }
      prev = next;
    });
    dots.count = count;
    dots.renderOrder = 10;
    trail.add(dots);
  }
  const clip = new T.Vector3(),
    cam = { ...view };
  let tilt = 0,
    altitude = 0;
  let width = 1,
    height = 1;
  function resize() {
    invalidate();
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(
      resolution(level, "castle", width, height, devicePixelRatio),
    );
    renderer.setSize(width, height, false);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  let active: Journey | undefined,
    start = 0,
    lastBeat = -1;
  let marks: number[] = [];
  function march(journey: Journey) {
    marks = [0];
    for (let i = 1; i < journey.steps.length; i++)
      marks.push(marks[i - 1] + stride(journey.steps[i - 1], journey.steps[i]));
    active = journey;
    start = 0;
    lastBeat = -1;
    trail.visible = goal.visible = false;
    canvas.dataset.moving = journey.side ? "enemy" : "company";
  }
  function advance(now: number, dt: number) {
    const j = active;
    if (!j) return;
    const { steps, side } = j;
    if (!start) start = now;
    const length = marks.at(-1)!;
    const duration = clamp((length + 1) * (side ? 78 : 124), 420, 3200);
    const t = reduced || steps.length < 2 ? 1 : clamp((now - start) / duration);
    if (t === 1) {
      active = undefined;
      // Reduced motion and long ferry jumps may skip the last ground frame.
      // Return the camera to the player's company after a rival march.
      const last = side ? w.sides[0].position : steps.at(-1);
      if (last !== undefined) Object.assign(view, pos(last));
      delete canvas.dataset.moving;
      arrive();
      return;
    }
    const { distance, walk, beat } = ride(t, length * 38, duration);
    const d = distance / 38;
    let index = 0;
    while (index < steps.length - 2 && marks[index + 1] <= d) index++;
    const width = marks[index + 1] - marks[index],
      ice = width > 1,
      f = (d - marks[index]) / width;
    const from = pos(steps[index]),
      to = pos(steps[index + 1]),
      dx = to.x - from.x,
      dz = to.z - from.z;
    const h = horses[side],
      jump = !ice && Math.hypot(dx, dz) > 1.5;
    const x = mix(from.x, to.x, f),
      z = mix(from.z, to.z, f);
    const turn = steer(h.root.rotation.y, Math.atan2(dx, dz), dt);
    h.root.rotation.y = turn.yaw;
    h.root.position.set(x, surface(x, z, ice), z);
    h.root.visible = !jump && (!side || v.light(x, z) > 0.5);
    h.pose(now * 0.001, walk, beat, turn.lean * walk);
    if (!jump && h.root.visible) {
      view.x = x;
      view.z = z;
      const strike = Math.floor(beat / Math.PI);
      if (strike !== lastBeat) {
        playHoofbeat(b.surface[b.at(steps[index])], strike, !!side);
        lastBeat = strike;
      }
    }
  }
  const pointers = new Map<number, { x: number; y: number }>();
  let drag = false;
  const zoom = (factor: number) => {
    if (survey.enabled()) return survey.zoom(factor);
    view.zoom = clamp(view.zoom * factor, 3.8, 46);
  };
  function wheel(e: WheelEvent) {
    if (e.ctrlKey || active) return;
    e.preventDefault();
    zoom(Math.exp(clamp(e.deltaY, -180, 180) * 0.00165));
  }
  function down(e: PointerEvent) {
    if (active || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = !!pointers.size;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }
  function move(e: PointerEvent) {
    const prev = pointers.get(e.pointerId);
    if (!prev || active) return;
    const dx = e.clientX - prev.x,
      dy = e.clientY - prev.y;
    if (!drag && Math.hypot(dx, dy) < 5) return;
    drag = true;
    const other = [...pointers.entries()].find(
      ([id]) => id !== e.pointerId,
    )?.[1];
    if (other) {
      const dist = (x: number, y: number) =>
        Math.max(1, Math.hypot(x - other.x, y - other.y));
      zoom(dist(prev.x, prev.y) / dist(e.clientX, e.clientY));
    } else if (survey.enabled()) {
      survey.rotate(-0.009 * dx, 0.006 * dy);
    } else {
      const factor = (cam.zoom * 0.775) / height;
      view.x = clamp(
        view.x -
          factor * (dx * Math.cos(cam.yaw) + dy * 1.35 * Math.sin(cam.yaw)),
        0,
        b.cols - 1,
      );
      view.z = clamp(
        view.z -
          factor * (dy * 1.35 * Math.cos(cam.yaw) - dx * Math.sin(cam.yaw)),
        0,
        b.rows - 1,
      );
    }
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }
  function up(e: PointerEvent) {
    if (
      !pointers.delete(e.pointerId) ||
      drag ||
      active ||
      e.type !== "pointerup"
    )
      return;
    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        ((e.clientX - rect.left) * 2) / width - 1,
        1 - ((e.clientY - rect.top) * 2) / height,
      ),
      camera,
    );
    if (survey.enabled()) {
      const plot = survey.pick(ray);
      if (plot !== undefined) visit?.(plot);
      return;
    }
    const point = ray.intersectObjects(ground.targets(), false)[0]?.point;
    if (!point) return;
    // Pick the visible building above the ground (including roofs), then
    // resolve to its gate. The terrain hit itself still uses the saved cell.
    let id = v.hit(point.x, point.z),
      distance = ray.ray.origin.distanceToSquared(point);
    for (const site of footprints) {
      const onSite = ray.ray.intersectBox(site.bounds, clip);
      if (!onSite) continue;
      const d = ray.ray.origin.distanceToSquared(onSite);
      if (d < distance) {
        distance = d;
        id = site.id;
      }
    }
    const gate = buildings.gateAt(ray);
    if (gate && gate.distance ** 2 < distance) id = gate.id;
    // Clicking the floes orders a crossing from the near shore.
    for (const { west, east } of nav.ice) {
      const a = pos(west),
        end = pos(east);
      if (
        Math.abs(point.z - a.z) > 0.63 ||
        point.x <= a.x + 0.4 ||
        point.x >= end.x - 0.4
      )
        continue;
      const here = pos(w.sides[0].position);
      id = here.x < (a.x + end.x) / 2 ? east : west;
      break;
    }
    if (id !== undefined) pick(id);
  }
  canvas.addEventListener("wheel", wheel, { passive: false });
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("webglcontextlost", failed);
  // A live collection avoids a document-wide selector on every frame.
  const dialogs = document.getElementsByTagName("dialog");
  let clock = 0,
    previous = 0,
    frame = 0,
    lastTile = "";
  function draw(now: number) {
    if (!alive) return;
    frame = requestAnimationFrame(draw);
    if (document.hidden || !width || !height) return;
    // A guide flight or drag changes the view without starting a march.
    // Match the rider's cadence only for the visible part of that pan.
    // District views have their own target, independent of the map centre.
    const panning =
      !reduced &&
      level !== "Performance" &&
      width >= 800 &&
      !survey.enabled() &&
      Math.abs(cam.x - view.x) + Math.abs(cam.z - view.z) > 0.05;
    if (now - previous < (active || panning ? 14 : 31)) return;
    const dt = clamp((now - previous) / 1000, 0, 0.1);
    previous = now;
    // Leave the last frame behind modal panels. Still finish marches and
    // refresh an invalidated canvas (resize, first paint or new textures).
    if (!active && !dirty)
      for (const dialog of dialogs)
        if (dialog.open && !dialog.contains(canvas)) return;
    const playing = !reduced && !canvas.closest("[data-paused]");
    if (playing) clock += dt;
    const t = clock;
    const moving = !!active;
    advance(now, dt);
    const districtAim = survey.target(camera.aspect);
    // When the day or treasury changes, a new scene starts on the same plot.
    const ease = reduced || !lastTile ? 1 : 1 - Math.exp(-dt * 10);
    // Snap the last sub-pixel of easing. A paused valley can keep its
    // last frame, and a stationary camera can reuse the projected labels.
    let changed = dirty || moving;
    function approach(value: number, goal: number) {
      if (value === goal) return value;
      changed = true;
      return Math.abs(value - goal) < 0.00001 || ease === 1
        ? goal
        : mix(value, goal, ease);
    }
    for (const key of ["x", "z", "zoom", "yaw"] as const)
      cam[key] = approach(cam[key], (districtAim ?? view)[key]);
    const { x, z, zoom: dist, yaw } = cam;
    tilt = approach(tilt, districtAim?.pitch ?? 0.49 + clamp(dist / 30) * 0.7);
    altitude = approach(altitude, districtAim?.height ?? v.river(x, z) + 0.24);
    if (!changed && !playing && !ground.pending()) return;
    dirty = false;
    const pitch = tilt,
      floor = altitude;
    camera.position.set(
      x + Math.sin(yaw) * Math.cos(pitch) * dist,
      floor + Math.sin(pitch) * dist,
      z + Math.cos(yaw) * Math.cos(pitch) * dist,
    );
    camera.lookAt(x, floor, z);
    camera.updateMatrixWorld();
    fog.near = dist * 1.09;
    fog.far = dist * (storm || cold ? 1.48 : 1.66) + 4;
    const boundary = [
      Math.round(x),
      Math.round(z),
      Math.round(dist),
      width,
      height,
    ].join();
    const aim = districtAim ?? view;
    // Skip full tessellation for sections crossed in a few frames. Start
    // refining a tile's width from arrival, including on a paused map.
    const remaining = Math.hypot(x - aim.x, z - aim.z);
    if (boundary !== lastTile) {
      ground.view(
        x,
        z,
        dist * Math.max(1.13, camera.aspect * 0.59),
        remaining > 5 || ground.pending() > 0,
        width < 590,
      );
      lastTile = boundary;
      // Keep the shadow texel size stable while panning and tighten
      // the frustum when approaching the gates.
      const extent = clamp(
        Math.round(dist) * Math.max(0.7, camera.aspect * 0.47),
        6,
        32,
      );
      const shadow = sun.shadow.camera;
      if (shadow.right !== extent) {
        Object.assign(shadow, {
          left: -extent,
          right: extent,
          bottom: -extent,
          top: extent,
          far: 100,
        });
        shadow.updateProjectionMatrix();
      }
      sun.position.set(
        x - 26,
        22 + Math.sin(light.day * Math.PI) * 9 - evening * 10,
        z - 22 + light.day * 26,
      );
      sun.target.position.set(x, 0, z);
    }
    const refining = remaining <= 12 && ground.pending() > 0;
    if (refining) ground.refine(x, z);
    if (
      sun.castShadow &&
      (changed || refining || now - lastShadow >= shadowInterval)
    ) {
      sun.shadow.needsUpdate = true;
      lastShadow = now;
    }
    if (changed) {
      showLandmarks(camera, sun);
      ground.project(camera, sun);
    }
    ground.flow(t);
    buildings.flow(t);
    air?.(t);
    crews(t, cam);
    const { loaded, herd } = traffic(t, cam, dist, playing);
    if (canvas.dataset.carts !== String(loaded))
      canvas.dataset.carts = String(loaded);
    if (canvas.dataset.deer !== String(herd))
      canvas.dataset.deer = String(herd);
    if (Math.hypot(x - castle.x, z - castle.z) < 18) {
      if (gateFire)
        gateFire.intensity =
          (0.78 + dark * 0.68) *
          (1 + 0.063 * Math.sin(t * 7) + 0.031 * Math.sin(t * 13));
      crowd.draw(t);
      district.draw(t);
    }
    horses.forEach((h, i) => {
      h.root.scale.setScalar(clamp(dist * 0.024, 0.245, 0.82));
      if (active?.side !== i) h.pose(t, 0, 0, 0);
    });
    halo.position.copy(company.root.position);
    halo.position.y += 0.057;
    halo.scale.setScalar(company.root.scale.x * 2.15);
    halo.visible = company.root.visible;
    if (changed) projectPins();
    // The first view creates the terrain, water and foliage materials.
    // Queue their programs together before the first draw waits for a link.
    // Keep shader diagnostics enabled and the ready signal after composition.
    if (!canvas.dataset.valley) renderer.compile(scene, camera);
    renderer.render(scene, camera);
    display.finish();
    if (canvas.dataset.valley !== "ready") canvas.dataset.valley = "ready";
  }
  function projectPins() {
    survey.labels(camera, width, height);
    const pins =
      canvas.parentElement!.querySelectorAll<HTMLElement>("[data-valley-pin]");
    const used: { cx: number; cy: number; half: number }[] = [];
    for (const pin of pins) {
      const id = Number(pin.dataset.valleyPin),
        q = pos(id);
      const lift = Number(pin.dataset.lift);
      clip
        .set(
          q.x,
          v.deck(q.x, q.z) + lift,
          q.z -
            (pin.dataset.kind === "C"
              ? 2.9
              : pin.dataset.kind && pin.dataset.kind !== "P"
                ? 1.15
                : 0),
        )
        .project(camera);
      const visible =
        Math.abs(clip.x) < 1.02 &&
        Math.abs(clip.y) < 1.03 &&
        clip.z < 1 &&
        clip.z > 0;
      if (!visible) {
        if (!pin.hidden) pin.hidden = true;
        continue;
      }
      // Leave space for the camera controls and nearby names. Keep the
      // layout deterministic as the camera moves, without forced style reads.
      const small = width < 590;
      const half = pin.classList.contains("valleyChest")
        ? 13
        : Math.min(
            101,
            Math.ceil((pin.textContent?.length ?? 0) * (small ? 3.7 : 4.7)) +
              16,
          );
      const mobile =
        pin.dataset.movable !== undefined ||
        pin.classList.contains("valleyIce");
      // Allow for the label's own half-height above a projected roof.
      // Keep loose chests, armies and planned stops at their existing anchors.
      const clearance = mobile
        ? small
          ? 25
          : 34
        : pin.dataset.kind
          ? small
            ? 16
            : 21
          : 0;
      // The hoist and dovecote stand behind their projected entrance.
      const headroom =
        clearance +
        ((pin.dataset.kind === "W" || pin.dataset.kind === "V") &&
        !pin.dataset.landmark
          ? small
            ? 6
            : 10
          : 0);
      const vertical = clamp(
        ((1 - clip.y) * height) / 2 - headroom,
        20,
        height - 20,
      );
      const anchor = ((clip.x + 1) * width) / 2;
      const left = half + 5;
      const right = width - half - (vertical < 450 ? (small ? 54 : 69) : 6);
      let cx = clamp(anchor, left, right),
        cy = vertical;
      const step = small ? 26 : 32;
      const overlaps = (x: number, y: number) =>
        y < 16 ||
        y > height - 16 ||
        x < left ||
        x > right ||
        (y < (small ? 99 : 118) && x - half < (small ? 180 : 254)) ||
        (y > height - 69 && Math.abs(x - width / 2) < width * 0.35 + half) ||
        used.some(
          (o) =>
            Math.abs(o.cx - x) < o.half + half && Math.abs(o.cy - y) < step,
        );
      let side = "";
      const clippedRoof =
        pin.dataset.kind &&
        !mobile &&
        ((1 - clip.y) * height) / 2 < 20 + headroom;
      // A centred castle pin can just graze the almanac in portrait
      // view. Slide along the top edge before moving it down the roof.
      if (
        small &&
        pin.dataset.kind === "C" &&
        overlaps(cx, cy) &&
        anchor >= 156 &&
        anchor < 180 + half &&
        !overlaps(180 + half, cy)
      )
        cx = 180 + half;
      if (overlaps(cx, cy) || clippedRoof) {
        // Prefer the sky or a short side callout near the map controls
        // before laying a building name over its own entrance.
        if (pin.dataset.kind && !mobile) {
          if (!overlaps(cx, vertical - step)) cy = vertical - step;
          else {
            const gap = Math.min(
              width * 0.17,
              Math.max(small ? 28 : 40, (height / cam.zoom) * 1.28),
            );
            const offset = half + gap;
            const sign = anchor < width / 2 && !small ? -1 : 1;
            search: for (const y of [
              vertical + step,
              vertical,
              vertical + step * 2,
            ]) {
              for (const dir of [sign, -sign]) {
                const x = anchor + dir * offset;
                if (!overlaps(x, y)) {
                  cx = x;
                  cy = y;
                  side = dir > 0 ? "right" : "left";
                  break search;
                }
              }
            }
          }
        }
        if (overlaps(cx, cy)) {
          cy =
            [1, -1, 2, -2, 3]
              .map((n) => vertical + n * step)
              .find((y) => !overlaps(cx, y)) ?? vertical;
        }
      }
      if (side) {
        if (pin.dataset.callout !== side) pin.dataset.callout = side;
      } else if (pin.dataset.callout) delete pin.dataset.callout;
      used.push({ cx, cy, half });
      if (pin.hidden) pin.hidden = false;
      const transform =
        "translate(-50%,-50%) translate(" +
        cx.toFixed(1) +
        "px," +
        cy.toFixed(1) +
        "px)";
      if (pin.style.transform !== transform) pin.style.transform = transform;
    }
  }
  frame = requestAnimationFrame(draw);
  return {
    // The memorial tour steps through the siege without moving the camera,
    // reloading the city kit or advancing a live campaign.
    previewRepairs(day: number) {
      const shown = { ...w, day };
      district.update([...capitalPlots(shown), keepPlot(shown)]);
      invalidate();
    },
    manage(plan: Parameters<typeof survey.set>[0]) {
      invalidate();
      survey.set(plan);
      if (plan) trail.visible = goal.visible = false;
    },
    focus(id: number, close = false) {
      Object.assign(view, pos(id));
      if (!close && view.zoom < 12) view.zoom = 18;
      if (!close && id === home[0]) view.z -= homeSetback;
      if (close) {
        const site = v.places.get(id);
        const castle = nav.sites.get(id)?.kind === "C";
        const kind = site?.building;
        if (castle || site?.wonder) {
          if (castle && id !== home[0]) {
            view.zoom = Math.max(9.2, 5.2 / camera.aspect);
            view.z -= 2.57;
          } else {
            // Give both roadside signs room beside the camera controls.
            view.zoom = castle ? clamp(8.42 / camera.aspect, 7.6, 18) : 8.6;
            view.z -= castle ? 1.95 : 2.64;
          }
        } else if (kind === "tower" || kind === "lair") {
          // Leave room for the crown or horns above the entrance. The
          // travel card also covers the bottom of short phone canvases.
          const lair = kind === "lair";
          const framing = height < 560 ? 1.18 : 1;
          view.z -= lair ? 2.16 : 2.48;
          view.zoom = Math.min(
            46,
            Math.max(
              (lair ? 8.6 : 10.1) * framing,
              (lair ? 5.8 : 4.7) / camera.aspect,
            ),
          );
        } else {
          view.zoom =
            site?.town?.hall || kind === "fort" || kind === "council"
              ? 7.15
              : 6.4;
          view.z -= kind === "pass" ? 0.37 : 1.55;
        }
        view.yaw = 0.21;
      }
    },
    zoom,
    rotate(turn: number) {
      if (survey.enabled()) survey.rotate((turn * Math.PI) / 4);
      else view.yaw += (turn * Math.PI) / 4;
    },
    march,
    route(id: number, path?: Itinerary) {
      invalidate();
      disposeScene(trail);
      route(id, path);
    },
    dispose() {
      alive = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener("wheel", wheel);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("webglcontextlost", failed);
      paving.dispose();
      wall.dispose();
      district.dispose();
      ground.dispose();
      disposeScene(scene);
    },
  };
}
