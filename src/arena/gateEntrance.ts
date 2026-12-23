import type { Object3D } from "three";

// Draw Wyrm gate's guards below both the view and shadow cameras once,
// in the first real lighting pass. The original meshes share their GPU
// buffers with the fight. No extra pass, pose or combat tick is needed.
export function renderGateEntrance(
  guards: Object3D[],
  flames: Object3D[],
  render: () => void,
) {
  const hidden = guards.filter((root) => !root.visible);
  if (!hidden.length) return render();

  const heights = hidden.map((root) => root.position.y);
  const culled: Object3D[] = [];
  function include(node: Object3D) {
    if (!node.frustumCulled) return;
    culled.push(node);
    node.frustumCulled = false;
  }
  try {
    // Each flame has its own material and clock. The far torch enters
    // view during the first crossing and otherwise compiles on the move.
    flames.forEach(include);
    for (const root of hidden) {
      root.position.y = -1000;
      root.visible = true;
      root.traverseVisible(include);
    }
    render();
  } finally {
    for (const node of culled) node.frustumCulled = true;
    hidden.forEach((root, i) => {
      root.visible = false;
      root.position.y = heights[i];
      root.updateMatrixWorld(true);
    });
  }
}
