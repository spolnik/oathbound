import * as T from "three";
import { glow, texture, smooth, clamp, sparks } from "./effects";

const tau = Math.PI * 2;
// Brass tracery, punched minute marks and a rose of interlocking lancets.
// One transparent plate per layer lets the rings turn independently.
function etching(outer: boolean) {
  return texture(1024, (c) => {
    c.translate(512, 512);
    c.strokeStyle = c.fillStyle = "#fff4d6";
    const circle = (r: number, w = 1.6) => {
      c.lineWidth = w;
      c.beginPath();
      c.arc(0, 0, r, 0, tau);
      c.stroke();
    };
    const diamond = (y: number, w: number, h: number, solid = false) => {
      c.beginPath();
      c.moveTo(0, y - h);
      c.lineTo(w, y);
      c.lineTo(0, y + h);
      c.lineTo(-w, y);
      c.closePath();
      if (solid) c.fill();
      else c.stroke();
    };
    if (outer) {
      for (const r of [392, 399, 420, 427, 456]) circle(r, r === 420 ? 3 : 1.6);
      for (let i = 0; i < 240; i++) {
        c.rotate(tau / 240);
        c.fillRect(-1, 401, 2, i % 5 ? 7 : 15);
        if (i % 10) continue;
        c.lineWidth = 2;
        diamond(440, 10, 14, true);
        diamond(440, 26, 17);
        if (i % 3 === 0) {
          diamond(455, 13, 51);
          diamond(478, 5, 20, true);
          c.fillRect(-1, 344, 2, 61);
          diamond(356, 6, 18, true);
        }
      }
    } else {
      for (const r of [306, 314, 381, 386]) circle(r);
      for (let i = 0; i < 16; i++) {
        c.rotate(tau / 16);
        c.beginPath();
        c.moveTo(0, 380);
        c.bezierCurveTo(124, 290, 96, 196, 0, 66);
        c.bezierCurveTo(-96, 196, -124, 290, 0, 380);
        c.stroke();
        diamond(340, 8, 24);
        diamond(340, 3, 10, true);
        c.save();
        c.rotate(tau / 32);
        c.beginPath();
        c.arc(0, 342, 17, 0, tau);
        c.stroke();
        diamond(342, 9, 29, true);
        c.restore();
      }
    }
  });
}
function rays() {
  return texture(512, (c) => {
    c.translate(256, 256);
    const g = c.createLinearGradient(0, 0, 0, 254);
    g.addColorStop(0, "#fff0");
    g.addColorStop(0.38, "#fff9");
    g.addColorStop(1, "#fff0");
    c.fillStyle = g;
    for (let i = 0; i < 156; i++) {
      c.rotate(2.4);
      c.globalAlpha = 0.22 + 0.68 * Math.sin(i * 17) ** 6;
      const w = i % 4 ? 1 : 13;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(w, 253);
      c.lineTo(-w, 253);
      c.fill();
    }
  });
}
export function sanctum(scene: T.Scene, map: T.Texture) {
  const brass = etching(true),
    rose = etching(false);
  function plate(pattern: T.Texture, size: number) {
    const m = new T.Mesh(
      new T.PlaneGeometry(size, size),
      new T.MeshBasicMaterial({
        map: pattern,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        toneMapped: false,
      }),
    );
    scene.add(m);
    return m;
  }
  const raysPlane = plate(rays(), 9);
  const orbit = plate(brass, 5.25),
    core = plate(rose, 5.24),
    floor = plate(brass, 4.7),
    mosaic = plate(rose, 4.7);
  const flood = glow(scene, map, 0xff882a, 6);
  flood.position.set(0, 1.58, -1.3);
  const pool = plate(map, 5.2);
  for (const m of [floor, mosaic, pool]) {
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.01;
  }
  const motes = sparks(scene, 340, 0xffd393, 5);
  motes.points.material.map = map;
  const dust = glow(scene, map, 0xffbc53, 1);
  dust.position.set(0, 1.63, 0.98);
  const flash = plate(brass, 4);
  flash.position.set(0, 1.65, 0);
  const gold = new T.Color(0xffaf50);
  return (
    t: number,
    charge: number,
    blast: number,
    arrival: number,
    color: T.Color,
    solo: boolean,
  ) => {
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.35);
    const hot = gold.clone().lerp(color, Math.max(charge * 0.82, arrival));
    for (const m of [
      raysPlane,
      orbit,
      core,
      flash,
      floor,
      mosaic,
      pool,
      flood,
      dust,
    ])
      m.material.color.copy(hot);
    const strength = 1 - arrival * (solo ? 0.61 : 0.8);
    const radius = 1 - 0.19 * charge + 0.12 * arrival;
    for (const [i, m] of [orbit, core, raysPlane].entries()) {
      m.position.set(0, 1.64 - 0.38 * arrival, -1.23);
      m.scale.setScalar(radius);
      m.rotation.z =
        (t * 0.075 + charge * 1.08 + arrival * 0.8) *
        (i === 0 ? 1 : i === 1 ? -0.61 : 0.3);
      m.material.opacity =
        (i === 0 ? 0.73 : i === 1 ? 0.44 : 0.37) *
        strength *
        (0.84 + 0.16 * pulse + 0.65 * charge);
    }
    flood.material.opacity = strength * (0.74 + 0.14 * pulse + 0.42 * charge);
    pool.material.opacity = (0.56 + 0.2 * pulse) * (1 - arrival * 0.77);
    floor.material.opacity = 0.78 - arrival * 0.52;
    mosaic.material.opacity = 0.45 + charge * 0.3 - arrival * 0.31;
    floor.rotation.z = -t * 0.09;
    mosaic.rotation.z = t * 0.05;
    flash.visible = blast >= 0 && blast < 0.74;
    flash.scale.setScalar(0.24 + 3.1 * (1 - (1 - clamp(blast / 0.74)) ** 3));
    flash.material.opacity = 1 - smooth(blast / 0.74);
    const flare = smooth(charge) * (1 - smooth(blast / 0.35));
    dust.scale.set(10, 0.05 + flare * 0.55, 1);
    dust.material.opacity = flare;
    for (let i = 0; i < motes.positions.count; i++) {
      const u = (i * 0.478 + t * (0.06 + (i % 9) * 0.011)) % 1;
      const a = i * 18.714 + t * (0.35 + 0.013 * (i % 13)) + charge * 2.8;
      const radius =
        (0.65 + ((i * 37) % 77) / 17) * (1 - charge * 0.56) +
        0.24 * Math.sin(u * 6 + i);
      motes.positions.setXYZ(
        i,
        Math.sin(a) * radius,
        u * 5.7 - 0.64,
        Math.cos(a) * radius * 0.56,
      );
    }
    motes.positions.needsUpdate = true;
    motes.points.material.color.copy(hot).lerp(new T.Color(0xfff0b5), 0.44);
    motes.points.material.size = 6 + charge * 4;
  };
}
