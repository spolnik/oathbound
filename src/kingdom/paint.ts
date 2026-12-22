import type { Decoration } from "./atlasDetail";
import { type Land, randomFor, banks, noise } from "./land";
import { castleTown } from "./citadels";
import { landmarks, paintLandmark, type LandmarkSites } from "./landmarks";
import { home } from "./realms";

export const tw = 38,
  th = 29;
export function channel(chapter: number, cols: number, y: number) {
  const { center, width } = banks(chapter, y / th - 0.5, cols);
  return {
    x:
      (center + 0.5) * tw + Math.sin(y * 0.083) * 3 + Math.sin(y * 0.215) * 1.6,
    radius: width * tw,
  };
}

const project = (k: number, cols: number) => ({
  x: ((k % cols) + 0.5) * tw,
  y: (Math.floor(k / cols) + 0.5) * th,
});
export const position = (b: Land, id: number) => project(b.at(id), b.cols);
export const sizeOf = (kind: string) =>
  (
    ({
      P: 100,
      C: 241,
      W: 123,
      V: 157,
      G: 126,
      O: 120,
      S: 113,
      T: 103,
      D: 182,
      H: 139,
      B: 115,
      R: 133,
      F: 161,
    }) as Record<string, number>
  )[kind];

type Context = CanvasRenderingContext2D;
type Sheet = "buildings" | "wilds" | "keeps" | "ground" | "props";
type Art = Record<Sheet, HTMLImageElement>;
let sheets: Promise<Art> | undefined;
export function loadArt() {
  return (sheets ??= Promise.all(
    ["buildings", "wilds", "keeps", "ground", "props"].map(async (name) => {
      const img = new Image();
      img.src = "/atlas/" + name + ".webp";
      await img.decode();
      return [name, img] as const;
    }),
  )
    .then((entries) => Object.fromEntries(entries) as Art)
    .catch((e) => {
      sheets = undefined;
      throw e;
    }));
}
export function stamp(
  g: Context,
  art: Art,
  s: Sheet,
  n: number,
  x: number,
  y: number,
  width: number,
  flip = false,
) {
  const r = Math.floor(n / 3),
    c = n % 3;
  const xs =
    s === "props" && r === 2
      ? [0, 387, 883, 1254]
      : s === "keeps" && r === 2
        ? [0, 360, 823, 1254]
        : s === "keeps"
          ? [0, 421, 834, 1254]
          : [0, 415, 831, 1254];
  const ys =
    s === "props"
      ? [0, 354, 768, 1254]
      : s === "keeps"
        ? [0, 385, 773, 1254]
        : s === "wilds"
          ? [0, 412, 814, 1254]
          : [0, 416, 819, 1254];
  const sw = xs[c + 1] - xs[c],
    sh = ys[r + 1] - ys[r],
    h = (width * sh) / sw;
  g.save();
  g.translate(x, y);
  if (flip) g.scale(-1, 1);
  g.drawImage(
    art[s],
    xs[c] + 2,
    ys[r] + 2,
    sw - 4,
    sh - 4,
    -width / 2,
    -h,
    width,
    h,
  );
  g.restore();
}
export function haze(
  g: Context,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: string,
) {
  g.save();
  g.translate(x, y);
  g.scale(rx, ry);
  const grad = g.createRadialGradient(0, 0, 0.1, 0, 0, 1);
  grad.addColorStop(0, color);
  grad.addColorStop(1, "transparent");
  g.fillStyle = grad;
  g.fillRect(-1, -1, 2, 2);
  g.restore();
}
function dot(
  g: Context,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: string,
) {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
}
const grain: typeof dot = (g, x, y, rx, ry, color) => {
  const w = Math.sqrt(Math.PI) * rx,
    h = Math.sqrt(Math.PI) * ry;
  g.fillStyle = color;
  g.fillRect(x - w / 2, y - h / 2, w, h);
};
function stroke(g: Context, width: number, color: string) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.stroke();
}
export function roadCurves(b: Land) {
  const { chapter: c, cols } = b;
  const curves: Path2D[] = [];

  for (const track of b.tracks) {
    let path = new Path2D(),
      drawing = false;
    for (const coord of track) {
      const x = (coord.x + 0.5) * tw,
        y = (coord.y + 0.5) * th;
      const river = banks(c, coord.y, cols);
      if (Math.abs(coord.x - river.center) < river.width) {
        if (drawing) curves.push(path);
        path = new Path2D();
        drawing = false;
        continue;
      }
      if (drawing) path.lineTo(x, y);
      else path.moveTo(x, y);
      drawing = true;
    }
    if (drawing) curves.push(path);
  }
  return curves;
}
export function drawCountry(
  canvas: HTMLCanvasElement,
  b: Land,
  a: Art,
  illustrations?: HTMLImageElement,
  liveCapital = false,
  sites?: LandmarkSites,
  frontier: number[] = [],
  warArt?: { image: HTMLImageElement; sites: number[] },
) {
  const special = illustrations
    ? landmarks(b, sites)
    : new Map<number, number>();
  const g = canvas.getContext("2d", { alpha: false })!;
  const c = b.chapter,
    r = randomFor(991 + c * 131),
    { cols, rows, map } = b;
  const W = tw * cols,
    H = th * rows,
    point = (k: number) => project(k, cols);
  const ratio = b.epic
    ? window.innerWidth < 900
      ? 0.25
      : 0.34
    : b.grand
      ? window.innerWidth < 900
        ? 0.42
        : 0.54
      : 1;
  canvas.width = W * ratio;
  canvas.height = H * ratio;
  g.scale(ratio, ratio);
  g.fillStyle = [
    "#5c7935",
    "#365444",
    "#abc5d4",
    "#45996b",
    "#938064",
    "#833d30",
  ][c];
  g.fillRect(0, 0, W, H);
  const texture = document.createElement("canvas");
  texture.width = 1000;
  texture.height = 762;
  const paint = texture.getContext("2d")!;
  paint.filter = [
    "hue-rotate(11deg) saturate(.72)",
    "hue-rotate(65deg) saturate(.48) brightness(.71)",
    "grayscale(.95) brightness(1.7)",
    "hue-rotate(44deg) saturate(.84)",
    "sepia(.94) contrast(1.25)",
    "sepia(1) saturate(1.45) hue-rotate(-35deg) brightness(.71)",
  ][c];
  paint.drawImage(a.ground, 0, 0, 1000, 762);
  g.globalAlpha = c === 2 ? 0.37 : c === 5 ? 0.56 : 0.78;
  for (let j = 0; j * 762 < H; j++)
    for (let i = 0; i * 1000 < W; i++) {
      g.save();
      g.translate((i + (i % 2)) * 1000, (j + (j % 2)) * 762);
      g.scale(i % 2 ? -1 : 1, j % 2 ? -1 : 1);
      g.drawImage(texture, 0, 0);
      g.restore();
    }
  g.globalAlpha = 1;
  for (let n = 0; n < 460; n++) {
    const x = r() * W,
      y = r() * H;
    haze(
      g,
      x,
      y,
      80 + r() * 255,
      65 + r() * 133,
      n % 2
        ? "#08192970"
        : c === 5
          ? "#f5883240"
          : c === 2
            ? "#ffffff99"
            : "#f5db6e59",
    );
  }
  for (let k = 0; k < b.ids.length; k++) {
    const { x, y } = point(k),
      kind = b.surface[k];
    if (kind === "heath")
      haze(g, x, y, 53, 40, c === 2 ? "#6376987a" : "#98633384");
    if (kind === "wood" || kind === "rock") haze(g, x, y, 67, 54, "#081a21ba");
  }
  // Light the districts as large masses so the same roads and trees keep
  // their relief when the player pulls out to the strategic view.
  if (b.grand && c === 0) {
    for (const [i, v] of map.entries()) {
      const px = b.epic ? point(b.points[i]).x : (10.5 + 13.5 * v.x) * tw,
        py = b.epic ? point(b.points[i]).y : (10.5 + 13.5 * v.z) * th;
      const tint =
        v.x === 7 || v.x === 8
          ? "#5fc9cc48"
          : v.x < 7
            ? v.z < 3
              ? "#c4daef59"
              : v.z > 5
                ? "#db943952"
                : v.x <= 2
                  ? "#a8cd5d42"
                  : "#d3804852"
            : v.x < 12
              ? "#64416777"
              : v.z < 3 || v.z > 5
                ? "#f5ba4263"
                : "#7e302c73";
      haze(g, px, py, tw * 14, th * 13, tint);
    }
  }
  // A continuous river bed with lighter shallows, undercut banks and ripples.
  const edges = (sign: number, y: number) => {
    const { x, radius } = channel(c, cols, y);
    return x + sign * radius;
  };
  g.lineJoin = g.lineCap = "round";
  g.beginPath();
  for (let y = -6; y < H + 10; y += 4) g.lineTo(edges(-1, y), y);
  for (let y = H + 6; y >= -6; y -= 4) g.lineTo(edges(1, y), y);
  g.closePath();
  stroke(g, 36, "#271a1240");
  stroke(g, 19, c === 2 ? "#f6fcff" : "#b29663");
  stroke(g, 10, "#362d21");
  g.fillStyle = c === 5 ? "#c0360c" : c === 2 ? "#6ca3b1" : "#256575";
  g.fill();
  g.save();
  g.clip();
  for (let y = -5; y < H + 5; y += 2) {
    const l = edges(-1, y),
      h = edges(1, y);
    const gr = g.createLinearGradient(l, y, h, y);
    const colors =
      c === 5
        ? ["#6d2110", "#ff8c06", "#ffcc39", "#fc480b", "#81230c"]
        : ["#0c2935", "#1d666b", "#15475f", "#358887", "#83c6a9"];
    colors.forEach((v, i) => gr.addColorStop(i * 0.25, v));
    g.fillStyle = gr;
    g.fillRect(l, y, h - l, 2.1);
    for (let n = 0; n < 4; n++) {
      const x = l + r() * (h - l);
      dot(
        g,
        x,
        y,
        0.4 + r() * 2,
        r() * 4 + 0.4,
        r() < 0.54 ? "#fff7dd3e" : "#00081826",
      );
    }
  }
  g.restore();
  for (let j = 0; j < 720; j++) {
    const y = r() * H,
      x = edges(j % 2 ? -1 : 1, y) + (r() - 0.5) * 12;
    const d = 1 + r() * 6;
    dot(g, x, y, d, d * 0.72, "#302621af");
    dot(g, x - 1, y - 2, d * 0.83, d * 0.52, c === 2 ? "#eefbff" : "#b7ab8c");
  }
  // Wheel ruts, gravel and irregular verges follow the navigable road cells.
  const curves = roadCurves(b);
  const road = c === 2 ? "#bbc6c7" : c === 5 ? "#9f6242" : "#c2995e";
  for (const [width, col] of [
    [46, "#3a27130e"],
    [35, "#7f5a3426"],
    [30, "#805c3643"],
    [26, "#98673077"],
    [22, road],
    [18, "#ffeab22c"],
    [11, "#70513629"],
    [7, "#ffdb954b"],
  ] as const) {
    g.lineWidth = width;
    g.strokeStyle = col;
    for (const curve of curves) g.stroke(curve);
  }
  // Gravel and grass on an Epic terrain texture are smaller than two
  // pixels across. Keep their centres, area and alpha without tessellating
  // a separate path per fleck. Denser textures retain ellipses.
  const fleck = ratio <= 0.34 ? grain : dot;
  for (const [i, t] of b.surface.entries()) {
    const { x, y } = point(i);
    if (t === "road") {
      for (let j = 0; j < 116; j++)
        fleck(
          g,
          x + (r() - 0.5) * 46,
          y + (r() - 0.5) * 43,
          0.4 + r() * 2.2,
          0.3 + r() * 1.35,
          j % 2 ? "#ffeabc68" : "#4d322d55",
        );
    } else if (t === "grass" || t === "heath") {
      for (let j = 0; j < 4; j++) {
        const dx = x + (r() - 0.5) * tw,
          dy = y + (r() - 0.5) * th;
        fleck(g, dx, dy, 2.5, 1.3, "#1d241e66");
        fleck(
          g,
          dx - 1,
          dy - 1,
          1.6,
          0.9,
          t === "heath" ? "#d1b790cf" : "#efde9a88",
        );
      }
    }
  }
  const deco: Decoration[] = [];
  for (const row of b.crossings) {
    const { y } = point(cols * row),
      l = edges(-1, y) - 24,
      h = edges(1, y) + 24;
    const x = (l + h) / 2;
    haze(g, x + 4, y + 12, (h - l) * 0.76, 44, "#040711cd");
    deco.push({
      x,
      y: y + 19,
      crossing: true,
      paint: (ctx) => bridge(ctx, l, h, y, c),
    });
    if (c === 5) continue;
    const rapidY = y + th * 3.5;
    const low = edges(-1, rapidY),
      high = edges(1, rapidY);
    deco.push({
      x: (low + high) / 2,
      y: rapidY,
      crossing: true,
      paint: (ctx) => rapids(ctx, low, high, rapidY),
    });
  }
  // Low scrub is drawn above the 3D layer. Leave the gate towers and
  // railings visible without clearing real obstacles from the board.
  const bridges = b.crossings.map((row) => {
    const y = (row + 0.5) * th;
    return { y, ...channel(c, cols, y) };
  });
  for (const [k, v] of b.surface.entries()) {
    const { x, y } = point(k);
    if (v === "rock" || v === "wood") {
      const cliff = v === "rock",
        n = noise(x / 142, y / 144, c) + r();
      const index = cliff
        ? c === 5
          ? 8
          : c === 2 || (c === 4 && n > 1)
            ? 7
            : 6
        : [
            n > 1.3 ? 2 : n > 0.1 ? 1 : 0,
            n > 1 ? 4 : 0,
            3,
            n > 1 ? 5 : 1,
            n > 0.2 ? 2 : 0,
            4,
          ][c];
      const coversPath = [1, 2, 3].some((j) =>
        [-1, 0, 1].some((dx) => {
          const above = k - j * cols + dx;
          return b.surface[above] === "road" || b.finds.has(b.ids[above]);
        }),
      );
      const w = Math.min(
        coversPath ? 54 : Infinity,
        (cliff ? 81 : 60) + r() * (cliff ? 74 : 61),
      );
      const px = x + r() * 21 - 10,
        py = y + 18 + r() * 12;
      haze(g, x + 14, y + 3, w * 0.72, w * 0.35, "#060f19cc");
      deco.push({
        x,
        y,
        wild: { index, px, py, width: w, flip: k % 2 === 1 },
        paint: (g) => stamp(g, a, "wilds", index, px, py, w, k % 2 === 1),
      });
    } else if (v === "heath" && r() > 0.58) {
      const nearGate = bridges.some(
        (bridge) =>
          Math.abs(bridge.x - x) < bridge.radius + 69 &&
          Math.abs(bridge.y - y) < 77,
      );
      if (c !== 5 && r() > 0.48) {
        const width = 32 + r() * 45;
        if (nearGate) continue;
        haze(g, x + 8, y, width * 0.75, width * 0.32, "#070f16aa");
        deco.push({
          x,
          y,
          paint: (g) =>
            stamp(
              g,
              a,
              c === 2 ? "wilds" : "props",
              c === 2 ? 3 : 7,
              x,
              y + 12,
              width,
            ),
        });
        continue;
      }
      const width = 21 + r() * 16;
      if (nearGate) continue;
      deco.push({
        x,
        y,
        paint: (g) =>
          stamp(g, a, "wilds", c === 5 ? 8 : 6, x + 6, y + 6, width),
      });
    } else if (v === "grass" && r() < 0.21) {
      const clr =
        c === 2
          ? "#b8e4ff"
          : c === 3
            ? "#ffbbdd"
            : c === 5
              ? "#f2a35a"
              : r() > 0.47
                ? "#fff5cd"
                : "#ffd640";
      for (let i = 0; i < 14; i++) {
        const px = x + r() * 32 - 16,
          py = y + r() * 17 - 8;
        fleck(g, px, py, 1.6, 2, "#273c25");
        fleck(g, px, py - 2, r() + 0.65, 1, clr);
      }
    }
  }
  const locations = new Map([...map.entries(), ...b.extras]);
  locations.forEach((v, i) => {
    if (v.kind === "P") return;
    const { x, y } = position(b, i),
      w = sizeOf(v.kind);
    const landmark = special.get(i);
    const tex = (
      { V: 1, W: 2, G: 3, S: 4, O: 5, B: 6, R: 7, H: 8 } as Partial<
        Record<string, number>
      >
    )[v.kind];
    const castle =
      frontier.includes(i) || castleTown(c, i)
        ? c
        : i === home[1]
          ? c
          : i === home[0] && c >= 3
            ? c
            : -1;
    const index =
      castle >= 0
        ? castle
        : v.kind === "T"
          ? 6
          : v.kind === "D"
            ? 7
            : v.kind === "F"
              ? 8
              : -1;
    const keep = liveCapital && i === home[0];
    if (
      !keep &&
      (landmark === undefined || landmark === 6 || landmark === 8) &&
      (v.kind === "V" || v.kind === "W" || v.kind === "C")
    ) {
      const side = i % 2 === 0 ? -1 : 1;
      const bx = x + side * w * 0.58,
        by = y - 24;
      g.save();
      g.translate(bx, by);
      g.rotate(-0.16 * side);
      g.fillStyle = "#866532a1";
      g.fillRect(-42, -39, 84, 66);
      for (let q = 0; q < 15; q++) {
        g.fillStyle = c === 2 ? "#a5bac1" : q % 3 ? "#ce9842" : "#ab7b35";
        g.fillRect(q * 5.5 - 40, -37, 3, 61);
      }
      for (const z of [-35, 24]) {
        g.fillStyle = "#563727";
        g.fillRect(-41, z, 82, 3);
        for (let j = 0; j <= 4; j++) {
          g.fillStyle = "#341f13";
          g.fillRect(j * 20 - 41, z - 5, 4, 10);
          g.fillStyle = "#edc687";
          g.fillRect(j * 20 - 41, z - 5, 4, 2);
        }
      }
      g.restore();
      deco.push({
        x: bx,
        y: by,
        paint: (g) =>
          stamp(
            g,
            a,
            "props",
            v.kind === "V" ? 6 : 5,
            bx,
            by,
            v.kind === "V" ? 86 : 65,
          ),
      });
    }
    if (!keep && (v.kind === "C" || v.kind === "F" || v.kind === "D")) {
      for (const side of [-1, 1])
        deco.push({
          x,
          y: y + 3,
          paint: (g) => stamp(g, a, "props", 8, x + side * w * 0.3, y + 1, 36),
        });
    }
    if (keep) return;
    haze(g, x + 12, y - 26, w * 0.76, w * 0.43, "#15130de6");
    haze(g, x + 25, y - 23, w * 0.51, w * 0.31, "#08090aff");
    const venue = warArt?.sites.indexOf(i) ?? -1;
    if (venue >= 0 && warArt) {
      const cuts = [
        [45, 1, 325, 410],
        [405, 30, 420, 376],
        [840, 2, 414, 403],
        [0, 416, 404, 371],
        [413, 418, 415, 375],
        [833, 415, 421, 381],
        [0, 789, 395, 454],
        [396, 798, 439, 447],
        [838, 800, 416, 446],
      ];
      const [u, v, width, height] = cuts[venue],
        size = venue === 0 ? 148 : venue === 1 ? 184 : 161;
      deco.push({
        x,
        y: y - 5,
        paint: (g) => {
          stamp(
            g,
            a,
            index >= 0 ? "keeps" : "buildings",
            index >= 0 ? index : (tex ?? 0),
            x + size * 0.39,
            y - 17,
            w * 0.6,
          );
          g.drawImage(
            warArt.image,
            u,
            v,
            width,
            height,
            x - size * 0.64,
            y - (size * height) / width,
            size,
            (size * height) / width,
          );
        },
      });
      return;
    }
    if (landmark !== undefined && illustrations) {
      const town = castleTown(c, i);
      // A town retains its battlements. The Free City's workshop can be a
      // different resource on a seeded road so preserve its resource sprite.
      const companion = c === 0 && (town || landmark === 3);
      deco.push({
        x,
        y: y - 5,
        paint: (g) => {
          if (companion)
            stamp(
              g,
              a,
              index >= 0 ? "keeps" : "buildings",
              index >= 0 ? index : (tex ?? 0),
              x + 27,
              y - 9,
              w * 0.84,
            );
          paintLandmark(
            g,
            illustrations,
            landmark,
            x - (companion ? w * 0.32 : 0),
            y - 3,
            companion
              ? w * 0.68
              : c === 1 && landmark === 0
                ? w * 1.25
                : w * 1.04,
            c,
          );
        },
      });
      return;
    }
    deco.push({
      x,
      y: y - 5,
      paint: (g) =>
        stamp(
          g,
          a,
          index >= 0 ? "keeps" : "buildings",
          index >= 0 ? index : (tex ?? 0),
          x,
          y - 4,
          w,
        ),
    });
  });

  // Cooler canopy shade against clearings lit from the west.
  for (let i = 0; i < 91; i++)
    haze(
      g,
      r() * W,
      r() * H,
      130 + r() * 257,
      120 + r() * 120,
      i % 3 ? "#08193339" : "#ffc16333",
    );
  canvas.dataset.terrain = "ready";
  return deco;
}

