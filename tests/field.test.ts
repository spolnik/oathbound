import { test, expect } from "vitest";
import * as T from "three";
import { conditionAura } from "../src/arena/conditions";
import { fieldFloor } from "../src/arena/field";
import { span } from "../src/arena/procession";

test.each(["freeze", "shield", "shock"] as const)(
  "a waiting or dismissed unit leaves no %s model in the room",
  (kind) => {
    const scene = new T.Scene(),
      condition = conditionAura(scene, 1);
    const visible = () => {
      let n = 0;
      scene.traverseVisible((o) => {
        if (o instanceof T.Mesh) n++;
      });
      return n;
    };
    expect(visible()).toBe(0);
    condition.update(
      new T.Vector3(4, 0, 2),
      1,
      [{ kind, source: 0, turns: 2 }],
      0.3,
    );
    expect(visible()).toBeGreaterThan(0);
    condition.hide();
    expect(visible()).toBe(0);
    condition.update(new T.Vector3(3, 0, 2), 1, [], 0.35);
    expect(visible()).toBe(0);
  },
);

test.each([true, false])(
  "gate sills stay fixed at half spans (portrait %s)",
  (portrait) => {
    const scene = new T.Scene();
    const surfaces = ["forge", "mine", "gates"].map((name) => {
      const map = new T.Texture();
      map.name = name;
      return map;
    });
    const floor = fieldFloor(scene, surfaces[0], surfaces[1], surfaces[2]);
    const at = (u: number, v: number) =>
      new T.Vector2(0.5 + u / 54, 0.5 + v / 54)
        .multiply(surfaces[0].repeat)
        .add(surfaces[0].offset);
    for (const d of [0, 4.6, span, span * 1.7, span * 2]) {
      floor.update(0, portrait, d);
      for (const index of [1, 2]) {
        const pos = index * span - span / 2 - d;
        const mark = portrait ? at(0, pos) : at(pos, 0);
        expect(mark.x).toBeCloseTo(portrait ? 0.5 : index);
        expect(mark.y).toBeCloseTo(portrait ? index : 0.5);
      }
    }
    floor.dispose();
  },
);
