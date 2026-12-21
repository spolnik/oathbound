import { Mesh, Raycaster, Vector3 } from "three";
import { crossings, spanAt } from "../src/kingdom/crossings";
import { flocks } from "../src/kingdom/flocks";
import { grade } from "../src/kingdom/contours";
import { it, expect } from "vitest";
import { banks, land } from "../src/kingdom/land";
import { channel, tw, th } from "../src/kingdom/paint";
import { elevation } from "../src/kingdom/contours";
import { delivery } from "../src/kingdom/castleLife";
import { plots } from "../src/kingdom/capital";
import { keepId } from "../src/kingdom/town";
import { ride, gait, steer } from "../src/kingdom/canter";

it("keeps roads and bridge centres on the click plane in all six climates", () => {
  for (let chapter = 0; chapter < 6; chapter++) {
    const b = land(chapter);
    const heights = elevation(b);
    const road = b.surface.flatMap((kind, k) =>
      kind === "road" || kind === "bridge"
        ? [
            heights(
              ((k % b.cols) + 0.5) * tw,
              (Math.floor(k / b.cols) + 0.5) * th,
            ),
          ]
        : [],
    );
    expect(road.length).toBeGreaterThan(30);
    expect(road.every((h) => h === 0)).toBe(true);
    for (const width of [105, 210, 315])
      for (const row of b.crossings) {
        const water = channel(chapter, width, (row + 0.5) * th);
        const river = banks(chapter, row, width);
        expect(Math.abs(water.x - (river.center + 0.5) * tw)).toBeLessThan(5);
        expect(water.radius).toBeCloseTo(river.width * tw);
      }
    expect(Number.isFinite(heights(-100, th * b.rows + 200))).toBe(true);
  }
});
it("brakes into the destination without reversing or skipping a stride", () => {
  for (const [total, ms] of [
    [29, 320],
    [790, 1500],
    [2400, 2140],
  ]) {
    const steps = Array.from({ length: 101 }, (_, i) =>
      ride(i / 100, total, ms),
    );
    expect(steps[0]).toEqual({ walk: 0, beat: 0, distance: 0 });
    expect(steps.at(-1)).toMatchObject({ walk: 0, distance: total });
    expect(steps[50].distance).toBeCloseTo(total / 2);
    expect(steps[1].distance).toBeLessThan(
      steps[50].distance - steps[49].distance,
    );
    expect(
      steps
        .slice(1)
        .every(
          (s, i) => s.distance > steps[i].distance && s.beat > steps[i].beat,
        ),
    ).toBe(true);
  }
});
it("turns across north by the short arc independently of frame rate", () => {
  const a = Math.PI - 0.05,
    b = -Math.PI + 0.05;
  const half = steer(a, b, 0.05);
  expect(half.yaw).toBeGreaterThan(a);
  expect(steer(half.yaw, b, 0.05).yaw).toBeCloseTo(steer(a, b, 0.1).yaw);
});
it("plants the supporting diagonal while lifting the opposite pair", () => {
  for (const front of [-1, 1])
    for (const phase of [-1, 1]) {
      const { thigh, shin } = gait(Math.PI / 2, 1, front, phase, 0.053);
      const reach = 0.495 * (Math.cos(thigh) + Math.cos(thigh + shin));
      expect(reach).toBeCloseTo(phase === 1 ? 0.683 : 0.983);
      expect(Math.sign(shin)).toBe(front);
    }
});
it("separates the hind and front footfalls at walking speed", () => {
  const front = gait(0, 0.6, 1, 1, 0),
    rear = gait(0, 0.6, -1, 1, 0);
  const reach = ({ thigh, shin }: ReturnType<typeof gait>) =>
    0.495 * (Math.cos(thigh) + Math.cos(thigh + shin));
  expect(reach(front)).toBeCloseTo(0.93);
  expect(reach(rear)).toBeLessThan(0.84);
});
it("delivers materials from the gate to each construction site by the streets", () => {
  for (let id = 0; id <= keepId; id++) {
    const route = delivery(id);
    expect(route[0]).toEqual([0.14, 7.8]);
    const [x, z] = route.at(-1)!;
    const [px, pz] = plots[id] ?? [0, 0];
    expect(Math.hypot(x - px, z - pz)).toBeLessThan(1.75);
    expect(
      route
        .slice(1)
        .every(([x, z], i) => route[i][0] === x || route[i][1] === z),
    ).toBe(true);
  }
});

it("fits each visible crossing to the playable banks on all map sizes", () => {
  for (let chapter = 0; chapter < 6; chapter++) {
    for (const grand of ["standard", "grand", "epic"]) {
      const board = land(
        chapter,
        "Highroad",
        grand !== "standard",
        grand === "epic" ? "crags" : undefined,
      );
      const spans = crossings(board, { clockTime: { value: 0 } }, "");
      try {
        expect(spans.group.children.length).toBe(board.crossings.length);
        for (const [k, row] of board.crossings.entries()) {
          const mesh = spans.group.children[k] as Mesh;
          const { x, y, half } = spanAt(chapter, board.cols, row);
          mesh.updateMatrixWorld(true);
          // Probe the middle of the road from above. Piers, roofs and
          // icicles must stay out of the rider's path on both approaches.
          for (const u of [-0.96, -0.63, -0.21, 0, 0.21, 0.63, 0.96]) {
            const ray = new Raycaster(
              new Vector3(x + u * half, 120, y / grade),
              new Vector3(0, -1, 0),
            );
            const [hit] = ray.intersectObject(mesh, false);
            expect(hit, chapter + "/" + row + "/" + u).toBeDefined();
            expect(hit.point.y).toBeGreaterThan(0);
            expect(hit.point.y).toBeLessThan(17);
          }
          expect(mesh.position.x).toBeCloseTo(x);
          expect(mesh.position.z * grade).toBeCloseTo(y);
          const center = Math.round(banks(chapter, row, board.cols).center);
          expect(board.surface[center + row * board.cols]).toBe("bridge");
        }
      } finally {
        spans.dispose();
      }
    }
  }
});

it("flocks glide and flap independently of the world clock and return to the same pose", () => {
  for (let chapter = 0; chapter < 6; chapter++) {
    const birds = flocks(land(chapter, "", true));
    const a = birds.flock.geometry.attributes.position;
    const rest = a.array.slice();
    birds.fly(2.4);
    expect(a.array.every(Number.isFinite)).toBe(true);
    expect(a.array.some((x, i) => Math.abs(x - rest[i]) > 15)).toBe(true);
    const dy = (pos: ArrayLike<number>) => pos[8 * 3 + 1] - pos[1];
    expect(Math.abs(dy(a.array) - dy(rest))).toBeGreaterThan(0.01);
    birds.fly(0);
    expect(a.array).toEqual(rest);
    birds.dispose();
  }
});
