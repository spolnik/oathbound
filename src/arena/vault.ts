import { contestRune } from "./contestRune";
import * as T from "three";
import {
  ladders,
  hexName,
  hexPoint,
  hexes,
  roost,
  distance,
  ridges,
  cover,
  type Vault,
} from "../vault";
import type { Frame } from "../combat";
import { glow, smooth } from "./effects";
import { reactionEffects } from "./reactions";
import { Forge } from "./forge";
import { makeRamparts, wallHeight, deckY } from "./ramparts";

export function place(v: T.Vector3, c: number, portrait: boolean) {
  const [x, z] = hexPoint(c);
  return v.set(portrait ? z : x, 0, portrait ? -x : z);
}

// Cache one decal per forecast or formation until the set of moves changes.
function paint(
  ctx: CanvasRenderingContext2D,
  v: Vault,
  steps: Map<number, string>,
  firing: Set<number>,
  portrait: boolean,
  riders?: Frame["riders"],
) {
  ctx.clearRect(0, 0, 1536, 768);
  ctx.save();
  ctx.translate(768, 384);
  ctx.scale(96, 96);
  for (const c of hexes) {
    if (!v.line && distance(c, roost) < 2) continue;
    const [x, z] = hexPoint(c),
      red = v.danger.includes(c) || steps.get(c) === "!",
      hot = v.blaze.includes(c),
      sun = (v.line?.heights ?? ridges).includes(c),
      pit = v.broken.includes(c);
    ctx.save();
    ctx.translate(x, z);
    ctx.beginPath();
    for (let i = 0; i < 6; i++)
      ctx.lineTo(
        0.814 * Math.sin((i * Math.PI) / 3),
        -0.814 * Math.cos((i * Math.PI) / 3),
      );
    ctx.closePath();
    const step = steps.get(c),
      wet = v.line?.water.includes(c),
      storm = v.line?.storm.includes(c);
    ctx.fillStyle = wet
      ? step
        ? "#2188adc9"
        : "#09546eab"
      : storm
        ? "#2d318ac4"
        : step && !red
          ? "#0c89ae66"
          : pit
            ? "#120a09"
            : red
              ? "#d82a1257"
              : sun
                ? "#dca03636"
                : "#050a1630";
    ctx.fill();
    ctx.lineWidth = step ? 0.041 : red ? 0.037 : 0.018;
    ctx.strokeStyle =
      step && !red
        ? "#72dce5"
        : pit
          ? "#ff620e"
          : red
            ? "#ff6847dc"
            : sun
              ? "#e7b958aa"
              : "#f0dfc465";
    ctx.stroke();
    if (v.line?.rune?.cell === c) {
      ctx.save();
      ctx.strokeStyle = v.line.rune.color;
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = 10;
      ctx.lineWidth = 0.04;
      for (let j = 0; j < 8; j++) {
        ctx.rotate(Math.PI / 4);
        ctx.beginPath();
        ctx.moveTo(-0.11, 0.48);
        ctx.lineTo(0, 0.68);
        ctx.lineTo(0.11, 0.48);
        ctx.stroke();
      }
      ctx.restore();
    }
    if (firing.has(c)) {
      ctx.fillStyle = red ? "#971d1766" : "#b9790bb3";
      ctx.fill();
      ctx.strokeStyle = red ? "#ff674c" : "#ffe19b";
      ctx.lineWidth = 0.066;
      ctx.stroke();
    }
    if (wet) {
      ctx.save();
      ctx.clip();
      const gradient = ctx.createLinearGradient(-0.62, -0.64, 0.52, 0.62);
      gradient.addColorStop(0, "#84e2ff77");
      gradient.addColorStop(0.48, "#0b2d4366");
      gradient.addColorStop(1, "#3d9dba77");
      ctx.fillStyle = gradient;
      ctx.fillRect(-1, -1, 2, 2);
      for (let j = 0; j < 18; j++) {
        const a = Math.sin(c * 4 + j * 44) * 0.69,
          b = Math.cos(c + j * 1.7) * 0.7;
        ctx.beginPath();
        ctx.moveTo(a - 0.2, b);
        ctx.bezierCurveTo(
          a + 0.01,
          b - 0.085,
          a + 0.15,
          b + 0.065,
          a + 0.4,
          b - 0.04,
        );
        ctx.strokeStyle = j % 3 ? "#8aefff55" : "#97edff89";
        ctx.lineWidth = 0.006 + 0.005 * (j % 3);
        ctx.stroke();
      }
      ctx.restore();
    }
    if (wet && !red && !step) {
      ctx.save();
      ctx.translate(0.03, 0.34);
      if (portrait) ctx.rotate(Math.PI / 2);
      ctx.font = "bold .28px Georgia";
      ctx.textAlign = "center";
      ctx.fillStyle = "#a5f4ff";
      ctx.fillText("≋", 0, 0);
      ctx.restore();
    }
    if (storm) {
      ctx.save();
      ctx.strokeStyle = "#bceaff";
      ctx.shadowColor = "#44d5ff";
      ctx.shadowBlur = 10;
      ctx.lineWidth = 0.032;
      for (const size of [0.48, 0.56]) {
        ctx.beginPath();
        ctx.arc(0, 0, size, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
    if (pit || hot || v.oil.includes(c)) {
      ctx.beginPath();
      for (let i = 0; i < 48; i++) {
        const a = (i * Math.PI) / 24,
          r =
            0.44 +
            0.08 * Math.cos(a * 3 + c) +
            0.075 * Math.cos(a * 7) +
            0.07 * Math.sin(a * 19 + c);
        ctx.lineTo(r * Math.cos(a), r * Math.sin(a));
      }
      ctx.closePath();
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 0.62);
      g.addColorStop(0, pit || hot ? "#ffce67" : "#110c18");
      g.addColorStop(0.63, pit || hot ? "#ef3707" : "#493737");
      g.addColorStop(1, "#0e0606");
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = "#ff9126";
      ctx.lineWidth = 0.024;
      ctx.stroke();
      if (pit || hot) {
        ctx.save();
        ctx.clip();
        ctx.fillStyle = "#1d0f0b";
        for (let i = 0; i < 27; i++) {
          const a = i * 2.39 + c;
          ctx.beginPath();
          ctx.ellipse(
            Math.cos(a) * i * 0.021,
            Math.sin(a) * i * 0.021,
            0.035 + i * 0.006,
            0.065,
            a,
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }
        ctx.restore();
      }
    }
    for (const r of riders ?? []) {
      if (c % 9 !== r.column) continue;
      ctx.save();
      const direction = r.friendly ? 1 : -1;
      const tint = r.friendly ? (r.relief ? "#69fca0" : "#4eeaff") : "#ff5939";
      ctx.fillStyle = tint + "40";
      ctx.strokeStyle = tint;
      ctx.lineWidth = 0.055;
      ctx.beginPath();
      for (let j = 0; j < 6; j++)
        ctx.lineTo(
          0.718 * Math.sin((j * Math.PI) / 3),
          -0.718 * Math.cos((j * Math.PI) / 3),
        );
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.scale(direction, direction);
      ctx.strokeStyle = "#170e0a";
      ctx.lineWidth = 0.1;
      ctx.beginPath();
      ctx.moveTo(-0.25, 0.25);
      ctx.lineTo(0, 0.45);
      ctx.lineTo(0.25, 0.25);
      ctx.stroke();
      ctx.lineWidth = 0.065;
      ctx.strokeStyle = tint;
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = red ? "#ffc4a5" : sun ? "#ffdb85" : "#b3edff";
    ctx.font = "bold .4px Georgia";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (v.line) {
      const i = v.positions.indexOf(c);
      if (v.line.objective === c) {
        ctx.beginPath();
        ctx.arc(0, 0, 0.68, 0, Math.PI * 2);
        ctx.strokeStyle = "#ffe596";
        ctx.lineWidth = 0.043;
        ctx.stroke();
      }
      if (i >= 0) {
        ctx.save();
        ctx.rotate(-v.line.facing[i]);
        const color = i < 4 ? "#83eeff" : "#ff8b67";
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.shadowColor = "#121017";
        ctx.shadowBlur = 5;
        ctx.lineWidth = 0.035;
        ctx.beginPath();
        ctx.arc(0, 0, 0.55, 0, Math.PI);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-0.145, 0.5);
        ctx.lineTo(0, 0.736);
        ctx.lineTo(0.145, 0.5);
        ctx.closePath();
        ctx.fill();
        if (v.line.watching[i]) {
          ctx.strokeStyle = "#ffd36c";
          ctx.lineWidth = 0.06;
          ctx.beginPath();
          ctx.arc(0, 0, 0.625, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
    if (portrait) ctx.rotate(Math.PI / 2);
    if (v.wall && ladders.includes(c)) {
      ctx.save();
      ctx.strokeStyle = "#fede8d";
      ctx.shadowColor = "#150d06";
      ctx.shadowBlur = 6;
      ctx.lineWidth = 0.055;
      ctx.beginPath();
      ctx.arc(0, 0, 0.62, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = "bold .28px Georgia";
      ctx.fillStyle = "#fff6d8";
      ctx.fillText(hexName(c), 0, 0.46);
      ctx.restore();
    }
    if (v.inferno && cover(v, c)) {
      ctx.beginPath();
      ctx.arc(0, 0, 0.61, 0, Math.PI * 2);
      ctx.strokeStyle = "#92f5ff";
      ctx.lineWidth = 0.07;
      ctx.stroke();
      if (!step) {
        ctx.fillStyle = "#a6faff";
        ctx.font = "bold .54px Georgia";
        ctx.fillText("◇", 0, 0.04);
        ctx.restore();
        continue;
      }
    }
    if (v.omen && v.danger.includes(c)) {
      const tint =
        v.omen === "Whiteout"
          ? "#a8f3ff"
          : v.omen === "Soul tithe"
            ? "#afff9e"
            : "#ffba51";
      ctx.save();
      ctx.beginPath();
      for (let j = 0; j < 6; j++)
        ctx.lineTo(
          0.79 * Math.sin((j * Math.PI) / 3),
          -0.79 * Math.cos((j * Math.PI) / 3),
        );
      ctx.closePath();
      ctx.fillStyle = "#a10924b5";
      ctx.fill();
      ctx.strokeStyle = "#ff7356";
      ctx.lineWidth = 0.064;
      ctx.stroke();
      ctx.clip();
      ctx.beginPath();
      for (let j = -5; j <= 5; j++) {
        ctx.moveTo(-1, -1 + j * 0.29);
        ctx.lineTo(1, 1 + j * 0.29);
      }
      ctx.lineWidth = 0.045;
      ctx.strokeStyle = tint + "4a";
      ctx.stroke();
      ctx.font = "bold .7px Georgia";
      ctx.fillStyle = tint;
      ctx.shadowColor = "black";
      ctx.shadowBlur = 6;
      if (!step)
        ctx.fillText(
          v.omen === "Whiteout" ? "❄" : v.omen === "Soul tithe" ? "☠" : "♨",
          0,
          0.04,
        );
      ctx.restore();
      if (!step) {
        ctx.restore();
        continue;
      }
    }
    if (firing.has(c)) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, 0.33, 0, Math.PI * 2);
      ctx.fillStyle = red ? "#720e0c" : "#3f2508";
      ctx.fill();
      ctx.strokeStyle = "#ffdc84";
      ctx.lineWidth = 0.024;
      ctx.stroke();
      ctx.font = "bold .5px Georgia";
      ctx.fillStyle = "#ffebae";
      ctx.fillText("✦", 0, 0.04);
      ctx.restore();
      if (red || storm || sun || cover(v, c) || v.oil.includes(c)) {
        ctx.font = "bold .34px Georgia";
        ctx.fillStyle = "#fff";
        ctx.shadowColor = "#000";
        ctx.shadowBlur = 6;
        ctx.fillText(
          v.inferno && cover(v, c)
            ? "◇"
            : red
              ? "!"
              : storm
                ? "ϟ"
                : sun
                  ? "↑"
                  : cover(v, c)
                    ? "◇"
                    : "◆",
          0.4,
          -0.31,
        );
      }
      ctx.restore();
      continue;
    }
    if (step) {
      ctx.font = "bold .44px Georgia";
      ctx.fillStyle = red ? "#ffcab1" : "#efefb8";
      ctx.shadowColor = "black";
      ctx.shadowBlur = 6;
    }
    if (storm && !red) {
      ctx.font = "bold .69px Georgia";
      ctx.fillStyle = "#c7fcff";
      ctx.shadowBlur = 12;
      ctx.shadowColor = "#35d4ff";
    }
    if (!pit)
      ctx.fillText(
        storm && !red
          ? "ϟ"
          : step
            ? step
            : red
              ? "!"
              : sun
                ? "⌃"
                : cover(v, c)
                  ? "◇"
                  : v.oil.includes(c)
                    ? "◆"
                    : "",
        0,
        0.05,
      );
    ctx.restore();
  }
  ctx.restore();
}
export function fractureField(
  scene: T.Scene,
  map: T.Texture,
  canvas: HTMLCanvasElement,
  siege?: { texture: T.Texture; side: number },
) {
  const root = new T.Group();
  scene.add(root);
  const react = reactionEffects(root, map);
  let sigil: ReturnType<typeof contestRune> | undefined;
  const parchment = document.createElement("canvas");
  parchment.width = 1536;
  parchment.height = 768;
  const ctx = parchment.getContext("2d")!;
  const texture = new T.CanvasTexture(parchment);
  texture.colorSpace = T.SRGBColorSpace;
  const ground = new T.Mesh(
    new T.PlaneGeometry(16, 8),
    new T.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0.024;
  root.add(ground);
  const walls = siege
    ? makeRamparts(root, ground.material, siege.texture, siege.side, map)
    : undefined;
  const pillars = [4, 13, 21, 22, 31, 40].map((c) => {
    const f = new Forge();
    for (let j = 0; j < 7; j++) {
      const a = j * 1.047;
      const h = j === 6 ? 1.64 : 0.61 + 0.53 * Math.sin(a + 1.6) ** 2,
        r = j === 6 ? 0 : 0.39;
      const x = r * Math.cos(a),
        z = r * Math.sin(a);
      f.add(
        new T.CylinderGeometry(0.166, 0.255, h, 6),
        j % 2 ? 0x423841 : 0x544845,
        x,
        h / 2,
        z,
      );
      f.add(
        new T.CylinderGeometry(0.174, 0.187, 0.055, 6),
        0xf3b65e,
        x,
        h - 0.14,
        z,
      );
    }
    const stone = f.mesh(
      root,
      new T.MeshStandardMaterial({
        vertexColors: true,
        metalness: 0.27,
        roughness: 0.65,
      }),
    );
    place(stone.position, c, false);
    stone.castShadow = true;
    return { c, stone };
  });
  const chips = Array.from({ length: 24 }, (_, i) => {
    const m = new T.Mesh(
      new T.DodecahedronGeometry(0.048 + (i % 5) * 0.032),
      new T.MeshStandardMaterial({
        color: i % 4 ? 0x33262a : 0xfe7712,
        emissive: i % 4 ? 0x000000 : 0xda4100,
      }),
    );
    root.add(m);
    return m;
  });
  // A soft wavefront with a ragged leading edge follows the breath.
  const wave = new T.RingGeometry(0.65, 1, 128, 8);
  const position = wave.attributes.position;
  const colors = [];
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      angle = Math.atan2(y, x);
    const scale =
      1 + 0.025 * Math.cos(23 * angle) + 0.014 * Math.cos(41 * angle);
    position.setXY(i, x * scale, y * scale);
    const intensity = Math.exp(-((Math.hypot(x, y) - 0.91) ** 2) * 290);
    colors.push(intensity, intensity ** 2, intensity ** 3);
  }
  wave.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const shockwave = new T.Mesh(
    wave,
    new T.MeshBasicMaterial({
      color: 0xff8a30,
      vertexColors: true,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  shockwave.rotation.x = -Math.PI * 0.5;
  root.add(shockwave);
  const flames = Array.from({ length: 84 }, (_, i) =>
    glow(root, map, i % 3 ? 0xff3d06 : 0xffb028, 1),
  );
  const point = new T.Vector3(),
    start = new T.Vector3(),
    end = new T.Vector3();
  let last: number[] | undefined,
    outline: Element | null = null,
    rotated = false;
  function project(camera: T.Camera) {
    const overlay =
      canvas.parentElement?.querySelector<HTMLElement>(".hexMount");
    if (!overlay) return;
    const w = canvas.clientWidth / 2,
      h = canvas.clientHeight / 2;
    start.set(0, 0.04, 0).project(camera);
    point.set(1, 0.04, 0).applyQuaternion(root.quaternion).project(camera);
    end.set(0, 0.04, 1).applyQuaternion(root.quaternion).project(camera);
    // One CSS unit on the plane represents 1/100 of a world metre.
    overlay.style.transform =
      "matrix(" +
      [
        ((point.x - start.x) * w) / 100,
        ((start.y - point.y) * h) / 100,
        ((end.x - start.x) * w) / 100,
        ((start.y - end.y) * h) / 100,
        (start.x + 1) * w,
        (1 - start.y) * h,
      ].join(",") +
      ")";
    if (walls) {
      // Invert the projected ground basis for a vertical offset. This
      // keeps the HTML tap target on its deck through pan, zoom and rotation.
      const ax = point.x - start.x,
        ay = point.y - start.y,
        bx = end.x - start.x,
        by = end.y - start.y;
      const up = point
        .set(0, wallHeight + 0.04, 0)
        .project(camera)
        .sub(start);
      const scale = 100 / (ax * by - bx * ay);
      overlay.style.setProperty(
        "--lift-x",
        scale * (up.x * by - up.y * bx) + "px",
      );
      overlay.style.setProperty(
        "--lift-z",
        scale * (up.y * ax - up.x * ay) + "px",
      );
    }
    overlay.classList.toggle("turned", root.rotation.y > 0);
  }
  function draw(
    frame: Frame,
    prev: Frame,
    portrait: boolean,
    p: number,
    after: number,
    t: number,
    scalar: number,
    homes: T.Vector3[],
  ) {
    const v = frame.vault;
    root.visible = !!v && !(p < 1 && frame.advancing);
    if (!v) return;
    root.rotation.y = portrait ? Math.PI / 2 : 0;
    const rune = v.line?.rune;
    if (rune) {
      sigil ??= contestRune(root, map);
      sigil(
        rune,
        frame.capture,
        t,
        after,
        scalar,
        v.positions.includes(rune.cell),
      );
    }
    if (walls && v.wall) {
      const { gate } = walls;
      walls.animate(t * scalar, portrait);
      gate.position.y = v.wall.closed
        ? 0
        : -1.85 *
          (prev.vault?.wall?.closed && scalar
            ? smooth(Math.max(0, after) * 2)
            : 1);
      gate.rotation.z =
        frame.volley === "engine" && scalar && after > 0
          ? 0.11 * Math.sin(16 * after) * (1 - after)
          : 0;
      canvas.dataset.gate = v.wall.closed ? "closed" : "open";
    }
    for (let i = 0; i < v.positions.length; i++) {
      if (v.positions[i] < 0) continue;
      const dest = place(homes[i], v.positions[i], portrait);
      if (v.wall) dest.y = deckY(v.positions[i]);
      if (frame.advancing && prev.vault && p < 1 && scalar && i < 4) {
        const src = place(start, prev.vault.positions[i], portrait);
        dest.lerp(src, frame.hp[i] ? 1 - smooth(p) : 1);
      }
      if (frame.walk && frame.actor === i && p < 1 && scalar) {
        const f = smooth(p) * (frame.walk.length - 1),
          k = Math.min(frame.walk.length - 2, Math.floor(f));
        dest
          .copy(place(start, frame.walk[k], portrait))
          .lerp(place(end, frame.walk[k + 1], portrait), f - k);
        if (v.wall) {
          const a = deckY(frame.walk[k]),
            b = deckY(frame.walk[k + 1]);
          dest.y =
            a +
            (b - a) * smooth(f - k) +
            (a !== b ? 0.19 * Math.sin(Math.PI * (f - k)) : 0);
        }
      }
    }
    react(frame, after, scalar);
    if (frame.reactions?.length && after >= 0 && after < 1)
      canvas.dataset.reaction = frame.reactions.map((e) => e.kind).join(" ");
    else if (canvas.dataset.reaction) delete canvas.dataset.reaction;
    const hit = frame.fracture;
    const visible =
      ((hit && after < 0.52) ||
        ((frame.reactions || frame.hazard) && after < 0)) &&
      prev.vault
        ? prev.vault
        : v;
    const overlay = canvas.parentElement?.querySelector(".hexMount") ?? null;
    if (
      last !== (visible.line?.facing ?? visible.danger) ||
      overlay !== outline ||
      rotated !== portrait
    ) {
      const steps = new Map<number, string>();
      const firing = new Set<number>();
      overlay
        ?.querySelectorAll<HTMLButtonElement>("[data-cell]")
        .forEach((b) => {
          const cell = Number(b.dataset.cell);
          steps.set(cell, b.textContent ?? "");
          if (b.dataset.reach === "true") firing.add(cell);
        });
      paint(ctx, visible, steps, firing, portrait, frame.riders);
      texture.needsUpdate = true;
      last = visible.line?.facing ?? visible.danger;
      outline = overlay;
      rotated = portrait;
    }
    for (const { stone, c } of pillars) {
      const falls = hit?.collapsing.includes(c);
      stone.visible = v.basalt.includes(c) || !!(falls && after < 0.55);
      stone.scale.y = falls ? 1 - smooth(after * 1.9) : 1;
    }
    chips.forEach((stone, i) => {
      const origins = hit?.collapsing;
      stone.visible = !!(scalar && origins?.length && after > 0 && after < 1);
      if (!stone.visible || !origins) return;
      const a = i * 13.727,
        r = after * (0.42 + 0.32 * (i % 6));
      place(stone.position, origins[i % origins.length], false);
      stone.position.x += Math.cos(a) * r;
      stone.position.z += Math.sin(a) * r;
      stone.position.y = (1 - after) * (0.75 + (i % 4) * 2.1 * after);
      stone.rotation.set(a, p * 7, a + after * 6);
    });
    const inferno = !!hit && prev.vault?.inferno;
    shockwave.visible = !!(inferno && scalar && after > -0.35 && after < 0.83);
    if (shockwave.visible) {
      place(shockwave.position, roost, false).setY(0.16);
      const progress = (after + 0.35) / 1.18;
      shockwave.scale.setScalar(14 * progress);
      shockwave.material.opacity = 0.86 * (1 - progress ** 3);
    }
    const hazard = frame.hazard;
    const targets = hazard?.cells ?? hit?.hit ?? [];
    if ((hazard || inferno) && after >= 0 && after < 1)
      canvas.dataset.hazard = hazard?.kind ?? "Vault inferno";
    else if (canvas.dataset.hazard) delete canvas.dataset.hazard;
    flames.forEach((s, i) => {
      const burst = !!(targets.length && after > -0.18 && after < 1);
      const active = burst ? targets : v.blaze;
      s.visible = !!active.length && !!scalar;
      if (!s.visible) return;
      const c = active[i % active.length],
        f = burst ? (after + 0.18) / 1.18 : (t * 1.4 + i * 0.372) % 1;
      place(s.position, c, false);
      s.position.x += 0.39 * Math.cos(i * 13 + t * 3);
      s.position.z += 0.44 * Math.sin(i * 7.7);
      s.position.y = 0.11 + f * (0.65 + (i % 4) * 0.36);
      s.material.opacity = Math.sin(Math.PI * f) ** 0.55;
      const ice = hazard?.kind === "Whiteout",
        souls = hazard?.kind === "Soul tithe";
      s.material.color.setHex(
        ice
          ? i % 2
            ? 0x59dfff
            : 0xe6fcff
          : souls
            ? i % 2
              ? 0x3bf592
              : 0xb5ff91
            : i % 3
              ? 0xff3d06
              : 0xffb028,
      );
      if (ice || souls) {
        s.material.opacity *= ice ? 0.55 : 0.35;
        const h = ice ? 1 - f : f;
        s.position.y = 0.07 + h * (1.9 + (i % 5) * 0.49);
        s.position.x += ice ? h * 0.75 : 0.4 * Math.sin(f * 7 + i);
        s.scale.set(ice ? 0.51 : 0.85, ice ? 2.45 : 1.55, 1);
      } else
        s.scale.setScalar(
          (burst ? (hazard?.vented ? 1.12 : 2.45) : 1.04) * (1 - f * 0.85),
        );
    });
  }
  return { draw, project };
}
