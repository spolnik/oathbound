import { expect, test, vi } from "vitest";
import { Group, Mesh } from "three";
import { renderGateEntrance } from "../src/arena/gateEntrance";

test("the first HDR draw prepares only hidden guards and restores the scene on failure", () => {
  const opening = new Group();
  const gate = new Group();
  gate.visible = false;
  gate.position.set(1, 0.6, -2);
  const blade = new Mesh();
  blade.position.y = 1;
  const cloak = new Mesh();
  cloak.frustumCulled = false;
  const stowed = new Mesh();
  stowed.visible = false;
  gate.add(blade, cloak, stowed);
  const torch = new Mesh();
  const render = vi.fn(() => {
    gate.updateMatrixWorld(true);
    expect(opening.visible).toBe(true);
    expect(opening.position.y).toBe(0);
    expect(opening.frustumCulled).toBe(true);
    expect(gate.visible).toBe(true);
    expect(blade.matrixWorld.elements[13]).toBeLessThan(-65);
    expect(blade.frustumCulled).toBe(false);
    expect(stowed.frustumCulled).toBe(true);
    expect(torch.frustumCulled).toBe(false);
    throw new Error("device lost");
  });
  expect(() => renderGateEntrance([opening, gate], [torch], render)).toThrow(
    "device lost",
  );
  expect(render).toHaveBeenCalledOnce();
  expect(gate.visible).toBe(false);
  expect(gate.position.toArray()).toEqual([1, 0.6, -2]);
  expect(blade.matrixWorld.elements[13]).toBeCloseTo(1.6);
  expect(blade.frustumCulled).toBe(true);
  expect(cloak.frustumCulled).toBe(false);
  expect(stowed.visible).toBe(false);
  expect(torch.frustumCulled).toBe(true);
});

test("practice and already active guards need no offscreen work", () => {
  const torch = new Mesh();
  const render = vi.fn(() => expect(torch.frustumCulled).toBe(true));
  renderGateEntrance([], [torch], render);
  renderGateEntrance([new Group()], [torch], render);
  expect(render).toHaveBeenCalledTimes(2);
});
