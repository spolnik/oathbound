import { presentation } from "./finish";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { landing } from "./landing";
import { altar } from "./altar";
import { ascension } from "./ascension";
import { sanctum } from "./seal";
import { ceremonyCue, previewVoice } from "../music";
import { processional } from "../ceremony";
import { lights, disposeScene } from "./forge";
import { patina } from "./patina";
import { prepareKnights, retainKnights } from "./company";
import { knight } from "./knight";
import { haze, flame, ring, burst, glow, smooth, clamp } from "./effects";
import { ranks } from "../game";

export async function loadHelm() {
  return (await new GLTFLoader().loadAsync("/helm.glb")).scene;
}
const colors = [0xe9dbc0, 0x68ffad, 0x5caaff, 0xd584ff, 0xffac37, 0xff4618];
export function ritual(
  canvas: HTMLCanvasElement,
  model: T.Group,
  show: (indices: number[]) => void,
  complete: () => void,
) {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scene = new T.Scene();
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  const display = presentation(renderer, "summon");
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.79;
  let reflections: T.WebGLRenderTarget | undefined;
  if (renderer.extensions.has("EXT_color_buffer_float")) {
    const env = new RoomEnvironment(),
      pmrem = new T.PMREMGenerator(renderer);
    reflections = pmrem.fromScene(env);
    scene.environment = reflections.texture;
    scene.environmentIntensity = 0.26;
    env.dispose();
    pmrem.dispose();
  }
  const key = lights(scene);
  key.position.set(-5, 6, 3);
  key.intensity = 2.3;
  const rim = new T.DirectionalLight(0xffc15e, 3.8);
  rim.position.set(-2, 1, -4);
  scene.add(rim);
  const camera = new T.PerspectiveCamera(33, 1, 0.1, 45);
  const map = haze();
  const dais = altar(
    scene,
    map,
    display.mode !== "Performance" && canvas.clientWidth >= 800,
  );
  const seal = sanctum(scene, map);
  const helmet = new T.Group();
  scene.add(helmet);
  const wings = ascension(scene, map);
  // Treat the relic as a single rigid object throughout the rite.
  model.scale.multiplyScalar(7);
  helmet.add(model);
  const visor = new Set<T.MeshStandardMaterial>();
  model.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    if (o.material.name === "Ivory" || o.material.name === "Gold")
      patina(o.material);
    if (o.material.name === "Ivory") {
      o.material.metalness = 0.69;
      o.material.roughness = 0.38;
      o.material.color.setHex(0xdacdb8);
    }
    if (o.material.name === "Gold") {
      o.material.metalness = 0.85;
      o.material.roughness = 0.29;
    }
    if (o.material.name === "Shadow") {
      o.material.emissive.setHex(0xff4205);
      o.material.emissiveIntensity = 0.012;
    }
    if (o.material.name === "Shadow") visor.add(o.material);
  });
  const fireLight = new T.PointLight(0xff520c, 8, 7);
  fireLight.position.set(0, 1.3, 1.7);
  scene.add(fireLight);
  const aura = glow(scene, map, 0xff5d0b, 5.1);
  aura.position.set(0, 1.42, -0.75);
  const blaze = glow(scene, map, 0xfff6bf, 7);
  blaze.position.set(0, 1.42, 1.4);
  const flames = Array.from({ length: 15 }, (_, i) => {
    const jet = flame(helmet, 1, 1, 0.31);
    if (i < 2) jet.position.set(i ? -0.4 : 0.4, 0.37, 0.98);
    else if (i < 5) jet.position.set((i - 3) * 0.51, -0.89, 0.71);
    else
      jet.position.set(Math.sin(i * 2.4) * 1.12, -0.1 + (i % 3) * 0.36, -0.37);
    return jet;
  });
  const eyes = [-1, 1].map((s) => {
    const e = glow(helmet, map, 0xffa43d, 0.62);
    e.position.set(s * 0.29, 0.08, 0.89);
    return e;
  });
  const arrivals = new T.Group();
  scene.add(arrivals);
  const characters: ReturnType<typeof knight>[] = [];
  const proportions: T.Vector3[] = [];
  const landings: ReturnType<typeof landing>[] = [];
  const stations = Array.from({ length: 3 }, () => {
    const shadow = new T.Mesh(
      new T.PlaneGeometry(1.75, 1.1),
      new T.MeshBasicMaterial({
        map,
        color: 0x010000,
        transparent: true,
        opacity: 0.94,
        depthWrite: false,
      }),
    );
    shadow.rotation.x = -Math.PI / 2;
    scene.add(shadow);
    const soles = [shadow.clone(), shadow.clone()];
    for (const sole of soles) {
      sole.scale.set(0.36, 0.79, 1);
      scene.add(sole);
    }
    const light = glow(scene, map, 0xffffff, 3.8);
    const pillar = glow(scene, map, 0xffffff, 1);
    const circle = ring(scene, 0.7, 0.009, 0xffcc66);
    return { light, pillar, circle, shadow, soles, land: burst(scene, map) };
  });
  let elapsed = -1,
    last = 0,
    wave = -1,
    phase = 0,
    ticket = 0,
    announced = false,
    landed = 0;
  let ids: number[] = [],
    waves: number[][] = [];
  const resize = () => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    display.resize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  let releaseModels: (() => void) | undefined;
  function reset() {
    releaseModels?.();
    releaseModels = undefined;
    ceremonyCue("stop");
    elapsed = -1;
    wave = -1;
    phase = 0;
    announced = false;
    landed = 0;
    disposeScene(arrivals);
    arrivals.clear();
    characters.length = 0;
    proportions.length = landings.length = 0;
    show([]);
  }
  async function play(draw: number[], progress?: (ready: number) => void) {
    const request = ++ticket;
    reset();
    if (!draw.length) return;
    ids = draw;
    releaseModels = retainKnights(ids);
    // The template cache shares duplicate knights. Count each slot in the
    // procession once its detailed model or lightweight fallback is ready.
    let ready = 0;
    await Promise.all(
      draw.map(async (id) => {
        await prepareKnights([id]);
        if (request === ticket) progress?.(++ready);
      }),
    );
    if (request !== ticket) return;
    resize();
    waves = processional(ids, camera.aspect >= 1.15);
    for (const id of ids) {
      const k = knight(arrivals, id);
      k.root.visible = false;
      characters.push(k);
      landings.push(landing(k, id));
      proportions.push(k.root.scale.clone());
    }
    elapsed = 0;
    ceremonyCue("rise");
  }

  const openAt = 1.86;
  function draw(ms: number) {
    if (ms - last < 14 || !canvas.clientWidth || document.hidden) return;
    const dt = Math.min(0.085, (ms - last) * 0.001);
    last = ms;
    const t = still ? 0 : ms * 0.001;
    if (elapsed >= 0) {
      const before = elapsed;
      elapsed += dt;
      if (before < openAt && elapsed >= openAt) ceremonyCue("open");
    }
    const gateTime = elapsed - openAt;
    const unveil = smooth((gateTime - 0.06) / 0.62);
    const charge = smooth(elapsed / 1.76) * (1 - unveil);
    if (gateTime >= 0.52) {
      phase += dt;
      if (wave === -1 || phase >= 1.68) {
        if (wave === waves.length - 1) {
          if (phase > 3.32) {
            reset();
            complete();
            return;
          }
        } else {
          wave++;
          phase = 0;
          announced = false;
          landed = 0;
          show([]);
        }
      }
    }
    const group = wave < 0 ? [] : waves[wave];
    const solo = wave >= 0 && wave === waves.length - 1;
    const rank = elapsed < 0 ? 4 : ranks[ids[waves.at(-1)![0]]];
    const color = new T.Color(colors[rank]);
    const impact = phase - 0.56;
    const shake = wave < 0 ? 0 : clamp(1 - Math.abs(impact) * 6) * 0.016;
    const aspect = camera.aspect;
    const spacing = aspect < 1 ? 1.48 : 1.9;
    const travel = smooth((phase - 0.56) / 2.75);
    // Frame the incoming group before its first member enters the shot.
    // Glide from the last wide composition into the final solo, especially
    // on narrow screens where a pair needs substantially more distance.
    const width = (wave < 0 ? (waves[0]?.length ?? 1) : group.length) * spacing;
    const focus = waves.length === 1 ? 1 : solo ? smooth(phase / 0.55) : 0;
    const idle = Math.max(8.65, 7.36 / aspect);
    const groupWidth =
      solo && wave > 0 ? waves[wave - 1].length * spacing : width;
    const wide = Math.max(6.85, (groupWidth * 1.85) / aspect);
    const close =
      wide + (Math.max(7.01 - travel * 0.71, 3.32 / aspect) - wide) * focus;
    const open = smooth((elapsed - 1.42) / 0.92);
    const distance =
      (idle * (1 - 0.12 * Math.sin(charge * Math.PI)) + 0.42 * charge) *
        (1 - unveil) +
      close * unveil;
    const angle =
      (0.12 * Math.sin(t * 0.44) + 0.26 * Math.sin(charge * Math.PI)) *
        (1 - unveil) +
      (-0.18 + 0.32 * travel) * focus * unveil;
    const y = 1.38 * (1 - unveil) + (0.91 - 0.045 * travel) * unveil;
    camera.position.set(
      distance * Math.sin(angle) + shake * Math.cos(ms * 0.068),
      3.04 -
        1.2 * charge -
        (1.03 + 0.5 * focus) * unveil +
        shake * Math.sin(ms * 0.045),
      distance * Math.cos(angle),
    );
    camera.lookAt(0, y, 0);
    canvas.parentElement?.parentElement?.style.setProperty(
      "--group-width",
      Math.min(98, (width * 100) / (close * 0.593 * aspect)) + "%",
    );
    seal(t, charge, gateTime, unveil, color, solo);
    rim.color.copy(color);
    rim.intensity = 2.2 + charge * 4 + unveil * 2;
    wings(t, elapsed, open, unveil, color, aspect, solo, phase, rank);
    const ascend = smooth((gateTime - 0.52) / 0.84);
    helmet.scale.setScalar(1 - 0.8 * open);
    helmet.rotation.set(
      0.03 + 0.16 * open,
      Math.sin(t * 0.56) * 0.39 * (1 - charge) * (1 - open) +
        open * 2 * Math.PI,
      0,
    );
    helmet.position.set(
      0,
      1.72 + Math.sin(t * 1.6) * 0.064 + 0.86 * open + 6.5 * ascend,
      -1.34 * open,
    );
    for (const metal of visor) {
      metal.emissiveIntensity = 0.1 + charge * 3.1 + unveil * 0.62;
      metal.emissive.setHex(0xff690d).lerp(color, charge);
    }
    flames.forEach((jet, i) => {
      const heat = (1 + charge * 0.6) * (1 - open);
      jet.material.uniforms.time.value = t + i * 17 + charge * 0.42;
      jet.visible = gateTime < 0.05;
      const h = (i < 2 ? 0.36 : i < 5 ? 0.45 : 1.46 + (i % 4) * 0.22) * heat;
      jet.scale.set(i < 5 ? 0.48 * heat : 1.04 * heat, h, 1);
      if (i < 2) {
        jet.position.y = 0.065 + 0.31 * h;
        jet.position.z = 0.83 + charge * 0.12;
      } else if (i >= 5) {
        jet.position.y = -1.05 + 0.43 * h;
        jet.position.x = Math.sin(i * 2.4) * 1.02;
        jet.position.z = -0.66;
      }
    });
    eyes.forEach((e) => {
      e.scale.set(0.73 + charge, 0.17 + charge * 0.58, 1);
      e.material.opacity = 0.52 + 0.48 * charge;
      e.material.color.copy(color);
      e.visible = true;
    });
    fireLight.position.set(0, 1.19, 1.64);
    fireLight.intensity =
      (1.22 + charge * 9 + 0.38 * Math.sin(t * 13)) * (1 - unveil);
    aura.material.opacity = (0.8 + 0.2 * charge) * (1 - unveil);
    blaze.position.y = helmet.position.y;
    blaze.material.color.copy(color).lerp(new T.Color(0xfff1bb), 0.68);
    blaze.material.opacity = 0.4 * Math.sin(open * Math.PI);
    if (group.length && !announced && impact > (group.length - 1) * 0.115) {
      announced = true;
      show(group);
      if (solo) previewVoice(ids[group[0]], 0);
    }
    for (const k of characters) k.root.visible = false;
    for (const [
      j,
      { light, pillar, shadow, soles, circle, land },
    ] of stations.entries()) {
      const index = group[j],
        k = characters[index];
      light.visible = pillar.visible = circle.visible = shadow.visible = !!k;
      for (const sole of soles) sole.visible = !!k;
      if (!k) {
        land(-1, 0, 0, 0);
        continue;
      }
      const id = ids[index],
        since = impact - j * 0.115;
      if (since >= 0 && landed === j) {
        landed++;
        ceremonyCue(solo ? "crown" : "step", ranks[id]);
      }
      const x = (j - (group.length - 1) * 0.5) * spacing;
      const airborne = landings[index](t + j, since);
      const exit = solo ? 0 : smooth((phase - 1.44) / 0.24);
      const altitude = 2.17 * (1 - (1 - airborne) ** 2);
      k.root.visible = since >= -0.56;
      k.root.position.set(x, altitude, -airborne * 0.86);
      k.root.rotation.y = -x * 0.09 - 0.08 + smooth(airborne) * 0.86;
      k.root.scale
        .copy(proportions[index])
        .multiplyScalar(1 - 0.45 * smooth((airborne - 0.31) / 0.69));

      const tint = colors[ranks[id]];
      light.position.set(x, 1.12, -0.7);
      pillar.position.set(x, 1.85, -0.54);
      pillar.scale.set(0.62 + 1.5 * airborne + 3 * exit, 8, 1);
      pillar.position.z += 1.46 * exit;
      pillar.material.color.setHex(tint);
      pillar.material.opacity = (1 - smooth(since / 0.82)) * 0.97 + exit * 1.65;
      light.material.color.setHex(tint);
      light.material.opacity = 0.83 * (1 - exit);
      circle.position.set(x, 0.018, 0);
      circle.material.color.setHex(tint);
      circle.material.opacity = (1 - airborne) * (1 - exit) * 0.78;
      shadow.position.set(x, 0.027, 0);
      for (const [i, sole] of soles.entries()) {
        const { knee } = k.legs[i];
        sole.position.set(0, -0.55, 0.09);
        knee.localToWorld(sole.position);
        sole.position.y = 0.024;
      }
      shadow.scale.set(1.34, 0.9, 1);
      shadow.material.opacity = (1 - airborne) * (1 - exit);
      land(since / 0.8, x, 0.05, 0, false, solo ? 1.65 : 0.85);
    }
    dais.render(renderer, camera, t, wave < 0 ? -1 : impact, color, solo);
    display.finish();
  }
  draw(performance.now());
  renderer.setAnimationLoop(draw);
  return {
    start(draw: number[], progress?: (ready: number) => void) {
      const current = play(draw, progress);
      const started = ticket;
      return current.catch(() => {
        if (started !== ticket) return;
        reset();
        complete();
      });
    },
    dispose() {
      ticket++;
      releaseModels?.();
      ceremonyCue("stop");
      observer.disconnect();
      renderer.setAnimationLoop(null);
      dais.dispose();
      reflections?.dispose();
      disposeScene(scene);
      display.dispose();
      renderer.dispose();
    },
  };
}
