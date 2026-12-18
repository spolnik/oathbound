import * as T from "three";
export { prepareKnights } from "./company";
import { knight, pose } from "./knight";
import { V, lights, pi, disposeScene } from "./forge";
import { haze, glow, burst, ring, smooth, clamp } from "./effects";
import { court } from "./court";
import type { Fight } from "../combat";

export const impact = 0.53;
export function battlefield(
  canvas: HTMLCanvasElement,
  fight: Fight,
  chapter: number,
) {
  const scene = new T.Scene();
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  renderer.setPixelRatio(Math.min(1.6, devicePixelRatio));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  lights(scene, chapter);
  scene.fog = new T.Fog([0xb8a293, 0x709a98, 0xafacbc][chapter], 23, 36);
  const camera = new T.OrthographicCamera(-8, 8, 5, -5, 0.1, 65);
  const map = haze();
  const ambient = court(scene, map, chapter);
  const homes = fight.ids.map(() => new V());
  const rigs = fight.ids.map((id, i) => {
    const unit = knight(scene, id);
    if (id === 16) unit.root.scale.setScalar(1.65);
    if (id === 15) unit.root.scale.setScalar(1.25);
    const circle = ring(unit.root, 0.66, 0.036, i < 4 ? 0x55e6f4 : 0xff6353);
    circle.position.y = 0.024;
    const shadow = new T.Mesh(
      new T.PlaneGeometry(2.2, 1.52),
      new T.MeshBasicMaterial({
        transparent: true,
        map,
        color: 0x000000,
        depthWrite: false,
      }),
    );
    shadow.rotation.x = -pi / 2;
    shadow.position.y = 0.018;
    unit.root.add(shadow);
    const flash = burst(scene, map);
    return { unit, circle, flash };
  });
  const beacon = glow(scene, map, 0xffcd6e, 2.8);
  const pulse = new T.PointLight(0xff9a55, 0, 6);
  scene.add(pulse);
  const shot = glow(scene, map, 0xffc552, 1);
  const bolt = new T.Mesh(
    new T.ConeGeometry(0.055, 1, 6),
    new T.MeshBasicMaterial({ color: 0xffeb9a }),
  );
  scene.add(bolt);
  const slash = new T.Mesh(
    new T.RingGeometry(1.04, 1.16, 40, 1, 0, pi * 1.14),
    new T.MeshBasicMaterial({
      color: 0xffeb9f,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  scene.add(slash);
  const embers = Array.from({ length: fight.ids.includes(16) ? 72 : 0 }, () =>
    glow(scene, map, 0xff5414, 1.05),
  );
  const mouth = new V();
  const scalar = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? 0
    : 1;
  let portrait = false,
    aspect = 1;
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    aspect = w / h;
    portrait = aspect < 1.12;
    const width = portrait
      ? Math.max(8.6, aspect * 10.4)
      : Math.max(14.8, aspect * 7.95);
    camera.left = -width / 2;
    camera.right = width / 2;
    camera.top = width / aspect / 2;
    camera.bottom = -camera.top;
    homes.forEach((v, i) => {
      if (fight.ids[i] === 16) {
        v.set(portrait ? 0 : 3.18, 0, portrait ? -3 : 0);
        return;
      }
      const side = i < 4 ? 1 : -1;
      const j = i % 4;
      if (portrait) {
        const span = Math.min(5.1, 2.95 / aspect);
        v.set(
          (j - 1.5) * 1.94,
          0,
          side * (span + (j === 0 || j === 3 ? 1.09 : -0.9)),
        );
      } else
        v.set(-side * (j % 2 ? 4.7 : 2.08), 0, [-2.38, -1.45, 1.29, 2.55][j]);
    });
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  const point = new V(),
    aim = new V(),
    dir = new V(),
    up = new V(0, 1, 0);
  const labels = Array.from(
    canvas.parentElement!.querySelectorAll<HTMLElement>(".impactNumber"),
  );
  function draw(step: number, p: number, time: number) {
    const frame = fight.frames[step],
      actor = frame.actor;
    const role = rigs[actor]?.unit.role;
    const hit = frame.change.findIndex((v) => v !== 0);
    const target = hit === -1 ? Math.max(0, actor) : hit;
    const heal =
      frame.change.some((v) => v > 0) || frame.log.endsWith("Sunlit vow");
    const dragon = role === "Dragon";
    const ranged = dragon || role === "Ranger" || role === "Cleric";
    const multi = frame.change.filter((v) => v < 0).length > 1;
    const origin = homes[Math.max(0, actor)];
    const dest = homes[target];
    dir.subVectors(dest, origin).normalize();
    aim
      .copy(dest)
      .addScaledVector(dir, fight.ids[target] === 16 ? -2.6 : -1.46);
    if (multi) aim.copy(origin).multiplyScalar(0.22);
    const push = smooth((p - 0.07) / 0.36) * (1 - smooth((p - 0.61) / 0.36));
    const strike = smooth((p - 0.08) / 0.31) * (1 - smooth((p - 0.38) / 0.18));
    const after = (p - impact) / (1 - impact);
    const power = actor < 0 ? 0 : Math.max(0, 1 - Math.abs(p - impact) * 7);
    ambient(time);
    const focus = actor < 0 ? 0 : push * scalar;
    point.copy(ranged ? dest : aim).multiplyScalar(focus * 0.13);
    const shake = 0.037 * power * scalar;
    camera.position.set(
      point.x + shake * Math.sin(p * 103),
      portrait ? 14 : 10,
      (portrait ? 15 : 19) + point.z,
    );
    camera.lookAt(point.x, portrait ? 1.02 : 1.04, point.z);
    camera.zoom = 1 + focus * 0.062;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    for (let i = 0; i < rigs.length; i++) {
      const { unit, circle, flash } = rigs[i];
      const active = i === actor;
      const hitNow = frame.change[i] < 0,
        healed = frame.change[i] > 0;
      const dead = frame.hp[i] === 0;
      const down = dead ? (hitNow ? smooth(after * 1.6) : 1) : 0;
      const recoil =
        hitNow && after >= 0 ? Math.sin(pi * clamp(after * 1.4)) : 0;
      const pos = unit.root.position.copy(homes[i]);
      const movement = active && !ranged ? push : 0;
      if (movement > 0) pos.lerp(aim, movement);
      const side = i < 4 ? 1 : -1;
      if (recoil > 0)
        pos.addScaledVector(
          multi ? homes[i].clone().normalize() : dir,
          0.23 * recoil,
        );
      const facing = portrait
        ? (side === 1 ? pi : 0) + homes[i].x * 0.095 * side
        : side * pi * 0.5 +
          homes[i].z * 0.062 * side -
          (fight.ids[i] === 15 ? 0.64 : 0.17) * side;
      const turn = Math.atan2(dir.x, dir.z) - facing;
      unit.root.rotation.y =
        facing +
        (active && !heal
          ? Math.atan2(Math.sin(turn), Math.cos(turn)) * push
          : 0);
      const running =
        movement > 0 && movement < 1 ? Math.sin(movement * pi) : 0;
      pose(
        unit,
        time + i,
        running,
        active ? (ranged ? push : strike) : 0,
        recoil,
        down,
      );
      if (active && !ranged) {
        if (unit.role === "Guardian" && frame.log.endsWith("Shield bash")) {
          const shield =
            unit.arms["rest" in unit && unit.rest.id === 5 ? 0 : 1];
          shield.arm.rotation.x -= 0.83 * power;
          shield.hand.rotation.x += 0.83 * power;
        }
        unit.body.rotation.y -= power * 0.81;
        // Blender weapons hang point down at rest. Bring the blade
        // forward at contact, keeping both hands on the long axes.
        if ("rest" in unit) {
          if (
            unit.role === "Reaver" ||
            (unit.role === "Guardian" &&
              unit.rest.id !== 5 &&
              !frame.log.endsWith("Shield bash"))
          ) {
            for (const grip of unit.rest.id === 10 || unit.rest.id === 15
              ? unit.arms
              : [unit.arms[0]]) {
              grip.arm.rotation.x -= 0.67 * power;
              grip.hand.rotation.x -=
                (unit.rest.id === 2 ? 0.18 : 0.82) * power;
            }
          }
        } else {
          unit.arms[0].arm.rotation.x -= 0.62 * power;
          unit.arms[0].hand.rotation.x += 0.66 * power;
        }
        if (multi) unit.body.rotation.y += smooth((p - 0.32) / 0.34) * pi * 2;
      }
      circle.visible = !dead || (after < 0 && hitNow);
      if (active) {
        beacon.position.copy(pos).setY(0.12);
        beacon.material.opacity = 0.42 + 0.17 * Math.sin(time * 6);
      }
      beacon.visible = actor >= 0;
      circle.material.opacity = active ? 0.99 : 0.34;
      circle.scale.setScalar(active ? 1.1 + 0.09 * Math.sin(time * 8) : 1);
      flash(
        hitNow || healed ? after : -1,
        pos.x,
        healed ? 0.67 : 1.24,
        pos.z,
        healed,
      );
      const screen = pos.clone().setY(2.47).project(camera);
      if (labels[i]) {
        labels[i].style.left = (screen.x + 1) * 50 + "%";
        labels[i].style.top = (1 - screen.y) * 50 + "%";
        labels[i].style.opacity =
          (hitNow || healed) && after >= 0 ? String(1 - after * after) : "0";
        labels[i].style.transform =
          "translate(-50%," +
          -after * 45 +
          "px) scale(" +
          (1 + power * 0.33) +
          ")";
      }
    }
    pulse.color.setHex(heal ? 0x53ffaf : 0xffb450);
    pulse.intensity = power * 15;
    pulse.position.copy(multi ? aim : dest).setY(1.9);
    shot.visible = bolt.visible =
      actor >= 0 && ranged && p > 0.23 && p < impact;
    if (shot.visible) {
      const flight = clamp((p - 0.23) / 0.3);
      shot.position
        .copy(origin)
        .lerp(dest, flight)
        .setY(1.32 + Math.sin(flight * pi) * 0.43);
      shot.material.color.setHex(heal ? 0x56ffae : 0xffcd6c);
      bolt.position.copy(shot.position);
      bolt.visible = !heal;
      bolt.quaternion.setFromUnitVectors(up, dir);
    }
    if (dragon) {
      rigs[actor].unit.arms[0].hand.getWorldPosition(mouth);
      bolt.visible = shot.visible = false;
      pulse.position.copy(mouth);
      pulse.color.setHex(0xff6317);
      pulse.intensity =
        4 * smooth((p - 0.1) / 0.13) * smooth((0.69 - p) / 0.16);
    }
    // A continuous jet reaches every struck knight at the damage frame.
    // Sample along each path so the flame stays attached to the moving jaw.
    for (let i = 0; i < embers.length; i++) {
      const ember = embers[i];
      const victim = multi ? i % 4 : target;
      const flight = (Math.floor(i / 4) + ((time * 13) % 1)) / 18;
      const age = p - flight * 0.31;
      ember.visible =
        dragon && age > 0.22 && age < 0.62 && frame.change[victim] < 0;
      if (!ember.visible) continue;
      const spread = 0.04 + flight * 0.28;
      ember.position
        .copy(mouth)
        .lerp(point.copy(homes[victim]).setY(1.03), flight);
      ember.position.y += Math.sin(i * 157 + time * 9) * spread;
      ember.position.x += Math.cos(i * 13) * spread;
      ember.scale.setScalar(
        0.82 + 1.17 * flight + 0.15 * Math.sin(i + time * 15),
      );
      ember.material.opacity =
        (multi ? 0.85 : 0.3) *
        smooth((age - 0.22) / 0.04) *
        smooth((0.62 - age) / 0.12);
      ember.material.color.setHex(i % 3 === 0 ? 0xffc539 : 0xff3608);
    }
    slash.visible = actor >= 0 && !ranged && p > 0.37 && p < 0.72;
    if (slash.visible) {
      slash.position.copy(rigs[actor].unit.root.position).setY(1.23);
      slash.rotation.set(
        -pi / 2 + 0.24,
        -0.26,
        Math.atan2(dir.z, dir.x) + p * 11,
      );
      slash.material.opacity = Math.max(0, 1 - Math.abs(p - 0.53) * 5.5);
      slash.scale.setScalar(multi ? 1 + (p - 0.37) * 10 : 1.18);
    }
    renderer.render(scene, camera);
  }
  return {
    draw,
    dispose() {
      observer.disconnect();
      disposeScene(scene);
      renderer.dispose();
    },
  };
}
