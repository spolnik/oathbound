import { budget, graphics } from "../graphics";
import * as T from "three";

// Reflect the camera across the paving at y=0, invert screen Y to keep a
// right-handed view. Reuse the shadow pass at a reduced reflection size.
export function floorReflection(scene: T.Scene, ground: T.Object3D) {
  let mirror: T.Camera | undefined;
  const flip = new T.Matrix4().makeScale(1, -1, 1);
  const limit = budget[graphics()].mirror;
  const target = limit ? new T.WebGLRenderTarget(1, 1) : undefined;
  const size = new T.Vector2();
  return {
    texture: target?.texture ?? null,
    render(renderer: T.WebGLRenderer, camera: T.Camera) {
      if (!target) {
        renderer.render(scene, camera);
        return;
      }
      renderer.getDrawingBufferSize(size);
      size.multiplyScalar(
        Math.min(limit > 560 ? 0.5 : 1 / 3, limit / Math.max(size.x, size.y)),
      );
      target.setSize(
        Math.max(1, Math.round(size.x)),
        Math.max(1, Math.round(size.y)),
      );
      mirror ??= camera.clone();
      mirror.copy(camera);
      mirror.matrix
        .copy(flip)
        .multiply(camera.matrixWorld)
        .multiply(flip)
        .decompose(mirror.position, mirror.quaternion, mirror.scale);
      ground.visible = false;
      renderer.setRenderTarget(target);
      try {
        renderer.render(scene, mirror);
      } finally {
        renderer.setRenderTarget(null);
        ground.visible = true;
      }
      renderer.shadowMap.autoUpdate = false;
      try {
        renderer.render(scene, camera);
      } finally {
        renderer.shadowMap.autoUpdate = true;
      }
    },
    dispose() {
      target?.dispose();
    },
  };
}
