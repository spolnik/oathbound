import { epicMap, epicCol, epicRow, outerPasses, type Geography } from "./epic";
import { grandMap, grandPass } from "./grand";
import { halls } from "../modes";
import { campaign, createMap, seedKey, home, type Place } from "./realms";

// Stable site numbers remain the save keys. Higher numbers are ordinary ground.
export const cols = 105,
  rows = 65,
  offset = 45;
export const cell = (x: number, y: number) => x + y * cols;
export const xy = (i: number) => ({ x: i % cols, y: Math.floor(i / cols) });
export const range = (a: number, b: number, cols = 105) =>
  Math.hypot(
    (a % cols) - (b % cols),
    Math.floor(a / cols) - Math.floor(b / cols),
  );
export type Ground =
  "road" | "bridge" | "grass" | "heath" | "wood" | "rock" | "water" | "wall";
export const travel: Record<Ground, number> = {
  road: 10,
  bridge: 10,
  grass: 16,
  heath: 23,
  wood: 0,
  rock: 0,
  water: 0,
  wall: 0,
};
export const terrainNames: Record<Ground, string> = {
  road: "King's highway",
  bridge: "River crossing",
  grass: "Open country",
  heath: "Rough country",
  wood: "Dense forest",
  rock: "Cliffs",
  water: "River",
  wall: "Fortifications",
};
export type Find = "coffer" | "crystal" | "timber" | "supplies";
export const bounty: Record<Find, string> = {
  coffer: "120 gold",
  crystal: "50 gems",
  timber: "4 wood",
  supplies: "6 ore",
};
export function randomFor(seed: number) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export function noise(x: number, y: number, seed: number) {
  return (
    Math.sin(x * 0.45 + y * 0.25 + seed) +
    0.72 * Math.cos(y * 0.66 - x * 0.18 + seed * 3) +
    0.48 * Math.sin(x * 0.92 - y * 0.38 + seed * 2) +
    0.32 * Math.sin(x * 1.45 + y * 1.2)
  );
}
export function banks(chapter: number, y: number, cols = 105) {
  const center =
    (cols === 315 ? 165 : cols === 210 ? 111 : 57) +
    Math.sin(y * 0.28 + chapter) * 1.5 +
    Math.sin(y * 0.55 + chapter * 2) * 0.52;
  return { center, width: 1.55 + 0.48 * Math.cos(y * 0.37 + chapter) };
}
// The original 45 sites and every terrain ID retain their saved coordinates.
// Extra encounters occupy open ground. The third value indexes the gear halls,
// with -1 for a dragon. Keep these coordinates stable across saves.
const outposts = [
  [
    [26, 17, 2],
    [86, 18, -1],
    [88, 56, 0],
    [78, 47, 1],
    [72, 46, 2],
  ],
  [
    [37, 21, 0],
    [29, 38, 1],
    [77, 30, 0],
    [77, 47, 1],
    [76, 10, 2],
  ],
  [
    [27, 49, 1],
    [75, 56, -1],
    [78, 27, 0],
    [76, 47, 2],
  ],
  [
    [27, 28, 0],
    [46, 26, 2],
    [78, 47, -1],
    [77, 16, 0],
    [88, 17, 1],
  ],
  [
    [37, 55, 0],
    [36, 17, 1],
    [77, 19, -1],
    [78, 9, 0],
    [88, 18, 1],
  ],
  [
    [28, 56, 1],
    [28, 27, 2],
    [77, 40, 1],
    [76, 30, 2],
  ],
] as const;
export const hallIndex = (chapter: number, id: number, site: Place) =>
  site.dungeon ?? (chapter + id) % 3;

