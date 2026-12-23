import * as T from "three";
import { Forge, disposeScene, lights } from "./forge";
import { stoneMaps, stonework } from "./court";
import { prepareKnights, retainKnights } from "./company";
import { knight, pose } from "./knight";
import { footwork } from "./footwork";
import { flame } from "./effects";
import { dress } from "./equipment";
import type { Save } from "../game";

export async function marchGate(
  canvas: HTMLCanvasElement,
  save: Save,
  region: number,
  signal: AbortSignal,
) {
  const ids = save.team.slice(0, 4);
  const release = retainKnights(ids);
  const [[floor, stone]] = await Promise.all([
    stoneMaps(),
    prepareKnights(
      ids,
      save.gear.filter((g) => g.owner !== null && ids.includes(g.owner)),
    ),
  ]).finally(release);
  if (signal.aborted) {
    floor.dispose();
    stone.dispose();
    return;
  }
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  renderer.setPixelRatio(Math.min(1.7, devicePixelRatio));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 0.1, 45);
  const sun = lights(scene, [0, 0, 2, 3, 5][region]);
  sun.castShadow = true;
  const path = new T.Mesh(
    new T.PlaneGeometry(22, 28),
    new T.MeshStandardMaterial({
      map: floor,
      bumpMap: floor,
      bumpScale: 0.16,
      roughness: 0.7,
    }),
  );
  floor.repeat.set(3, 4);
  path.rotation.x = -Math.PI * 0.5;
  path.receiveShadow = true;
  scene.add(path);
  const wall = new Forge(),
    doors = new Forge(),
    ornament = new Forge();
  const stoneColor = [0, 0xa5825f, 0x8498a7, 0x56777e, 0x876349][region],
    gold = 0xc9974b;
  const torches: ReturnType<typeof flame>[] = [];
  for (const sign of [-1, 1]) {
    wall.box(stoneColor, sign * 6.48, 4.2, 0, 6.1, 8.4, 1.3);
    for (let i = 0; i < 11; i++)
      wall.box(stoneColor, sign * 3.86, 0.34 + i * 0.69, 0, 1.08, 0.67, 2.1);
    for (const y of [0.27, 3.8, 5.3])
      wall.box(stoneColor, sign * 3.86, y, 0, 1.26, 0.23, 2.29);
    ornament.rod(
      gold,
      [sign * 3.81, 1.8, 1.09],
      [sign * 3.81, 2.28, 1.62],
      0.06,
      0.115,
    );
    ornament.plate(0x39211b, sign * 3.81, 2.29, 1.62, 0.31, 0.14, 0.27);
    const fire = flame(scene, 1.09, 1.81);
    fire.position.set(sign * 3.81, 2.91, 1.62);
    torches.push(fire);
    const lamp = new T.PointLight(region === 3 ? 0x59d5ff : 0xff9a35, 11, 5);
    lamp.position.set(sign * 3.81, 2.98, 1.89);
    scene.add(lamp);
  }
  wall.box(stoneColor, 0, 6.7, 0, 7.3, 3.6, 1.25);
  for (let n = -6; n <= 6; n++) {
    const x = n * 0.52;
    doors.box(0x252329, x, 2.9, 0, 0.105, 5.16, 0.145);
    doors.plate(gold, x, 0.32, 0, 0.14, 0.01, 0.58, 1, 0, 0, 4);
    for (const y of [0.68, 2.12, 3.56, 5])
      doors.plate(gold, x, y, 0, 0.142, 0.142, 0.079, 1, 0, 0, 6);
  }
  for (const y of [0.68, 2.12, 3.56, 5])
    doors.box(0x4c3730, 0, y, 0, 6.68, 0.125, 0.23);
  stonework(wall, scene, stone);
  const brass = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.63,
    roughness: 0.37,
  });
  const bars = doors.mesh(scene, brass);
  ornament.mesh(scene, brass);
  const ranks = ids.map((id, i) => {
    const rig = knight(scene, id);
    dress(
      rig.root,
      id,
      save.gear.filter((g) => g.owner === id),
    );
    return {
      rig,
      feet: footwork(rig, id),
      x: (i % 2 ? 1 : -1) * (i < 2 ? 0.78 : 2.32),
      z: i < 2 ? -2.45 : -4.6,
    };
  });
  const began = performance.now(),
    reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let frame = 0;
  function draw(now: number) {
    const t = reduced ? 9 : (now - began) / 1000,
      w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (w > 0 && h > 0) {
      if (camera.aspect !== w / h || !canvas.dataset.ready) {
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        canvas.dataset.ready = "true";
      }
      const lift = Math.min(1, t / 2.5);
      bars.position.y = lift * lift * (3 - 2 * lift) * 4.6;
      camera.position.set(
        0.9 * Math.sin(t * 0.21),
        1.75,
        8 + Math.min(1, t / 6) * 1.1 + Math.max(0, 1.45 - camera.aspect) * 4.5,
      );
      camera.lookAt(0, 0.78, 0);
      torches.forEach((f, i) => (f.material.uniforms.time.value = t + i));
      ranks.forEach(({ rig, feet, x, z }, i) => {
        const travel = Math.max(0, Math.min(4.4, t - 0.62 - i * 0.1));
        const distance =
          (travel < 3.92
            ? travel
            : travel - (0.5 * (travel - 3.92) ** 2) / 0.48) * 1.19;
        const gait = Math.min(1, travel * 3, (4.4 - travel) / 0.48);
        rig.root.position.set(x, 0, z + distance);
        pose(rig, t * 0.42 + i, 0.28 * gait);
        feet?.(distance, gait, 0, 0);
      });
      renderer.render(scene, camera);
    }
    if (!reduced || !w) frame = requestAnimationFrame(draw);
  }
  signal.addEventListener(
    "abort",
    () => {
      cancelAnimationFrame(frame);
      disposeScene(scene);
      renderer.dispose();
    },
    { once: true },
  );
  frame = requestAnimationFrame(draw);
}
