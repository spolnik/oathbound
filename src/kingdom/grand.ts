import { campaign, createMap, seedKey, type Kind } from "./realms";

// Retain the story sites, castle town IDs and strongholds. The new sites
// occupy the spaces between them and participate in the same economy.
const anchors = [0, 2, 4, 6, 7, 8, 10, 12, 14];
const names = [
  "Oak",
  "Fox",
  "Raven",
  "Star",
  "Harrow",
  "Alder",
  "White",
  "Thorn",
  "Hazel",
  "Iron",
  "Dusk",
  "Red",
  "Rain",
  "Stag",
  "Stone",
];
const suffix = [
  "watch",
  "wick",
  "ford",
  "bury",
  "bridge",
  "fell",
  "gate",
  "croft",
  "mere",
];
export const grandPass = (row: number) => 10 + Math.round(row * 27);
export function district(chapter: number, x: number, z: number) {
  const c = campaign[chapter];
  if (x === 7 || x === 8) return "River Islands";
  if (x < 7)
    return z < 3
      ? "Abbey Uplands"
      : z > 5
        ? "Mill Towns"
        : x <= 2
          ? c.homeland + " Vale"
          : "The Free City";
  return x < 12
    ? "Eastern Moors"
    : z < 3 || z > 5
      ? "Royal Estates"
      : c.citadel;
}
export function grandMap(chapter: number, seed: string) {
  const map = createMap(chapter, seed);
  const grid = new Map<number, number>();
  let state = seedKey(seed) + 381 + 921 * chapter;
  const roll = () =>
    (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  map.forEach((v, i) => {
    v.links = [];
    v.x = anchors[i % 9];
    v.z = Math.floor(i / 9) * 2;
    grid.set(v.z * 15 + v.x, i);
  });
  const primary: Record<number, Kind> = {
    45: "B",
    61: "G",
    75: "W",
    59: "B",
    73: "G",
    89: "W",
  };
  for (let z = 0; z < 9; z++)
    for (let x = 0; x < 15; x++) {
      const k = z * 15 + x;
      if (grid.has(k)) continue;
      const dist = Math.min(x, 14 - x) + Math.abs(z - 4);
      const deck = z < 3 ? "HRHRWTBO" : z > 5 ? "WRVSBGOB" : "BROTVHGS";
      const dungeon =
        (x === 3 || x === 11) && z % 2 === 1 ? (z - 1) / 2 : undefined;
      const kind =
        dungeon === 3
          ? "D"
          : dungeon !== undefined
            ? "F"
            : (primary[k] ?? (deck[Math.floor(roll() * deck.length)] as Kind));
      grid.set(k, map.length);
      map.push({
        x,
        z,
        links: [],
        kind,
        owner: null,
        next: 0,
        ...(kind === "F" ? { dungeon } : {}),
        name: names[(x + chapter) % 15] + suffix[z],
        level: Math.max(
          1,
          Math.round(dist * 1.25) - 2 + Math.floor(chapter / 2),
        ),
      });
    }
  for (const [k, id] of grid) {
    const v = map[id];
    function link(next: number) {
      const other = grid.get(next)!;
      v.links.push(other);
      map[other].links.push(id);
    }
    if (v.x < 14 && (v.x !== 7 || campaign[chapter].passes.includes(v.z / 2)))
      link(k + 1);
    // Keep an unbroken north/south route on each river bank and at both capitals.
    if (v.z < 8 && ([0, 7, 8, 14].includes(v.x) || roll() > 0.28)) link(k + 15);
  }
  if (chapter === 0) {
    for (const k of [20, 114, 82, 47, 77, 57, 87]) map[grid.get(k)!].kind = "V";
  }
  return map;
}
