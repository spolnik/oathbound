import { epicDistrict, marches, type Geography } from "./epic";
import { district } from "./grand";
import { banks, randomFor, type Land } from "./land";
import { supplyRoute } from "./supply";
import { type navigation } from "./world";
import { production } from "./realms";

export type Roads = ReturnType<typeof navigation>;
export const positionOnChart = (b: Land, id: number) => {
  const k = b.at(id);
  return {
    x: ((k % b.cols) + 0.5) / b.cols,
    y: (Math.floor(k / b.cols) + 0.5) / b.rows,
  };
};
export function regionOf(b: Land, id: number) {
  const point = positionOnChart(b, id);
  return regionAt(b, point.x * b.cols, point.y * b.rows);
}
export function regionAt(b: Land, x: number, y: number) {
  return b.epic
    ? epicDistrict(
        b.chapter,
        Math.round((x - 45.5) / 16),
        Math.round((y - 40) / 14.25),
      )
    : district(
        b.chapter,
        Math.round((x - 10.5) / 13.5),
        Math.round((y - 10.5) / 13.5),
      );
}
// Public geographic names. No unknown settlements, guards or prizes on the chart.
export const regionLabels = (chapter: number, epic?: Geography) => {
  const labels = [
    [0, 4, 12, 36],
    [2, 1, 18, 14],
    [2, 7, 18, 86],
    [5, 4, 35, 51],
    [7, 4, 53, 33],
    [10, 4, 67, 51],
    [13, 1, 85, 14],
    [14, 4, 88, 36],
  ];
  if (!epic)
    return labels.map(([x, z, left, top]) => ({
      name: district(chapter, x, z),
      left,
      top,
    }));
  // Place lettering between the public strongholds and river pins.
  const positions = [
    [18, 40],
    [24, 22],
    [24, 78],
    [36, 55],
    [52, 35],
    [67, 54],
    [80, 22],
    [84, 40],
    [8, 60],
    [28, 10],
    [28, 90],
    [74, 10],
    [74, 90],
    [92, 60],
  ];
  return [...labels, ...marches.map(([, , x, z]) => [x, z])].map(
    ([x, z], i) => ({
      name: epicDistrict(chapter, x, z),
      left: positions[i][0],
      top: positions[i][1],
    }),
  );
};

export function visibleLines(nav: Roads) {
  const result = new Map<number, number>();
  for (const [id, v] of nav.sites) {
    if (v.owner !== 0 || !production[v.kind]) continue;
    const path = supplyRoute(nav.supply, id);
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        z = path[i];
      if (nav.sites.has(a) && nav.sites.has(z)) result.set(z, a);
    }
  }
  return result;
}
// The map and the supply overlay follow the same road bends. A restored
// ferry is the only link that has no overland track.
export function chartRoads(nav: Roads) {
  const b = nav.board,
    lines = visibleLines(nav),
    paths = new Map<number, string>();
  for (const [z, a] of lines) {
    const start = b.at(Math.min(z, a)),
      end = b.at(Math.max(z, a));
    const index = b.roads.findIndex((c) => c[0] === start && c.at(-1) === end);
    const track =
      b.tracks[index] ??
      [start, end].map((k) => ({ x: k % b.cols, y: Math.floor(k / b.cols) }));
    paths.set(
      z,
      track
        .filter((_, i) => i % 5 === 0 || i === track.length - 1)
        .map(
          ({ x, y }) =>
            (((x + 0.5) * 1050) / b.cols).toFixed(1) +
            "," +
            (((y + 0.5) * 650) / b.rows).toFixed(1),
        )
        .join(" "),
    );
  }
  return paths;
}
export function paintChart(
  canvas: HTMLCanvasElement,
  nav: Roads,
  ground: HTMLCanvasElement,
  veil: HTMLCanvasElement,
) {
  const ctx = canvas.getContext("2d")!,
    b = nav.board,
    W = canvas.width,
    H = canvas.height;
  ctx.drawImage(ground, 0, 0, W, H);
  ctx.drawImage(veil, 0, 0, W, H);
  ctx.fillStyle = "#06132132";
  ctx.fillRect(0, 0, W, H);
  // Etch the river on the otherwise uncharted land. Bridges stay under fog.
  for (const side of [-1, 1]) {
    for (let line = 0; line < 4; line++) {
      ctx.beginPath();
      for (let i = 0; i <= H; i += 2) {
        const { center, width } = banks(b.chapter, (i * b.rows) / H, b.cols);
        const x = ((center + 0.5 + side * (width + line * 0.55)) * W) / b.cols;
        ctx.lineTo(x, i);
      }
      ctx.lineWidth = line === 0 ? 2 : 1;
      ctx.strokeStyle = line === 0 ? "#81c2cb80" : "#81c2cb35";
      ctx.stroke();
    }
  }
  const rand = randomFor(742);
  // Soft contours break up empty stretches of vellum without suggesting real roads.
  for (let k = 0; k < 110; k++) {
    const x = rand() * W,
      y = rand() * H;
    if (
      nav.allowed[
        Math.floor((y * b.rows) / H) * b.cols + Math.floor((x * b.cols) / W)
      ]
    )
      continue;
    const r = 28 + rand() * 55;
    for (let j = 0; j < 4; j++) {
      ctx.beginPath();
      for (let n = 0; n <= 70; n++) {
        const a = (n * Math.PI) / 35;
        const d =
          (r + j * 6) *
          (1 +
            0.11 * Math.sin(a * 4 + x) +
            0.15 * Math.sin(a * 3 + y) +
            0.07 * Math.sin(a * 8 + x));
        ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.64);
      }
      ctx.strokeStyle = "#acc7d20d";
      ctx.lineWidth = 1.35;
      ctx.stroke();
    }
  }
  const fade = ctx.createRadialGradient(
    W / 2,
    H / 2,
    H * 0.2,
    W / 2,
    H / 2,
    W * 0.6,
  );
  fade.addColorStop(0, "#08162400");
  fade.addColorStop(1, "#010710ab");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, W, H);
}