function build(
  chapter: number,
  seed = "",
  attempt = 0,
  grand = false,
  epic?: Geography,
) {
  const rng = randomFor(7286 + chapter * 973);
  const map = epic
    ? epicMap(chapter, seed, epic)
    : grand
      ? grandMap(chapter, seed)
      : createMap(chapter, seed);
  const cols = epic ? 315 : grand ? 210 : 105,
    rows = epic ? 195 : grand ? 130 : 65,
    offset = map.length;
  const cell = (x: number, y: number) => x + y * cols;
  const xy = (k: number) => ({ x: k % cols, y: Math.floor(k / cols) });
  const center = epic ? 165 : grand ? 111 : 57;
  const posts = grand ? [] : outposts[chapter];
  const salt = seed ? (seedKey(seed) + attempt * 311) >>> 0 : 0;
  const points = map.map((v, i) => {
    if (grand) {
      const shift = () => Math.round((rng() - 0.5) * 3);
      if (epic)
        return cell(
          epicCol(v.x) + ([7, 8].includes(v.x) ? 0 : shift()),
          epicRow(v.z) + ([7, 8].includes(v.x) ? 0 : shift()),
        );
      return cell(
        v.x === 7
          ? 103
          : v.x === 8
            ? 118
            : Math.round(10 + 13.5 * v.x) + shift(),
        grandPass(v.z / 2) + ([7, 8].includes(v.x) ? 0 : shift()),
      );
    }
    const col = i % 9,
      row = Math.floor(i / 9);
    const shift = () => Math.round((rng() - 0.5) * 4.5);
    const x = 12 + col * 10 + (col === 4 ? -1 : col === 5 ? 1 : shift());
    const y = 12 + row * 10 + shift();
    return cell(x, y);
  });
  // Spacious capitals and an accessible opening loop on the river road.
  if (!grand) {
    points[18] = cell(12, 32);
    points[26] = cell(92, 32);
    if (chapter === 0)
      for (const [i, x, y] of [
        [0, 12, 12],
        [9, 9, 22],
        [10, 20, 20],
        [19, 22, 31],
        [20, 32, 33],
        [27, 10, 42],
        [28, 22, 44],
      ])
        points[i] = cell(x, y);
  }
  const ids = Array.from({ length: cols * rows }, (_, i) => i + offset);
  points.forEach((v, i) => {
    ids[v] = i;
  });
  const at = (id: number) => (id < offset ? points[id] : id - offset);
  const surface: Ground[] = ids.map((_, i) => {
    const { x, y } = xy(i),
      river = banks(chapter, y, cols);
    if (Math.abs(x - river.center) < river.width) return "water";
    const n = noise(x, y, chapter + (salt % 65413));
    if (x < 5 + n || x > cols - 6 + n || y < 5 + n || y > rows - 6 + n)
      return n > 0 || chapter > 3 ? "rock" : "wood";
    if (epic && n > { downs: 1.26, wilds: 0.38, crags: 0.52 }[epic]) {
      const ridge = Math.sin(y * 0.4 + chapter + x * 0.15);
      return ridge > { downs: 0.6, wilds: 0.87, crags: -0.6 }[epic]
        ? "rock"
        : "wood";
    }
    if (!epic && n > (chapter === 1 ? 0.36 : 0.78))
      return Math.sin(y * 0.4 + chapter + x * 0.15) >
        (chapter > 3 ? -0.15 : 0.68)
        ? "rock"
        : "wood";
    return n < -1.32 ? "heath" : "grass";
  });
  const water = surface.map((g) => g === "water");
  const crossings: number[] = [];
  const twist = randomFor(salt);
  const roads: number[][] = [];
  const trackEnds: [number, number][] = [];
  const tracks: { x: number; y: number }[][] = [];
  const paint = (x: number, y: number, kind: Ground) => {
    const k = cell(Math.round(x), Math.round(y));
    if (!water[k]) surface[k] = kind;
    return k;
  };
  // Each pass has one horizontal bridge. No other road is allowed to fill in a stream.
  const passes = [
    ...campaign[chapter].passes,
    ...(epic ? outerPasses(chapter, epic).map((z) => z / 2) : []),
  ];
  for (const row of passes) {
    const y = epic ? epicRow(row * 2) : grand ? grandPass(row) : 12 + row * 10;
    crossings.push(y);
    for (let x = center - 4; x <= center + 4; x++)
      surface[cell(x, y)] = water[cell(x, y)] ? "bridge" : "road";
  }
  for (const [a, site] of map.entries())
    for (const b of site.links) {
      if (b <= a) continue;
      const start = xy(points[a]),
        end = xy(points[b]);
      const cross = grand
        ? site.x > 7 !== map[b].x > 7
        : a % 9 === 4 && b === a + 1;
      const mid = grand ? start.y : 12 + Math.floor(a / 9) * 10;
      const bend = ((seed ? twist() : rng()) - 0.5) * 4.2;
      const chain: number[] = [];
      if (
        !grand &&
        !cross &&
        ((b - a === 10 && a !== 9) ||
          (b - a === 9 &&
            a % 9 !== 0 &&
            a % 9 !== 8 &&
            (a + chapter) % 3 === 1))
      )
        continue;
      const track: { x: number; y: number }[] = [];
      const dx = end.x - start.x,
        dy = end.y - start.y,
        len = Math.hypot(dx, dy);
      // A through-road skirts the buildings above each gate.
      const swing =
        Math.abs(dy) > 5 && Math.abs(dx) < 6
          ? dx > 0
            ? -1
            : dx < 0
              ? 1
              : a % 2
                ? 1
                : -1
          : 0;
      const steps = Math.ceil(len * 10);
      for (let j = 0; j <= steps; j++) {
        const t = j / steps,
          wave = Math.sin(t * Math.PI);
        let x = start.x + t * dx - (wave * bend * dy) / len;
        let y = start.y + t * dy + (wave * bend * dx) / len;
        if (grand && dy < -5 && swing) {
          x =
            start.x +
            t * dx +
            swing *
              Math.sin(Math.PI * Math.min(1, t * 1.3)) ** 0.45 *
              (home.includes(a) ? 5 : 3);
          y = start.y + dy * t * t;
        } else if (swing) {
          const radius = home.includes(b) ? 4.2 : 2.5;
          const tx = end.x + swing * radius;
          if (t < 0.68) {
            const u = t / 0.68;
            x =
              start.x +
              (tx - start.x) * u * (2 - u) +
              bend * Math.sin(u * Math.PI) ** 2 * 0.36;
            y = start.y + (dy - 1.6) * u;
          } else {
            const u = (t - 0.68) / 0.32;
            x = tx + (end.x - tx) * u * u;
            y = end.y - 1.6 * (1 - u) ** 3;
          }
        } else if (!cross && dy > 4) {
          x = start.x + dx * t + Math.sin(Math.PI * t) * bend * 0.3;
          y = start.y + dy * (1 - (1 - t) ** 2);
        } else if (!cross) {
          const side = home.includes(a) || home.includes(b);
          y =
            start.y +
            dy * t * t * (3 - 2 * t) +
            Math.sin(Math.PI * t) ** 2 *
              (side ? Math.abs(bend) * 0.45 : bend * 0.75);
          x = start.x + dx * t;
        }
        if (cross) {
          x = start.x + t * dx;
          y =
            mid +
            (start.y - mid) * Math.max(0, 1 - t * 5) +
            (end.y - mid) * Math.max(0, t * 5 - 4);
        }
        track.push({ x, y });
        const k = paint(x, y, "road");
        if (chain.at(-1) !== k) chain.push(k);
      }
      roads.push(chain);
      tracks.push(track);
      trackEnds.push([a, b]);
    }
  // Gate clearings, then impassable building footprints. Highway detours remain open.
  for (const [id, k] of points.entries()) {
    const { x, y } = xy(k);
    const r = home.includes(id) ? 4 : 2;
    for (let j = -r - 1; j <= 2; j++)
      for (let i = -r; i <= r; i++) {
        const u = cell(x + i, y + j);
        if (!water[u] && surface[u] !== "road") surface[u] = "grass";
      }
    for (let j = -r; j < 0; j++)
      for (let i = 1 - r; i < r; i++) {
        const u = cell(x + i, y + j);
        if (!water[u]) surface[u] = "wall";
      }
    surface[k] = "road";
  }
  // Brush away shoulder vegetation, leaving dense groves as physical obstacles.
  for (const path of roads)
    for (const k of path)
      for (const n of [k + 1, k - 1, k + cols, k - cols]) {
        if (surface[n] === "wood" || surface[n] === "rock")
          surface[n] = "grass";
      }
  if (seed)
    for (const [x, y] of posts) {
      for (let dx = -2; dx <= 2; dx++)
        for (let dy = -2; dy <= 2; dy++) {
          const k = cell(x + dx, y + dy);
          if (surface[k] === "rock" || surface[k] === "wood")
            surface[k] = "grass";
        }
    }
  const exits = ids.map((_, i) => {
    const edges: { cell: number; cost: number }[] = [];
    const { x, y } = xy(i);
    if (!travel[surface[i]]) return edges;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        if (
          !(dx || dy) ||
          x + dx < 0 ||
          x + dx >= cols ||
          y + dy < 0 ||
          y + dy >= rows
        )
          continue;
        const j = cell(x + dx, y + dy);
        if (!travel[surface[j]]) continue;
        if (dy && (surface[i] === "bridge" || surface[j] === "bridge"))
          continue;
        if (
          dx &&
          dy &&
          (!travel[surface[i + dx]] || !travel[surface[i + cols * dy]])
        )
          continue;
        edges.push({
          cell: j,
          cost: Math.round(travel[surface[j]] * (dx && dy ? 1.4 : 1)),
        });
      }
    return edges;
  });
  const finds = new Set<number>();
  const connected = new Set([points[18]]);
  for (const i of connected) for (const e of exits[i]) connected.add(e.cell);
  const chests = seed ? twist : rng;
  for (
    let n = 0;
    n < (epic ? 16000 : grand ? 8000 : 2000) &&
    finds.size < (epic ? 300 : grand ? 165 : 62);
    n++
  ) {
    const k = Math.floor(chests() * ids.length);
    if (seed && posts.some(([x, y]) => range(cell(x, y), k) < 3.5)) continue;
    if (!connected.has(k) || !["grass", "heath"].includes(surface[k])) continue;
    if (
      points.some(
        (i, j) =>
          range(i, k, cols) < 3.4 ||
          (Math.abs((i % cols) - (k % cols)) < (home.includes(j) ? 4 : 2.6) &&
            i > k &&
            i - k < cols * (home.includes(j) ? 9 : 7)),
      ) ||
      [...finds.keys()].some((i) => range(at(i), k, cols) < 5)
    )
      continue;
    finds.add(ids[k]);
  }
  const extras = new Map<number, Place>();
  for (const [x, y, index] of posts) {
    const kind = index === -1 ? "D" : "F",
      dungeon = index === -1 ? undefined : index;
    const name =
      (x < 57 ? "West " : "East ") +
      (dungeon === undefined ? "Drake Hollow" : halls[dungeon]);
    extras.set(ids[cell(x, y)], {
      kind,
      dungeon,
      name,
      x,
      z: y,
      links: [],
      next: 0,
      owner: null,
      level: 5 + Math.floor(chapter / 2),
    });
  }
  for (const [index, y] of crossings.entries()) {
    const x = Math.round(banks(chapter, y, cols).center);
    extras.set(ids[cell(x, y)], {
      kind: "P",
      name:
        (grand
          ? passes[index] < 0
            ? "Gull"
            : passes[index] > 4
              ? "Cinder"
              : ["Northwatch", "Abbey", "Crown", "Mill", "Southwatch"][
                  passes[index]
                ]
          : y < 32
            ? "North"
            : y > 32
              ? "South"
              : "Central") + " Crossing",
      x,
      z: y,
      links: [],
      owner: null,
      level: 9 + chapter,
      next: 0,
    });
  }

  // Flood outward along walkable ground. A road and the fields alongside it
  // belong to the same guard post, even where the road bends around the gate.
  const region = new Int32Array(ids.length).fill(-1);
  const queue = [...points, ...[...extras.keys()].map(at)];
  for (const k of queue) region[k] = ids[k];
  for (let j = 0; j < queue.length; j++) {
    const k = queue[j];
    if (surface[k] === "bridge") continue;
    for (const edge of exits[k]) {
      if (region[edge.cell] !== -1 || surface[edge.cell] === "bridge") continue;
      region[edge.cell] = region[k];
      queue.push(edge.cell);
    }
  }
  for (const [id, v] of extras)
    if (v.kind === "P") {
      for (let x = center - 6; x <= center + 6; x++) {
        const k = cell(x, v.z);
        if (surface[k] === "bridge") region[k] = id;
      }
    }
  return {
    seed,
    cols,
    rows,
    map,
    grand,
    epic,
    extras,
    region,
    chapter,
    points,
    at,
    ids,
    surface,
    roads,
    tracks,
    trackEnds,
    crossings,
    exits,
    finds,
  };
}
export type Land = ReturnType<typeof build>;
export function isTravelPoint(b: Land, id: number) {
  return (
    Number.isInteger(id) &&
    id >= 0 &&
    b.ids[b.at(id)] === id &&
    !!travel[b.surface[b.at(id)]]
  );
}
const cache = new Map<string, Land>();
function linked(b: Land) {
  const seen = new Set([b.points[home[0]]]);
  for (const k of seen) for (const e of b.exits[k]) seen.add(e.cell);
  return (
    b.points.every((k) => seen.has(k)) &&
    [...b.extras.keys()].every((id) => seen.has(b.at(id)))
  );
}
// Keep home[0] as the player seat for all movement and siege rules. In a
// rival campaign the same terrain is viewed from the eastern stronghold.
// Re-key its two capitals before publishing the board to the cache.
function easternSeat(b: Land): Land {
  const [west, east] = home;
  const swap = (id: number) => (id === west ? east : id === east ? west : id);
  const points = b.points.map((_, i) => b.points[swap(i)]);
  const map = b.map.map((_, i) => {
    const site = b.map[swap(i)];
    return {
      ...site,
      links: site.links.map(swap),
      owner: i === west ? 0 : i === east ? 1 : site.owner,
    };
  });
  const ends = b.trackEnds.map(([a, z]): [number, number] => [
    swap(a),
    swap(z),
  ]);
  ends.forEach(([a, z], i) => {
    if (a > z) {
      ends[i] = [z, a];
      b.roads[i].reverse();
      b.tracks[i].reverse();
    }
  });
  return {
    ...b,
    map,
    points,
    ids: b.ids.map(swap),
    region: b.region.map(swap),
    trackEnds: ends,
    at: (id: number) => (id < map.length ? points[id] : id - map.length),
  };
}
export function boardFor(
  w: {
    chapter: number;
    seed?: string;
    grand?: boolean;
    epic?: Geography;
    reign?: { rival?: boolean };
  },
  grand = w.grand,
) {
  return land(w.chapter, w.seed, grand, w.epic, w.reign?.rival);
}
export function land(
  chapter: number,
  seed = "",
  grand = false,
  epic?: Geography,
  rival = false,
) {
  if (epic) grand = true;
  const key =
    (rival ? "east-" : "") +
    (epic ? "epic-" + epic + "-" : grand ? "grand-" : "") +
    chapter +
    "-" +
    seed;
  let board = cache.get(key);
  if (!board) {
    board = build(chapter, seed, 0, grand, epic);
    if (seed || grand) {
      for (let i = 1; i <= 12 && !linked(board); i++)
        board = build(chapter, seed, i, grand, epic);
      if (!linked(board))
        board = { ...build(chapter, "", 0, grand, epic), seed };
    }
    if (rival) board = easternSeat(board);
    // Cap the cache by terrain cells as well as board count.
    let cells = board.ids.length;
    for (const entry of cache.values()) cells += entry.ids.length;
    for (const [old, entry] of cache) {
      if (cache.size < 12 && cells <= 330000) break;
      cells -= entry.ids.length;
      cache.delete(old);
    }
    cache.set(key, board);
  }
  return board;
}

