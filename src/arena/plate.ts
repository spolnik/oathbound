import * as T from "three";
import { proportions, sets, type Gear } from "../game";
import { styles, type ArmorStyle } from "../armor";
import { enamel, finishTone } from "../enamel";
import { wearable } from "./wearables";

const colors = (g: Gear) => {
  const ink = new T.Color(enamel[g.set]);
  const trim = new T.Color(
    [0x99a3ab, 0xc0ad8e, 0xd3c098, 0xeead57, 0xffcb70, 0xff8a36][g.rank],
  );
  const cold = styles[g.set] === "spire" || styles[g.set] === "kite";
  if (cold) trim.lerp(new T.Color(0xdce9ff), 0.67);
  if (g.ancient) trim.set(0xffcb70);
  const channel = finishTone(g);
  if (channel) ink.lerp(new T.Color(channel), g.corruption ? 0.92 : 0.65);
  return [
    new T.Color(0x0b090d),
    new T.Color(0x191c24).lerp(ink, 0.031),
    new T.Color(0x343a47).lerp(ink, channel ? 0.34 : 0.18),
    new T.Color(0xdbe1ee),
    trim.clone().multiplyScalar(0.57),
    trim,
    ink.clone().multiplyScalar(0.39),
    ink.clone().multiplyScalar(2.6),
    ink.clone().multiplyScalar(1.48),
  ];
};
type Part = "Helm" | "Shoulder" | "Dorsal";
function plate(source: T.Group, part: Part, g: Gear) {
  const mesh = source.children.find((o) => o.name.startsWith(part));
  if (!(mesh instanceof T.Mesh)) return;
  const geo: T.BufferGeometry = mesh.geometry.clone();
  const uv = geo.attributes.uv;
  const paint = colors(g);
  const rgb = new T.Float32BufferAttribute(new Float32Array(uv.count * 3), 3);
  for (let i = 0; i < uv.count; i++) {
    const c = paint[Math.round(uv.getX(i))],
      v = 1 - uv.getY(i);
    rgb.setXYZ(i, c.r * v, c.g * v, c.b * v);
  }
  geo.deleteAttribute("uv");
  geo.setAttribute("color", rgb);
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.61,
    roughness: 0.36 - (g.quality ?? 0) * 0.005,
    side: T.DoubleSide,
  });
  // Use the original local millimetres, so the grain never slides when a
  // knight turns. Suppress sub-pixel marks at battlefield distance.
  const channel = finishTone(g);
  mat.customProgramCacheKey = () => (channel ? "etched-v1" : "plate-v1");
  mat.onBeforeCompile = (shader) => {
    if (channel) shader.uniforms.inlay = { value: new T.Color(channel) };
    shader.vertexShader =
      "varying vec3 millimetres;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n millimetres=position;",
      );
    shader.fragmentShader =
      (channel ? "uniform vec3 inlay;\n" : "") +
      `varying vec3 millimetres;
    float grit(vec3 p){
      vec3 v=fract(p*.1031);
      v+=dot(v,v.yzx+33.33);
      return fract((v.x+v.y)*v.z);
    }
    float patina(vec3 p) {
      vec3 a=floor(p), t=fract(p);t=t*t*(3.-2.*t);
      return mix(mix(mix(grit(a),grit(a+vec3(1,0,0)),t.x),mix(grit(a+vec3(0,1,0)),grit(a+vec3(1,1,0)),t.x),t.y),
       mix(mix(grit(a+vec3(0,0,1)),grit(a+vec3(1,0,1)),t.x),mix(grit(a+vec3(0,1,1)),grit(a+vec3(1)),t.x),t.y),t.z);
    }
    ` +
      shader.fragmentShader.replace(
        "#include <roughnessmap_fragment>",
        `
     #include <roughnessmap_fragment>
     float px=length(fwidth(millimetres));
     float rough=patina(millimetres*.058);
     float fade=1.-smoothstep(.85,5.,px);
     float grain=(patina(millimetres*vec3(.18,1.1,.65))-.5)*fade;
     float wear=rough*.26+grain*.66;
     diffuseColor.rgb*=.79+wear;
     roughnessFactor=clamp(roughnessFactor+.14-wear*.61,.21,.76);
    `,
      );
    if (channel)
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
       vec3 loc=millimetres*.038;
       float vein=abs(sin(loc.y+loc.x*.55+patina(loc)*5.));
       float falloff=1.-smoothstep(2.0,9.0,length(fwidth(millimetres)));
       totalEmissiveRadiance+=inlay*(1.-smoothstep(.015,.13,vein))*falloff*.48;`,
      );
  };
  const shell = new T.Mesh(geo, mat);
  shell.userData.panoply = styles[g.set];
  shell.castShadow = shell.receiveShadow = true;
  shell.name = sets[g.set] + " " + part.toLowerCase();
  mat.name = shell.name;
  return shell;
}

function garmentOrigin(m: T.Mesh) {
  const offset = new T.Vector3();
  if (m instanceof T.SkinnedMesh)
    offset.setFromMatrixPosition(m.skeleton.boneInverses[0].clone().invert());
  return offset;
}

// Measure the garment's upper and lower folds in the mantle's local space.
// Keep the body of the backplate rigid and sink its return edges into cloth.
function fitBack(mantle: T.Object3D, back: T.Mesh, body: number) {
  const depth = (row: number) => {
    let d = 0;
    for (const node of mantle.children) {
      if (!(node instanceof T.Mesh)) continue;
      const p = node.geometry.attributes.position;
      const origin = garmentOrigin(node);
      for (let i = 0; i < p.count; i++) {
        if (
          Math.abs(p.getX(i) - origin.x) < 0.17 &&
          Math.abs(p.getY(i) - origin.y + body * row) < 0.089 * body
        )
          d = Math.max(d, origin.z - p.getZ(i));
      }
    }
    return d;
  };
  const a = depth(0.11),
    b = depth(0.37);
  back.rotation.order = "YXZ";
  back.rotation.y = Math.PI;
  back.rotation.x = Math.atan2(a - b, 0.26 * body);
  back.position.z = 0.009 - (a - ((b - a) * 0.11) / 0.26);
  back.scale.set(0.001 * Math.sqrt(body), 0.001 * body, 0.001 * body);
  mantle.add(back);
}

// Gather just the top of the cloak inside the new raised cups. The
// hanging folds retain their full width below the elbows.
function gatherMantle(root: T.Object3D, body: number) {
  const mantle = root.getObjectByName("Mantle");
  if (!mantle) return;
  for (const m of mantle.children) {
    if (!(m instanceof T.Mesh) || m.userData.panoply) continue;
    const geo: T.BufferGeometry = m.geometry.clone(),
      p = geo.attributes.position;
    // Blender stores skinned vertices in bind space. Gather the cloth in
    // shoulder-local coordinates, then restore its bind-space offset.
    const origin = garmentOrigin(m);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) - origin.x,
        y = p.getY(i) - origin.y,
        z = p.getZ(i) - origin.z;
      const outer = T.MathUtils.smoothstep(
        Math.abs(x) / Math.sqrt(body),
        0.06,
        0.28,
      );
      const top = T.MathUtils.smoothstep(y / body, -0.55, -0.15);
      const pull = top * outer;
      p.setXYZ(
        i,
        origin.x + x * (1 - 0.35 * pull),
        origin.y + y - 0.043 * body * pull,
        origin.z + z * (1 - 0.115 * pull),
      );
    }
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    m.geometry = geo;
  }
}

export function fitPlate(
  root: T.Object3D,
  id: number,
  g: Gear,
  find: (key: ArmorStyle) => T.Group | undefined = wearable,
) {
  const source = find(styles[g.set]);
  if (!source) return false;
  const { body, head } = proportions(id);
  if (g.slot === 0) {
    const neck = root.getObjectByName("Head"),
      helm = plate(source, "Helm", g);
    if (!neck || !helm) return false;
    for (const node of neck.children)
      if (node instanceof T.Mesh) node.visible = false;
    helm.scale.setScalar(head * 0.001);
    neck.add(helm);
  } else if (g.slot === 1) {
    const armL = root.getObjectByName("ArmL"),
      armR = root.getObjectByName("ArmR");
    const shell = plate(source, "Shoulder", g);
    if (!armL || !armR || !shell) return false;
    gatherMantle(root, body);
    for (const arm of [armL, armR]) {
      const left = arm === armL;
      const piece = left ? shell : shell.clone();
      const old = arm.children.find(
        (o) =>
          o instanceof T.Mesh && /^(Spaulder|Chainmail)/.test(o.material.name),
      );
      let radius = 0.16 * body;
      if (old instanceof T.Mesh) {
        old.geometry.computeBoundingBox();
        const bounds = old.geometry.boundingBox as T.Box3;
        radius = (bounds.max.z - bounds.min.z) / 2;
      }
      for (const node of arm.children)
        if (node instanceof T.Mesh && !node.material.name.startsWith("Harness"))
          node.visible = false;
      const scale = radius / 166;
      piece.scale.set(left ? scale : -scale, 0.001 * body, scale);
      arm.add(piece);
    }
  } else if (g.slot === 2) {
    const mantle = root.getObjectByName("Mantle"),
      back = plate(source, "Dorsal", g);
    if (!mantle || !back) return false;
    fitBack(mantle, back, body);
  } else return false;
  return true;
}
