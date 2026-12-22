import * as T from "three";
import { impact } from "../battleAudio";
import { hexes } from "../vault";
import type { Frame } from "../combat";
import type { Preset } from "../graphics";
import { flightOffset } from "./drake";
import { smooth } from "./effects";
import { place } from "./vault";

// A single draw of camera-facing quads. Project each jet's direction before
// stretching it, so the stream follows the jaw even when the camera rotates.
const vertexShader = `
attribute vec4 center;
attribute vec4 flow;
attribute vec4 plume;
varying vec2 tile;
varying vec4 style;
void main(){
  vec4 origin = modelViewMatrix * vec4(center.xyz,1.);
  vec2 axis = (modelViewMatrix * vec4(flow.xyz,0.)).xy;
  axis = length(axis)<.001 ? vec2(0.,1.) : normalize(axis);
  vec2 span = vec2(axis.y,-axis.x);
  if(plume.w>3.5){
    origin=modelViewMatrix*vec4(center.xyz+vec3(position.x,0.,-position.y)*center.w,1.);
  }else{
    origin.xy += center.w * (position.x*span + position.y*axis*flow.w);
  }
  gl_Position = projectionMatrix * origin;
  tile=uv;
  style=plume;
}`;

const fragmentShader = `
uniform sampler2D noiseMap;
uniform float phase, oilTime;
uniform vec3 coal, flame, core;
varying vec2 tile;
varying vec4 style;
void main(){
  vec2 p=tile*2.-1.;
  float r=dot(p,p);
  if(r>1.) discard;
  float opacity=style.x;
  float seed=style.y;
  float heat=style.z;
  float kind=style.w;
  vec3 color;
  if(kind>3.5){
    // A ground-hugging pressure wave. Break the edge into hot and cool
    // arcs and leave a thinner wake behind the leading front.
    if(r<.34) discard;
    vec2 sampleAt=p*.19+vec2(.13,-phase*.22);
    float n=texture2D(noiseMap,sampleAt).r;
    float edge=sqrt(r)+.08*(n-.5)+.03*(texture2D(noiseMap,sampleAt*3.).r-.5);
    float front=1.-smoothstep(.007,.088,abs(edge-.9));
    float trail=1.-smoothstep(0.,.16,abs(edge-.79));
    color=mix(coal,core,front*(.23+.6*n));
    opacity*=front*(.5+.45*n)+.35*trail;
  }else if(kind>2.5){
    color=mix(flame,core,heat);
    opacity*=1.-smoothstep(.15,1.,r);
  }else if(kind>1.5){
    color=flame;
    opacity*=pow(1.-r,3.);
  }else{
    float t=kind>.3 && kind<.5 ? oilTime : phase;
    vec2 uv=tile*vec2(.085,.062)+vec2(seed,-t*.22);
    float billow=texture2D(noiseMap,uv).r;
    float curl=texture2D(noiseMap,uv*2.7+vec2(billow*.04,t*.24)).r;
    float n=billow*.62+curl*.38;
    #ifndef FAST
      n=mix(n,texture2D(noiseMap,uv*5.7+vec2(.04*curl,t*.51)).r,.18);
    #endif
    // Buoyancy breaks the crown of the impact into separate tongues.
    if(kind<.5 && kind>0.){
      p.x += (.28*(curl-.5)+.19*(billow-.5))*(p.y+1.);
      p.x *= 1.06+.56*p.y;
      r=dot(p,p);
      heat *= 1.-.41*p.y;
    }
    float edge=1.-r+(n-.5)*1.95;
    opacity*=smoothstep(0.,.39,edge)*(1.-smoothstep(.55,1.,r));
    if(kind>.5){
      color=mix(vec3(.045,.037,.055),coal*.74,n*.54*heat);
      opacity*=.26+.74*n;
    }else{
      float h=heat*(.32+.78*edge)+.72*(n-.52);
      color=mix(coal,flame,smoothstep(.15,.74,h));
      color=mix(color,core,smoothstep(.72,1.14,h));
      opacity*=smoothstep(.08,.38,h);
    }
  }
  gl_FragColor=vec4(color,opacity);
  #include <colorspace_fragment>
}`;

// Keep the field independent of the combat RNG and of the animation rate.
function turbulence() {
  const data = new Uint8Array(128 * 128);
  let seed = 812;
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    data[i] = seed >>> 24;
  }
  const map = new T.DataTexture(data, 128, 128, T.RedFormat);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