export type Itinerary = {
  steps: number[];
  cost: number;
  today: number[];
  spent: number;
  days: number;
  ends: number[];
  forage?: number[];
};
export type Passage = { a: number; z: number; cost: number; budget: number };
// Weighted eight-way paths. A binary heap keeps full-map route previews inexpensive.
export function search(
  board: Land,
  start: number,
  allowed: Uint8Array,
  stops: Set<number>,
  forbidden: number,
  guarded: Set<number> = new Set(),
  passage?: Passage | { links: Map<number, number>; cost: number },
  relays?: Set<number>,
  supplied?: { posts: Set<number>; cost: number },
  maxCost = Infinity,
  tunnels?: Map<number, { cell: number; cost: number }>,
  ice?: { links: Map<number, number>; cost: number; budget: number },
) {
  // The actual winning edge matters. Ferries and relays use a fixed fare.
  const foraging = supplied && new Uint8Array(board.ids.length);
  const dist = new Float64Array(board.ids.length).fill(Infinity);
  const parent = new Int32Array(dist.length).fill(-1);
  const first = board.at(start);
  dist[first] = 0;
  const heap = [{ cell: first, cost: 0 }];
  while (heap.length) {
    const node = heap[0],
      last = heap.pop()!;
    if (heap.length) {
      let pos = 0;
      while (pos * 2 + 1 < heap.length) {
        let j = pos * 2 + 1;
        if (j + 1 < heap.length && heap[j + 1].cost < heap[j].cost) j++;
        if (heap[j].cost >= last.cost) break;
        heap[pos] = heap[j];
        pos = j;
      }
      heap[pos] = last;
    }
    if (
      node.cost !== dist[node.cell] ||
      (node.cell !== first && stops.has(board.ids[node.cell]))
    )
      continue;
    const normal = board.exits[node.cell];
    let edges = normal;
    if (passage) {
      const other =
        "links" in passage
          ? passage.links.get(node.cell)
          : node.cost + passage.cost > passage.budget
            ? undefined
            : node.cell === passage.a
              ? passage.z
              : node.cell === passage.z
                ? passage.a
                : undefined;
      if (other !== undefined)
        edges = [...edges, { cell: other, cost: passage.cost }];
    }
    if (ice && node.cost + ice.cost <= ice.budget) {
      const bank = ice.links.get(node.cell);
      if (bank !== undefined)
        edges = [...edges, { cell: bank, cost: ice.cost }];
    }
    const tunnel = tunnels?.get(node.cell);
    if (tunnel) edges = [...edges, tunnel];
    for (let j = 0; j < edges.length; j++) {
      const e = edges[j],
        k = e.cell,
        relay =
          e.cost <= 14 &&
          board.surface[k] === "road" &&
          relays?.has(board.region[k]) &&
          relays.has(board.region[node.cell]),
        forage =
          !relay &&
          j < normal.length &&
          supplied &&
          board.surface[k] !== "bridge" &&
          !supplied.posts.has(board.region[k])
            ? supplied.cost
            : 0,
        cost = node.cost + (relay ? Math.round(e.cost * 0.6) : e.cost + forage);
      if (
        cost > maxCost ||
        !allowed[k] ||
        board.ids[k] === forbidden ||
        cost >= dist[k]
      )
        continue;
      const area = board.region[node.cell];
      if (guarded.has(area) && area !== board.region[k]) continue;
      dist[k] = cost;
      parent[k] = node.cell;
      if (foraging) foraging[k] = forage;
      let pos = heap.length;
      while (pos > 0) {
        const j = (pos - 1) >> 1;
        if (heap[j].cost <= cost) break;
        heap[pos] = heap[j];
        pos = j;
      }
      heap[pos] = { cell: k, cost };
    }
  }
  function course(
    to: number,
    left: number,
    full: number,
    recovery?: { after: number; full: number },
  ): Itinerary | undefined {
    const end = board.at(to);
    if (!Number.isFinite(dist[end]) || board.ids[end] !== to) return;
    if (
      guarded.has(board.region[end]) &&
      to !== board.region[end] &&
      !stops.has(to)
    ) {
      // Camping inside hostile territory is legal only on the approach
      // to the guard when reaching them would take more than a full day.
      const guard = board.region[end];
      if (
        !supplied ||
        !stops.has(guard) ||
        course(guard, left, full, recovery)?.today.at(-1) !== to
      )
        return;
    }
    const steps: number[] = [];
    for (let i = end; i !== first; i = parent[i]) steps.push(board.ids[i]);
    steps.reverse();
    const forage: number[] = [];
    const today: number[] = [],
      ends: number[] = [];
    let spent = 0,
      days = 0;
    for (const id of steps) {
      const k = board.at(id),
        cost = dist[k] - dist[parent[k]];
      if (foraging?.[k]) forage.push(id);
      // Wait at the frontier if this day's movement cannot finish the assault.
      const enter =
        guarded.has(board.region[k]) &&
        board.region[k] !== board.region[parent[k]];
      const approach = dist[end] - dist[parent[k]];
      const tomorrow =
        recovery && days + 1 >= recovery.after ? recovery.full : full;
      if (cost > left || (enter && approach > left && approach <= tomorrow)) {
        days++;
        left = tomorrow;
        ends.push(board.ids[parent[k]]);
      }
      left -= cost;
      if (!days) {
        today.push(id);
        spent += cost;
      }
    }
    return {
      steps,
      today,
      cost: dist[end],
      spent,
      days,
      ends,
      ...(forage.length ? { forage } : {}),
    };
  }
  return { dist, course };
}
