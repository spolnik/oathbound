import type { World } from "./world";
import { banks, travel, type Land } from "./land";
import { climate } from "./climate";
import { openPass } from "./winter";

export const iceFare = 42;
export type IceRoad = { west: number; east: number; bridge: number };
export const thawDay = (day: number) => day + 28 - ((day - 1) % 28);

// Choose stable banks from the physical map before considering either
// army's orders or scouting. No stops (or saved positions) on water.
const fords = new WeakMap<Land, IceRoad[]>();
function riverFords(b: Land) {
  const existing = fords.get(b);
  if (existing) return existing;
  const result: IceRoad[] = [];
  for (const [bridge, site] of b.extras) {
    if (site.kind !== "P") continue;
    const center = Math.floor(b.at(bridge) / b.cols);
    for (const offset of [-6, 7, -7, 8, -8, 6, -5, 9, -9, 10, -10, -4, 5, -3]) {
      const z = center + offset;
      if (
        z < 4 ||
        z >= b.rows - 4 ||
        b.crossings.some(
          (y) => Math.abs(y - z) < 3 || Math.abs(y + 3.5 - z) < 1.5,
        ) ||
        result.some((f) => Math.abs(Math.floor(b.at(f.west) / b.cols) - z) < 3)
      )
        continue;
      const k = z * b.cols + Math.round(banks(b.chapter, z, b.cols).center);
      if (b.surface[k] !== "water") continue;
      let l = k,
        r = k;
      while (b.surface[l] === "water") l--;
      while (b.surface[r] === "water") r++;
      const bank = (i: number) =>
        travel[b.surface[i]] &&
        b.ids[i] >= b.map.length &&
        !b.extras.has(b.ids[i]) &&
        !b.finds.has(b.ids[i]) &&
        b.exits[i].length;
      if (!bank(l) || !bank(r)) continue;
      result.push({ west: b.ids[l], east: b.ids[r], bridge });
      break;
    }
  }
  fords.set(b, result);
  return result;
}
export function iceRoads(w: World, b: Land, allowed: Uint8Array) {
  if (climate(w).season !== "Winter") return [];
  return riverFords(b).filter(({ west, east, bridge }) => {
    if (
      !w.clearedSites?.[bridge] ||
      !openPass(w, bridge) ||
      !allowed[b.at(bridge)]
    )
      return false;
    for (let i = b.at(west); i <= b.at(east); i++)
      if (!allowed[i]) return false;
    return true;
  });
}
export function crossing(ice: IceRoad[], a: number, z: number) {
  return ice.some(
    ({ west, east }) =>
      (a === west && z === east) || (a === east && z === west),
  );
}
export function iceLinks(b: Land, ice: IceRoad[]) {
  if (!ice.length) return;
  const links = new Map<number, number>();
  for (const { west, east } of ice) {
    links.set(b.at(west), b.at(east));
    links.set(b.at(east), b.at(west));
  }
  return { links, cost: iceFare };
}
