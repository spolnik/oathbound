import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const pi = Math.PI;
export const V = T.Vector3;
export function joint(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const node = new T.Group();
  node.position.set(x, y, z);
  parent.add(node);
  return node;
}

// Bake the rigid plates of a limb into one draw call with vertex colors.
export class Forge {
  private parts: T.BufferGeometry[] = [];
  add(
    geometry: T.BufferGeometry,
    color: number,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.deleteAttribute("uv");
    g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
    const rgb = new T.Color(color);
    const colors = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i);
    g.setAttribute("color", new T.BufferAttribute(colors, 3));
    this.parts.push(g);
  }
  box(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    this.add(new T.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz);
  }
  orb(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    this.add(
      new T.SphereGeometry(1, 12, 8).scale(w, h, d),
      c,
      x,
      y,
      z,
      rx,
      ry,
      rz,
    );
  }
  plate(
    c: number,
    x: number,
    y: number,
    z: number,
    top: number,
    bottom: number,
    h: number,
    depth = 1,
    rx = 0,
    rz = 0,
    n = 12,
  ) {
    this.add(
      new T.CylinderGeometry(top, bottom, h, n).scale(1, 1, depth),
      c,
      x,
      y,
      z,
      rx,
      0,
      rz,
    );
  }
  rod(c: number, a: number[], b: number[], r: number, tip = r) {
    const start = new V(...a),
      end = new V(...b);
    const offset = end.clone().sub(start);
    const mid = start.lerp(end, 0.5);
    const g = new T.CylinderGeometry(tip, r, offset.length(), 8);
    g.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(new V(0, 1, 0), offset.normalize()),
    );
    this.add(g, c, mid.x, mid.y, mid.z);
  }
  mesh<M extends T.Material>(parent: T.Object3D, material: M) {
    const geometry = mergeGeometries(this.parts);
    this.parts = [];
    const result = new T.Mesh(geometry, material);
    result.castShadow = true;
    result.receiveShadow = true;
    parent.add(result);
    return result;
  }
}

export function lights(scene: T.Scene, stage = 0) {
  return lightRig(scene, stage).key;
}
export function lightRig(scene: T.Scene, stage = 0) {
  const ambient = new T.HemisphereLight(0xf1f6ff, 0x697598, 1.2);
  scene.add(ambient);
  const key = new T.DirectionalLight(
    [0xffedcd, 0xffcf96, 0xe5edff, 0xffedb5, 0xd7e9ff, 0xffd5aa][stage],
    3,
  );
  key.position.set(-5, 9, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, {
    left: -10,
    right: 10,
    top: 10,
    bottom: -10,
    near: 0.1,
    far: 38,
  });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias = 0.018;
  key.shadow.bias = -0.00035;
  scene.add(key);
  const rim = new T.DirectionalLight(
    [0xffb565, 0x79f8cb, 0xff8046, 0x78ffc2, 0xffa154, 0xff4626][stage],
    4,
  );
  rim.position.set(3, 4, -6);
  scene.add(rim);
  const fill = new T.DirectionalLight(0x9cc8ff, 1.4);
  fill.position.set(4, 2, 1);
  scene.add(fill);
  return { key, ambient, rim, fill };
}

export function disposeScene(scene: T.Object3D) {
  const materials = new Set<T.Material>();
  const geometries = new Set<T.BufferGeometry>();
  scene.traverse((o) => {
    if (
      o instanceof T.Mesh ||
      o instanceof T.Sprite ||
      o instanceof T.Points ||
      o instanceof T.Line
    ) {
      if (!(o instanceof T.Sprite)) geometries.add(o.geometry);
      if (Array.isArray(o.material))
        o.material.forEach((m) => materials.add(m));
      else materials.add(o.material);
    }
    if (o instanceof T.SkinnedMesh) o.skeleton.dispose();
    if (o instanceof T.Light || o instanceof T.InstancedMesh) o.dispose();
  });
  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => {
    if ("map" in m && m.map instanceof T.Texture) m.map.dispose();
    m.dispose();
  });
}
