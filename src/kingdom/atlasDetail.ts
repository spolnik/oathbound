// The terrain is continuous. Trees, rocks and settlements stream in from
// 512-world-pixel cells into one seamless, slightly oversized viewport.
export type Decoration = {
  x: number;
  y: number;
  crossing?: boolean;
  wild?: {
    index: number;
    px: number;
    py: number;
    width: number;
    flip: boolean;
  };
  paint: (g: CanvasRenderingContext2D) => void;
};
type Bounds = { left: number; top: number; right: number; bottom: number };
export function indexArt(items: Decoration[]) {
  const size = 512;
  const cells = new Map<string, number[]>();
  // Stable order also resolves equal-depth overlaps across adjacent cells.
  items.sort((a, b) => a.y - b.y);
  items.forEach((v, i) => {
    const key = Math.floor(v.x / size) + "," + Math.floor(v.y / size);
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key)!.push(i);
  });
  return ({ left, top, right, bottom }: Bounds) => {
    // Sprites are positioned by the foot of the drawing. Include the
    // widest castle, the tallest spire and the small y jitter on rocks.
    const minX = left - 200,
      maxX = right + 200,
      minY = top - 46,
      maxY = bottom + 300;
    const ids: number[] = [];
    for (let y = Math.floor(minY / size); y <= Math.floor(maxY / size); y++)
      for (let x = Math.floor(minX / size); x <= Math.floor(maxX / size); x++) {
        const bucket = cells.get(x + "," + y);
        if (!bucket) continue;
        for (const i of bucket) {
          const p = items[i];
          if (p.x >= minX && p.x <= maxX && p.y >= minY && p.y <= maxY)
            ids.push(i);
        }
      }
    return ids.sort((a, b) => a - b).map((i) => items[i]);
  };
}
export function atlasDetail(
  canvas: HTMLCanvasElement,
  items: Decoration[],
  terrain: HTMLCanvasElement,
) {
  const select = indexArt(items);
  let relief: import("./highlands").Highlands | undefined;
  let last: [number, number, number, number, number] | undefined;
  let climate: [boolean, string] = [false, ""];
  function refresh() {
    saved = undefined;
    if (last) show(...last);
  }
  function show(x: number, y: number, dx: number, dy: number, z: number) {
    last = [x, y, dx, dy, z];
    paint(x, y, dx, dy, z);
  }
  const g = canvas.getContext("2d")!;
  const mini = document.createElement("canvas");
  mini.width = 1050;
  mini.height = 650;
  const inset = mini.getContext("2d")!;
  inset.drawImage(terrain, 0, 0, mini.width, mini.height);
  const width = terrain.parentElement!.clientWidth,
    height = terrain.parentElement!.clientHeight;
  inset.scale(mini.width / width, mini.height / height);
  for (const d of items) d.paint(inset);
  let saved: Bounds | undefined,
    density = 0;
  return {
    mini,
    show,
    refresh,
    attach(model: import("./highlands").Highlands) {
      relief = model;
      relief.weather(...climate);
      refresh();
    },
    weather(play: boolean, sky: string) {
      climate = [play, sky];
      relief?.weather(...climate);
    },
    borders() {
      relief?.borders();
    },
    dispose() {
      relief?.dispose();
    },
  };
  function paint(x: number, y: number, dx: number, dy: number, z: number) {
    if (!dx || !dy) return;
    // Keep the layer below ~4 megapixels on large and high-DPI displays.
    const band = z < 0.63 ? 0.66 : z > 1.13 ? 1.95 : 1.16;
    const margin = Math.max(100, 145 / z);
    const w = Math.min(width, Math.ceil(2 * (dx + margin)));
    const h = Math.min(height, Math.ceil(2 * (dy + margin)));
    const scale = Math.min(
      band * Math.min(devicePixelRatio, 1.35),
      Math.sqrt(4_000_000 / (w * h)),
      4096 / Math.max(w, h),
    );
    if (
      saved &&
      saved.left <= x - dx + 0.5 &&
      saved.top <= y - dy + 0.5 &&
      saved.right >= x + dx - 0.5 &&
      saved.bottom >= y + dy - 0.5 &&
      Math.abs(density - scale) < 0.14
    ) {
      relief?.zoom(z);
      return;
    }
    const left = Math.max(0, Math.min(width - w, Math.floor(x - w / 2)));
    const top = Math.max(0, Math.min(height - h, Math.floor(y - h / 2)));
    saved = { left, top, right: left + w, bottom: top + h };
    density = scale;
    const cw = Math.floor(w * scale),
      ch = Math.floor(h * scale);
    if (canvas.width !== cw) canvas.width = cw;
    if (canvas.height !== ch) canvas.height = ch;
    Object.assign(canvas.style, {
      left: left + "px",
      top: top + "px",
      width: w + "px",
      height: h + "px",
    });
    g.resetTransform();
    g.clearRect(0, 0, cw, ch);
    g.setTransform(cw / w, 0, 0, ch / h, (-left * cw) / w, (-top * ch) / h);
    const visible = select(saved);
    let ready = false;
    try {
      ready = relief?.render(left, top, w, h, cw, ch, z, visible) ?? false;
    } catch {
      relief?.dispose();
      relief = undefined;
    }
    for (const d of visible) if (!ready || (!d.wild && !d.crossing)) d.paint(g);
    canvas.dataset.painted = String(visible.length);
  }
}
