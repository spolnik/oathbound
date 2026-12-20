import { clans, belfry } from "./cinder";
import type { Bells } from "./blackwood";
import { home } from "./realms";
import { castleTown } from "./citadels";
import type { Land } from "./land";
import { episodes, seatOfStory, type RegionKey } from "./valleys";

// The positions are local art cells. Campaign saves continue to use site IDs.
const cells: Record<RegionKey, number> = {
  courier: 0,
  abbey: 1,
  mill: 2,
  city: 3,
  river: 4,
  moor: 5,
  estates: 6,
  gate: 7,
};
export type LandmarkSites =
  | { ash: true }
  | { lifts: number[] }
  | Pick<Bells, "source" | "shrines">
  | { tree: number; springs: number[]; seats: number[] }
  | { beacons: number[]; villages: number[] };
export function landmarks(board: Land, sites?: LandmarkSites) {
  const result = new Map<number, number>();
  if (board.chapter === 5 && board.grand && sites && "ash" in sites) {
    result.set(home[0], 0);
    result.set(belfry, 1);
    result.set(home[1], 2);
    clans.forEach((h, i) => result.set(h.at, 3 + i));
    board.map.forEach((v, i) => {
      if (v.kind === "V" && !result.has(i)) result.set(i, 8);
    });
  }
  if (board.chapter === 4 && board.grand && sites && "lifts" in sites) {
    board.map.forEach((v, id) => {
      if (id === home[0]) result.set(id, 0);
      else if (id === home[1]) result.set(id, 2);
      else if (sites.lifts.includes(id)) result.set(id, 1);
      else if (v.kind === "O") result.set(id, 3);
      else if (v.kind === "V") result.set(id, 4);
      else if (v.kind === "B") result.set(id, 5);
    });
  }
  if (board.chapter === 3 && board.grand && sites && "tree" in sites) {
    board.map.forEach((v, id) => {
      const village = sites.seats.indexOf(id);
      if (village >= 0) result.set(id, village);
      else if (id === home[1]) result.set(id, 3);
      else if (id === home[0]) result.set(id, 4);
      else if (id === sites.tree) result.set(id, 5);
      else if (sites.springs.includes(id)) result.set(id, 7);
      else if (v.kind === "V") result.set(id, 8);
    });
  }
  if (board.chapter === 2 && board.grand && sites && "beacons" in sites) {
    board.map.forEach((v, id) => {
      if (sites.beacons.includes(id)) result.set(id, 0);
      else if (id === home[1]) result.set(id, 3);
      else if (id === home[0]) result.set(id, 4);
      else if (sites.villages.includes(id)) result.set(id, 2);
      else if (castleTown(board.chapter, id)) result.set(id, 5);
      else if (v.kind === "V") result.set(id, 1);
      else if (v.kind === "B") result.set(id, 7);
      else if (v.kind === "T") result.set(id, 8);
    });
  }
  if (board.chapter === 1 && board.grand && sites && "source" in sites) {
    const bells = sites;
    board.map.forEach((v, id) => {
      if (id === bells.source) result.set(id, 0);
      else if (bells.shrines.includes(id)) result.set(id, 1);
      else if (v.kind === "R") result.set(id, 2);
      else if (id === home[1]) result.set(id, 3);
      else if (id === home[0]) result.set(id, 4);
      else if (castleTown(board.chapter, id)) result.set(id, 5);
      else if (v.kind === "V") result.set(id, id % 2 === 0 ? 6 : 8);
      else if (v.kind === "B") result.set(id, 7);
    });
  }
  if (board.chapter !== 0) return result;
  if (board.grand) {
    for (const story of episodes)
      result.set(seatOfStory(board, story), cells[story.key]);
    // The abbey and downriver mill are the starting dilemmas. Their story
    // counterparts in the uplands and mill towns are separate destinations.
    board.map.forEach((v, id) => {
      if (v.x === 0 && v.z === 3) result.set(id, cells.abbey);
      if (v.x === 0 && v.z === 5) result.set(id, cells.mill);
    });
  }
  board.map.forEach((v, id) => {
    if (result.has(id)) return;
    if (v.kind === "V" && id % 3 !== 0) result.set(id, 8);
    if (v.kind === "W" && id % 2 === 0) result.set(id, 2);
  });
  return result;
}

export function paintLandmark(
  g: CanvasRenderingContext2D,
  image: HTMLImageElement,
  cell: number,
  x: number,
  y: number,
  width: number,
  chapter: number,
) {
  const rows =
      chapter === 5
        ? [0, 418, 836, 1254]
        : chapter === 4
          ? [0, 414, 834, 1254]
          : chapter === 3
            ? [0, 383, 807, 1254]
            : chapter === 2
              ? [0, 408, 830, 1254]
              : chapter === 1
                ? [0, 405, 828, 1254]
                : [0, 410, 830, 1254],
    cols =
      chapter === 5
        ? [0, 418, 836, 1254]
        : chapter === 4
          ? [0, 419, 837, 1254]
          : chapter === 3
            ? [0, 424, 830, 1254]
            : chapter === 2
              ? [0, 413, 832, 1254]
              : chapter === 1
                ? [0, 410, 838, 1254]
                : [0, 414, 833, 1254];
  const r = Math.floor(cell / 3),
    c = cell % 3;
  const sw = cols[c + 1] - cols[c],
    sh = rows[r + 1] - rows[r],
    h = (width * sh) / sw;
  g.drawImage(image, cols[c], rows[r], sw, sh, x - width / 2, y - h, width, h);
}

const pending = new Map<number, Promise<HTMLImageElement | undefined>>();
export function loadLandmarks(chapter: number) {
  const cached = pending.get(chapter);
  if (cached) return cached;
  const image = new Image();
  image.src =
    chapter === 5
      ? "/atlas/cinder-landmarks.webp"
      : chapter === 4
        ? "/atlas/karth-landmarks.webp"
        : chapter === 3
          ? "/atlas/emerald-landmarks.webp"
          : chapter === 2
            ? "/atlas/winter-landmarks.webp"
            : chapter === 1
              ? "/atlas/blackwood-landmarks.webp"
              : "/atlas/ironhold-landmarks.webp";
  const loaded = image
    .decode()
    .then(() => image)
    .catch(() => {
      pending.delete(chapter);
      return undefined;
    });
  pending.set(chapter, loaded);
  return loaded;
}
