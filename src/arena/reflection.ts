import * as T from "three";

// Reflect the camera across the paving at y=0, invert screen Y to keep a
// right-handed view. Render at a third resolution and reuse the shadow pass.
export function floorReflection(scene: T.Scene, ground: T.Object3D) {
  let mirror: T.Camera | undefined;
  const flip = new T.Matrix4().makeScale(1, -1, 1);
  const target = new T.WebGLRenderTarget(1, 1);
  const size = new T.Vector2();
  return {
    texture: target.texture,
    render(renderer: T.WebGLRenderer, camera: T.Camera) {
      renderer.getDrawingBufferSize(size);
      size.multiplyScalar(Math.min(1 / 3, 560 / Math.max(size.x, size.y)));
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
      target.dispose();
    },
  };
}
