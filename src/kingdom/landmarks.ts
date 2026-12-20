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
export function landmarks(board: Land) {
  const result = new Map<number, number>();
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
) {
  const rows = [0, 410, 830, 1254],
    cols = [0, 414, 833, 1254];
  const r = Math.floor(cell / 3),
    c = cell % 3;
  const sw = cols[c + 1] - cols[c],
    sh = rows[r + 1] - rows[r],
    h = (width * sh) / sw;
  g.drawImage(image, cols[c], rows[r], sw, sh, x - width / 2, y - h, width, h);
}

let pending: Promise<HTMLImageElement | undefined> | undefined;
export function loadLandmarks() {
  if (!pending) {
    const image = new Image();
    image.src = "/atlas/ironhold-landmarks.webp";
    pending = image
      .decode()
      .then(() => image)
      .catch(() => {
        pending = undefined;
        return undefined;
      });
  }
  return pending;
}
