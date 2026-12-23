import * as T from "three";
import { motif, timbres, type Motif } from "../motifs";
import type { Frame } from "../combat";
import { clamp, smooth, glow, texture, sparks } from "./effects";
import { impact, release } from "../battleAudio";
import type { Knight } from "./knight";
import { staffJewel } from "./company";
import { motions, palmCast } from "./motion";

const tau = Math.PI * 2;
function seal(m: Motif) {
  return texture(256, (c) => {
    c.translate(128, 128);
    c.strokeStyle = "#fff";
    c.shadowColor = "#fff";
    c.shadowBlur = 4;
    const ring = (r: number, w: number) => {
      c.lineWidth = w;
      c.beginPath();
      c.arc(0, 0, r, 0, tau);
      c.stroke();
    };
    ring(115, 3);
    ring(106, 1);
    ring(75, 2);
    ring(34, 2);
    for (let j = 0; j < m.rays; j++) {
      c.rotate(tau / m.rays);
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(0, 22);
      c.lineTo(13, 62);
      c.lineTo(0, 97);
      c.lineTo(-13, 62);
      c.closePath();
      c.stroke();
      c.beginPath();
      c.moveTo(-14, 87);
      c.lineTo(0, 106);
      c.lineTo(14, 87);
      c.stroke();
      const angle = ((2 + (m.key % 4)) * tau) / m.rays;
      c.beginPath();
      c.moveTo(0, 75);
      c.lineTo(Math.sin(angle) * 75, Math.cos(angle) * 75);
      c.stroke();
      for (let n = 0; n < 3; n++) {
        c.beginPath();
        c.moveTo(-12 + n * 12, 113);
        c.lineTo(-12 + n * 12, n === 1 ? 125 : 119);
        c.stroke();
      }
    }
  });
}
// Six simultaneous destinations, one dynamic stream of lines and one draw
// for every shard in the scene. The battle clock can pause at any pose.
export function spells(scene: T.Scene, halo: T.Texture) {
  const group = new T.Group();
  scene.add(group);
  const additive = {
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
  };
  const sigils = new Map<number, T.Texture>();
  const plate = new T.PlaneGeometry(1, 1);
  const circles = Array.from({ length: 6 }, (_, index) => {
    // Start with a map so the opening WebGL compile includes the textured
    // circle shader. The actual sigil is assigned before the first cast.
    const ground = new T.Mesh(
      plate,
      new T.MeshBasicMaterial({ ...additive, map: halo }),
    );
    if (index === 0) ground.name = "spell-circle";
    ground.rotation.x = -Math.PI * 0.5;
    group.add(ground);
    const flare = glow(group, halo, 0xffffff, 1);
    return { ground, flare };
  });
  const aura = sparks(group, 128, 0xffffff, 72);
  aura.points.material.map = halo;
  const glitter = sparks(group, 128, 0xffffff, 3.8);
  const hues = { tint: { value: new T.Color() }, alpha: { value: 0 } };
  const gem = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      name: "spell-gem",
      uniforms: hues,
      vertexShader: `
    varying vec3 local;
    varying float facing;
    void main(){
      local=position;
      facing=abs(dot(normalize(mat3(instanceMatrix)*normal),normalize(vec3(.4,.1,.7))));
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
      fragmentShader: `
    uniform vec3 tint;
    uniform float alpha;
    varying vec3 local;
    varying float facing;
    void main(){
      float core=pow(1.-abs(local.y),3.);
      float intensity=.15+.55*facing+.36*core;
      vec3 c=tint*(.42+.68*facing)+vec3(.42*core);
      gl_FragColor=vec4(c,alpha*intensity);
    }`,
    }),
    128,
  );
  gem.frustumCulled = false;
  group.add(gem);
  const geo = new T.BufferGeometry();
  const positions = new T.BufferAttribute(new Float32Array(6 * 16 * 36 * 6), 3);
  positions.setUsage(T.DynamicDrawUsage);
  geo.setAttribute("position", positions);
  const lines = new T.LineSegments(geo, new T.LineBasicMaterial(additive));
  lines.frustumCulled = false;
  group.add(lines);
  const point = new T.Object3D(),
    color = new T.Color(),
    up = new T.Vector3(0, 1, 0),
    axis = new T.Vector3();
  const from = new T.Vector3(),
    a = new T.Vector3(),
    b = new T.Vector3();
  let count = 0;
  function segment(v: T.Vector3, w: T.Vector3) {
    positions.setXYZ(count++, v.x, v.y, v.z);
    positions.setXYZ(count++, w.x, w.y, w.z);
  }
  function shard(
    pos: T.Vector3,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
  ) {
    point.position.copy(pos);
    axis.set(x, y, z).normalize();
    point.quaternion.setFromUnitVectors(up, axis);
    point.scale.set(0.62 * r, 0.83 * h, 0.62 * r);
    point.updateMatrix();
    aura.positions.setXYZ(gem.count, pos.x, pos.y, pos.z);
    glitter.positions.setXYZ(
      gem.count,
      pos.x + axis.x * h * 0.72,
      pos.y + axis.y * h * 0.72,
      pos.z + axis.z * h * 0.72,
    );
    gem.setMatrixAt(gem.count++, point.matrix);
  }
  function draw(
    id: number,
    f: Pick<Frame, "skill" | "affected" | "resisted">,
    p: number,
    origin: T.Vector3,
    homes: T.Vector3[],
    staff?: T.Vector3,
  ) {
    const m = motif(id, f.skill);
    group.visible = !!m && p > 0.085 && p < 0.95;
    if (!m || !group.visible) return;
    const { key, kind, turn, rays } = m;

    const t = clamp((p - impact) / 0.4);
    const charge = smooth((p - 0.09) / 0.31);
    const travel = staff
      ? staffFlight(p)
      : smooth((p - 0.24) / (impact - 0.24));
    const fade = 1 - smooth((p - 0.58) / 0.35);
    const scale = charge * fade;
    color
      .setHex(timbres[kind][0])
      .lerp(new T.Color(motions[id][6]), f.skill?.effect ? 0.53 : 0.23);
    hues.tint.value.copy(color);
    hues.alpha.value = scale * 0.91;
    aura.points.material.color.copy(color);
    aura.points.material.opacity = scale * 0.42;
    glitter.points.material.color.copy(color).lerp(new T.Color(0xffffff), 0.42);
    glitter.points.material.opacity = scale;
    lines.material.color.copy(color);
    lines.material.opacity = scale * (kind === "storm" ? 0.64 : 0.43);
    gem.count = count = 0;
    if (staff) from.copy(staff);
    else from.copy(origin).y += 1.36;
    let map = sigils.get(key);
    if (!map) {
      map = seal(m);
      sigils.set(key, map);
    }
    circles.forEach(({ ground, flare }, i) => {
      const slot = f.affected[i];
      const dest = homes[slot];
      ground.visible = flare.visible = !!dest;
      if (!dest) return;
      const resisted = f.resisted.includes(slot) && p >= impact;
      const size = 1 + (id === 16 ? 0.3 : 0);
      if (ground.material.map !== map) {
        ground.material.map = map!;
        ground.material.needsUpdate = true;
      }
      ground.position.copy(dest);
      ground.position.y = 0.056;
      ground.material.color.copy(color);
      ground.material.opacity = scale * (resisted ? 0.13 : 0.84);
      ground.scale.setScalar(size * (0.88 + 1.18 * travel + 0.8 * t));
      ground.rotation.z = turn * (p * 2.7 + key);
      flare.material.color.copy(color);
      flare.material.opacity = scale * (resisted ? 0.2 : 0.74);
      flare.scale.setScalar(1.5 + 1.45 * Math.sin(travel * Math.PI));
      flare.position.copy(from).lerp(dest, travel);
      flare.position.y +=
        Math.sin(Math.PI * travel) * (0.54 + (key % 4) * 0.21) +
        travel * (0.88 + t * 0.62);
      if (resisted) return;
      // Interlaced threads leave the caster and meet the recipient on impact.
      if (travel > 0 && travel < 1 && origin.distanceToSquared(dest) > 0.1) {
        for (let arm = 0; arm < 3; arm++) {
          a.copy(from);
          for (let j = 1; j <= 16; j++) {
            const u = (travel * j) / 16;
            const angle = tau * (u * turn + arm / 3) + key;
            b.copy(from).lerp(dest, u);
            const arc = Math.sin(pi * u);
            b.y += arc * (0.54 + (key % 4) * 0.21) + u * 0.88;
            b.x += arc * 0.19 * Math.sin(angle);
            b.z += arc * 0.19 * Math.cos(angle);
            segment(a, b);
            a.copy(b);
          }
        }
      }
      const spin = p * turn * (2.3 + (key % 5)) + key;
      const reach = 0.45 + travel * 0.29 + t * 0.41;
      for (let j = 0; j < rays; j++) {
        const angle = (tau * j) / rays + spin,
          cs = Math.cos(angle),
          sn = Math.sin(angle);
        const k = ((j * 7) % 11) / 11;
        const rise = 0.3 + 1.45 * ((p * 1.65 + k) % 1);
        const radial = (r: number, h: number) =>
          a.set(dest.x + cs * r, dest.y + h, dest.z + sn * r);
        switch (kind) {
          case "wall":
          case "ward":
            radial(0.85 + 0.16 * t, 0.2 + 0.65 * travel);
            shard(
              a,
              cs * 0.15,
              1,
              sn * 0.15,
              0.15 * scale,
              (kind === "wall" ? 0.93 : 0.54) * scale,
            );
            b.copy(a);
            b.y += 0.75 * travel;
            segment(a, b);
            break;
          case "sight":
          case "rain":
            radial(0.46, (1 - travel) * (3.1 + k * 2) + 0.18 + t * 0.82);
            shard(a, -cs * 0.19, 1, -sn * 0.19, 0.055, 0.56 * scale);
            b.copy(a);
            b.y += 1.25 * scale;
            segment(a, b);
            break;
          case "storm": {
            // Fork only a few bolts from the cloud. Independent bends on
            // X and Z break up the repeating zigzag in the overhead view.
            if (j > 2 || p < 0.31 + j * 0.045 || p > 0.8 - j * 0.043) break;
            const phase = Math.floor(p * 17) + i * 13 + j * 23;
            const high = 3.72 + k;
            a.set(dest.x + cs, high, dest.z + sn);
            for (let n = 1; n <= 13; n++) {
              const u = n / 13,
                r = 0.18 + 0.87 * (1 - u);
              const jitter = (1 - u * 0.58) * 0.25;
              b.set(
                dest.x + cs * r + Math.sin(phase * 7 + n * 23.4) * jitter,
                high * (1 - u) + 0.15,
                dest.z + sn * r + Math.cos(phase * 11 + n * 16.8) * jitter,
              );
              segment(a, b);
              if (n === 4 || n === 8) {
                axis.copy(b);
                for (let l = 0; l < 4; l++) {
                  a.copy(axis);
                  axis.x += 0.105 * cs + 0.1 * Math.sin(l * 12.7 + phase);
                  axis.z += 0.105 * sn + 0.1 * Math.cos(l * 22.9 + phase);
                  axis.y -= 0.107;
                  segment(a, axis);
                }
              }
              a.copy(b);
            }
            shard(a, cs, 1, sn, 0.095, 0.34 * scale);
            break;
          }
          case "quake":
          case "frost":
          case "thorn":
            radial(reach, 0.18 + travel * 0.27);
            shard(
              a,
              cs * 0.42,
              1,
              sn * 0.42,
              scale * (kind === "quake" ? 0.265 : 0.153),
              scale * (0.48 + k * 1.25),
            );
            b.copy(dest);
            b.y = 0.061;
            segment(a, b);
            break;
          case "wings": {
            const s = j % 2 ? 1 : -1;
            const x = (0.42 + k * 1.13) * s * travel;
            a.copy(dest);
            a.x += x;
            a.y = 0.76 + (1.46 * k + t * 0.63) * travel;
            shard(
              a,
              s * (1 - k),
              0.94,
              k * 0.4,
              0.116 * scale,
              (0.26 + 0.54 * k) * scale,
            );
            b.copy(dest);
            b.y = 0.69;
            segment(a, b);
            break;
          }
          case "fire":
          case "crown":
            radial(
              0.64 + 0.17 * Math.sin(7 * p + j),
              kind === "crown" ? 1.94 + Math.sin(p * 8) * 0.16 : rise,
            );
            shard(
              a,
              cs * 0.45,
              1,
              sn * 0.45,
              0.09 * scale,
              scale * (kind === "fire" ? 0.52 : j % 2 ? 0.18 : 0.45),
            );
            break;
          case "slash":
          case "fangs":
            radial(0.98 - 0.57 * travel + 0.75 * t, 0.73 + k);
            shard(
              a,
              cs,
              kind === "slash" ? 0.44 : -0.98,
              sn,
              0.053,
              0.73 * scale,
            );
            b.copy(dest);
            b.y = 1 - k;
            segment(a, b);
            break;
          default:
            radial(reach, rise);
            shard(
              a,
              -sn,
              0.8,
              cs,
              scale * (kind === "venom" ? 0.12 : 0.066),
              scale * (kind === "dust" ? 0.12 : 0.25),
            );
        }
      }
      // Different silhouettes for ringing bells, rising water, a cage of
      // chains, the spiral of a curse, and the two blades of a cleave.
      const bands = kind === "bells" ? 7 : kind === "chains" ? 5 : 3;
      for (let band = 0; band < bands; band++) {
        const v = band / bands;
        for (let n = 0; n <= 32; n++) {
          const u = n / 32;
          const angle = tau * (u + v) + spin;
          let r = reach * (0.6 + 0.4 * v),
            y = 0.15 + v * 1.25;
          switch (kind) {
            case "bells":
            case "tide":
              r = 0.18 + ((p + v) % 1) * 1.48;
              y = 0.1 + (kind === "tide" ? 0.53 : 0.19) * v;
              break;
            case "eclipse":
            case "void":
            case "chains":
              r = 0.92;
              y = 0.89 + Math.sin(angle + band * 2.1) * 0.84;
              break;
            case "gust":
            case "dust":
            case "venom":
            case "fire":
              r = 0.32 + 0.67 * u;
              y = 1.97 * u;
              break;
            case "slash":
            case "fangs":
              r = 1.19;
              y = 1 + Math.sin(angle + band * 3.1) * 0.78;
              break;
            case "crown":
              r = 0.7;
              y = 1.78 + v * 0.28;
              break;
            case "wings":
            case "light":
              r = 0.18 + v * 0.45;
              y = u * 3.12;
              break;
            case "sight":
              r = 1.36 - 0.97 * travel + v * 0.14;
              y = 0.63 + v * 0.64;
              break;
            default:
              r = 0.38 + v * 0.61;
              y = 0.08 + (0.33 + 0.3 * Math.sin(angle * 3)) * v;
          }
          b.set(dest.x + r * Math.cos(angle), y, dest.z + r * Math.sin(angle));
          if (n) segment(a, b);
          a.copy(b);
        }
      }
    });
    for (const pool of [aura, glitter]) {
      pool.points.geometry.setDrawRange(0, gem.count);
      pool.positions.needsUpdate = true;
    }
    lines.visible = count > 0;
    geo.setDrawRange(0, count);
    positions.needsUpdate = true;
    gem.instanceMatrix.needsUpdate = true;
  }
  return {
    draw,
    dispose() {
      for (const map of sigils.values()) map.dispose();
    },
  };
}
// Bind once after dressing. Each clone keeps its own scratch position and
// follows the natural or fitted staff mounted on GripL.
export function staffSource(unit: Knight) {
  if ("mageClip" in unit && unit.mageClip) {
    const point = new T.Vector3();
    return (skill?: Frame["skill"]) => {
      const hand = unit.arms[palmCast(skill) ? 0 : 1].hand;
      return hand.localToWorld(point.fromArray(hand.userData.focus));
    };
  }
  if (!("boltClip" in unit && unit.boltClip)) return;
  const hand = unit.arms[1].hand;
  const staff = hand.children.find(
    (o) => typeof o.userData.staffFocus === "number",
  );
  const point = new T.Vector3();
  const jewel = staffJewel(unit.rest.id);
  return () =>
    staff
      ? staff.localToWorld(point.set(0, staff.userData.staffFocus, 0))
      : hand.localToWorld(point.set(...jewel));
}

export function staffFlight(p: number) {
  return smooth((p - release) / (impact - release));
}
const pi = Math.PI;
