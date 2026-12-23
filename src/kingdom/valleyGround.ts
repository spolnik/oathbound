import { valleySites } from "./valleySites";
import { banks, noise, type Land } from "./land";
import { currentSight, type World, type navigation } from "./world";
import { home, seedKey } from "./realms";
import { hidden, convoyPace } from "./warfare";
import { climate } from "./climate";
import { shipments } from "./freight";
import { armies } from "./armies";
export type Chart = ReturnType<typeof navigation>;
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (n: number, lo = 0, hi = 1) =>
  Math.max(lo, Math.min(hi, n));
export const smooth = (f: number) => f * f * (3 - 2 * f);
export function coordinate(b: Land, id: number) {
  const k = b.at(id);
  return { x: k % b.cols, z: Math.floor(k / b.cols) };
}
// Centre the opening view over the keep, leaving the rider on the
// approach and the northern junction visible above the roof.
export const homeSetback = 2.55;
// Coordinates are cell centres. Never convert a terrain index to a save ID
// arithmetically: towns replace normal cell IDs and some roads are portals.
export function valleyGround(w: World, nav: Chart) {
  const b = nav.board,
    { cols, rows, surface, ids } = b;
  const lit = currentSight(w, 0),
    seed = b.chapter * 27 + (seedKey(b.seed) % 463);
  const heights = new Float32Array(ids.length),
    tracks = new Float32Array(ids.length),
    light = new Float32Array(ids.length);
  const known = (k: number) => !!nav.allowed[k] || ids[k] === home[1];
  for (let k = 0; k < ids.length; k++) {
    if (!known(k)) continue;
    const x = k % cols,
      z = Math.floor(k / cols),
      kind = surface[k];
    const n = noise(x, z, seed);
    const low = 0.22 + 0.106 * noise(x * 0.36, z * 0.36, seed) + 0.035 * n;
    heights[k] =
      kind === "water" || kind === "bridge"
        ? -0.38
        : kind === "rock"
          ? 1.28 +
            Math.abs(n) * 0.68 +
            Math.sin(k * 57) * 0.26 +
            0.84 *
              smooth(clamp(0.5 + noise(x * 0.52, z * 0.52, seed + 13) * 0.31))
          : kind === "wall"
            ? 0.95
            : kind === "wood"
              ? low + 0.39
              : Math.max(0.11, low + (kind === "heath" ? 0.09 : 0));
    // Cut a gorge below the high banks. The bridge approaches and
    // settlements retain their original grade and movement costs.
    if (
      kind === "grass" ||
      kind === "heath" ||
      kind === "wood" ||
      kind === "rock"
    ) {
      const bank = banks(b.chapter, z, cols);
      const rim = Math.abs(bank.center - x) - bank.width;
      if (rim > 0 && rim < 3.3) {
        const clear = b.crossings.every((row) => Math.abs(row - z) > 1);
        if (clear)
          heights[k] +=
            smooth(clamp(1.42 - rim * 0.47)) *
            (0.77 + 0.34 * Math.cos(z * 0.75));
      }
    }
    tracks[k] = Number(kind === "road" || kind === "bridge");
    light[k] = lit[k] ? 1 : 0.45;
  }
  function cell(x: number, z: number) {
    const u = Math.round(x),
      v = Math.round(z);
    return u < 0 || v < 0 || u >= cols || v >= rows ? -1 : u + v * cols;
  }
  // Paint smooth centre lines from the same curves used to create road cells.
  const curves = new Map<number, { x: number; y: number }[]>();
  function addPoint(p: { x: number; y: number }) {
    const k = cell(p.x, p.y);
    for (let dz = -1; dz <= 1; dz++)
      for (let dx = -1; dx <= 1; dx++) {
        const index = k + dx + dz * cols;
        if (!curves.has(index)) curves.set(index, []);
        curves.get(index)!.push(p);
      }
  }
  for (const path of b.tracks)
    for (let i = 0; i < path.length; i += 2) {
      const p = path[i];
      if (tracks[cell(p.x, p.y)]) addPoint(p);
    }
  // Gate footprints sometimes trim a curved approach to two diagonally
  // touching road cells. Join those known corners without drawing over
  // a hidden tile, or changing the movement grid.
  for (let k = 0; k < tracks.length - cols; k++) {
    if (!tracks[k] || surface[k] !== "road") continue;
    const x = k % cols;
    for (const dir of [-1, 1]) {
      if (
        x + dir < 0 ||
        x + dir >= cols ||
        !tracks[k + cols + dir] ||
        surface[k + cols + dir] !== "road" ||
        tracks[k + dir] ||
        tracks[k + cols]
      )
        continue;
      const z = Math.floor(k / cols);
      for (const f of [0.25, 0.5, 0.75]) addPoint({ x: x + dir * f, y: z + f });
    }
  }
  function road(x: number, z: number, base = sample(tracks, x, z)) {
    const near = curves.get(cell(x, z));
    if (!near) return base;
    let dist = 1;
    for (const p of near)
      dist = Math.min(dist, (p.x - x) ** 2 + (p.y - z) ** 2);
    return Math.max(
      0.72 * base,
      Math.min(base * 1.65, 1.27 - Math.sqrt(dist) * 1.81),
    );
  }
  for (const id of nav.sites.keys()) {
    const k = b.at(id);
    const radius = home.includes(id) ? 4 : 2;
    for (let i = 0; i <= radius; i++)
      for (let j = 1 - radius; j < radius; j++) {
        const q = k - i * cols + j;
        if (
          surface[q] === "wall" ||
          (q === k && surface[q] !== "bridge" && surface[q] !== "water")
        )
          heights[q] = 0.24;
      }
  }
  // Bake terrain occlusion at cell resolution. Only surveyed neighbours
  // can block the skylight, even at the edge of a newly explored tile.
  const shade = new Float32Array(ids.length);
  const neighbours = [
    -cols,
    -1,
    1,
    cols,
    -cols - 1,
    -cols + 1,
    cols - 1,
    cols + 1,
  ];
  for (let k = 0; k < ids.length; k++) {
    if (!known(k)) continue;
    const wood = surface[k] === "wood";
    let shelter = wood ? 0.43 : 0;
    for (const delta of neighbours) {
      const q = k + delta;
      if (
        q < 0 ||
        q >= ids.length ||
        !known(q) ||
        Math.abs((q % cols) - (k % cols)) > 1
      )
        continue;
      shelter +=
        0.088 *
        clamp(heights[q] - heights[k] + (surface[q] === "wood" ? 0.77 : 0));
    }
    shade[k] = Math.min(0.68, shelter);
  }
  for (const id of nav.sites.keys()) {
    const k = b.at(id);
    if (known(k)) shade[k] = Math.max(0.34, shade[k]);
  }
  function hit(x: number, z: number) {
    const k = cell(x, z);
    if (k >= 0 && nav.allowed[k]) return ids[k];
  }
  // Vertex rows share the same four cell corners for height, fog, roads,
  // shadow and crops. Reuse the weights without allocating per vertex.
  function cursor() {
    let a = 0,
      c = 0,
      top = 0,
      bottom = 0,
      fx = 0,
      fz = 0;
    function seek(x: number, z: number) {
      const u = Math.floor(x),
        v = Math.floor(z);
      fx = smooth(x - u);
      fz = smooth(z - v);
      a = clamp(u, 0, cols - 1);
      c = clamp(u + 1, 0, cols - 1);
      top = clamp(v, 0, rows - 1) * cols;
      bottom = clamp(v + 1, 0, rows - 1) * cols;
    }
    function read(field: Float32Array) {
      return mix(
        mix(field[a + top], field[c + top], fx),
        mix(field[a + bottom], field[c + bottom], fx),
        fz,
      );
    }
    return { seek, read };
  }
  const point = cursor();
  function sample(field: Float32Array, x: number, z: number) {
    point.seek(x, z);
    return point.read(field);
  }
  function terrainSampler() {
    const { seek, read } = cursor();
    const vertex = {
      light: 0,
      ground: 0,
      river: 0,
      track: 0,
      harvest: 0,
      shelter: 0,
      approach: 0,
    };
    return (x: number, z: number) => {
      seek(x, z);
      vertex.light = read(light);
      vertex.ground = read(heights);
      vertex.river = river(x, z);
      vertex.track = road(x, z, read(tracks));
      vertex.approach = vertex.track > 0 ? read(approaches) : 0;
      vertex.harvest = read(crops);
      vertex.shelter = read(shade);
      return vertex;
    };
  }
  // Descend at each rapid. Feather the terrace into dry ground away
  // from the river so towns and the strategic grid remain level.
  let lastRow = NaN,
    center = 0,
    level = 0;
  function river(x: number, z: number) {
    if (z !== lastRow) {
      lastRow = z;
      center = banks(b.chapter, z, cols).center;
      let drop = 0;
      for (const row of b.crossings)
        drop += smooth(clamp((z - row - 3.23) / 0.41));
      level = (0.5 * b.crossings.length - drop) * 0.65;
    }
    const dx = Math.abs(x - center);
    return dx > 9 ? 0 : level * smooth(clamp((9 - dx) / 5));
  }
  const height = (x: number, z: number) => sample(heights, x, z) + river(x, z);
  const deck = (x: number, z: number) => {
    const k = cell(x, z);
    return surface[k] === "bridge" ||
      surface[k - 1] === "bridge" ||
      surface[k + 1] === "bridge"
      ? Math.max(0.3 + river(x, z), height(x, z))
      : height(x, z);
  };
  const sights = [...nav.sites.keys()].filter((id) => known(b.at(id)));
  const places = valleySites(w, nav, sights, lit);
  // Positive values pave the road. Negative values mark scorched earth.
  // Stop at the first unsurveyed cell, even for the rival capital.
  const approaches = new Float32Array(ids.length);
  b.trackEnds.forEach((ends, index) => {
    const cells = b.roads[index];
    for (const [side, id] of ends.entries()) {
      const site = places.get(id);
      if (!site || !nav.allowed[b.at(id)]) continue;
      const capital = nav.sites.get(id)?.kind === "C";
      const lair = site.building === "lair";
      if (
        !capital &&
        !lair &&
        !site.hunt &&
        site.venue === undefined &&
        site.building !== "fort"
      )
        continue;
      const radius = capital ? 5 : 3;
      const { x, z } = coordinate(b, id);
      for (let j = 0; j < cells.length; j++) {
        const k = cells[side ? cells.length - j - 1 : j];
        if (!nav.allowed[k] || surface[k] !== "road") break;
        const distance = Math.hypot((k % cols) - x, Math.floor(k / cols) - z);
        if (distance > radius + 0.6) break;
        const strength = smooth(clamp((radius + 0.6 - distance) * 0.65));
        if (strength > Math.abs(approaches[k]))
          approaches[k] = lair ? -strength : strength;
      }
    }
  });
  // Only surveyed seats cultivate the surrounding land. Do not query
  // hidden sites, even for the edge of a field in a neighbouring chunk.
  const crops = new Float32Array(ids.length);
  for (const id of sights) {
    if (!nav.allowed[b.at(id)]) continue;
    const kind = nav.sites.get(id)?.kind;
    if (kind !== "C" && kind !== "V") continue;
    const { x, z } = coordinate(b, id);
    const reach = kind === "C" ? 10 : 6;
    for (let dz = -reach; dz <= reach; dz++)
      for (let dx = -reach; dx <= reach; dx++) {
        const k = cell(x + dx, z + dz);
        if (
          k < 0 ||
          !known(k) ||
          (surface[k] !== "grass" && surface[k] !== "heath")
        )
          continue;
        const d = Math.hypot(dx, dz);
        const edge = noise((x + dx) * 0.82, (z + dz) * 0.82, seed + 7);
        crops[k] = Math.max(crops[k], smooth(clamp((reach - d + edge) * 0.45)));
      }
  }
  const chests = [...b.finds].filter(
    (id) => nav.allowed[b.at(id)] && !w.taken?.includes(id),
  );
  const enemies = armies(w.sides[1]).filter(
    (a) => !hidden(w.sides[1], a.id) && lit[b.at(a.position)],
  );
  const caravans = (w.convoys ?? []).flatMap((c) => {
    if (c.side && !lit[b.at(c.position)]) return [];
    const preview = [c.position];
    for (const id of c.road.slice(0, convoyPace)) {
      const k = b.at(id);
      if (!nav.allowed[k] || (c.side && !lit[k])) break;
      preview.push(id);
    }
    return [
      {
        side: c.side,
        position: c.position,
        source: c.source,
        preview,
        days: Math.ceil(c.road.length / convoyPace),
      },
    ];
  });
  // A delivered wagon is scenery, never a new intercept or an escort target.
  const delivery =
    w.delivery?.day === w.day && w.map[w.delivery.source]
      ? {
          side: 0 as const,
          position: home[0],
          source: w.delivery.source,
          preview: [home[0]],
          days: 0,
        }
      : undefined;
  const traffic = shipments(w, nav);
  const glades: number[] = [];
  const occupied = new Set<number>([
    ...sights,
    ...chests,
    ...caravans.map((c) => c.position),
  ]);
  for (let k = 0; k < ids.length; k++) {
    if (
      !lit[k] ||
      !nav.allowed[k] ||
      surface[k] !== "grass" ||
      occupied.has(ids[k])
    )
      continue;
    if (surface[k + 1] !== "wood" && surface[k - cols] !== "wood") continue;
    if ((k * 127 + seed) % 13 < 4) glades.push(ids[k]);
  }
  return {
    b,
    sky: climate(w),
    traffic,
    caravans,
    delivery,
    glades,
    lit,
    river,
    hit,
    cell,
    height,
    deck,
    sights,
    places,
    chests,
    enemies,
    known,
    seed,
    terrainSampler,
    track: (x: number, z: number) => road(x, z),
    harvest: (x: number, z: number) => sample(crops, x, z),
    shelter: (x: number, z: number) => sample(shade, x, z),
    light: (x: number, z: number) => sample(light, x, z),
  };
}
export type ValleyGround = ReturnType<typeof valleyGround>;
