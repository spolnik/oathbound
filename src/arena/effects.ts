import * as T from "three";
import { pi } from "./forge";

export const clamp = (n: number) => Math.max(0, Math.min(1, n));
export const smooth = (x: number) => {
  const a = clamp(x);
  return a * a * (3 - 2 * a);
};

export function texture(
  size: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  draw(canvas.getContext("2d")!);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
export function haze() {
  return texture(128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "#fff");
    g.addColorStop(0.15, "#ffffffaa");
    g.addColorStop(0.5, "#ffffff30");
    g.addColorStop(1, "#ffffff00");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
}
export function glow(parent: T.Object3D, map: T.Texture, c: number, r: number) {
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      map,
      color: c,
      depthWrite: false,
      blending: T.AdditiveBlending,
      transparent: true,
    }),
  );
  sprite.scale.setScalar(r);
  parent.add(sprite);
  return sprite;
}
export function ring(
  parent: T.Object3D,
  r: number,
  width: number,
  color: number,
) {
  const m = new T.Mesh(
    new T.RingGeometry(r - width, r, 64),
    new T.MeshBasicMaterial({
      color,
      side: T.DoubleSide,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  m.rotation.x = -pi / 2;
  parent.add(m);
  return m;
}
export function sparks(
  parent: T.Object3D,
  count: number,
  color: number,
  size: number,
) {
  const geometry = new T.BufferGeometry();
  const positions = new T.BufferAttribute(new Float32Array(count * 3), 3);
  geometry.setAttribute("position", positions);
  const points = new T.Points(
    geometry,
    new T.PointsMaterial({
      color,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      size,
      sizeAttenuation: false,
    }),
  );
  points.frustumCulled = false;
  parent.add(points);
  return { points, positions };
}

export function burst(parent: T.Object3D, map: T.Texture) {
  const { points, positions } = sparks(parent, 52, 0xffbc41, 3);
  const halo = glow(parent, map, 0xff8a30, 1);
  const wave = ring(parent, 1, 0.046, 0xffc760);
  return (
    t: number,
    x: number,
    y: number,
    z: number,
    heal = false,
    scale = 1,
  ) => {
    const active = t >= 0 && t < 1;
    points.visible = halo.visible = wave.visible = active;
    if (!active) return;
    const c = heal ? 0x62ffbb : 0xffae33;
    halo.material.color.setHex(c);
    wave.material.color.setHex(c);
    points.material.color.setHex(heal ? 0x8fffc1 : 0xffd079);
    halo.position.set(x, y, z + 0.25);
    halo.scale.setScalar(scale * (1 - t) * 3);
    halo.material.opacity = (1 - t) ** 3;
    wave.position.set(x, 0.06 + t * 0.18, z);
    wave.scale.setScalar((0.35 + t * 1.35) * scale);
    wave.material.opacity = (1 - t) ** 2;
    points.material.opacity = 1 - t;
    for (let j = 0; j < positions.count; j++) {
      const angle = j * 2.4,
        r = (0.36 + (j % 8) * 0.16) * scale * (1 - (1 - t) ** 3);
      positions.setXYZ(
        j,
        x + Math.cos(angle) * r,
        y + (heal ? 1.8 * t : ((j % 13) * 0.32 - 1) * t - t * t * 2) * scale,
        z + Math.sin(angle) * r,
      );
    }
    positions.needsUpdate = true;
  };
}

// Animated billboards with a turbulent flame edge, hot inner core and tapered tips.
export function flame(
  parent: T.Object3D,
  w: number,
  h: number,
  rootFade = 0.13,
) {
  const material = new T.ShaderMaterial({
    name: "torch-flame",
    uniforms: { time: { value: 0 }, rootFade: { value: rootFade } },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    vertexShader:
      "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `
 varying vec2 v;
 uniform float time,rootFade;
 float hash(vec2 p){return fract(sin(dot(p,vec2(37.1,81.7)))*4218.351);}
 float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
 void main(){
 vec2 uv=v;
 float y=uv.y;
 vec2 p=uv*vec2(4.,3.)-vec2(0.,time*3.);
 float n=noise(p)*.65+noise(p*2.6)*.25+noise(p*6.)*.1;
 float x=abs(uv.x*2.-1.+(noise(p*.7)-.5)*y*.8);
 float a=clamp(1.05-x*1.25-y*1.55+(n-.38)*1.25,0.,1.);
 a*=smoothstep(0.,rootFade,y)*smoothstep(0.,.15,uv.x)*(1.-smoothstep(.85,1.,uv.x))*(1.-smoothstep(.72,1.,y));
 gl_FragColor=vec4(1.,a*a*.94+.09,pow(a,5.)*.6,a);
 }`,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), material);
  parent.add(mesh);
  return mesh;
}
