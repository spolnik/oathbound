import { awakenedId } from "../awakening";
import { royalLists } from "./lists";
import { dragonFire } from "./dragonFire";
import { skyLight } from "./metal";
import { presentation } from "./finish";
import { archery } from "./archery";
import { furnace } from "./furnace";
import { extension, flyover, flightOffset } from "./drake";
import { bladeTrail, groundImpacts, ricochet } from "./impact";
import {
  footwork,
  stridePhase,
  receiveBlow,
  finalBlow,
  absorbed,
} from "./footwork";
import { nightLights, wetStone } from "./rain";
import { onGround } from "../kingdom/tactics";
import { causeway } from "./causeway";
import { siegeScene } from "./siege";
import { waveOf, present } from "../routes";
import { span } from "./procession";
import { boardDetail } from "./boardDetail";
import { dress } from "./equipment";
import * as T from "three";
import { conditionAura } from "./conditions";
import { battleStance } from "./stance";
import { obsidian, twoHandedAxe } from "./company";
export { prepareKnights, retainKnights } from "./company";
import { fractureField, place as placeCell } from "./vault";
import { motions, perform } from "./motion";
import { knight, pose } from "./knight";
import { V, lights, pi, disposeScene } from "./forge";
import { haze, glow, burst, ring, smooth, clamp } from "./effects";
import { pyre } from "./pyre";
import { kingAwake } from "../game";
import { riders } from "./riders";
import { fullBoardCast } from "./onslaught";
import { targetRing } from "./targetRing";
import { wounds } from "./wounds";
export { battleMaps } from "./field";
import { fieldFloor, fieldLight, type FieldMaps } from "./field";
import { spells, staffFlight, staffSource } from "./spells";
import { landscape } from "./lands";
import { court } from "./court";
import {
  isSovereign,
  hasFocus,
  mages,
  wyvern,
  realmUnit,
  flamus,
  malrec,
} from "../game";
import { badges } from "../status";
import { overheadBox, placeOverhead, type OverheadBox } from "./overhead";
import type { LiveBattle } from "../combat";

