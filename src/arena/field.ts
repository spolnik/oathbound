import * as T from "three";
import type { LiveBattle } from "../combat";
import { scenery } from "../game";
import { stoneMaps } from "./court";
import { lightRig } from "./forge";
import { span } from "./procession";
import { floorReflection } from "./reflection";

// The route and the art have different indices. A dungeon can be attacked
// from any kingdom. The same holds for both dragon coats.
export function groundName(
  fight: Pick<LiveBattle, "mode" | "hard" | "frames" | "venue">,
  chapter: number,
) {
  if (fight.frames[0].siege || (fight.mode === "Tower" && fight.venue !== 0))
    return;
  const rune = fight.frames[0].vault?.line?.rune;
  if (rune && !rune.tower) return rune.surface;
  if (fight.mode === "Dragon") return fight.hard ? "obsidian" : "ashwing";
  return scenery[chapter];
}

const approaches: Record<string, string[]> = {
  ice: ["steps", "nave"],
  crypt: ["graves", "tombs"],
  forge: ["mine", "gates"],
  ashwing: ["trail", "wyrm"],
  obsidian: ["trail", "wyrm"],
};
export interface FieldMaps {
  stone: T.Texture[];
  floor?: T.Texture;
  route?: [T.Texture, T.Texture];
  crags?: T.Texture;
  canopy?: T.Texture;
}

export async function battleMaps(
  fight: LiveBattle,
  chapter: number,
): Promise<FieldMaps> {
  const name = groundName(fight, chapter);
  if (!name) return { stone: await stoneMaps() };
  const [approach, gate] = fight.route ? (approaches[name] ?? []) : [];
  const grove = ["wood", "lethwyn", "eternal", "crypt"].includes(name);
  const rock = grove
    ? "moss"
    : name === "road"
      ? "limestone"
      : name === "ice" || name === "keep"
        ? "glacier"
        : "basalt";
  const loader = new T.TextureLoader();
  async function load(key?: string) {
    if (!key) return;
    const map = await loader
      .loadAsync("/battlefields/" + key + ".webp")
      .catch(() => undefined);
    if (map) {
      map.name = key;
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 4;
      map.wrapS = map.wrapT = T.MirroredRepeatWrapping;
    }
    return map;
  }
  const [stone, floor, first, second, crags, canopy] = await Promise.all([
    stoneMaps(),
    load(name),
    load(approach),
    load(gate),
    load(rock),
    load(grove ? "oak" : undefined),
  ]);
  return {
    stone,
    floor,
    crags,
    canopy,
    route: floor && first && second ? [first, second] : undefined,
  };
}

// Key light, back light, reflected sky, haze and surface reflectance.
// Keep the hue contrast across the two sides of the figure in a low view.
const places: Record<string, [number, number, number, number, number]> = {
  road: [0xffdfaa, 0xffbb60, 0xb8cdef, 0x92725c, 0.79],
  wood: [0xffdeb4, 0x60efcf, 0x819bd0, 0x1e4849, 0.68],
  keep: [0xdaebff, 0x87edff, 0xb5c7f1, 0x628da9, 0.33],
  lethwyn: [0xffebbc, 0x54f3c7, 0xb9c6eb, 0x44796c, 0.48],
  karth: [0xffdaae, 0xff9238, 0x8597cd, 0x46394a, 0.62],
  cinder: [0xffcdb2, 0xff5414, 0x9ca6e0, 0x63201b, 0.79],
  ice: [0xc3ebff, 0x61cbff, 0x9aaef7, 0x376399, 0.35],
  crypt: [0xa0e8f4, 0x4affa6, 0x9c94e8, 0x163c3e, 0.66],
  forge: [0xffdaba, 0xff6a20, 0x9dacdb, 0x622627, 0.63],
  ashwing: [0xffdfcf, 0xff621c, 0x93acd9, 0x432433, 0.76],
  obsidian: [0xc1dbff, 0xe684ff, 0xc1afff, 0x2d1f48, 0.44],
  eternal: [0xffe6c6, 0xc7ddfb, 0xa1adcf, 0x52483b, 0.67],
};