export function dragonFire(scene: T.Scene, mode: Preset, black: boolean) {
  const fast = mode === "Performance",
    rich = mode === "Cinematic";
  const slices = fast ? 12 : rich ? 28 : 20;
  const sparks = fast ? 1 : rich ? 10 : 6;
  // At most four streams, then one plume and its embers per affected hex.
  // Each oil pool adds a glow and three smaller tongues after ignition.
  const limit = 4 * slices + hexes.length * (sparks + 7) + 3;
  const plane = new T.PlaneGeometry();
  const geometry = new T.InstancedBufferGeometry();
  geometry.setIndex(plane.index);
  geometry.setAttribute("position", plane.attributes.position);
  geometry.setAttribute("uv", plane.attributes.uv);
  function buffer(name: string) {
    const attr = new T.InstancedBufferAttribute(new Float32Array(limit * 4), 4);
    attr.setUsage(T.DynamicDrawUsage);
    geometry.setAttribute(name, attr);
    return attr;
  }
  const center = buffer("center"),
    flow = buffer("flow"),
    plume = buffer("plume");
  const noise = turbulence();
  const phase = { value: 0 },
    oilTime = { value: 0 };
  const sheet = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      name: "dragon-jet",
      vertexShader,
      fragmentShader,
      defines: fast ? { FAST: 1 } : {},
      uniforms: {
        phase,
        oilTime,
        noiseMap: { value: noise },
        coal: { value: new T.Color(black ? 0x532097 : 0x921809) },
        flame: { value: new T.Color(black ? 0xd345ff : 0xff6206) },
        core: { value: new T.Color(black ? 0xebfeff : 0xfff1a2) },
      },
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  sheet.frustumCulled = false;
  sheet.visible = false;
  sheet.renderOrder = 3;
  scene.add(sheet);
  const reflection = fast
    ? undefined
    : new T.PointLight(black ? 0xc761ff : 0xff7822, 0, 8);
  if (reflection) scene.add(reflection);

  const up = new T.Vector3(0, 1, 0),
    point = new T.Vector3(),
    wind = new T.Vector3(),
    aim = new T.Vector3(),
    source = new T.Vector3(),
    earlier = new T.Vector3();
  const targets = Array.from({ length: hexes.length }, () => new T.Vector3());
  let count = 0;
  function add(
    at: T.Vector3,
    size: number,
    axis: T.Vector3,
    stretch: number,
    alpha: number,
    seed: number,
    heat: number,
    kind: number,
  ) {
    if (alpha <= 0.001) return;
    center.setXYZW(count, at.x, at.y, at.z, size);
    flow.setXYZW(count, axis.x, axis.y, axis.z, stretch);
    plume.setXYZW(count, alpha, seed, heat, kind);
    count++;
  }

  let heat = 0;
  function draw(
    frame: Frame,
    p: number,
    portrait: boolean,
    fly: boolean,
    passYaw: number,
    origin: T.Vector3,
    mouth: T.Vector3,
    offset: T.Vector3,
    homes: T.Vector3[],
    roost: T.Vector3 | undefined,
    time: number,
    oil: number[] | undefined,
  ) {
    sheet.visible = false;
    heat = 0;
    if (reflection) {
      reflection.intensity = 0;
      if (roost) {
        reflection.position.copy(roost);
        reflection.position.y += 1.34;
        if (portrait) reflection.position.x += 1.42;
        else reflection.position.z -= 1.42;
        reflection.intensity = 8 + 1.6 * Math.sin(time * 2.7);
      }
    }
    count = 0;
    oilTime.value = time * 0.34;
    if (oil?.length) {
      for (const cell of oil) {
        place(point, cell, portrait).y = 0.09;
        add(point, 1.52, up, 0.72, 0.56, cell, 0.7, 2);
        for (let j = 0; j < 3; j++) {
          const seed = cell * 1.17 + j * 2.094;
          const flicker = 0.5 + 0.5 * Math.sin(time * 5.7 + seed * 3.8);
          place(point, cell, portrait);
          point.x += 0.24 * Math.cos(seed);
          point.z += 0.24 * Math.sin(seed);
          point.y = 0.18 + 0.2 * flicker;
          add(
            point,
            0.53,
            up,
            1.15 + 0.93 * flicker,
            0.86,
            seed,
            0.66 + 0.21 * flicker,
            0.375,
          );
        }
      }
    }
    if (p <= 0 || p >= 1) return flush();
    const arc = frame.fracture?.hit;
    let n = 0;
    if (arc?.length) {
      for (const cell of arc) place(targets[n++], cell, portrait).y = 0.14;
    } else {
      for (let i = 0; i < 4; i++)
        if (frame.change[i] < 0) targets[n++].copy(homes[i]).y = 1.02;
    }
    if (!n) return flush();
    phase.value = p;
    const launch = fly ? 0.36 : 0.22;
    const travel = impact - launch;
    const burn = smooth((p - 0.07) / 0.23) * smooth((0.76 - p) / 0.25);
    const land = smooth((p - impact + 0.06) / 0.09) * smooth((1 - p) / 0.34);
    heat = Math.max(burn, land);
    const full = n === hexes.length;
    const lanes = Math.min(n, 4);
    aim.set(0, 0, 0);
    for (let i = 0; i < n; i++) aim.add(targets[i]);
    aim.divideScalar(n);
    if (full && p > impact - 0.07 && p < impact + 0.29) {
      const progress = (p - impact + 0.07) / 0.36;
      add(
        aim,
        21 * progress,
        up,
        1,
        0.85 * smooth((1 - progress) / 0.55),
        0,
        1,
        4,
      );
    }
    if (reflection) {
      point.copy(mouth).lerp(aim, smooth((p - launch) / travel));
      point.y += 1.38;
      reflection.position.lerp(point, heat);
      reflection.intensity =
        reflection.intensity * (1 - heat) + burn * 10 + land * (full ? 57 : 32);
    }
    // Smoke behind the hot core. Stagger the fronts slightly on a wide hit.
    for (let i = 0; i < n; i++) {
      const seed = i * 7.213;
      const t = (p - impact - 0.033 * Math.sin(seed)) / 0.47;
      const fade = smooth(t / 0.4) * smooth((1 - t) / 0.52);
      if (!fast && fade > 0) {
        point.copy(targets[i]);
        point.x += Math.cos(seed) * 0.45 * t - 0.55 * t;
        point.z += Math.sin(seed) * 0.42 * t;
        point.y += 0.21 + t * (1.6 + 0.58 * Math.sin(seed));
        add(
          point,
          1.85 + t * 1.93,
          up,
          1.13,
          fade * (full ? 0.61 : 0.86),
          seed,
          0.87 - t * 0.68,
          1,
        );
      }
    }
    // Advect emitted fire from the dragon's earlier position on a bank.
    for (let j = 0; j < lanes; j++) {
      const to = targets[Math.floor(((j + 0.5) * n) / lanes)];
      for (let k = slices - 1; k >= 0; k--) {
        const f = k / (slices - 1);
        const age = p - f * travel;
        const alpha =
          smooth((age - launch + 0.025) / 0.06) * smooth((0.59 - age) / 0.14);
        if (!alpha) continue;
        if (fly) {
          const yaw = flightOffset(earlier, age, portrait);
          source
            .copy(offset)
            .applyAxisAngle(up, yaw - passYaw)
            .add(earlier)
            .add(origin);
        } else source.copy(mouth);
        wind.subVectors(to, source);
        point.copy(source).lerp(to, f);
        point.y +=
          Math.sin(f * Math.PI) * (0.25 + 0.14 * Math.sin(k * 1.42 - p * 32));
        point.z += Math.sin(f * 13 - p * 27 + j) * f * 0.16;
        const diameter = 0.42 + f * (1 + 0.2 * Math.cos(k * 1.7 - p * 27));
        add(
          point,
          diameter,
          wind,
          1.65,
          alpha * (lanes === 1 ? 0.93 : 0.76),
          k * 0.723 + j * 0.34,
          1.13 - f * 0.42,
          0,
        );
      }
    }
    add(mouth, 1.56, up, 1, burn * 0.52, 0.1, 1, 2);
    add(mouth, 0.39, up, 1, burn, 0.1, 1, 3);
    for (let i = 0; i < n; i++) {
      const seed = i * 7.213;
      const flare = Math.cos(seed * 2.7);
      const delay = full ? 0.018 * targets[i].distanceTo(aim) : 0;
      const t =
        (p - impact + 0.04 - delay - 0.026 * Math.sin(seed)) / (0.485 - delay);
      const fade =
        smooth(t / 0.17) * smooth((1 - t) / 0.66) * smooth((1 - p) / 0.09);
      if (!fade) continue;
      const at = targets[i];
      // Keep the eruption below a knight's face, including in the overhead view.
      const occupied =
        !arc || (frame.vault?.positions.indexOf(arc[i]) ?? -1) >= 0;
      const size =
        (occupied ? 1.02 : full ? 1.39 : 1.47) * (0.93 + 0.21 * flare);
      add(at, 2.2 * size, up, 0.72, fade * 0.56, seed, 0.8, 2);
      point.copy(at);
      point.y += occupied ? 0.18 : 0.28 + t * (0.54 + 0.34 * flare);
      wind.subVectors(at, aim).multiplyScalar(full ? 0.083 : 0.035);
      wind.x += 0.23 * Math.sin(seed);
      wind.y = 1;
      point.addScaledVector(wind, t * (occupied ? 0.17 : 0.39));
      add(
        point,
        size,
        wind,
        occupied ? 0.93 : 1.38 + 0.38 * Math.sin(seed),
        fade * (occupied ? 0.72 : 0.91),
        seed,
        0.93 - t * 0.55,
        0.25,
      );
      for (let j = 0; j < sparks; j++) {
        const a = seed + j * 2.399;
        const age = t * (0.72 + 0.29 * Math.sin(a * 7));
        const v = 1.7 + 0.97 * Math.cos(a * 4.3);
        wind.set(
          Math.cos(a) * v,
          3.4 + 1.86 * Math.sin(3.1 * a),
          Math.sin(a) * v,
        );
        point.copy(at).addScaledVector(wind, age);
        point.y -= 2.48 * age * age;
        wind.y -= 4.96 * age;
        add(
          point,
          0.053 + 0.024 * Math.cos(a),
          wind,
          4.1,
          Math.sqrt(fade),
          a,
          0.67 + 0.32 * Math.cos(a),
          3,
        );
      }
    }
    flush();
  }
  function flush() {
    if (!count) return;
    sheet.visible = true;
    geometry.instanceCount = count;
    center.needsUpdate = flow.needsUpdate = plume.needsUpdate = true;
  }
  return {
    draw,
    get heat() {
      return heat;
    },
    dispose: () => noise.dispose(),
  };
}