import { collapse, fallProgress, landingDust } from "./lastStrike";
import { impact, finishingBlow, release as launch } from "../battleAudio";
export function battlefield(
  canvas: HTMLCanvasElement,
  fight: LiveBattle,
  chapter: number,
  fields: FieldMaps,
  pointAt: (slot: number, cast: boolean) => void,
  native?: import("./vaultGPU").VaultGPU,
  compressed = false,
) {
  const scene = new T.Scene();
  const renderer =
    native?.renderer ??
    new T.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
    });
  const display = presentation(renderer, "battle");
  canvas.dataset.backend = native ? "WebGPU" : "WebGL 2";
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  // Dungeon architecture uses the matching campaign biome as its base.
  const region = chapter;
  if (chapter >= 6) chapter = [2, 3, 5, 1][chapter - 6];
  const assault = fight.frames[0].siege;
  const night = fight.mode === "Tower" && fight.venue !== 0 && !assault;
  const { stone: maps, floor: terrain, route } = fields;
  const puddles = night ? wetStone(scene, maps[0]) : undefined;

  const sun = night
    ? nightLights(scene)
    : terrain
      ? fieldLight(scene, terrain.name)
      : lights(scene, fight.mode === "Dragon" ? (fight.hard ? 4 : 5) : chapter);
  display.shadows(sun);
  if (display.mode !== "Performance")
    skyLight(
      scene,
      renderer,
      night || !!assault || region >= 6,
      chapter === 5 || fight.mode === "Dragon",
    );
  // A low fill separates polished mail from stone in shadow.
  if (display.mode === "Balanced") scene.environmentIntensity *= 0.75;
  if (!night && terrain?.name === "keep") {
    const lantern = new T.DirectionalLight(0xffba70, 1.44);
    lantern.position.set(2.8, 1.1, 5.5);
    scene.add(lantern);
  }
  if (!night && !terrain)
    scene.fog = new T.Fog(
      [0xb8a293, 0x709a98, 0xafacbc, 0x729a89, 0x929fbe, 0xbf7051][chapter],
      23,
      36,
    );
  const camera = new T.OrthographicCamera(-8, 8, 5, -5, 0.1, 65);
  const map = haze();
  const vault =
    fight.vault || fight.skirmish
      ? fractureField(
          scene,
          map,
          canvas,
          assault && fight.skirmish
            ? { texture: maps[1], side: assault.friendly ? 1 : -1 }
            : undefined,
        )
      : undefined;
  const zone = fight.mode === "Dragon" ? 6 : chapter;
  canvas.dataset.arena =
    region >= 6
      ? fight.mode.toLowerCase()
      : fight.mode === "Tower"
        ? "tower"
        : zone === 6
          ? "cavern"
          : "chapter-" + (chapter + 1);
  if (assault) {
    sun.color.set(
      [0xc2dcff, 0xa7cec7, 0xceebff, 0xffebb2, 0xcecff8, 0xffba8b][chapter],
    );
    sun.intensity = 3.15;
    sun.position.set(-2, 10, 5);
    scene.background = new T.Color(0x0b1621);
    scene.fog = new T.Fog(0x192947, 22, 32);
    canvas.dataset.arena = "causeway";
  }
  const floor = terrain
    ? fieldFloor(scene, terrain, route?.[0], route?.[1])
    : undefined;
  canvas.dataset.surface =
    terrain?.name ?? (night || assault ? "court" : "generated");
  const lists = fight.venue === 1 ? royalLists(scene, maps[1]) : undefined;
  if (lists) canvas.dataset.arena = "crown-arena";
  const ambient =
    lists && floor
      ? lists
      : assault
        ? causeway(scene, map, maps, assault.friendly, chapter)
        : night
          ? court(scene, map, chapter, maps)
          : landscape(scene, map, zone, fields, fight.hard, region);
  const siege = fight.frames[0].siege
    ? siegeScene(scene, fight.frames[0].siege, maps[1])
    : undefined;
  const magicEffects = spells(scene, map);
  const homes = fight.ids.map(() => new V());
  const marks = fight.deployment
    ? homes.map(() => ring(scene, 0.82, 0.055, 0xf5c766))
    : [];
  function ranks(slots: number[]) {
    homes.forEach((v, i) => {
      const cell = slots[i],
        front = cell < 3,
        lane = (cell % 3) - 1,
        side = i < 4 ? 1 : -1;
      const solo = i >= 4 && i % 4 === 0 && i === homes.length - 1;
      const depth = solo ? 3.2 : front ? 2.18 : 4.7;
      if (portrait)
        v.set(lane * 2.52 + (front ? -0.18 : 0.18), 0, side * (depth + 0.15));
      else v.set(-side * depth, 0, lane * 2.34 + (front ? -0.27 : 0.27));
    });
  }
  const scalar = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? 0
    : 1;
  const elemental = fight.ids.some(hasFocus);
  const rigs = fight.ids.map((id, i) => {
    const unit = knight(scene, id, compressed);
    const heat = dress(unit.root, id, fight.gear[i]);
    display.receive(unit.root);
    if (id === 16) {
      unit.root.scale.setScalar(1.65);
      if (fight.hard) obsidian(unit.root);
    }
    if (isSovereign(id)) unit.root.scale.setScalar(id === 67 ? 1.52 : 1.28);
    if (id === wyvern) unit.root.scale.setScalar(0.78);
    if (mages.includes(id)) unit.root.scale.setScalar(1.13);
    if (id === 15 || realmUnit(id)?.rank === 5) unit.root.scale.setScalar(1.25);
    const circle = ring(unit.root, 0.66, 0.036, i < 4 ? 0x55e6f4 : 0xff6353);
    circle.position.y = 0.024;
    const shadow = new T.Mesh(
      new T.PlaneGeometry(2.43, 1.81),
      new T.MeshBasicMaterial({
        transparent: true,
        map,
        color: 0x000000,
        depthWrite: false,
      }),
    );
    shadow.rotation.x = -pi / 2;
    shadow.position.y = 0.018;
    if (id === 16) scene.add(shadow);
    else unit.root.add(shadow);
    const aura = ring(scene, 0.83, 0.053, 0xffffff);
    const flash = burst(scene, map);
    return {
      unit,
      heat,
      maul: id === 67 ? furnace(unit.root) : undefined,
      feet: footwork(unit, id),
      staff: staffSource(unit),
      archer: archery(
        unit,
        fight.gear[i].some((g) => awakenedId(g) === 1),
      ),
      circle,
      flash,
      shadow,
      aura,
      condition: elemental ? conditionAura(scene, scalar) : undefined,
    };
  });
  const detail = boardDetail(rigs.map((r) => r.unit.root));
  const beacon = glow(scene, map, 0xffcd6e, 2.8);
  const pulse = new T.PointLight(0xff9a55, 0, 6);
  scene.add(pulse);
  const shot = glow(scene, map, 0xffc552, 1);
  const bolt = new T.Mesh(
    new T.ConeGeometry(0.055, 1, 6),
    new T.MeshBasicMaterial({ color: 0xffeb9a }),
  );
  scene.add(bolt);
  const gifts = new Set(fight.gear.flat().map(awakenedId));
  const arrows = Array.from({ length: gifts.has(1) ? 5 : 0 }, () => {
    const a = bolt.clone();
    scene.add(a);
    return a;
  });
  const swarm = Array.from({ length: gifts.has(17) ? 24 : 0 }, (_, j) => {
    const dot = glow(scene, map, j % 3 ? 0xffbe38 : 0xffffff, 0.25);
    const bee = new T.Mesh(
      new T.OctahedronGeometry(0.043),
      new T.MeshBasicMaterial({ color: j % 3 ? 0xff9017 : 0xfffbc3 }),
    );
    scene.add(bee);
    return { dot, bee };
  });
  const phoenix = Array.from({ length: gifts.has(4) ? 42 : 0 }, (_, j) =>
    glow(scene, map, j % 3 ? 0xff3509 : 0xffac20, 0.61),
  );
  const slash = bladeTrail(scene);
  const contact = ricochet(scene);
  const dust = landingDust(scene, map);
  const brand = groundImpacts(scene, fight, homes, map);
  const wyrm = fight.ids.indexOf(16);
  const sunlight = sun.intensity;
  const fire =
    scalar && wyrm >= 0
      ? dragonFire(scene, display.mode, fight.hard)
      : undefined;
  const mouth = new V();
  const passOffset = new V(),
    earlier = new V(),
    muzzleOffset = new V();
  let passYaw = 0;
  const showTarget = targetRing(scene);
  const onslaught = fullBoardCast(scene, map, homes);
  const cavalry = fight.frames[0].riders
    ? riders(scene, canvas, map)
    : undefined;
  const royalFire = fight.gear.flat().some((g) => g.treasure === "ashes")
    ? pyre(
        scene,
        canvas,
        map,
        homes,
        fight.gear.flat().some(kingAwake),
        compressed,
      )
    : undefined;
  const blood = wounds(scene, fight, homes, scalar);
  let redraw: (() => void) | undefined;
  const hud = Array.from(
    canvas.parentElement!.querySelectorAll<HTMLElement>(".unitHud"),
    (el) => ({
      el,
      width: 0,
      anchor: new V(),
      x: 0,
      y: 0,
      above: 0,
      span: 0,
      box: overheadBox(),
      hit: overheadBox(),
      floating: false,
      hitStep: -1,
      frame: -1,
      count: 0,
      text: "",
      font: 0,
      textWidth: 0,
      visible: false,
    }),
  );
  let fieldWidth = 0,
    fieldHeight = 0;
  let portrait = false,
    aspect = 1;
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    display.resize(w, h);
    // Continue the scene under the floating controls, keeping units and tile picking above them.
    const inset = Math.min(
      h * 0.35,
      parseFloat(
        getComputedStyle(canvas).getPropertyValue("--command-space"),
      ) || 0,
    );
    aspect = w / (h - inset);
    portrait = aspect < (w <= 500 ? 1.25 : 1.12);
    fieldWidth = w;
    fieldHeight = h;
    const width = portrait
      ? assault
        ? Math.max(10.3, aspect * 13.45)
        : Math.max(9.4, aspect * 11.6)
      : Math.max(14.2, aspect * (assault ? 10.1 : 8.45));
    hud.forEach((bar, i) => {
      const base = portrait
        ? Math.max(46, Math.min(72, w * 0.15, (1.88 * w) / width - 5))
        : Math.max(58, Math.min(84, w * 0.06));
      bar.width = Math.round(base * (fight.ids[i] === 16 ? 1.6 : 1));
      bar.el.style.width = bar.width + "px";
    });
    camera.left = -width / 2;
    camera.right = width / 2;
    camera.top = width / aspect / 2;
    camera.bottom = camera.top - (width * h) / w;
    homes.forEach((v, i) => {
      // The final chamber uses the boss formation, regardless of earlier guards.
      const offset = fight.route && i >= 12 ? 8 : 0;
      const slot = i - offset;
      const count = fight.route && !offset ? 8 : fight.ids.length - offset;
      if (fight.ids[i] === 16 || (slot === 4 && count === 5)) {
        v.set(portrait ? 0 : 3.18, 0, portrait ? -3 : 0);
        return;
      }
      const side = i < 4 ? 1 : -1;
      if (i >= 4 && count === 7) {
        const lane =
          fight.ids[offset + 4] === 66 ? [0, -1, 1][slot - 4] : slot - 5;
        if (portrait) v.set(lane * 2.35, 0, lane ? -2.8 : -4.6);
        else v.set(lane ? 2.54 : 4.65, 0, lane * 2.31);
        return;
      }
      if (i >= 4 && fight.ids.length === 10) {
        const lane = Math.floor((i - 4) / 2) - 1;
        const back = i % 2;
        if (portrait)
          v.set(lane * 2.56 + (back ? 0.4 : -0.4), 0, back ? -4.72 : -2.1);
        else v.set(back ? 4.85 : 2.08, 0, lane * 2.28 + (back ? 0.41 : -0.41));
        return;
      }
      const j = i % 4;
      if (portrait) {
        const span = Math.min(3.9, Math.max(3.64, 3.2 / aspect));
        v.set(
          (j - 1.5) * 1.94,
          0,
          side * (span + (j === 0 || j === 3 ? 0.93 : -0.76)),
        );
      } else
        v.set(-side * (j % 2 ? 4.7 : 2.08), 0, [-2.38, -1.45, 1.29, 2.55][j]);
    });
  }
  // Match taps to the actual posed models. A small screen-space allowance
  // around the torso and feet makes narrow silhouettes touch-friendly.
  const ray = new T.Raycaster();
  const cursor = new T.Vector2();
  const projected = new V();
  const automatic = () => canvas.dataset.auto === "true";
  let deciding = false;
  function hitTest(e: PointerEvent, precise: boolean) {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left,
      y = e.clientY - rect.top;
    const living = fight.frames.at(-1)!.hp;
    const bar = hud.findIndex(
      (b) =>
        b.visible &&
        Math.abs(x - b.x) <= b.width / 2 &&
        y >= b.y &&
        y <= b.y + 15,
    );
    if (bar >= 0) return bar;
    if (precise) {
      cursor.set((2 * x) / rect.width - 1, 1 - (2 * y) / rect.height);
      ray.setFromCamera(cursor, camera);
      let nearest = Infinity,
        slot = -1;
      rigs.forEach(({ unit, shadow }, i) => {
        if (!living[i] || !unit.root.visible) return;
        const hit = ray.intersectObject(unit.root, true).find(({ object }) => {
          if (object === shadow) return false;
          for (let node: T.Object3D | null = object; node; node = node.parent)
            if (!node.visible) return false;
          return true;
        });
        if (hit && hit.distance < nearest) {
          nearest = hit.distance;
          slot = i;
        }
      });
      if (slot >= 0) return slot;
    }
    const pixels = (fieldWidth * camera.zoom) / (camera.right - camera.left);
    let best = Infinity,
      chosen = -1;
    rigs.forEach(({ unit }, i) => {
      if (!living[i] || !unit.root.visible) return;
      const radius = Math.max(
        22,
        pixels * (fight.ids[i] === 16 ? 1.8 : 0.64) * unit.root.scale.x,
      );
      for (const h of [0.24, 1, 1.8]) {
        projected
          .copy(unit.root.position)
          .setY(unit.root.position.y + h * unit.root.scale.y)
          .project(camera);
        const d = Math.hypot(
          x - ((1 + projected.x) * fieldWidth) / 2,
          y - ((1 - projected.y) * fieldHeight) / 2,
        );
        if (d <= radius && d < best) {
          best = d;
          chosen = i;
        }
      }
    });
    return chosen;
  }
  // Only release a command on a tap. Panning and cancelled gestures never attack.
  let panX = 0,
    panY = 0;
  let drag:
    | {
        id: number;
        x: number;
        y: number;
        moved: boolean;
        focusSlot?: number;
        turn: LiveBattle["turn"];
      }
    | undefined;
  const startDrag = (e: PointerEvent) => {
    if (
      !e.isPrimary ||
      e.button !== 0 ||
      (!automatic() && !deciding && !Number(canvas.dataset.zoom))
    )
      return;
    canvas.setPointerCapture(e.pointerId);
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      moved: false,
      // At high speeds the unit can move away before pointerup.
      focusSlot: automatic() ? hitTest(e, true) : undefined,
      turn: deciding ? fight.turn : undefined,
    };
  };
  const dragView = (e: PointerEvent) => {
    if (!drag) {
      if ((automatic() || deciding) && e.pointerType !== "touch")
        pointAt(hitTest(e, false), false);
      return;
    }
    if (drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;
    drag.moved = true;
    pointAt(-1, false);
    const scale = (Number(canvas.dataset.zoom) * 0.14) / camera.zoom;
    if (!scale) return;
    const bound = (a: number) => Math.min(1, Math.max(-1, a));
    panX = bound(panX - (2 * dx) / fieldWidth / scale);
    panY = bound(panY + (2 * dy) / fieldHeight / scale);
    drag.x = e.clientX;
    drag.y = e.clientY;
    redraw?.();
  };
  const release = (e: PointerEvent) => {
    if (drag?.id !== e.pointerId) return;
    const tap = drag;
    drag = undefined;
    if (
      e.type === "pointerup" &&
      !tap.moved &&
      Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 6
    ) {
      if (tap.focusSlot !== undefined) {
        if (automatic()) pointAt(tap.focusSlot, true);
      } else if (!automatic() && deciding && tap.turn === fight.turn) {
        pointAt(hitTest(e, true), true);
      }
    }
  };
  const leave = () => pointAt(-1, false);
  canvas.addEventListener("pointerdown", startDrag);
  canvas.addEventListener("pointermove", dragView);
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
  canvas.addEventListener("lostpointercapture", release);
  canvas.addEventListener("pointerleave", leave);
  // Include hidden cavalry, rubble and spell variants before the fight.
  // WebGPU primes its own shaders in the HDR pass.
  if (renderer instanceof T.WebGLRenderer) renderer.compile(scene, camera);
  native?.prepare(
    scene,
    camera,
    display.mode,
    floor?.chambers,
    fight.route
      ? rigs.filter((_, i) => waveOf(i) === 2).map(({ unit }) => unit.root)
      : [],
  );
  const observer = new ResizeObserver(() => {
    resize();
    redraw?.();
  });
  observer.observe(canvas);
  resize();
  const point = new V(),
    aim = new V(),
    dir = new V(),
    up = new V(0, 1, 0);
  const labels = Array.from(
    canvas.parentElement!.querySelectorAll<HTMLElement>(".impactNumber"),
  );
  const occupied: OverheadBox[] = [];
  const narrow = matchMedia("(max-width: 600px)");
  const measure = document.createElement("canvas").getContext("2d");
  function draw(
    step: number,
    p: number,
    time: number,
    lens: { diagonal: boolean; zoom: number; action: boolean; speed?: number },
  ) {
    deciding = p === 1 && !!fight.turn;
    redraw = () => draw(step, p, time, lens);
    // The animation loop must never cancel a press between down and up.
    if (!lens.zoom) panX = panY = 0;
    const previous = fight.frames[Math.max(0, step - 1)];
    const frame = fight.frames[step],
      actor = p === 1 ? (fight.turn?.actor ?? -1) : frame.actor;
    if (vault)
      vault.draw(
        frame,
        previous,
        portrait,
        p,
        (p - impact) / (1 - impact),
        time,
        scalar,
        homes,
      );
    if (fight.deployment && frame.slots && !frame.vault) {
      const slots = deciding ? fight.deployment.slots : frame.slots;
      ranks(slots);
      marks.forEach((ring, i) => {
        const objective =
          frame.goal?.status === "Open" &&
          (frame.goal.type === "Hold"
            ? i < 4 && frame.goal.target === slots[i]
            : frame.goal.target === i);
        ring.visible =
          !!frame.hp[i] &&
          present(i, frame.wave) &&
          (objective || onGround(fight.deployment!.terrain, slots[i]));
        ring.position.copy(homes[i]).setY(0.045);
        ring.material.opacity = objective
          ? 0.85 + scalar * 0.14 * Math.sin(time * 5)
          : 0.42;
        ring.material.color.setHex(objective ? 0xff9437 : 0xffdd80);
      });
    }
    if (frame.vault) for (const mark of marks) mark.visible = false;
    const tick = p < 1 && frame.tick;
    const role = tick ? undefined : rigs[actor]?.unit.role;
    const heal = frame.skill?.healing === true || frame.tick === "regen";
    const hit = frame.change.findIndex((v) => (heal ? v > 0 : v < 0));
    const target = frame.reactions?.length
      ? frame.affected[0]
      : hit === -1
        ? (frame.affected[0] ?? Math.max(0, actor))
        : hit;
    const dragon = role === "Dragon";
    const fly = !!(
      scalar &&
      dragon &&
      (frame.skill?.effect || (frame.fracture && previous.vault?.sweep)) &&
      p < 1 &&
      p > 0
    );
    if (fly) canvas.dataset.flight = "true";
    else if (canvas.dataset.flight) delete canvas.dataset.flight;
    const casting =
      scalar && !frame.tick && p < 1 ? rigs[actor]?.staff : undefined;
    const magic =
      casting && role !== "Mage"
        ? heal
          ? 0x72ffd4
          : 0xffdfa2
        : (frame.skill?.effect || role === "Mage" || role === "Wyvern") &&
            actor >= 0
          ? motions[fight.ids[actor]][6]
          : fight.ids[actor] === flamus
            ? 0xff4b09
            : fight.ids[actor] === malrec
              ? 0x91ff30
              : undefined;
    const ranged =
      !!frame.skill?.fullBoard ||
      frame.tick ||
      heal ||
      dragon ||
      role === "Mage" ||
      role === "Wyvern" ||
      role === "Ranger" ||
      role === "Cleric";
    const multi = frame.change.filter((v) => v < 0).length > 1;
    const origin = homes[Math.max(0, actor)];
    const dest = homes[target];
    const archer =
      scalar && !frame.walk && !frame.tick && !heal && actor !== target
        ? rigs[actor]?.archer
        : undefined;
    dir.subVectors(dest, origin).normalize();
    if (frame.fracture?.hit.length && actor === frame.actor) {
      const arc = frame.fracture.hit;
      dir
        .subVectors(
          placeCell(point, arc[Math.floor(arc.length / 2)], portrait),
          origin,
        )
        .normalize();
    }
    aim
      .copy(dest)
      .addScaledVector(dir, fight.ids[target] === 16 ? -2.6 : -1.46);
    if (frame.vault?.line && !ranged)
      aim.copy(origin).addScaledVector(dir, 0.19);
    else if (multi && !frame.vault?.line) aim.copy(origin).multiplyScalar(0.22);
    const push = smooth((p - 0.07) / 0.36) * (1 - smooth((p - 0.61) / 0.36));
    const strike =
      smooth((p - 0.12) / 0.34) * (1 - smooth((p - impact) / 0.21));
    const rush = origin.distanceTo(aim);

    const after = (p - impact) / (1 - impact);
    const power = actor < 0 ? 0 : Math.max(0, 1 - Math.abs(p - impact) * 7);
    const traveling = !!frame.advancing && p < 1 && !!scalar;
    const stride = traveling ? smooth(p) : 1;
    const distanceAlong = frame.wave ? span * (frame.wave - 2 + stride) : 0;
    const gallop = traveling ? Math.sin(p * pi) : 0;
    if (frame.wave) {
      canvas.dataset.wave = String(frame.wave);
      const index = Math.round(distanceAlong / span);
      const surface = route?.[index] ?? terrain;
      if (surface && canvas.dataset.surface !== surface.name)
        canvas.dataset.surface = surface.name;
    }
    if (traveling) canvas.dataset.travel = distanceAlong.toFixed(2);
    else delete canvas.dataset.travel;
    ambient(scalar * time, portrait, distanceAlong);
    if (!floor) lists?.(scalar * time, portrait);
    floor?.update(scalar * time, portrait, distanceAlong);
    if (siege) {
      const bolts = siege(frame, scalar ? p : 1, portrait, homes, impact);
      if (bolts) canvas.dataset.volley = String(bolts);
      else if (canvas.dataset.volley) delete canvas.dataset.volley;
    }
    blood(step, after, distanceAlong, portrait);
    // Manual panning takes priority until the view is recentered.
    // Status and passive frames update the HUD without replaying an attack.
    const follow = lens.action && actor >= 0 && !frame.tick && !panX && !panY;
    const focus = follow ? push : 0;
    const fallen = scalar && p < 1 ? finishingBlow(frame) : undefined;
    const finale =
      fallen !== undefined &&
      follow &&
      (lens.speed ?? 1) === 1 &&
      !fight.turn &&
      step === fight.frames.length - 1 &&
      !fly;
    const close = finale
      ? smooth((p - 0.13) / 0.43) * (1 - smooth((p - 0.895) / 0.105))
      : 0;
    if (close) canvas.dataset.killCamera = "action";
    else delete canvas.dataset.killCamera;
    if (fallen !== undefined && p >= impact)
      canvas.dataset.finisher = String(fallen);
    else delete canvas.dataset.finisher;
    dust(fallen === undefined ? -1 : p, origin, homes[fallen ?? target]);
    // A broad overhead view and a lower view looking over the party.
    // Move toward impact when zoomed while keeping multi-target attacks centered.
    point
      .copy(multi ? aim : ranged ? dest : aim)
      .multiplyScalar(focus * (0.035 + lens.zoom * 0.095));
    const yaw = lens.diagonal
      ? portrait
        ? -0.22
        : -0.55
      : portrait
        ? 0
        : -0.11;
    const elevation =
      ((frame.vault ? (lens.diagonal ? 43 : 57) : lens.diagonal ? 30 : 48) *
        pi) /
        180 -
      close * 0.27;
    const orbit =
      yaw + close * (0.16 + 0.2 * (p - impact)) * (actor < 4 ? 1 : -1);
    const distance = 20 * Math.cos(elevation);
    const shake = follow ? 0.022 * power : 0;
    const pass = fly && follow ? extension(p) : 0;
    // Lift the action lens as the extended tail crosses the far edge.
    // The static and manually panned views keep their chosen framing.
    const overhead = pass && !portrait ? Math.sin(pi * p) ** 6 : 0;
    const height =
      (portrait ? 1.08 : 1.21) + pass * (0.78 + 1.84 * overhead) - close * 0.24;
    if (portrait) point.z -= assault ? 1.13 : 1.46 * gallop;
    else point.x += 1.46 * gallop;
    if (close && fallen !== undefined) {
      const victim = homes[fallen];
      point.lerp(victim, close);
      if (!ranged) point.addScaledVector(dir, -0.47 * close);
    }
    camera.position.set(
      point.x + distance * Math.sin(orbit) + shake * Math.sin(p * 103),
      height + 20 * Math.sin(elevation),
      point.z + distance * Math.cos(orbit),
    );
    camera.lookAt(point.x, height, point.z);
    camera.zoom =
      (1 +
        lens.zoom * 0.14 * (1 - gallop) +
        focus * 0.025 -
        0.08 * gallop -
        (portrait ? 0.42 : 0.345 + 0.048 * overhead) * pass) *
      (lens.diagonal ? (portrait ? 0.87 : 0.91) : 1);
    if (frame.vault) {
      const size = portrait
        ? Math.max(9.1, 14.4 * aspect)
        : Math.max(15.7, aspect * 8.6);
      camera.zoom *= (camera.right * 2) / size;
    }
    camera.zoom *=
      1 +
      close *
        (fallen !== undefined && fight.ids[fallen] === 16
          ? 0.55
          : portrait
            ? 0.72
            : 1.04);
    const panScale = 1 - 1 / (1 + lens.zoom * 0.14);
    camera.translateX(panX * camera.right * panScale);
    camera.translateY(panY * camera.top * panScale);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const level = detail.update(
      (canvas.width * camera.zoom) / (camera.right - camera.left),
      lens.zoom,
      close,
    );
    if (canvas.dataset.detail !== level) canvas.dataset.detail = level;
    if (frame.vault && deciding) vault?.project(camera);
    const resolved = after >= 0 ? frame : previous;
    occupied.length = 0;
    let impacts = 0;
    // A fallen knight stays where the last fatal hit landed, even after a revive.
    for (let i = 0; i < rigs.length; i++) {
      const { unit, circle, flash, shadow, aura } = rigs[i];
      const passing = traveling && i >= 4 && waveOf(i) === frame.wave! - 1;
      const onStage = present(i, frame.wave);
      const visible = onStage || passing;
      unit.root.visible = visible;
      shadow.visible = visible;
      if (!visible) {
        rigs[i].condition?.hide();
        aura.visible = false;
        flash(-1, 0, 0, 0);
        hud[i].visible = false;
        hud[i].floating = false;
        hud[i].el.style.visibility = "hidden";
        if (labels[i]) labels[i].style.opacity = "0";
        continue;
      }
      const active = i === actor && !tick;
      rigs[i].heat?.(
        active && frame.spentBurn && scalar && after >= 0 && after <= 1
          ? Math.sin(pi * after)
          : 0,
      );
      const hitNow = frame.change[i] < 0,
        healed =
          frame.change[i] > 0 ||
          (heal && !!frame.skill?.effect && frame.affected.includes(i));
      const dead = frame.hp[i] === 0;
      const shield = absorbed(previous, frame, i);
      const struck = !frame.tick && actor >= 0 && !active && (hitNow || shield);
      const loss = Math.min(
        1,
        Math.max(0, -frame.change[i]) / Math.max(1, fight.units[i].hp),
      );
      const force = shield ? 0.27 : 0.45 + 0.75 * Math.sqrt(loss);
      const blow = finalBlow(fight.frames, step, i);
      const from = homes[blow ?? actor];
      const rising = healed && step > 0 && fight.frames[step - 1].hp[i] === 0;
      const down = dead
        ? hitNow
          ? scalar && blow !== undefined
            ? fallProgress(p)
            : smooth(after * 1.15)
          : 1
        : rising && scalar
          ? 1 - smooth(p * 1.12)
          : 0;
      const recoil =
        struck && after >= 0
          ? Math.sin(pi * clamp(after * 1.4)) * (1 - down) * force
          : 0;
      const pos = unit.root.position.copy(homes[i]);
      if (frame.wave) {
        let location = waveOf(i);
        if (i < 4 && dead) {
          let at = step;
          while (at > 0 && !fight.frames[at - 1].hp[i]) at--;
          location = fight.frames[at].wave!;
        }
        const offset = location ? (location - 1) * span - distanceAlong : 0;
        if (portrait) pos.z -= offset;
        else pos.x += offset;
        if (i < 4 && !dead && traveling) {
          const drift =
            gallop *
            (0.72 * Math.sin(i * 1.6) + 0.25 * Math.sin(2 * pi * p + i));
          if (portrait) pos.z -= drift;
          else pos.x += drift;
        }
      }
      const movement = active && !ranged ? push : 0;
      if (movement > 0) pos.lerp(aim, movement);
      const side = i < 4 ? 1 : -1;
      const dx = from ? homes[i].x - from.x : 0;
      const dz = from ? homes[i].z - from.z : 0;
      const norm = Math.hypot(dx, dz) || 1;
      const shift = 0.22 * recoil + (blow !== undefined ? 0.29 * down : 0);
      pos.x += (shift * dx) / norm;
      pos.z += (shift * dz) / norm;
      const facing = frame.vault?.line
        ? frame.vault.line.facing[i] + (portrait ? pi * 0.5 : 0)
        : portrait
          ? (side === 1 ? pi : 0) + homes[i].x * 0.095 * side
          : side * pi * 0.5 +
            homes[i].z * 0.062 * side -
            (fight.ids[i] === 15 ? 0.64 : 0.17) * side;
      const incoming = Math.atan2(-dx, -dz) - facing;
      const turn = Math.atan2(dir.x, dir.z) - facing;
      const brace =
        scalar && struck
          ? smooth((p - 0.27) / 0.18) * (1 - smooth((p - 0.62) / 0.3))
          : 0;
      const facingBlow = blow !== undefined ? smooth(down * 1.65) : 0;
      unit.root.rotation.y =
        facing +
        (active && !heal
          ? Math.atan2(Math.sin(turn), Math.cos(turn)) *
            (archer || casting
              ? smooth(p / 0.1) * (1 - smooth((p - 0.61) / 0.36))
              : push)
          : 0) +
        Math.atan2(Math.sin(incoming), Math.cos(incoming)) *
          Math.max(facingBlow, brace * (unit.role === "Guardian" ? 0.8 : 0.46));
      if (scalar && frame.walk && frame.actor === i && p < 1) {
        const path = frame.walk,
          idx = Math.min(
            path.length - 2,
            Math.floor(smooth(p) * (path.length - 1)),
          );
        const here = placeCell(point, path[idx], portrait),
          next = placeCell(earlier, path[idx + 1], portrait);
        const dir = Math.atan2(next.x - here.x, next.z - here.z) - facing;
        unit.root.rotation.y +=
          Math.atan2(Math.sin(dir), Math.cos(dir)) *
          smooth(Math.min(p, 1 - p) * 9);
      }
      const crossing = i < 4 && !dead && traveling;
      const running =
        frame.walk && frame.actor === i && scalar
          ? Math.min(1, Math.sin(p * pi) * 3)
          : crossing
            ? Math.min(1, gallop * 2.7)
            : scalar && movement > 0 && movement < 1
              ? smooth(Math.min(movement, 1 - movement) * 4) *
                Math.min(1, rush / 0.85)
              : 0;
      // Two-handed axes rotate about a shared haft in the rig. Blend
      // wind-up into contact there, without a second wrist rotation.
      const axe = "rest" in unit && twoHandedAxe(unit.rest.id);
      const swing = axe ? strike * 0.5 * (1 - power) + power : strike;
      const frozen = resolved.statuses[i].some((s) => s.kind === "freeze");
      const idle = scalar && !frozen ? time + i : undefined;
      const metres =
        frame.walk && i === frame.actor
          ? smooth(p) * (frame.walk.length - 1) * 1.46
          : crossing
            ? distanceAlong
            : movement * rush;
      pose(
        unit,
        idle ?? 0,
        running,
        active && !archer ? (ranged ? push : swing) : 0,
        recoil,
        down,
        running && "marchClip" in unit && unit.marchClip
          ? stridePhase(unit, fight.ids[i], metres)
          : undefined,
      );
      if (active && scalar)
        perform(
          unit,
          fight.ids[i],
          p,
          frame.skill?.effect ? 1 : frame.skill?.cooldown ? 0.64 : 0.42,
          frame.skill,
        );
      const airborne = fly && active;
      if (fight.ids[i] === 16) {
        unit.root.rotation.z = 0;
        if (airborne) {
          // Bank across the formation on an oval. Both camera layouts use
          // the same world-space pass, rotated to follow the deployment.
          const phase = smooth(p);
          const altitude = Math.sin(pi * p) ** 2;
          passYaw = flightOffset(passOffset, p, portrait);
          pos.add(passOffset);
          unit.root.rotation.y = facing + passYaw;
          unit.root.rotation.z =
            -0.42 * altitude * Math.sin(2 * pi * phase + 0.54);
          unit.body.rotation.x +=
            altitude * (0.18 - 0.38 * Math.sin(2 * pi * p));
          unit.head.rotation.x += 0.37 * push;
          flyover(unit, p, altitude);
        }
        shadow.position.copy(pos).setY(0.018);
        shadow.scale.setScalar(1.65 + pos.y * 0.25);
        shadow.material.opacity = 1 - pos.y * 0.21;
      }
      aura.visible = !!(
        scalar &&
        frame.skill?.effect &&
        frame.affected.includes(i) &&
        !frame.resisted.includes(i) &&
        after >= 0 &&
        after < 1
      );
      if (aura.visible) {
        aura.position.copy(pos).setY(pos.y + 0.06 + after * 1.52);
        aura.material.color.setHex(magic ?? 0xffb450);
        aura.scale.setScalar(0.54 + Math.sin(pi * after) * 0.63);
        aura.material.opacity = 1 - after;
      }
      if (active && !ranged) {
        const shieldBash =
          fight.ids[i] === 5 && "strikeClip" in unit && unit.strikeClip;
        if (unit.role === "Guardian" && frame.skill?.taunt && !shieldBash) {
          const shield =
            unit.arms["rest" in unit && unit.rest.id === 5 ? 0 : 1];
          shield.arm.rotation.x -= 0.83 * power;
          shield.hand.rotation.x += 0.83 * power;
        }
        if (
          fight.ids[i] !== 67 &&
          !shieldBash &&
          !("chopClip" in unit && unit.chopClip)
        )
          unit.body.rotation.y -= power * 0.81;
        // Blender weapons hang point down at rest. Bring the blade
        // forward at contact, keeping both hands on the long axes.
        if ("rest" in unit) {
          if (
            unit.role === "Guardian" &&
            unit.rest.id !== 5 &&
            !unit.strikeClip &&
            !frame.skill?.taunt
          ) {
            const grip = unit.arms[0];
            grip.arm.rotation.x -= 0.67 * power;
            grip.hand.rotation.x -= 0.82 * power;
          }
        } else {
          unit.arms[0].arm.rotation.x -= 0.62 * power;
          unit.arms[0].hand.rotation.x += 0.66 * power;
        }
        // A two-handed cleave is already wound through the hips. Spinning
        // just the spine would drive the haft back through the shoulders.
        if (
          multi &&
          fight.ids[i] !== 67 &&
          !("cleaveClip" in unit && unit.cleaveClip)
        )
          unit.body.rotation.y += smooth((p - 0.32) / 0.34) * pi * 2;
      }
      battleStance(
        unit,
        fight.ids[i],
        active && scalar ? p : 0,
        running,
        down,
        idle,
      );
      if (
        scalar &&
        struck &&
        !previous.statuses[i].some((s) => s.kind === "freeze")
      )
        receiveBlow(
          unit,
          fight.ids[i],
          p,
          shield,
          force,
          Math.sin(incoming) > 0 ? 1 : -1,
          down,
        );
      if (scalar && dead && hitNow && struck && blow !== undefined)
        collapse(
          unit,
          fight.ids[i],
          p,
          Math.sin(incoming) > 0 ? 1 : -1,
          !!ranged,
        );
      rigs[i].feet?.(metres, running, active ? p : 0, down);
      rigs[i].archer?.pose(
        p,
        active && archer && !down && !frozen ? dest : undefined,
        frame.volleyTargets,
        homes,
      );
      rigs[i].maul?.(time * scalar, active && scalar ? p : 0, down);
      const condition = rigs[i].condition;
      if (condition) {
        if (!onStage || !resolved.hp[i]) condition.hide();
        else
          condition.update(pos, unit.root.scale.y, resolved.statuses[i], time);
      }
      circle.visible = !airborne && (!dead || (after < 0 && hitNow));
      if (active) {
        beacon.position.copy(pos).setY(pos.y + 0.12);
        beacon.material.opacity = 0.42 + 0.17 * Math.sin(time * 6);
      }
      beacon.visible = actor >= 0 && !tick;
      circle.material.opacity = active ? 0.99 : 0.34;
      circle.scale.setScalar(active ? 1.1 + 0.09 * Math.sin(time * 8) : 1);
      flash(
        hitNow || healed || shield ? after : -1,
        pos.x,
        healed ? 0.67 : 1.24,
        pos.z,
        healed,
        shield ? 0.7 : healed ? 1 : 0.58 + 0.58 * force,
      );
      const bar = hud[i];
      const screen = bar.anchor;
      // Anchor to the moving rig. Ashwing's head lunges well past his
      // chest, so place his wider bar over the span of his wings.
      if (fight.ids[i] === 16)
        screen.copy(pos).setY(pos.y + (lens.diagonal ? 4.45 : 5.42));
      else {
        unit.head.getWorldPosition(screen);
        screen.y += 0.49 * unit.root.scale.y;
      }
      screen.project(camera);
      const x = ((screen.x + 1) * fieldWidth) / 2;
      const y = ((1 - screen.y) * fieldHeight) / 2;
      // React may commit the new effects one paint after contact. Allow
      // room for the incoming stack while the old badges are still visible.
      const snapshot = after >= 0 ? step : Math.max(0, step - 1);
      if (bar.frame !== snapshot) {
        bar.frame = snapshot;
        bar.count = badges(resolved.statuses[i]).length;
      }
      const rendered = bar.el.firstElementChild?.classList.contains("effects")
        ? bar.el.firstElementChild.childElementCount
        : 0;
      const count = Math.max(
        rendered,
        bar.count +
          Number(
            resolved.round === frame.round && resolved.taunting.includes(i),
          ),
      );
      const columns = narrow.matches ? (count === 4 ? 2 : 3) : 4;
      bar.above = count ? 2 + Math.ceil(count / columns) * 20 : 0;
      bar.span = Math.max(bar.width, Math.min(columns, count) * 23);
      bar.visible =
        !!resolved.hp[i] &&
        onStage &&
        (!traveling || i < 4 || stride > 0.78) &&
        x >= 0 &&
        x <= fieldWidth &&
        y <= fieldHeight + 15 &&
        y >= -fieldHeight * 0.24;
      bar.el.style.visibility = bar.visible ? "visible" : "hidden";
      bar.x = x;
      bar.y = y - 22;
      if (bar.visible) {
        placeOverhead(
          bar.box,
          occupied,
          fieldWidth,
          fieldHeight,
          x,
          bar.y - bar.above,
          bar.span,
          bar.above + 12,
        );
        bar.x = bar.box.x;
        bar.y = bar.box.top + bar.above;
        bar.el.style.transform =
          "translate3d(" +
          Math.round(bar.x - bar.width / 2) +
          "px," +
          Math.round(bar.y) +
          "px,0)";
      }
      bar.floating =
        !!labels[i] && (hitNow || healed) && after >= 0 && after < 1;
      if (bar.floating) impacts++;
      else if (labels[i]) labels[i].style.opacity = "0";
    }
    // Reserve every living unit's health and icons first. Group attacks
    // use smaller text and a shorter rise to stay near each victim.
    if (impacts)
      for (let i = 0; i < hud.length; i++) {
        const bar = hud[i];
        if (!bar.floating) continue;
        const label = labels[i];
        const text = label.textContent || "";
        const font = Math.round(
          !frame.change[i]
            ? Math.min(14, Math.max(11, fieldWidth * 0.012))
            : impacts > 1
              ? Math.min(24, Math.max(16, fieldWidth * 0.02))
              : Math.min(31, Math.max(18, fieldWidth * 0.023)),
        );
        if (bar.text !== text || bar.font !== font) {
          bar.text = text;
          bar.font = font;
          label.style.fontSize = font + "px";
          if (measure) measure.font = "700 " + font + "px Inter, sans-serif";
          bar.textWidth =
            Math.ceil(measure?.measureText(text).width ?? font * text.length) +
            14;
        }
        const height = Math.ceil(font * 1.15) + 2;
        const rise = impacts > 1 ? 6 : 12;
        const above = bar.y - bar.above - 6 - height - rise;
        placeOverhead(
          bar.hit,
          occupied,
          fieldWidth,
          fieldHeight,
          bar.x,
          above >= 4 ? above : bar.y + 18,
          bar.textWidth,
          height + rise,
          true,
          bar.hitStep === step,
        );
        bar.hitStep = step;
        label.style.opacity = String(1 - after * after);
        label.style.transform =
          "translate3d(" +
          Math.round(bar.hit.x) +
          "px," +
          Math.round(bar.hit.top + rise * (1 - after)) +
          "px,0) translateX(-50%)";
      }
    const staff = casting?.(frame.skill);
    pulse.color.setHex(
      frame.tick === "freeze"
        ? 0xb097ff
        : frame.tick === "poison"
          ? 0x96ed38
          : frame.tick === "burn"
            ? 0xff3806
            : (magic ?? (heal ? 0x53ffaf : 0xffb450)),
    );
    const radiance =
      magic !== undefined && scalar && !tick
        ? smooth((p - 0.1) / 0.2) * (1 - smooth((p - 0.48) / 0.34))
        : 0;
    pulse.intensity = power * (frame.tick ? 2 : 11) + radiance * 5;
    pulse.position.copy(multi ? aim : dest);
    pulse.position.y += 1.62;
    if (staff && p < impact) {
      const travel = staffFlight(p);
      pulse.position.copy(staff).lerp(dest, travel);
      pulse.position.y += travel * 1.32 + Math.sin(pi * travel) * 0.43;
    } else if (radiance > 0 && ranged) {
      const travel = smooth((p - launch) / (impact - launch));
      pulse.position.copy(dest).lerp(origin, 1 - travel);
      pulse.position.y += 1.02 + Math.sin(pi * travel) * 0.95;
    }
    shot.visible = bolt.visible =
      !frame.tick && actor >= 0 && ranged && p > launch && p < impact;
    if (shot.visible) {
      const flight = clamp((p - launch) / (impact - launch));
      if (staff) shot.position.copy(pulse.position);
      else {
        shot.position.copy(origin).lerp(dest, flight);
        shot.position.y += 1.32 + Math.sin(flight * pi) * 0.43;
      }
      shot.material.color.setHex(magic ?? (heal ? 0x56ffae : 0xffcd6c));
      bolt.material.color.setHex(magic ?? 0xffeb9a);
      bolt.position.copy(shot.position);
      bolt.visible = !staff && !heal && role !== "Mage" && role !== "Wyvern";
      bolt.quaternion.setFromUnitVectors(up, dir);
      if (archer?.arrow.visible && !frame.volleyTargets) {
        shot.position.copy(archer.arrowTip);
        bolt.visible = false;
      }
    }
    arrows.forEach((a, i) => {
      const to = frame.volleyTargets?.[i];
      a.visible = to !== undefined && shot.visible && !archer?.arrow.visible;
      if (a.visible && to !== undefined) {
        const f = clamp((p - launch) / (impact - launch));
        const arc = Math.sin(pi * f);
        a.position.copy(origin).lerp(homes[to], f);
        a.position.y += 1.24 + (0.4 + 0.18 * i) * arc;
        a.position.z += arc * (i - 2) * 0.34;
        a.quaternion.setFromUnitVectors(
          up,
          point.subVectors(homes[to], origin).normalize(),
        );
      }
    });
    if (frame.volleyTargets) shot.visible = bolt.visible = false;
    swarm.forEach(({ bee, dot }, i) => {
      bee.visible = dot.visible = !!(scalar && frame.swarm && p < 1);
      if (!bee.visible) return;
      const angle = i * 2.4 + p * 10;
      const f = clamp(p * 1.52 - i * 0.009);
      const spread = 0.08 + Math.sin(pi * f) * 0.54;
      bee.position
        .copy(origin)
        .lerp(dest, f)
        .add(
          point.set(
            Math.sin(angle) * spread,
            1.3 + Math.cos(angle) * spread,
            Math.sin(angle * 2) * spread,
          ),
        );
      bee.rotation.set(angle, p * 8, i);
      dot.position.copy(bee.position);
      dot.material.opacity = Math.sin(p * pi);
    });
    phoenix.forEach((ember, i) => {
      ember.visible = !!(scalar && frame.rebirth && p < 1);
      if (!ember.visible) return;
      const f = (i % 21) / 21,
        t = Math.sin(pi * p),
        x = f * t * 1.55 * (i % 2 ? -1 : 1);
      ember.position
        .copy(dest)
        .add(point.set(x, 0.35 + 1.9 * p + t * f * f, Math.sin(i * 3) * 0.26));
      ember.material.opacity = t * (1 - f * 0.6);
    });
    if (role === "Wyvern" && shot.visible) {
      rigs[actor].unit.arms[0].hand.getWorldPosition(mouth);
      const flight = clamp((p - launch) / (impact - launch));
      shot.position.copy(mouth).lerp(point.copy(dest).setY(1.13), flight);
      shot.position.y += 0.46 * Math.sin(pi * flight);
    }
    if (dragon) {
      rigs[actor].unit.arms[0].hand.getWorldPosition(mouth);
      if (fly) muzzleOffset.subVectors(mouth, rigs[actor].unit.root.position);
      bolt.visible = shot.visible = false;
      pulse.position.copy(mouth);
      pulse.color.setHex(fight.hard ? 0xb173ff : 0xff6717);
      pulse.intensity =
        (scalar ? 14 : 0) *
        smooth((p - 0.06) / 0.16) *
        smooth((0.69 - p) / 0.16);
    }
    fire?.draw(
      frame,
      dragon ? p : 0,
      portrait,
      fly,
      passYaw,
      origin,
      mouth,
      muzzleOffset,
      homes,
      wyrm >= 0 && frame.hp[wyrm] && rigs[wyrm].unit.root.visible
        ? rigs[wyrm].unit.root.position
        : undefined,
      time,
      resolved.vault?.blaze,
    );
    if (fire) {
      sun.intensity = sunlight * (1 - 0.37 * fire.heat);
      if (fire.heat > 0)
        canvas.dataset.breath = fight.hard ? "obsidian" : "ashwing";
      else if (canvas.dataset.breath) delete canvas.dataset.breath;
    }
    const swiping = actor >= 0 && !ranged && !!scalar && !frame.skill?.taunt;
    slash(
      swiping ? p : 0,
      rigs[actor]?.unit.root.position ?? origin,
      dir,
      multi,
      role === "Reaver",
    );
    contact(
      actor >= 0 &&
        !frame.tick &&
        !heal &&
        scalar &&
        (frame.change[target] < 0 || absorbed(previous, frame, target))
        ? after
        : -1,
      origin,
      dest,
      absorbed(previous, frame, target),
    );
    const scorches = brand(step, p, distanceAlong, portrait);
    if (scorches) canvas.dataset.scorches = String(scorches);
    else if (canvas.dataset.scorches) delete canvas.dataset.scorches;
    magicEffects.draw(
      fight.ids[frame.actor],
      frame,
      scalar && !frame.tick ? p : 0,
      rigs[frame.actor]?.unit.root.position ?? origin,
      homes,
      staff,
    );
    cavalry?.(frame, p, portrait, scalar);
    royalFire?.(frame, p, scalar);
    onslaught(frame, p, scalar);
    if (frame.skill?.fullBoard && p < 1)
      canvas.dataset.fullBoard = frame.skill.name;
    else if (canvas.dataset.fullBoard) delete canvas.dataset.fullBoard;
    const selected = Number(canvas.dataset.focus ?? -1);
    showTarget(
      selected >= 4 && resolved.hp[selected]
        ? rigs[selected].unit.root
        : undefined,
      fight.ids[selected] === 16,
      time,
    );
    if (renderer instanceof T.WebGLRenderer) {
      if (puddles) puddles.render(renderer, camera, scalar * time);
      else if (floor?.ice) floor.ice.render(renderer, camera);
      else renderer.render(scene, camera);
      display.finish();
    } else native!.render(time * scalar);
  }
  return {
    draw,
    dispose() {
      canvas.removeEventListener("pointerdown", startDrag);
      canvas.removeEventListener("pointermove", dragView);
      canvas.removeEventListener("lostpointercapture", release);
      canvas.removeEventListener("pointerup", release);
      canvas.removeEventListener("pointercancel", release);
      canvas.removeEventListener("pointerleave", leave);
      observer.disconnect();
      fire?.dispose();
      native?.dispose();
      magicEffects.dispose();
      puddles?.dispose();
      floor?.dispose();
      detail.dispose();
      disposeScene(scene);
      scene.environment?.dispose();
      display.dispose();
      if (!native) renderer.dispose();
    },
  };
}
