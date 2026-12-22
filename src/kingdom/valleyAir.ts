import * as T from "three";
import { banks, randomFor } from "./land";
import { armies, allowance, left } from "./armies";
import type { Lord } from "./world";
import { clamp, smooth, type ValleyGround } from "./valleyGround";

// Let the longest march set the light, so changing the selected company
// does not turn the sun back. This never advances the campaign clock.
export function sunlight(p: Lord) {
  const day = Math.max(
    ...armies(p).map((a) => clamp(1 - left(a) / allowance(p, a.team))),
  );
  const dusk = smooth(clamp((day - 0.4) / 0.38));
  const dark = smooth(clamp((day - 0.75) / 0.25));
  return {
    day,
    dusk,
    dark,
    phase:
      day < 0.23
        ? "morning"
        : day < 0.58
          ? "day"
          : day < 0.88
            ? "dusk"
            : "night",
  };
}

// The pass uses only charted glades and discovered waterfalls. Billboard
// centres stay in world space so they pass behind terrain, troops and walls.
export function riverAir(
  scene: T.Scene,
  v: ValleyGround,
  night: number,
  storm: boolean,
) {
  const { b } = v,
    roll = randomFor(7319 + v.seed);
  const centres: number[] = [],
    params: number[] = [];
  function add(
    x: number,
    y: number,
    z: number,
    kind: number,
    width: number,
    height: number,
  ) {
    centres.push(x, y, z);
    params.push(kind, width, height, roll() * 58);
  }
  for (const row of b.crossings) {
    const z = row + 3.74,
      { center, width } = banks(b.chapter, z, b.cols);
    for (let i = 0; i < 36; i++) {
      const x = center + (roll() - 0.5) * width * 1.65;
      if (v.light(x, z) < 0.35) continue;
      add(
        x,
        v.river(x, z) + 0.04,
        z,
        1,
        0.38 + roll() * 0.8,
        0.25 + roll() * 0.55,
      );
    }
  }
  for (let z = 2; z < b.rows; z += 3)
    for (let x = 2; x < b.cols; x += 4) {
      const a = x + roll() * 2,
        d = z + roll() * 2,
        k = v.cell(a, d);
      if (k < 0 || !v.known(k) || v.light(a, d) < 0.44 || v.track(a, d) > 0.3)
        continue;
      const y = v.height(a, d);
      if (b.surface[k] === "rock" || y > 1) continue;
      add(
        a,
        Math.max(y, v.river(a, d)) + 0.22,
        d,
        0,
        4 + roll() * 5,
        0.55 + roll() * 0.89,
      );
      if (night > 0.15 && v.lit[k] && b.surface[k] === "wood") {
        for (let j = 0; j < 5; j++)
          add(a + roll(), y + 0.15 + roll() * 0.75, d + roll(), 2, 0.14, 0.14);
      }
    }
  const geo = new T.InstancedBufferGeometry(),
    quad = new T.PlaneGeometry();
  geo.setIndex(quad.index);
  geo.setAttribute("position", quad.attributes.position);
  geo.setAttribute("uv", quad.attributes.uv);
  geo.setAttribute(
    "centre",
    new T.InstancedBufferAttribute(new Float32Array(centres), 3),
  );
  geo.setAttribute(
    "params",
    new T.InstancedBufferAttribute(new Float32Array(params), 4),
  );
  geo.instanceCount = centres.length / 3;
  const clock = { value: 0 };
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      clock,
      night: { value: night },
      density: { value: storm ? 0.28 : 0.15 },
    },
    vertexShader: `
 uniform float clock;
 attribute vec3 centre;
 attribute vec4 params;
 varying vec2 q;
 varying vec3 mist;
 void main(){
  float kind=params.x;float phase=params.w;
  vec3 p=centre;float t=clock+phase;
  float life=fract(clock*.73+phase);
  float opacity=1.;
  if(kind<.5){
   p.x+=sin(t*.19)*1.6;p.z+=cos(t*.16)*.51;
   opacity=.76+.24*sin(t*.4);
  }else if(kind<1.5){
   p.z+=life*.48;p.y+=life*.44;
   opacity=sin(life*3.14159);
  }else{
   p.x+=.45*sin(t);p.y+=.12*cos(t*1.27);
   opacity=pow(.5+.5*sin(t*1.65),2.);
  }
  vec4 eye=modelViewMatrix*vec4(p,1.);
  eye.xy+=position.xy*params.yz;
  opacity*=smoothstep(1.7,4.,-eye.z)*(1.-smoothstep(23.,46.,-eye.z));
  mist=vec3(kind,opacity,phase);
  q=uv*2.-1.;
  gl_Position=projectionMatrix*eye;
 }`,
    fragmentShader: `
 uniform float clock,night,density;
 varying vec2 q;
 varying vec3 mist;
 void main(){
  vec2 p=q;
  if(mist.x<.5)p.y+=.16*sin(p.x*7.+mist.z+clock*.33)+.09*sin(p.x*11.+mist.z+clock*.55);
  float alpha=pow(max(0.,1.-dot(p,p)),2.)*mist.y;
  vec3 tint=mix(vec3(.74,.82,.92),vec3(.23,.36,.63),night);
  alpha*=mist.x<.5?density:.28;
  if(mist.x>1.5){tint=vec3(1.,.72,.23);alpha*=night*3.5;}
  gl_FragColor=vec4(tint,alpha);
  #include <colorspace_fragment>
 }`,
  });
  const air = new T.Mesh(geo, mat);
  air.frustumCulled = false;
  air.renderOrder = 1;
  scene.add(air);
  return (t: number) => {
    clock.value = t;
  };
}
