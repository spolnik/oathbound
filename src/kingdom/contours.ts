import { noise, type Land } from "./land";
import { th, tw } from "./paint";

// The route planner works in projected pixels. Keep reachable ground very
// close to that plane, reserving steep relief for the impassable ridges.
export const grade = th / tw;
export function elevation(b: Land) {
  const heights = new Float32Array(b.surface.length);
  for (let k = 0; k < heights.length; k++) {
    const x = k % b.cols,
      y = Math.floor(k / b.cols);
    const kind = b.surface[k];
    const n = noise(x * 0.44, y * 0.52, b.chapter);
    heights[k] =
      kind === "rock"
        ? 23 + 7 * n
        : kind === "wood"
          ? 10 + 3 * n
          : kind === "water"
            ? -3
            : kind === "heath"
              ? 3 + n
              : kind === "grass"
                ? n * 1.6
                : 0;
  }
  return (x: number, y: number) => {
    const u = Math.max(0, Math.min(b.cols - 1, x / tw - 0.5));
    const v = Math.max(0, Math.min(b.rows - 1, y / th - 0.5));
    const i = Math.floor(u),
      j = Math.floor(v),
      a = j * b.cols + i;
    const c = Math.min(j + 1, b.rows - 1) * b.cols + i;
    const d = i < b.cols - 1 ? 1 : 0;
    const smooth = (t: number) => t * t * (3 - 2 * t);
    const f = smooth(u - i),
      g = smooth(v - j);
    return (
      (heights[a] * (1 - f) + heights[a + d] * f) * (1 - g) +
      (heights[c] * (1 - f) + heights[c + d] * f) * g
    );
  };
}
