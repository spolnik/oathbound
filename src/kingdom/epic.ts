import { dominionNeed } from "./dominion";
import type { Place } from "./realms";
import type { World } from "./world";
import { grandMap, district } from "./grand";
import { seedKey, type Kind } from "./realms";

export const geographies = {
  downs: [
    "Open downs",
    "Broad grasslands and a dense road network. A quicker race for the outer towns.",
  ],
  wilds: [
    "Old forest",
    "Deep woods shelter ambushes. Timber and shrines are plentiful beyond the valley.",
  ],
  crags: [
    "High crags",
    "Cliffs divide the roads. Outlying iron and stone deposits reward longer expeditions.",
  ],
} as const;
export type Geography = keyof typeof geographies;
export const geography = (v: unknown): v is Geography =>
  typeof v === "string" && Object.hasOwn(geographies, v);

// Keep the central 15 × 9 districts and their authored identifiers intact.
// The six outer provinces each have one keep and one all-weather approach.
export const marches = [
  ["Westreach", "Kestrel Hall", -2, 4],
  ["Hail Coast", "Greyhaven", 4, -2],
  ["The Salt Fens", "Reed Court", 4, 10],
  ["Sunspire", "Gilded Spire", 11, -2],
  ["The Ember Hills", "Kilnwatch", 11, 10],
  ["Far March", "Redoubt", 16, 4],
] as const;
export const epicRow = (z: number) => 11 + Math.round(14.25 * (z + 2));
export const epicCol = (x: number) => 45 + 16 * x;
export function epicDistrict(chapter: number, x: number, z: number) {
  const i: number =
    z < 0
      ? x <= 7
        ? 1
        : 3
      : z > 8
        ? x <= 7
          ? 2
          : 4
        : x < 0
          ? 0
          : x > 14
            ? 5
            : -1;
  return i < 0 ? district(chapter, x, z) : marches[i][0];
}
export function outerPasses(chapter: number, geo: Geography) {
  // The Ice Queen's alternating weather fronts govern both original passes.
  return chapter === 2 || geo === "crags"
    ? []
    : geo === "wilds"
      ? [-1]
      : [-1, 9];
}
export function epicMap(chapter: number, seed: string, geo: Geography) {
  const map = grandMap(chapter, seed);
  const old = map.length;
  const key = (x: number, z: number) => (z + 2) * 19 + x + 2;
  const grid = new Map(map.map((v, id) => [key(v.x, v.z), id]));
  let state = seedKey(geo + "." + chapter + "." + seed);
  const roll = () =>
    (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  const deck = {
    downs: "GVWBHRSOTBGV",
    wilds: "WVWBHHROTBRG",
    crags: "GSSBOORVTRBH",
  }[geo];
  const starts = [
    "Brine",
    "Moss",
    "Crow",
    "Rain",
    "Grey",
    "Hare",
    "Pine",
    "High",
    "Tarn",
    "Eagle",
    "Dawn",
    "Hearth",
    "Cold",
    "Red",
    "Frost",
    "Clay",
    "Black",
    "White",
    "Fen",
  ];
  const ends = [
    " cliff",
    " reach",
    " springs",
    " ridge",
    " marsh",
    " vale",
    " fields",
    " quarry",
    " trail",
    " holt",
    " plain",
    " hollow",
    " point",
  ];
  for (let z = -2; z <= 10; z++)
    for (let x = -2; x <= 16; x++) {
      const k = key(x, z);
      if (grid.has(k)) continue;
      const fort = marches.find(([, , a, b]) => x === a && z === b);
      const hall =
        (x === -1 || x === 15) && [1, 3, 5, 7].includes(z)
          ? (z - 1) / 2
          : undefined;
      const kind: Kind = fort
        ? "V"
        : hall === 3
          ? "D"
          : hall !== undefined
            ? "F"
            : (deck[Math.floor(roll() * deck.length)] as Kind);
      const level = fort
        ? 10 + chapter
        : Math.max(
            2,
            Math.round(
              1.3 * (Math.min(Math.abs(x), Math.abs(x - 14)) + Math.abs(z - 4)),
            ) + Math.floor(chapter / 2),
          );
      grid.set(k, map.length);
      map.push({
        x,
        z,
        links: [],
        kind,
        level,
        owner: null,
        next: 0,
        name: fort?.[1] ?? starts[(x + 2 + chapter) % 19] + ends[z + 2],
        ...(kind === "F" ? { dungeon: hall } : {}),
      });
    }
  const crossings = outerPasses(chapter, geo);
  // One loop on either side of the water. Extra cross streets vary by seed.
  for (const [k, id] of grid) {
    const { x, z } = map[id];
    const join = (n: number) => {
      const other = grid.get(n)!;
      if (id < old && other < old) return;
      map[id].links.push(other);
      map[other].links.push(id);
    };
    if (x < 16 && (x !== 7 || crossings.includes(z))) join(k + 1);
    if (
      z < 10 &&
      ([-2, 0, 4, 7, 8, 11, 14, 16].includes(x) ||
        roll() < { downs: 0.87, wilds: 0.55, crags: 0.28 }[geo])
    )
      join(k + 19);
  }
  return map;
}

export const sizeLabel = (w: { grand?: boolean; epic?: Geography }) =>
  w.epic ? "Epic" : w.grand ? "Grand" : "Classic";

export type Contest = {
  sites: number[];
  leader?: number;
  dawns: number;
  winner?: number;
  // Day of a failed rival invasion. A second defeat can redirect the war.
  repulsed?: number;
  campaignUntil?: number;
};
export function frontierOffensive(w: World) {
  return (w.marches?.campaignUntil ?? 0) >= w.day;
}

export function repelSiege(w: World) {
  const c = w.marches;
  if (!c || frontierOffensive(w)) return false;
  const previous = c.repulsed;
  c.repulsed = w.day;
  if (!previous || w.day - previous >= 14) return false;
  c.campaignUntil = w.day + 14;
  return true;
}
export function keepSites(map: Place[]) {
  return marches.map(([, , x, z]) =>
    map.findIndex((v) => v.x === x && v.z === z),
  );
}
export function keepCount(w: World, side: number) {
  return w.marches?.sites.filter((i) => w.map[i].owner === side).length ?? 0;
}
// Main rulers earn access through the Royal Dominion. Independent houses
// must earn a field record and retain their own seat before swearing the oath.
export const courtWins = 12;
export function frontierLeader(w: World) {
  if (!w.marches) return;
  const side = w.sides.findIndex(
    (p, i) =>
      keepCount(w, i) >= 4 &&
      (i === 0 || i === 1
        ? !dominionNeed(w, i)
        : !!p.court &&
          !p.court.fallen &&
          p.wins >= courtWins &&
          w.map[p.court.seat]?.owner === i),
  );
  return side < 0 ? undefined : side;
}
export function winsAtDawn(w: World, side: number) {
  return (
    w.marches?.leader === side &&
    w.marches.dawns === 2 &&
    keepCount(w, side) >= 4
  );
}
export function validContest(w: World) {
  const c = w.marches;
  if (
    c !== undefined &&
    (!c ||
      !Array.isArray(c.sites) ||
      c.sites.length !== marches.length ||
      !c.sites.every((id) => Number.isSafeInteger(id) && !!w.map[id]))
  )
    return false;
  if (
    w.winner !== undefined &&
    w.winner !== 0 &&
    w.winner !== 1 &&
    !(c === undefined && w.wonder?.complete && w.wonder.side === w.winner) &&
    (!c ||
      c.winner !== w.winner ||
      c.dawns !== 3 ||
      frontierLeader(w) !== w.winner)
  )
    return false;
  if (c === undefined) return true;
  return (
    !!w.epic &&
    keepSites(w.map).every((id, i) => id >= 0 && id === c.sites[i]) &&
    (c.repulsed === undefined ||
      (Number.isInteger(c.repulsed) &&
        c.repulsed > 0 &&
        c.repulsed <= w.day)) &&
    (c.campaignUntil === undefined ||
      (c.repulsed !== undefined && c.campaignUntil === c.repulsed + 14)) &&
    Number.isInteger(c.dawns) &&
    c.dawns >= 0 &&
    c.dawns <= 3 &&
    (c.dawns === 0
      ? c.leader === undefined
      : c.leader !== undefined &&
        Number.isInteger(c.leader) &&
        c.leader >= 0 &&
        c.leader < w.sides.length &&
        (c.leader < 2 || !!w.sides[c.leader]?.court)) &&
    (c.dawns === 3
      ? c.winner === c.leader && w.winner === c.winner
      : c.winner === undefined)
  );
}
// Count only after both armies have finished moving. A temporary capture
// during the day can still be answered before the next reckoning.
export function frontierDawn(w: World, report: (s: string) => void) {
  const c = w.marches;
  if (!c || w.winner !== undefined || w.pending) return;
  if (c.campaignUntil !== undefined && c.campaignUntil < w.day) {
    delete c.campaignUntil;
    delete c.repulsed;
  }
  const leader = frontierLeader(w);
  if (c.leader !== leader) {
    if (c.dawns)
      report("The frontier oath is broken. The three dawns must begin again.");
    c.dawns = 0;
    c.leader = leader;
  }
  if (leader === undefined) return;
  c.dawns++;
  report(
    (leader === 0
      ? "Your banner"
      : leader === 1
        ? "The rival banner"
        : w.sides[leader].court!.name) +
      " holds the frontier · Dawn " +
      c.dawns +
      " of 3.",
  );
  if (c.dawns === 3) c.winner = w.winner = leader;
}

export function mapCode(w: World) {
  return w.epic
    ? [
        "OB1",
        w.chapter + 1,
        w.epic,
        w.sides.length,
        w.marches ? "keeps" : "story",
        w.seed ?? "",
      ].join("/")
    : w.seed;
}
export function readCode(text: string) {
  const m = /^OB1\/([1-6])\/([a-z]+)\/([2-8])\/(story|keeps)\/(.{0,26})$/.exec(
    text.trim(),
  );
  if (!m || !geography(m[2])) return;
  return {
    chapter: Number(m[1]) - 1,
    epic: m[2],
    count: Number(m[3]),
    contest: m[4] === "keeps",
    seed: m[5],
  };
}
