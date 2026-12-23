import { presentation } from "./finish";
import { furnace } from "./furnace";
import { dress, previewEquipment } from "./equipment";
import * as T from "three";
import { focusColor } from "./elementalFocus";
import { battleStance } from "./stance";
export { prepareKnights } from "./company";
import {
  drake,
  wyvern,
  veyr,
  isSovereign,
  hasFocus,
  mages,
  proportions,
  realmUnit,
  flamus,
  isHero,
  malrec,
} from "../game";
import { extension, flyover } from "./drake";
import { perform } from "./motion";
import { spells } from "./spells";
import { kit } from "../abilities";
import { haze as castGlow } from "./effects";
import { obsidian, retainKnights } from "./company";
import { knight, pose } from "./knight";
import { galleryLight } from "./galleryLight";
import { plinth } from "./plinth";
import { archery } from "./archery";
import { footwork } from "./footwork";
import { disposeScene, lightRig } from "./forge";

import { hallWindows } from "./hallWindows";

type Capture = (degrees: number, mode: string) => void;

export function viewer(
  canvas: HTMLCanvasElement,
  id: number,
  inspect?: (capture: Capture) => void,
  black = false,
  gear: import("../game").Gear[] = [],
) {
  let eyeLevel = false;
  const scene = new T.Scene();
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  const display = presentation(renderer, "gallery");
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.toneMappingExposure = 0.84;
  renderer.shadowMap.type = T.PCFShadowMap;
  const { key, fill, rim } = lightRig(scene);
  display.shadows(key);
  if (renderer.extensions.has("EXT_color_buffer_float")) {
    scene.environment = hallWindows();
    scene.environmentIntensity = 0.32;
    for (const light of scene.children) {
      if (light instanceof T.HemisphereLight) light.intensity = 0.58;
      else if (light instanceof T.DirectionalLight) light.intensity *= 0.85;
    }
  }
  // Place the key over the viewer's left shoulder. A narrow, cool
  // back light picks out loose strands, weapon edges and the far shoulder.
  key.position.set(-3.8, 3.24, 4.15);
  fill.position.set(3.1, 1, 3.8);
  fill.color.set(0xa6c9ff);
  fill.intensity = 0.93;
  rim.position.set(2.4, 2.1, -3.9);
  rim.intensity = 3.12;
  key.target.position.y = 1.16;
  scene.add(key.target);
  key.intensity = 3.15;
  key.shadow.normalBias = 0.002;
  key.shadow.bias = -0.000075;
  key.shadow.radius = display.mode === "Cinematic" ? 4 : 2.6;
  key.shadow.camera.far = 12;
  const edge = new T.DirectionalLight(0xadcfff, 2.65);
  edge.position.set(-2, 1, -3.2);
  scene.add(edge);
  Object.assign(key.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2 });
  key.shadow.camera.updateProjectionMatrix();
  if (drake(id) || id === 15) {
    const forge = new T.PointLight(
      id === wyvern ? 0x96ed38 : 0xff631e,
      drake(id) ? 2.4 : 0.95,
      4,
    );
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
  if (isHero(id)) {
    const soft = new T.DirectionalLight(0xffebd8, 0.29);
    soft.position.set(1, 0.5, 4);
    scene.add(soft);
  }
  const model = knight(scene, id);
  // Gallery and the Forge fitting room both compare the original model.
  const switchGear =
    gear.length && canvas.hasAttribute("data-hide-gear")
      ? previewEquipment(model.root, id, gear)
      : undefined;
  if (!switchGear) dress(model.root, id, gear);
  display.receive(model.root);
  const helmet = gear.some((g) => g.slot === 0);
  const slots = gear.map((g) => g.slot).join(",");
  canvas.dataset.gear = slots;
  let hidden = false;
  let bow: ReturnType<typeof archery>;
  const mark = new T.Vector3();
  const ranger = "drawClip" in model && !!model.drawClip;
  function syncGear() {
    if (!switchGear || hidden === (canvas.dataset.hideGear === "true")) return;
    hidden = !hidden;
    bow?.detach();
    bow = undefined;
    switchGear(!hidden);
    canvas.dataset.gear = hidden ? "" : slots;
  }
  syncGear();
  const maul = id === 67 ? furnace(model.root) : undefined;
  const previewCast = spells(scene, castGlow());
  const spotlight = [new T.Vector3()];
  const signature = { skill: kit(id).at(-1), affected: [0], resisted: [] };
  if (black) obsidian(model.root);
  const { eye, head, body } = proportions(id);
  const short = body < 1;
  const crowned =
    isSovereign(id) || mages.includes(id) || (realmUnit(id)?.rank ?? 0) >= 4;
  if (drake(id)) {
    // The tongue glows inside the jaw. Bounce a little of that light onto
    // the teeth and lips as Ashwing turns, without lighting the entire head.
    const heat = new T.PointLight(
      id === wyvern ? 0x96ed38 : 0xff5a12,
      id === wyvern ? 0.043 : 0.102,
      0.245,
    );
    heat.position.set(0, -0.104, 0.298);
    if (id === wyvern) heat.position.multiplyScalar(0.8);
    model.arms[1].hand.add(heat);
  }
  if (hasFocus(id)) {
    // Colored bounce lights follow both orbs in the Gallery. Keep the
    // battle renderer on emissive geometry for the larger group scenes.
    for (const { hand } of model.arms) {
      if (!hand.userData.focus) continue;
      const light = new T.PointLight(focusColor(id), 0.082, 0.63);
      light.position.fromArray(hand.userData.focus);
      hand.add(light);
    }
  }
  if (id === malrec || id === flamus) {
    const darkMagic = id === malrec;
    const aura = new T.PointLight(
      darkMagic ? 0xa9ff47 : 0xff6a24,
      darkMagic ? 0.072 : 0.33,
      darkMagic ? 0.59 : 0.88,
    );
    aura.position.set(0, darkMagic ? 0.109 : 0.19, darkMagic ? 0.066 : 0.035);
    model.arms[darkMagic ? 0 : 1].hand.add(aura);
  }
  const camera = new T.PerspectiveCamera(32, 1, 0.1, 30);
  const fitLight = galleryLight(scene, camera, id);
  model.root.traverse((part) => {
    if (part instanceof T.Mesh && part.castShadow) part.receiveShadow = true;
  });
  pose(model, 0);
  const footprint = plinth(scene, model.root, drake(id));
  const plant =
    "marchClip" in model && model.marchClip ? footwork(model, id) : undefined;
  // The original portraits were painted from below the chin. Keep a
  // separate offset for each framing so inspecting a face doesn't tip
  // the base when returning to the full figure.
  const elevation = [
    -7, -13, -11, -14, -13, -12, -14, -7, -13, -15, -10, -9, -4, -13, -8, -9, 0,
    -2, -2,
  ];
  const initialAngle = drake(id)
    ? 0.46
    : [6, 8, 9, 10].includes(id)
      ? 0.16
      : -0.055;
  const pitch = { portrait: 0, full: 0 };
  const framing = () =>
    canvas.dataset.framing === "portrait" ? "portrait" : "full";
  function tilt(delta: number) {
    const mode = framing();
    pitch[mode] = T.MathUtils.clamp(
      pitch[mode] + delta,
      mode === "full" ? -0.14 : -0.22,
      mode === "full" ? 0.42 : 0.65,
    );
  }
  let angle = initialAngle,
    prevY = 0,
    dragging = false,
    prev = 0,
    zoom = 1;
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    display.resize(w, h);
    camera.aspect = w / h;
    fitLight();
    camera.updateProjectionMatrix();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  function down(e: PointerEvent) {
    canvas.setPointerCapture(e.pointerId);
    dragging = true;
    prev = e.clientX;
    prevY = e.clientY;
  }
  function move(e: PointerEvent) {
    if (dragging) {
      angle += (e.clientX - prev) * 0.015;
      tilt((e.clientY - prevY) * 0.004);
      prevY = e.clientY;
      prev = e.clientX;
    }
  }
  function release() {
    dragging = false;
  }
  function reset() {
    angle = initialAngle + (canvas.dataset.rear === "true" ? Math.PI : 0);
    pitch.full = pitch.portrait = 0;
    zoom = 1;
  }
  function keydown(e: KeyboardEvent) {
    if (e.key.startsWith("Arrow") || e.key === "Home") e.preventDefault();
    if (e.key === "ArrowUp") tilt(0.08);
    if (e.key === "ArrowDown") tilt(-0.08);
    if (e.key === "Home") reset();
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
  canvas.addEventListener("resetview", reset);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let last = -100;
  let rear = false;
  let previousFrame = canvas.dataset.framing;
  const target = new T.Vector3(),
    right = new T.Vector3();
  function frame(x: number, y: number, z: number, portrait: boolean) {
    target.set(x, y, z);
    if (!eyeLevel) {
      const offset = portrait ? pitch.portrait : pitch.full;
      const arm = camera.position.sub(target);
      arm.applyAxisAngle(
        right.crossVectors(camera.up, arm).normalize(),
        -offset,
      );
      arm.add(target);
    }
    camera.lookAt(target);
  }
  let start = -Infinity;
  function preview(e: Event) {
    signature.skill = kit(id).at((e as CustomEvent<number>).detail ?? -1);
    canvas.dataset.skill = signature.skill?.name;
    start = performance.now();
    reset();
  }
  canvas.addEventListener("perform", preview);
  // Stay attached to the gem even as the arm breathes or the stance changes.
  // Orbit in the local frame so an axe hand can be viewed from behind.
  let detail: T.Object3D | undefined;
  let verticalAxis: number | undefined,
    sign = 1;
  const along = new T.Vector3(),
    out = new T.Vector3(),
    vertical = new T.Vector3();
  function inspectPiece() {
    if (!detail) return;
    const ring = detail.name !== "Jewel9";
    const world = detail.matrixWorld;
    detail.updateWorldMatrix(true, false);
    target.set(0, 0, ring ? 1.05 : 0).applyMatrix4(world);
    out.setFromMatrixColumn(world, 2);
    const unit = out.length();
    out.normalize();
    // Choose a screen vertical once. Breathing across 45 degrees must
    // never make the view snap to the other axis.
    if (verticalAxis === undefined) {
      along.setFromMatrixColumn(world, 1).normalize();
      vertical.setFromMatrixColumn(world, 0).normalize();
      verticalAxis = !ring || Math.abs(along.y) > Math.abs(vertical.y) ? 1 : 0;
      sign = world.elements[verticalAxis * 4 + 1] < 0 ? -1 : 1;
    }
    vertical.setFromMatrixColumn(world, verticalAxis).multiplyScalar(sign);
    right.crossVectors(vertical, out).normalize();
    camera.up.crossVectors(out, right).normalize();
    out
      .applyAxisAngle(right, -pitch.full)
      .applyAxisAngle(camera.up, initialAngle - angle);
    const distance =
      (unit * (ring ? 7.3 : 6.7)) /
      Math.min(1, camera.aspect) /
      (zoom === 1 ? 1 : 1.55);
    // At the default angle crop the foreground cuff just ahead of the
    // stone. Leave room for the entire band when rotating to a side view.
    const clearance =
      1.1 +
      Math.min(1.1, Math.abs(initialAngle - angle) + Math.abs(pitch.full));
    camera.near = Math.max(0.005, distance - unit * clearance);
    camera.updateProjectionMatrix();
    camera.position.copy(target).addScaledVector(out, distance);
    camera.lookAt(target);
  }
  function draw(ms: number) {
    if (ms - last < 32) return;
    syncGear();
    if (rear !== (canvas.dataset.rear === "true")) {
      rear = !rear;
      angle = initialAngle + (rear ? Math.PI : 0);
    }
    const slot = canvas.dataset.jewel;
    const current =
      slot && !hidden ? model.root.getObjectByName("Jewel" + slot) : undefined;
    if (current !== detail) {
      reset();
      detail = current;
      verticalAxis = undefined;
      canvas.dataset.detail = detail ? slot! : "";
      camera.near = 0.1;
      camera.updateProjectionMatrix();
    }
    camera.up.set(0, 1, 0);
    // A turn is opt-in. Time deltas avoid jumping after a background tab.
    if (!dragging && canvas.dataset.rotating === "true")
      angle += (Math.min(80, ms - last) * Math.PI) / 7200;
    last = ms;
    if (!inspect && canvas.dataset.framing !== previousFrame) {
      zoom = 1;
      previousFrame = canvas.dataset.framing;
    }
    const t = still ? 0 : ms * 0.001;
    const ready = canvas.dataset.stance === "true";
    model.root.rotation.y =
      (detail ? initialAngle : angle) + (ready ? 0 : 0.045 * Math.sin(t));
    const p = (ms - start) / 1850;
    const acting = p >= 0 && p < 1;
    const shot =
      acting &&
      ranger &&
      !signature.skill?.healing &&
      canvas.dataset.framing !== "portrait" &&
      !still;
    if (shot) {
      // Show the draw in three-quarter view. The practice target follows
      // the turntable so the arrow still flies straight if the player drags.
      model.root.rotation.y +=
        0.83 *
        T.MathUtils.smoothstep(p, 0, 0.16) *
        (1 - T.MathUtils.smoothstep(p, 0.47, 1));
      bow ??= archery(model);
      model.root.localToWorld(mark.set(0, 0, 4.2));
    }
    pose(model, t, 0, acting && !shot ? Math.sin(p * Math.PI) ** 2 : 0);
    if (acting)
      perform(
        model,
        id,
        p,
        signature.skill?.effect ? 1 : signature.skill?.cooldown ? 0.64 : 0.42,
        signature.skill,
      );
    const aerial =
      acting && (id === wyvern || (id === 16 && !!signature.skill?.effect));
    const stretch = aerial && !still ? extension(p) : 0;
    if (aerial && id === 16) {
      const rise = Math.sin(p * Math.PI) ** 2;
      if (!still) model.hips.position.y += 0.68 * rise;
      flyover(model, p, rise);
    }
    if (acting || ready)
      battleStance(
        model,
        id,
        acting ? p : 0,
        0,
        0,
        ready && !still ? t : undefined,
      );
    if (acting || ready) plant?.(0, 0, acting ? p : 0, 0);
    bow?.pose(p, shot ? mark : undefined);
    // Lift Seraph's free hand clear of her embroidered skirt for the close-up.
    if (id === 11 && !ready && detail?.name === "Jewel7")
      model.arms[0].arm.rotation.z -= 0.16;
    if (!acting) footprint(ready);
    if (acting) canvas.dataset.performing = "true";
    else if (canvas.dataset.performing) delete canvas.dataset.performing;
    const portrait = canvas.dataset.framing === "portrait";
    // A skill preview also assumes the raised guard at its first and last
    // frames, even if the player started it from the resting pose.
    const raisedAxe =
      model.role === "Reaver" && !!plant && (acting || ready) && zoom === 1;
    // In a side-on draw the upper limb can pass above the archer's head.
    const raisedBow = ranger && ready && zoom === 1;
    const weaponCenter = raisedAxe
      ? id === 15
        ? 0.13
        : 0.055
      : raisedBow
        ? 0.11
        : 0;
    // Keep the grip-mounted weapons outside portrait comparisons.
    // The dragon uses its grip joints for the jaw and wing rig.
    if (!drake(id))
      for (const { arm, hand } of model.arms) {
        arm.visible = !eyeLevel;
        hand.visible = !portrait;
      }
    if (drake(id)) {
      const close = portrait || zoom > 1;
      // Let the player see the airborne silhouette, including the tail
      // beyond the plinth. Keep portrait inspection on the jaw.
      if (!close) model.root.rotation.y += 0.56 * stretch;
      const yaw = model.root.rotation.y;
      const shift = close ? 0 : -1.64 * Math.sin(yaw) * stretch;
      const restDistance = still
        ? Math.max(7.4, 8 / camera.aspect)
        : Math.max(5.67, 6.54 / camera.aspect);
      const airDistance =
        Math.max(8.7, (9.45 + 4.4 * Math.abs(Math.sin(yaw))) / camera.aspect) -
        2.85 * Math.cos(yaw);
      camera.position.set(
        shift,
        close ? 1.94 : 1.19 + 1.26 * stretch,
        close
          ? Math.max(portrait && zoom > 1 ? 2.04 : 2.98, 1.96 / camera.aspect)
          : restDistance +
              (airDistance - restDistance) * stretch +
              (acting && !aerial && !still
                ? 0.73 * Math.sin(p * Math.PI) ** 2
                : 0),
      );
      frame(
        close ? 0.655 * Math.sin(angle) : shift - 0.08 * Math.sin(angle),
        close ? (id === wyvern ? 1.791 : 1.864) : 1.101 + 0.29 * stretch,
        close ? 0.655 * Math.cos(angle) : 0,
        portrait,
      );
    } else if (canvas.dataset.bust === "true") {
      const y = 1.69 * body + (short ? 0.065 : 0);
      camera.position.set(
        0,
        y + 0.045,
        Math.max(2.42 * head, 2.18 / camera.aspect) / (zoom === 1 ? 1 : 1.32),
      );
      frame(0, y, 0, false);
    } else if (portrait && helmet && !hidden) {
      const y = eye + 0.046 * head,
        distance =
          (Math.max(1.47, 1.22 / camera.aspect) * head) /
          (zoom === 1 ? 1 : 1.38);
      camera.position.set(0, y + 0.024, distance);
      frame(0, y, 0, true);
    } else if (portrait) {
      const distance =
        Math.max(
          ([0, 10, 11, 14, 15].includes(id) || crowned ? 1.19 : 1.04) * head,
          ((short ? 1.18 : 0.97) * head) / camera.aspect,
        ) / (zoom === 1 ? 1 : 1.33);
      const y =
        id >= 19
          ? eye - (zoom === 1 ? 0.061 : 0.013) * head
          : zoom === 1
            ? isHero(id)
              ? 1.864
              : 1.885
            : 1.927;
      const a = T.MathUtils.degToRad(elevation[id] ?? 0);
      camera.position.set(
        0,
        y + distance * Math.sin(a),
        distance * Math.cos(a),
      );
      frame(0, y, 0, true);
    } else {
      camera.position.set(
        0,
        (zoom === 1 ? 1.04 : 1.75) * body,
        (Math.max(
          hasFocus(id)
            ? 4.98
            : id === 0
              ? 4.58
              : 4.46 * (short ? body + 0.095 : body),
          (short ? 2.92 : 3.15) / camera.aspect,
        ) *
          (maul && zoom === 1
            ? 1.075
            : helmet && !hidden
              ? short
                ? 1.115
                : 1.067
              : 1) *
          (ready || raisedAxe
            ? id === 15
              ? 1.32
              : model.role === "Reaver" || raisedBow
                ? 1.19
                : 1.09
            : 1)) /
          zoom,
      );
      frame(
        0,
        (zoom === 1 ? 0.985 : 1.69) * body +
          (short ? 0.07 : 0) +
          (maul && zoom === 1 ? 0.07 : 0) +
          weaponCenter,
        0,
        false,
      );
    }
    if (acting && !portrait && !drake(id) && (!still || plant)) {
      // Hold the widest shot throughout a reduced-motion preview. The
      // weapon and Seraph's crest still rise even without camera tracking.
      const rise = still ? 1 : Math.sin(p * Math.PI) ** 2;
      // The raised sword reaches its apex early in the shield salute.
      const salute =
        model.role === "Guardian" && id !== 5
          ? (still ? 1 : Math.sin(Math.PI * Math.min(1, p / 0.8)) ** 2) *
            (short ? 1.75 : 1.25)
          : 0;
      // Veyr lifts his staff above his flame crown at the top of the leap.
      const staff =
        id === veyr || (id === 11 && signature.skill?.healing) ? rise : 0;
      const swingRoom = raisedAxe
        ? (still ? 1 : Math.sin(Math.PI * Math.min(1, p / 0.84)) ** 2) *
          (short ? 0.36 : 0.74)
        : 0;
      camera.position.z += raisedAxe
        ? rise * 0.85 + swingRoom
        : rise * 1.24 + salute * 0.84 + staff * 0.52;
      camera.lookAt(
        0,
        body * 0.985 +
          (short ? 0.07 : 0) +
          (maul && zoom === 1 ? 0.07 : 0) +
          weaponCenter +
          swingRoom * 0.16 +
          rise * (raisedAxe ? 0.1 : 0.18) +
          salute * 0.16 +
          staff * 0.24,
        0,
      );
    }
    if (import.meta.env.DEV && eyeLevel && !drake(id)) {
      camera.position.set(0, eye + 0.027, 0.93 * head);
      camera.lookAt(0, eye - 0.007, 0);
    }
    maul?.(t, acting && !still ? p : 0);
    previewCast.draw(
      id,
      signature,
      acting && !still ? p : 0,
      spotlight[0],
      spotlight,
    );
    inspectPiece();
    renderer.render(scene, camera);
    display.finish();
  }
  draw(0);
  canvas.dataset.model = "rest" in model ? "blender" : "fallback";
  if (import.meta.env.DEV && inspect) {
    // Deterministic contact sheets use the real gallery lights, pose and loader.
    inspect((degrees, mode) => {
      angle = (degrees * Math.PI) / 180;
      canvas.dataset.framing = mode === "body" ? "full" : "portrait";
      zoom = mode === "close" ? 1.82 : 1;
      eyeLevel = mode === "level" || mode === "between";
      resize();
      draw(last + 100);
    });
  } else renderer.setAnimationLoop(draw);
  const releaseModel = retainKnights([id]);
  return () => {
    releaseModel();
    canvas.removeEventListener("perform", preview);
    renderer.setAnimationLoop(null);
    canvas.removeEventListener("pointerdown", down);
    canvas.removeEventListener("pointermove", move);
    canvas.removeEventListener("lostpointercapture", release);
    canvas.removeEventListener("keydown", keydown);
    canvas.removeEventListener("dblclick", closeUp);
    canvas.removeEventListener("resetview", reset);
    observer.disconnect();
    scene.environment?.dispose();
    previewCast.dispose();
    // Include the fitted materials and geometry in scene disposal.
    bow?.detach();
    if (hidden) switchGear?.(true);
    disposeScene(scene);
    display.dispose();
    renderer.dispose();
    if (import.meta.env.DEV && inspect) renderer.forceContextLoss();
  };
}