function bridge(g: Context, l: number, h: number, y: number, chapter: number) {
  const r = randomFor(Math.round(y) + chapter),
    snow = chapter === 2;
  g.save();
  g.translate(l, y);
  const span = h - l,
    n = Math.ceil(span / 8),
    w = span / n;
  // The deck arches between the abutments. Break up the boards and their nail lines.
  const lift = (x: number) => -6 * Math.sin((x / span) * Math.PI);
  for (let i = 0; i < n; i++) {
    const x = i * w,
      t = lift(x) + r() * 0.85;
    g.fillStyle = "#2a1812";
    g.fillRect(x, t - 17, w + 1, 43);
    g.fillStyle = ["#573623", "#71432b", "#704229"][i % 3];
    g.fillRect(x, t + 16, w - 0.8, 8);
    g.fillStyle = ["#895532", "#aa774c", "#af7644", "#925c3a"][
      Math.floor(r() * 4)
    ];
    g.fillRect(x, t - 18, w - 0.6, 36);
    g.fillStyle = "#ffd79287";
    g.fillRect(x, t - 18, 1, 36);
    for (let j = 0; j < 7; j++) {
      g.fillStyle = j % 3 ? "#33160644" : "#ffd2876b";
      g.fillRect(x + r() * w, t - 17 + r() * 27, 0.8, 2 + r() * 8);
    }
    for (const dir of [-1, 1]) {
      g.fillStyle = "#ffdd9170";
      g.fillRect(x, t + dir * 6, w, 2.4);
      dot(g, x + w / 2, t + dir * 14, 1.2, 0.95, "#281911");
    }
  }
  for (const dir of [-1, 1]) {
    const rail = dir * 18 - 7;
    for (const [color, off, width] of [
      ["#291910", 2, 6],
      ["#81542f", 1, 3],
      [snow ? "#fff" : "#ecc185", 0, 1.6],
    ] as const) {
      g.beginPath();
      for (let x = 0; x <= span; x++) g.lineTo(x, rail + off + lift(x));
      stroke(g, width, color);
    }
    for (let i = 0; i <= 6; i++) {
      const x = (span * i) / 6,
        t = rail + lift(x);
      if (i > 0 && i < 6) {
        g.fillStyle = "#422414";
        g.fillRect(x - 3, t - 3, 6, 16);
        g.fillStyle = "#af7040";
        g.fillRect(x - 2, t, 2, 11);
        dot(g, x, t - 3, 3.8, 2, snow ? "#dceaff" : "#e7c182");
        continue;
      }
      // Paired cut-stone piers and a brass lantern on each approach.
      dot(g, x + 4, t + 13, 17, 6, "#15100b80");
      for (let k = 0; k < 4; k++) {
        const d = k === 0 || k === 3 ? 10 : 8,
          v = t + 8 - k * 6;
        g.fillStyle = "#3a302c";
        g.fillRect(x - d, v, 2 * d, 7);
        g.fillStyle = "#716358";
        g.fillRect(x - d, v, d * 1.35, 6);
        g.fillStyle = "#a7977e";
        g.fillRect(x - d, v, d * 0.63, 6);
        g.fillStyle = snow ? "#eefbff" : "#cdba92";
        g.fillRect(x - d, v, 2 * d, 1.5);
      }
      g.fillStyle = "#251912";
      g.fillRect(x - 5, t - 22, 10, 12);
      g.fillStyle = "#fdb432";
      g.fillRect(x - 3, t - 21, 6, 9);
      g.beginPath();
      g.moveTo(x - 7, t - 21);
      g.lineTo(x, t - 29);
      g.lineTo(x + 7, t - 21);
      g.fillStyle = "#342225";
      g.fill();
      haze(g, x, t - 17, 21, 22, "#ff6e0eeb");
      dot(g, x, t - 17, 2, 4, "#fff8b6");
    }
  }
  g.restore();
}
function rapids(g: Context, l: number, h: number, y: number) {
  const r = randomFor(Math.round(y));
  const width = h - l;
  const rift = (u: number) => y + Math.sin(u * 11) * 4 + Math.cos(u * 29) * 2;
  for (let x = l; x < h; x += 2) {
    const u = (x - l) / width,
      t = rift(u),
      fall = 5 + r() * 14;
    g.fillStyle = "#0a222e8a";
    g.fillRect(x, t - 7, 3, 14);
    g.fillStyle = r() < 0.5 ? "#c2fffa90" : "#8edbd9a8";
    g.fillRect(x, t, 2.2, fall);
    g.fillStyle = "#ddfcffbf";
    g.fillRect(x, t, 2, 2);
    dot(g, x, t + fall, 4 + r() * 4, 2 + r() * 4, "#b6f4f56b");
    dot(g, x, t + fall + r() * 12, r() * 4, 1, "#e8ffffba");
  }
  for (let i = 0; i < 32; i++) {
    const u = i < 22 ? (i % 2 ? r() * 0.31 : 1 - r() * 0.29) : r();
    const x = l + width * u,
      t = rift(u) - r() * 9,
      a = 2 + r() * 7;
    dot(g, x, t, a, a * 0.7, "#132127");
    dot(g, x - 1, t - 2, a * 0.9, a * 0.52, "#47514a");
    dot(g, x - a * 0.3, t - 3, a * 0.55, a * 0.31, "#b5b69a");
  }
}
