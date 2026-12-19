import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { battleStance } from "./stance";
import { sanctum } from "./seal";
import { ceremonyCue, previewVoice } from "../music";
import { processional } from "../ceremony";
import { lights, disposeScene } from "./forge";
import { patina } from "./patina";
import { prepareKnights } from "./company";
import { knight, pose } from "./knight";
import {
  haze,
  flame,
  sparks,
  ring,
  burst,
  glow,
  smooth,
  clamp,
} from "./effects";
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
  renderer.setPixelRatio(Math.min(1.7, devicePixelRatio));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.79;
  const env = new RoomEnvironment(),
    pmrem = new T.PMREMGenerator(renderer);
  const reflections = pmrem.fromScene(env);
  scene.environment = reflections.texture;
  scene.environmentIntensity = 0.26;
  env.dispose();
  pmrem.dispose();
  const key = lights(scene);
  key.position.set(-5, 6, 3);
  key.intensity = 2.3;
  const rim = new T.DirectionalLight(0xffc15e, 3.8);
  rim.position.set(-2, 1, -4);
  scene.add(rim);
  const camera = new T.PerspectiveCamera(33, 1, 0.1, 45);
  const map = haze();
  const seal = sanctum(scene, map);
  const helmet = new T.Group();
  scene.add(helmet);
  // Scale each fragment to the dais so its burst travels in world units.
  for (const piece of model.children) {
    piece.scale.multiplyScalar(7.0);
    piece.position.multiplyScalar(7.0);
  }
  helmet.add(model);
  const shards: {
    mesh: T.Mesh;
    start: T.Vector3;
    velocity: T.Vector3;
    rotation: T.Euler;
  }[] = [];
  model.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const i = shards.length;
    o.geometry.computeBoundingSphere();
    const v = o.geometry.boundingSphere.center
      .clone()
      .multiply(o.scale)
      .applyQuaternion(o.quaternion)
      .add(o.position);
    v.x += 0.37 * Math.sin(i * 9);
    v.y += 0.36 * Math.cos(i * 13);
    v.z *= 0.4;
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
    shards.push({
      mesh: o,
      start: o.position.clone(),
      rotation: o.rotation.clone(),
      velocity: v.normalize().multiplyScalar(5 + (i % 6)),
    });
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
  const boom = burst(scene, map);
  const debris = sparks(scene, 230, 0xffd69a, 8);
  debris.points.material.map = map;
  const arrivals = new T.Group();
  scene.add(arrivals);
  const characters: ReturnType<typeof knight>[] = [];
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
    const light = glow(scene, map, 0xffffff, 3.8);
    const pillar = glow(scene, map, 0xffffff, 1);
    const circle = ring(scene, 0.7, 0.009, 0xffcc66);
    return { light, pillar, circle, shadow, land: burst(scene, map) };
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
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  function reset() {
    ceremonyCue("stop");
    elapsed = -1;
    wave = -1;
    phase = 0;
    announced = false;
    landed = 0;
    disposeScene(arrivals);
    arrivals.clear();
    characters.length = 0;
    show([]);
  }
  async function play(draw: number[]) {
    const request = ++ticket;
    reset();
    if (!draw.length) return;
    ids = draw;
    await prepareKnights(ids);
    if (request !== ticket) return;
    resize();
    waves = processional(ids, camera.aspect >= 1.15);
    for (const id of ids) {
      const k = knight(arrivals, id);
      k.root.visible = false;
      characters.push(k);
    }
    elapsed = 0;
    ceremonyCue("rise");
  }

  const breakAt = 1.86;
  function draw(ms: number) {
    if (ms - last < 14 || !canvas.clientWidth || document.hidden) return;
    const dt = Math.min(0.085, (ms - last) * 0.001);
    last = ms;
    const t = still ? 0 : ms * 0.001;
    if (elapsed >= 0) {
      const before = elapsed;
      elapsed += dt;
      if (before < breakAt && elapsed >= breakAt) ceremonyCue("break");
    }
    const blast = elapsed - breakAt;
    const unveil = smooth((blast - 0.06) / 0.62);
    const charge = smooth(elapsed / 1.76) * (1 - unveil);
    if (blast >= 0.28) {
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
    const shake =
      clamp(1 - Math.abs(blast) * 3) * 0.06 +
      clamp(1 - Math.abs(impact) * 5) * 0.045;
    const aspect = camera.aspect;
    const spacing = aspect < 1 ? 1.48 : 1.9;
    const travel = smooth((phase - 0.56) / 2.75);
    const width = group.length * spacing;
    const idle = Math.max(8.65, 7.36 / aspect);
    const close = Math.max(
      solo ? 6.22 - travel * 1.1 : 6.25,
      (solo ? 3.32 : width * 1.85) / aspect,
    );
    const distance = idle * (1 - 0.38 * charge) * (1 - unveil) + close * unveil;
    const angle =
      (0.12 * Math.sin(t * 0.44) + 0.26 * charge) * (1 - unveil) +
      (solo ? -0.25 + 0.51 * travel : 0) * unveil;
    const y =
      (1.34 + 0.42 * charge) * (1 - unveil) + (0.84 - travel * 0.025) * unveil;
    camera.position.set(
      distance * Math.sin(angle) + shake * Math.cos(ms * 0.068),
      3.12 -
        1.11 * charge -
        (solo ? 2.36 : 1.37) * unveil +
        shake * Math.sin(ms * 0.045),
      distance * Math.cos(angle),
    );
    camera.lookAt(0, y, 0);
    canvas.parentElement?.parentElement?.style.setProperty(
      "--group-width",
      Math.min(98, (width * 100) / (close * 0.593 * aspect)) + "%",
    );
    seal(t, charge, blast, unveil, color, solo);
    rim.color.copy(color);
    rim.intensity = 2.2 + charge * 4 + unveil * 2;
    helmet.visible = blast < 0.77;
    helmet.rotation.set(
      0.03 + charge * 0.07,
      Math.sin(t * 0.56) * 0.39 * (1 - charge),
      0.016 * Math.sin(t * 2) + charge * 0.011 * Math.cos(t * 42),
    );
    helmet.position.set(
      0,
      1.72 + Math.sin(t * 1.6) * 0.064 + 0.065 * charge,
      0,
    );
    const scatter = Math.max(0, blast);
    for (const [i, s] of shards.entries()) {
      if (
        s.mesh.material instanceof T.MeshStandardMaterial &&
        s.mesh.material.name === "Shadow"
      )
        s.mesh.material.emissiveIntensity = 0.1 + charge * 4;
      s.mesh.position.copy(s.start).addScaledVector(s.velocity, scatter);
      s.mesh.position.y -= scatter * scatter * 5;
      s.mesh.rotation.copy(s.rotation);
      s.mesh.rotation.z += scatter * Math.sin(i) * 4;
      s.mesh.rotation.x += scatter * Math.cos(i * 3) * 6;
    }
    flames.forEach((jet, i) => {
      const heat = 1 + charge * 1.8;
      jet.material.uniforms.time.value = t + i * 17 + charge * 0.42;
      jet.visible = blast < 0.05;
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
      e.visible = blast < 0;
    });
    fireLight.position.set(0, 1.19, 1.64);
    fireLight.intensity =
      (1.22 + charge * 9 + 0.38 * Math.sin(t * 13)) * (1 - unveil);
    aura.material.opacity = (0.8 + 0.2 * charge) * (1 - unveil);
    blaze.position.y = 1.67;
    blaze.material.opacity = clamp(1 - Math.abs(blast) * 3.95);
    boom(blast / 0.94, 0, 1.72, 0, false, 2.1);
    debris.points.visible = blast > 0 && blast < 1.38;
    if (debris.points.visible) {
      debris.points.material.opacity = 1 - smooth(blast / 1.38);
      for (let i = 0; i < debris.positions.count; i++) {
        const d = (1 - Math.exp(-blast * 3)) * (1.15 + (i % 13) * 0.38);
        debris.positions.setXYZ(
          i,
          d * Math.cos(i * 1.81),
          1.68 + d * Math.sin(i * 1.81) - 2.4 * blast ** 2,
          Math.sin(i * 7) * d * 0.67,
        );
      }
      debris.positions.needsUpdate = true;
    }
    if (group.length && !announced && impact > (group.length - 1) * 0.115) {
      announced = true;
      show(group);
      if (solo) previewVoice(ids[group[0]], 0);
    }
    for (const k of characters) k.root.visible = false;
    for (const [
      j,
      { light, pillar, shadow, circle, land },
    ] of stations.entries()) {
      const index = group[j],
        k = characters[index];
      light.visible = pillar.visible = circle.visible = shadow.visible = !!k;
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
      const airborne = clamp(-since / 0.56);
      const crouch =
        smooth((since + 0.04) / 0.16) * (1 - smooth((since - 0.13) / 0.48));
      const exit = solo ? 0 : smooth((phase - 1.44) / 0.24);
      const altitude = 3.45 * (1 - (1 - airborne) ** 2);
      k.root.visible = since >= -0.56;
      k.root.position.set(x, altitude, -airborne * 0.86 - exit * 0.84);
      k.root.rotation.y = -x * 0.09 - 0.08 + airborne * 0.84 + 0.11 * travel;
      k.root.position.y += exit * 4;
      pose(k, t + j);
      battleStance(k, id);
      k.hips.position.y -= crouch * 0.205;
      k.body.rotation.x += crouch * 0.28;
      k.head.rotation.x += 0.22 * crouch - 0.055 * travel;
      k.cape.rotation.x += airborne * 0.6;
      for (const [i, leg] of k.legs.entries()) {
        leg.thigh.rotation.x -= 0.4 * crouch + airborne * (i ? 0.19 : 0.82);
        leg.knee.rotation.x += 0.72 * crouch + 0.87 * airborne;
      }
      const tint = colors[ranks[id]];
      light.position.set(x, 1.12, -0.7);
      pillar.position.set(x, 1.85, -0.54);
      pillar.scale.set(0.62 + 1.5 * airborne, 8, 1);
      pillar.material.color.setHex(tint);
      pillar.material.opacity = (1 - smooth(since / 0.82)) * 0.97 + exit;
      light.material.color.setHex(tint);
      light.material.opacity = 0.83 * (1 - exit);
      circle.position.set(x, 0.03, 0);
      circle.material.color.setHex(tint);
      circle.material.opacity = (1 - airborne) * (1 - exit) * 0.78;
      shadow.position.set(x, 0.022, 0);
      shadow.material.opacity = (1 - airborne) * (1 - exit);
      land(since / 0.8, x, 0.05, 0, false, solo ? 1.65 : 0.85);
    }
    renderer.render(scene, camera);
  }
  draw(performance.now());
  renderer.setAnimationLoop(draw);
  return {
    start(draw: number[]) {
      void play(draw).catch(() => {
        reset();
        complete();
      });
    },
    dispose() {
      ticket++;
      ceremonyCue("stop");
      observer.disconnect();
      renderer.setAnimationLoop(null);
      reflections.dispose();
      disposeScene(scene);
      renderer.dispose();
    },
  };
}