export function fieldLight(scene: T.Scene, name: string) {
  const { key, ambient, rim, fill } = lightRig(scene);
  const [sun, edge, sky, fog] = places[name];
  scene.background = new T.Color(fog);
  scene.fog = new T.Fog(fog, 23, 34);
  key.color.set(sun);
  key.position.set(-7, 7, 3.8);
  key.intensity = 4.12;
  key.shadow.radius = 2;
  ambient.color.set(sky);
  ambient.groundColor.set(0x958299);
  ambient.intensity = 1.18;
  rim.color.set(edge);
  // A grazing side light outlines the fighters without pointing directly
  // into the diagonal camera after specular reflection off the floor.
  rim.position.set(-4.3, 1.3, -5.7);
  rim.intensity = 6.05;
  fill.color.set(sky);
  fill.position.set(3.2, 2.7, 5);
  fill.intensity = 2.2;
  return key;
}

// The route scrolls in the same world coordinates as the gate posts and
// bodies. Blend either side of the sill and keep all three designs upright.
const chambers = `
uniform sampler2D approachMap;
uniform sampler2D gateMap;
uniform vec2 axis;
`;
const crossing = `
float progress=dot(vMapUv,axis);
vec2 entryUV=vMapUv;
#ifdef MINE
 if(axis.y>.5)entryUV=vec2(vMapUv.y,1.-vMapUv.x);
#endif
vec3 outer=texture2D(approachMap,entryUV).rgb;
vec3 gate=texture2D(gateMap,vMapUv-axis).rgb;
vec3 passage=mix(outer,gate,smoothstep(.949,1.051,progress));
#ifdef VOIDSTONE
 passage=mix(passage,passage.bgr,vec3(.55,.28,1.));
#endif
diffuseColor.rgb=mix(passage,diffuseColor.rgb,smoothstep(1.949,2.051,progress));
`;
const noise = `
uniform float clockTime;
varying vec2 tile;
float hashLand(vec2 p) {
 vec3 v=fract(p.xyx*vec3(.1031,.11369,.13787));
 v+=dot(v,v.yzx+19.19);
 return fract((v.x+v.y)*v.z);
}
float cloud(vec2 p){
 vec2 a=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hashLand(a),hashLand(a+vec2(1,0)),f.x),mix(hashLand(a+vec2(0,1)),hashLand(a+1.),f.x),f.y);
}
#ifdef FROZEN
uniform sampler2D reflection;
varying vec2 mirrorUV;
#endif
`;

// Classification is in linear colour space, before lighting. The paving
// stays matte between the polished inlays. Only hot fissures emit light.
const surfaceResponse = `
vec3 base=diffuseColor.rgb;
float luma=dot(base, vec3(.24,.62,.14));
float vein=smoothstep(.04,.27,base.r-base.b)*smoothstep(.055,.32,base.g);
float border=smoothstep(3.2,8.35,length(tile*vec2(.9,1.3)));
float variation=cloud(vMapUv*36.);
float grain=hashLand(floor(vMapUv*1731.));
float lightPool=1.;
#if defined(BOUGH) || defined(MEADOW)
 vec2 breeze=tile*.47+vec2(.06,.015)*clockTime;
 float leaf=cloud(breeze)+.47*cloud(breeze*4.+.09*sin(clockTime))+.22*cloud(breeze*9.);
 lightPool=.54+.53*smoothstep(.48,1.16,leaf);
 #ifdef MEADOW
 lightPool=mix(1.,lightPool,.38+.62*border);
 #endif
#endif
#ifdef GILDING
 metalnessFactor=.48*vein;
 roughnessFactor-=.22*vein;
 totalEmissiveRadiance+=vec3(.18,.097,.022)*vein;
#endif
#ifdef FROZEN
 float frost=smoothstep(.145,.53,luma+.035*variation);
 roughnessFactor=mix(.22,.74,frost);
 totalEmissiveRadiance+=vec3(.012,.04,.077)*frost;
#endif
#ifdef EMBER
 float flow=smoothstep(.105,.62,base.r-1.6*base.g);
 float flare=1.46+.43*sin(clockTime*2.7+variation*6.)+.18*sin(clockTime*5.7+tile.y);
 totalEmissiveRadiance+=vec3(1.,.165,.019)*flow*flare;
#endif
#ifdef WRAITH
 float seam=smoothstep(.015,.18,base.g-max(base.r,base.b));
 totalEmissiveRadiance+=vec3(.03,1.,.53)*seam*(1.25+.68*sin(clockTime*1.6+tile.x));
#endif
#ifdef VOIDSTONE
 float seam=smoothstep(.029,.31,base.b-max(base.r,base.g));
 totalEmissiveRadiance+=vec3(.55,.12,1.)*seam*(1.1+.63*sin(clockTime*1.9+tile.y));
#endif
roughnessFactor=clamp(roughnessFactor+.1*(variation-.5)+.07*(grain-.5),.18,1.);
diffuseColor.rgb*=lightPool*(.91+.18*grain)*(.63-.34*border);
`;
const finalLight = `
// Compress the specular peak on polished floors, especially at low angles.
outgoingLight=totalDiffuse+totalEmissiveRadiance+totalSpecular/(1.+totalSpecular*8.);

#ifdef ICE_REFLECTION
 vec2 shift=vec2(variation-.5,grain-.5)*vec2(.013,.005);
 vec3 image=texture2D(reflection,mirrorUV+shift).rgb;
 outgoingLight=mix(outgoingLight,image,.25-.22*frost);
#endif
outgoingLight*=1.-.85*smoothstep(7.,15.,length(tile));
`;

