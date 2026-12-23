import * as T from "three";

export type Placement = { m: T.Matrix4; c: T.Color };
type Section = {
  tile: T.Group;
  bounds: T.Box3;
  visible: boolean;
  items: Placement[];
};
type Pool = { sections: Section[]; dirty: boolean; mesh: T.InstancedMesh };

// Tiles own the placements. A stream owns just one geometry, material and
// draw buffer per shape. Repack only when a section enters or leaves view.
export function valleyBatches(scene: T.Scene) {
  const types = new Map<string, Pool>();
  const projection = new T.Matrix4(),
    eye = new T.Frustum(),
    box = new T.Box3();
  function add(
    kind: string,
    tile: T.Group,
    batch: Placement[],
    create: () => T.Mesh,
  ) {
    let pool = types.get(kind);
    if (!pool) {
      const shape = create();
      shape.geometry.computeBoundingBox();
      const mesh = new T.InstancedMesh(shape.geometry, shape.material, 0);
      pool = { sections: [], dirty: true, mesh };
      types.set(kind, pool);
    }
    const chunks = new Map<number, Section>();
    for (const item of batch) {
      const m = item.m.elements;
      const key = Math.floor(m[12] / 4) + Math.floor(m[14] / 4) * 1024;
      let chunk = chunks.get(key);
      if (!chunk) {
        chunk = { tile, bounds: new T.Box3(), visible: false, items: [] };
        pool.sections.push(chunk);
        chunks.set(key, chunk);
      }
      chunk.bounds.union(
        box.copy(pool.mesh.geometry.boundingBox!).applyMatrix4(item.m),
      );
      chunk.items.push(item);
    }
    for (const chunk of chunks.values()) chunk.bounds.expandByScalar(0.1);
  }
  function drop(tile: T.Group) {
    for (const pool of types.values()) {
      pool.sections = pool.sections.filter((section) => {
        if (section.tile !== tile) return true;
        if (section.visible) pool.dirty = true;
        return false;
      });
    }
  }
  // The landmark pass has already updated the shadow camera.
  function project(camera: T.Camera, sun: T.DirectionalLight) {
    eye.setFromProjectionMatrix(
      projection.multiplyMatrices(
        camera.projectionMatrix,
        camera.matrixWorldInverse,
      ),
    );
    for (const [kind, pool] of types) {
      let count = 0;
      for (const chunk of pool.sections) {
        const visible =
          eye.intersectsBox(chunk.bounds) ||
          (kind !== "tuft" &&
            sun.castShadow &&
            sun.shadow.getFrustum().intersectsBox(chunk.bounds));
        if (chunk.visible !== visible) pool.dirty = true;
        chunk.visible = visible;
        if (visible) count += chunk.items.length;
      }
      if (!pool.dirty) continue;
      pool.dirty = false;
      let mesh = pool.mesh;
      if (count > mesh.instanceMatrix.count) {
        scene.remove(mesh);
        mesh.dispose();
        // A little slack prevents reallocating at every camera boundary.
        mesh = pool.mesh = new T.InstancedMesh(
          mesh.geometry,
          mesh.material,
          Math.ceil(count * 1.35),
        );
        mesh.name = "Valley " + kind;
        mesh.frustumCulled = false;
        mesh.castShadow = kind !== "tuft";
        mesh.receiveShadow = true;
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
        mesh.setColorAt(0, new T.Color());
        mesh.instanceColor!.setUsage(T.DynamicDrawUsage);
        scene.add(mesh);
      }
      mesh.count = count;
      mesh.visible = count > 0;
      if (!count) continue;
      let i = 0;
      for (const chunk of pool.sections)
        if (chunk.visible) {
          for (const item of chunk.items) {
            mesh.setMatrixAt(i, item.m);
            mesh.setColorAt(i++, item.c);
          }
        }
      for (const attr of [mesh.instanceMatrix, mesh.instanceColor!]) {
        attr.clearUpdateRanges();
        attr.addUpdateRange(0, count * attr.itemSize);
        attr.needsUpdate = true;
      }
    }
  }
  const spin = new T.Matrix4(),
    rotated = new T.Matrix4();
  function turn(t: number) {
    const pool = types.get("sails");
    if (!pool?.mesh.count) return;
    let i = 0;
    for (const section of pool.sections)
      if (section.visible) {
        for (const { m } of section.items) {
          const x = m.elements[12];
          spin.makeRotationZ(t * (0.51 + 0.08 * Math.sin(x)) + 0.2 * x);
          pool.mesh.setMatrixAt(i++, rotated.multiplyMatrices(m, spin));
        }
      }
    pool.mesh.instanceMatrix.needsUpdate = true;
  }
  function dispose() {
    for (const { mesh } of types.values()) {
      scene.remove(mesh);
      mesh.dispose();
      mesh.geometry.dispose();
      const materials = Array.isArray(mesh.material)
        ? mesh.material
        : [mesh.material];
      for (const m of materials) {
        if (m instanceof T.MeshStandardMaterial) m.map?.dispose();
        m.dispose();
      }
    }
    types.clear();
  }
  return { add, drop, project, turn, dispose };
}
