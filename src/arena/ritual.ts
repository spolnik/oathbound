import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { Forge, lights, pi, V, disposeScene } from "./forge";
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
  renderer.toneMappingExposure = 0.82;
  const env = new RoomEnvironment(),
    pmrem = new T.PMREMGenerator(renderer);
  const reflections = pmrem.fromScene(env);
  scene.environment = reflections.texture;
  scene.environmentIntensity = 0.38;
  env.dispose();
  pmrem.dispose();
  const key = lights(scene);
  key.position.set(-5, 6, 3);
  key.intensity = 2.4;
  const camera = new T.PerspectiveCamera(33, 1, 0.1, 45);
  const map = haze();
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
    const jet = flame(helmet, 1, 1);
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
  const ash = sparks(scene, 160, 0xffbb60, 2.4);
  const mark = ring(scene, 1.24, 0.014, 0xffb847);
  const outer = ring(scene, 1.35, 0.007, 0xffdc92);
  const dais = new Forge();
  dais.plate(0x443935, 0, -0.116, 0, 1.48, 1.58, 0.19, 1, 0, 0, 64);
  dais.plate(0xda974e, 0, -0.08, 0, 1.54, 1.54, 0.034, 1, 0, 0, 64);
  dais.plate(0x272d3a, 0, -0.02, 0, 1.46, 1.51, 0.036, 1, 0, 0, 64);
  const pedestal = dais.mesh(
    scene,
    new T.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.62,
      roughness: 0.36,
    }),
  );
  const boom = burst(scene, map);
  const arrivals = new T.Group();
  scene.add(arrivals);
  const characters: ReturnType<typeof knight>[] = [];
  const landings = Array.from({ length: 5 }, () => burst(scene, map));
  const glows = landings.map(() => glow(scene, map, 0xffffff, 3.8));
  const auras = landings.map(() => ring(scene, 0.65, 0.024, 0xffcc66));
  let batch = 1,
    elapsed = -1,
    last = 0,
    group = -1,
    announced = false;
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
    elapsed = -1;
    group = -1;
    announced = false;
    disposeScene(arrivals);
    arrivals.clear();
    characters.length = 0;
    show([]);
  }
  let ticket = 0;
  async function play(ids: number[]) {
    const request = ++ticket;
    reset();
    if (!ids.length) return;
    await prepareKnights(ids);
    if (request !== ticket) return;
    resize();
    batch = ids.length === 1 ? 1 : camera.aspect > 1.92 ? 5 : 2;
    for (const id of ids) {
      const k = knight(arrivals, id);
      k.root.visible = false;
      characters.push(k);
    }
    elapsed = 0;
  }
  function draw(ms: number) {
    if (ms - last < 20 || !canvas.clientWidth) return;
    const dt = Math.min(0.09, (ms - last) * 0.001);
    last = ms;
    const t = still ? 0 : ms * 0.001;
    if (elapsed >= 0) elapsed += dt;
    const charge = smooth(elapsed / 1.53);
    const explosion = elapsed - 1.6;
    const reveal = smooth((explosion - 0.18) / 0.5);
    const distance = Math.max(6.6, 6.45 / camera.aspect);
    const close = Math.max(
      5.92,
      (batch === 1 ? 4.05 : batch * 3.12) / camera.aspect,
    );
    const cameraZ = distance * (1 - reveal) + close * reveal;
    camera.position.set(
      0,
      1.91 + 0.14 * charge,
      cameraZ - 0.65 * charge * (1 - reveal),
    );
    camera.lookAt(0, 1.28 - 0.16 * reveal, 0);
    const scale = 1 + reveal * (batch - 1) * 0.68;
    canvas.parentElement?.parentElement?.style.setProperty(
      "--group-width",
      Math.min(99, (100 * batch * 1.68) / (close * 0.6 * camera.aspect)) + "%",
    );
    pedestal.scale.x = mark.scale.x = outer.scale.x = scale;
    mark.material.opacity = 0.48 + 0.17 * Math.sin(3 * t) + charge * 0.35;
    outer.material.opacity = 0.55;
    helmet.visible = explosion < 0.67;
    helmet.rotation.set(
      0.018 + charge * 0.036,
      Math.sin(t * 0.62) * 0.51 * (1 - charge),
      0.022 * Math.sin(t * 2) + charge * 0.013 * Math.cos(t * 42),
    );
    helmet.position.set(0, 1.37 + Math.sin(t * 1.6) * 0.064 + 0.12 * charge, 0);
    const scatter = Math.max(0, explosion);
    for (const [i, s] of shards.entries()) {
      if (
        s.mesh.material instanceof T.MeshStandardMaterial &&
        s.mesh.material.name === "Shadow"
      )
        s.mesh.material.emissiveIntensity = 0.012 + charge * 2.7;
      s.mesh.position.copy(s.start).addScaledVector(s.velocity, scatter);
      s.mesh.position.y -= scatter * scatter * 5;
      s.mesh.rotation.copy(s.rotation);
      s.mesh.rotation.z += scatter * Math.sin(i) * 4;
      s.mesh.rotation.x += scatter * Math.cos(i * 3) * 6;
    }
    flames.forEach((jet, i) => {
      const heat = 1 + charge * 2.3;
      jet.material.uniforms.time.value = t + i * 17 + charge * 0.42;
      jet.visible = explosion < 0.1;
      const h = (i < 2 ? 0.48 : i < 5 ? 0.55 : 1.98 + (i % 4) * 0.29) * heat;
      jet.scale.set(
        i < 2 ? 0.61 * heat : i < 5 ? 0.47 * heat : 1.27 * heat,
        h,
        1,
      );
      if (i < 2) {
        jet.position.y = 0.08 + 0.37 * h;
        jet.position.z = 0.38 + charge * 0.54;
      } else if (i >= 5) jet.position.y = -0.19 + 0.39 * h;
    });
    eyes.forEach((e) => {
      e.scale.set(0.58 + charge, 0.14 + charge, 1);
      e.material.opacity = 0.24 + 0.76 * charge;
      e.visible = explosion < 0;
    });
    fireLight.intensity =
      (0.55 + charge * 10 + 0.26 * Math.sin(t * 13)) * (1 - reveal);
    aura.material.opacity = (0.56 + 0.25 * charge) * (1 - reveal);
    blaze.material.opacity = clamp(1 - Math.abs(explosion) * 3.9) * 0.95;
    boom(explosion / 0.98, 0, 1.37, 0, false, 2.7);
    for (let i = 0; i < ash.positions.count; i++) {
      const y = (i * 1.89 + t * (0.4 + (i % 7) * 0.145)) % 4.2;
      ash.positions.setXYZ(
        i,
        Math.sin(i * 14) * 2.6 + Math.sin(t + i + y) * 0.23,
        y,
        Math.cos(i * 7) * 1.3,
      );
    }
    ash.positions.needsUpdate = true;
    const duration = batch === 1 ? 2.36 : batch === 2 ? 1.69 : 2.49;
    const local = explosion - 0.28;
    const current = local < 0 ? -1 : Math.floor(local / duration);
    if (current !== group && current >= 0) {
      if (current * batch >= characters.length) {
        reset();
        complete();
        return;
      }
      group = current;
      announced = false;
      show([]);
    }
    const phase = local - current * duration;
    if (group >= 0 && !announced && phase > 0.53 + (batch - 1) * 0.145) {
      announced = true;
      show(Array.from({ length: batch }, (_, j) => group * batch + j));
    }
    for (const k of characters) k.root.visible = false;
    for (let j = 0; j < 5; j++) {
      const k = group < 0 || j >= batch ? null : characters[group * batch + j];
      glows[j].visible = auras[j].visible = !!k;
      if (!k) {
        landings[j](-1, 0, 0, 0);
        continue;
      }
      const u = phase - j * 0.145;
      const x = (j - (batch - 1) * 0.5) * 1.68;
      const since = u - 0.53;
      const landing = clamp(1 - Math.abs(since - 0.093) * 6.2);
      const airborne = clamp(-since / 0.53);
      const rise = 4.7 * (1 - (1 - airborne) ** 2);
      const color = colors[ranks[charactersIds[group * batch + j]]];
      k.root.visible = u >= 0;
      k.root.position.set(x, rise, -airborne * 0.84);
      k.root.rotation.y = -x * 0.11 - 0.13 + airborne * 0.64;
      pose(k, t + j, 0, airborne * 0.62);
      k.hips.position.y -= landing * 0.31;
      k.body.rotation.x += landing * 0.51;
      for (const [i, leg] of k.legs.entries()) {
        leg.thigh.rotation.x -= 0.59 * landing + airborne * (i ? 0.19 : 0.82);
        leg.knee.rotation.x += 1.03 * landing + 0.87 * airborne;
      }
      glows[j].position.set(x, 1.2, -0.54);
      glows[j].material.color.setHex(color);
      glows[j].material.opacity = 0.66 * smooth(u / 0.6);
      auras[j].position.set(x, 0.03, 0);
      auras[j].material.color.setHex(color);
      auras[j].material.opacity = smooth(u / 0.54);
      landings[j](since / 0.69, x, 0.09, 0, false, 0.84);
    }
    renderer.render(scene, camera);
  }
  let charactersIds: number[] = [];
  draw(performance.now());
  renderer.setAnimationLoop(draw);
  return {
    start(ids: number[]) {
      charactersIds = ids;
      play(ids);
    },
    dispose() {
      ticket++;
      observer.disconnect();
      renderer.setAnimationLoop(null);
      reflections.dispose();
      disposeScene(scene);
      renderer.dispose();
    },
  };
}