export function fieldFloor(
  scene: T.Scene,
  map: T.Texture,
  approach?: T.Texture,
  gate?: T.Texture,
) {
  const name = map.name;
  const frost = name === "ice" || name === "keep";
  const material = new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: frost ? 0.09 : 0.21,
    roughness: places[name][4],
  });
  const axis = { value: new T.Vector2(1, 0) };
  // One texture per chamber, with the threshold over the mirror seam.
  const width =
    name === "lethwyn" || name === "karth" || name === "cinder" ? 12.4 : span;

  const ground = new T.Mesh(new T.PlaneGeometry(54, 54), material);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const ice = frost ? floorReflection(scene, ground) : undefined;
  const clockTime = { value: 0 };
  material.name = "battle-floor";
  material.defines = {
    ...material.defines,
    ...(frost && { FROZEN: 1 }),
    ...(ice?.texture && { ICE_REFLECTION: 1 }),
    ...(name === "forge" && { MINE: 1 }),
    ...(["wood", "lethwyn", "eternal"].includes(name) && { BOUGH: 1 }),
    ...(name === "road" && { MEADOW: 1 }),
    ...(["lethwyn", "karth", "eternal", "crypt", "ashwing"].includes(name) && {
      GILDING: 1,
    }),
    ...(["cinder", "ashwing", "forge"].includes(name) && { EMBER: 1 }),
    ...(name === "obsidian" && { VOIDSTONE: 1 }),
    ...(name === "crypt" && { WRAITH: 1 }),
  };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.clockTime = clockTime;
    if (ice) shader.uniforms.reflection = { value: ice.texture };
    shader.vertexShader =
      "varying vec2 tile; varying vec2 mirrorUV;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        `#include <project_vertex>
   tile=position.xy;
   mirrorUV=vec2(.5)+vec2(.5,-.5)*gl_Position.xy/gl_Position.w;`,
      );
    if (approach && gate) {
      shader.uniforms.approachMap = { value: approach };
      shader.uniforms.gateMap = { value: gate };
      shader.uniforms.axis = axis;
      shader.fragmentShader =
        chambers +
        shader.fragmentShader
          .replace(
            "#include <map_fragment>",
            "#include <map_fragment>\n" + crossing,
          )
          .replace(
            "#include <normal_fragment_maps>",
            "normal=perturbNormalArb(-vViewPosition,normal,vec2(dFdx(luma),dFdy(luma))*bumpScale,faceDirection);",
          );
    }
    shader.fragmentShader =
      noise +
      shader.fragmentShader
        .replace(
          "#include <metalnessmap_fragment>",
          "#include <metalnessmap_fragment>\n" + surfaceResponse,
        )
        .replace(
          "#include <opaque_fragment>",
          finalLight + "\n#include <opaque_fragment>",
        );
  };
  return {
    ice,
    chambers:
      approach && gate ? { approach, gate, axis: axis.value } : undefined,
    dispose() {
      ice?.dispose();
      approach?.dispose();
      gate?.dispose();
    },
    update(time: number, portrait: boolean, distance: number) {
      clockTime.value = time;
      axis.value.set(portrait ? 0 : 1, portrait ? 1 : 0);
      map.repeat.setScalar(54 / (portrait && !approach ? 18 : width));
      const offset = (1 - map.repeat.x) / 2;
      map.offset.set(
        offset + (portrait ? 0 : distance / width),
        offset + (portrait ? distance / width : 0),
      );
    },
  };
}
