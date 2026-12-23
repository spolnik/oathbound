import * as T from "three";

// Static landmarks share one instanced draw per shape across the entire
// map. Keep that draw count, but only submit districts seen by the camera
// or the sun. The source buffers stay intact for revisiting a district.
export function landmarkVisibility(towns: T.Group) {
  type Cell = { bounds: T.Box3; indices: number[]; visible: boolean };
  const batches = towns.children.flatMap((mesh) => {
    if (
      !(mesh instanceof T.InstancedMesh) ||
      !mesh.instanceColor ||
      (mesh.count < 64 && mesh.name !== "dragonGate")
    )
      return [];
    const cells = new Map<number, Cell>();
    const matrix = new T.Matrix4(),
      bounds = new T.Box3();
    mesh.computeBoundingSphere();
    mesh.geometry.computeBoundingBox();
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      const e = matrix.elements;
      const key = Math.floor(e[12] / 6) + Math.floor(e[14] / 6) * 1024;
      let cell = cells.get(key);
      if (!cell) {
        cell = { bounds: new T.Box3(), indices: [], visible: true };
        cells.set(key, cell);
      }
      cell.bounds.union(
        bounds.copy(mesh.geometry.boundingBox!).applyMatrix4(matrix),
      );
      cell.indices.push(i);
    }
    const transforms = mesh.instanceMatrix.array.slice();
    const colors = mesh.instanceColor.array.slice();
    return [{ mesh, transforms, colors, cells: [...cells.values()] }];
  });
  const eye = new T.Frustum(),
    projection = new T.Matrix4();
  return (camera: T.Camera, sun: T.DirectionalLight) => {
    eye.setFromProjectionMatrix(
      projection.multiplyMatrices(
        camera.projectionMatrix,
        camera.matrixWorldInverse,
      ),
    );
    if (sun.castShadow) {
      sun.updateMatrixWorld();
      sun.target.updateMatrixWorld();
      sun.shadow.updateMatrices(sun);
    }
    for (const { mesh, transforms, colors, cells } of batches) {
      let changed = false;
      for (const cell of cells) {
        const visible =
          eye.intersectsBox(cell.bounds) ||
          (sun.castShadow &&
            sun.shadow.getFrustum().intersectsBox(cell.bounds));
        if (cell.visible !== visible) changed = true;
        cell.visible = visible;
      }
      if (!changed) continue;
      let count = 0;
      const dst = mesh.instanceMatrix.array,
        tint = mesh.instanceColor!.array;
      for (const cell of cells) {
        if (!cell.visible) continue;
        for (const i of cell.indices) {
          for (let j = 0; j < 16; j++)
            dst[count * 16 + j] = transforms[i * 16 + j];
          for (let j = 0; j < 3; j++) tint[count * 3 + j] = colors[i * 3 + j];
          count++;
        }
      }
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = mesh.instanceColor!.needsUpdate = true;
    }
  };
}
