export const sites = {
  C: "Capital",
  P: "Bridge",
  G: "Gold mine",
  W: "Sawmill",
  S: "Quarry",
  O: "Iron mine",
  V: "Village",
  T: "Gem tower",
  D: "Dragon lair",
  F: "Dungeon",
  B: "War camp",
  H: "Shrine",
  R: "Ruins",
};
export type Kind = keyof typeof sites;
export type Side = 0 | 1;
export const home = [18, 26];
export const production: Partial<Record<Kind, string>> = {
  G: "+90 gold",
  W: "+3 wood",
  S: "+3 stone",
  O: "+3 ore",
  V: "+45 gold · +1 wood and stone",
  T: "+12 gems",
};
export const weekly = ["B", "D", "F", "H", "R"];
export const campaign = [
  {
    homeland: "Ironhold",
    faction: "Human",
    enemy: 8,
    citadel: "Highcastle",
    team: [0, 1, 2, 3],
    rival: [8, 4, 7, 6],
    bonus: 11,
    story:
      "Two houses claim the same crown. Secure the river towns before Darius can empty their treasuries.",
    aim: "V",
    target: 2,
    event: "Royal levy",
    yield: "gold",
    guards: [14, 12, 13, 12],
    passes: [1, 3],
    land: [0x637639, 0xafae58, 0x235341, 0x384e37, 0x246279, 0xffdda1],
    rows: ["RBGFDTHBR", "WVSTBOVGW", "CGOBHROGC", "SVWORTWVS", "HBTDFGBHR"],
  },
  {
    homeland: "Briarwatch",
    faction: "Human",
    enemy: 15,
    citadel: "Briar Hold",
    team: [5, 9, 2, 6],
    rival: [0, 9, 7, 3],
    bonus: 10,
    story:
      "The Dread King binds the dead to ruined chapels. Break the seals in the woods and march on Briar Hold.",
    aim: "R",
    target: 3,
    event: "Thorn harvest",
    yield: "wood",
    guards: [12, 13, 14, 18],
    passes: [0, 2, 4],
    land: [0x2d5940, 0x84914b, 0x164137, 0x426832, 0x23565c, 0xffce88],
    rows: ["OGRTFTBGO", "SVWBHDWVS", "CWGRBRGWC", "VOSRTBSOV", "BHDGFRTHB"],
  },
  {
    homeland: "Frosthaven",
    faction: "Human",
    enemy: 65,
    citadel: "Winter Throne",
    team: [0, 4, 7, 3],
    rival: [8, 1, 2, 6],
    bonus: 11,
    story:
      "A blizzard has sealed the mountain passes. Light the frozen towers to scatter the storm around the Ice Queen.",
    aim: "T",
    target: 2,
    event: "Glacial light",
    yield: "gems",
    guards: [52, 12, 14, 13],
    passes: [1, 4],
    land: [0x83989d, 0xe2edec, 0x33515d, 0x467475, 0x377795, 0xe2f3ff],
    rows: ["RTGHDFGTR", "WSOBTVOSW", "CVGFRBGVC", "SWVTDBVWS", "OBHTFTRBO"],
  },
  {
    homeland: "Starfall",
    faction: "Elf",
    enemy: 51,
    citadel: "Lethwyn Palace",
    team: [20, 19, 21, 22],
    rival: [23, 24, 21, 22],
    bonus: 27,
    story:
      "Aurelion has cut the green roads. Restore the sacred springs and lead the exiled houses back to Lethwyn.",
    aim: "H",
    target: 3,
    event: "Moon festival",
    yield: "gems",
    guards: [20, 19, 22, 50],
    passes: [0, 3],
    land: [0x44875b, 0xaec460, 0x136251, 0x71a44a, 0x18899e, 0xffeba7],
    rows: ["BHTRDFTHB", "VOSWHGSOV", "CWGBHBGWC", "SGVTFWVGS", "ORHDTRHRO"],
  },
  {
    homeland: "Copperhall",
    faction: "Dwarf",
    enemy: 55,
    citadel: "Durgrim’s Keep",
    team: [29, 30, 31, 32],
    rival: [35, 30, 33, 32],
    bonus: 38,
    story:
      "King Durgrim holds the deep roads. Reclaim the mines that supply his war forges, then climb to the keep.",
    aim: "O",
    target: 3,
    event: "Deep vein",
    yield: "ore",
    guards: [29, 30, 31, 52],
    passes: [1, 2],
    land: [0x69634d, 0xb49056, 0x345149, 0x72583c, 0x325574, 0xffc58a],
    rows: ["OFRHTBRFO", "WGOBDVOGW", "CSVTFTVSC", "VWSOBHOWV", "GBDORTHBG"],
  },
  {
    homeland: "Emberfen",
    faction: "Goblin & Hobgoblin",
    enemy: 59,
    citadel: "Basalt Citadel",
    team: [42, 39, 40, 41],
    rival: [45, 43, 40, 41],
    bonus: 47,
    story:
      "Mardok forged his crown in dragon fire. Slay two different drakes to rally the clans against the Basalt Citadel.",
    aim: "D",
    target: 2,
    event: "Ashfall",
    yield: "stone",
    guards: [42, 39, 40, 56],
    passes: [0, 2, 4],
    land: [0x62382f, 0xb16838, 0x4c3531, 0x893723, 0xb44018, 0xffb169],
    rows: ["RTHDFDHTR", "SWVOBGVWS", "CGOTBTOGC", "WGVHRBVGW", "BFRDTDRFB"],
  },
] satisfies Array<{
  homeland: string;
  faction: string;
  enemy: number;
  citadel: string;
  team: number[];
  rival: number[];
  bonus: number;
  story: string;
  aim: Kind;
  target: number;
  event: string;
  yield: string;
  guards: number[];
  passes: number[];
  land: number[];
  rows: string[];
}>;

export type Place = {
  lostOn?: number; // Last day the western banner fell, cleared on recapture.
  repairsUntil?: number; // First morning without the reconstruction crew.
  scorchedOn?: number; // The last dragon raid leaves a scar after repairs.
  fortified?: boolean;
  trap?: boolean;
  kind: Kind;
  dungeon?: number;
  x: number;
  z: number;
  links: number[];
  name: string;
  level: number;
  owner: number | null;
  next: number; // 0 is an undefeated site
};
export function takeEstate(place: Place, side: number, day: number) {
  if (side === 0) delete place.lostOn;
  else if (place.owner === 0) place.lostOn = day;
  place.owner = side;
}
export const columns = 9,
  rows = 5;
export const river = (chapter: number, z: number) =>
  4.5 + 0.13 * Math.sin(z * 3 + chapter);
export function seedKey(seed = "") {
  let hash = 0;
  for (const c of seed) hash = (Math.imul(hash, 31) + c.charCodeAt(0)) >>> 0;
  return hash;
}
export function createMap(chapter: number, seed = "") {
  const c = campaign[chapter];
  const map: Place[] = c.rows
    .join("")
    .split("")
    .map((code, i) => {
      const col = i % columns,
        row = Math.floor(i / columns);
      const kind = code as Kind;
      const owner = i === home[0] ? 0 : i === home[1] ? 1 : null;
      const depth = Math.min(col, 8 - col) + Math.abs(row - 2);
      const place =
        ["North", "Upper", "Middle", "Lower", "South"][row] +
        " " +
        [
          "Reach",
          "Vale",
          "Bank",
          "Cross",
          "March",
          "Pass",
          "Ridge",
          "Hill",
          "Watch",
        ][col];
      return {
        kind,
        owner,
        x: col + 0.12 * Math.sin(i * 3.79 + chapter),
        z: row + 0.11 * Math.cos(i * 5.2 + chapter * 3),
        links: [],
        name: owner === 0 ? c.homeland : owner === 1 ? c.citadel : place,
        level: Math.max(1, 2 * depth - 3 + Math.floor(chapter / 2)),
        next: 0,
      };
    });
  function road(a: number, b: number) {
    map[a].links.push(b);
    map[b].links.push(a);
  }
  map.forEach((_, i) => {
    const x = i % 9,
      z = Math.floor(i / 9);
    if (x < 8 && (x !== 4 || c.passes.includes(z))) road(i, i + 1);
    if (
      z < 4 &&
      (x <= 1 || x >= 7 || x === 4 || x === 5 || (i + chapter) % 3 !== 0)
    )
      road(i, i + 9);
    if (z < 4 && x < 8 && x !== 4 && (i + chapter * 2) % 7 === 2)
      road(i, i + 10);
  });
  if (seed) {
    let state = seedKey(seed) + chapter;
    const next = () =>
      (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
    // Keep every guaranteed dungeon, both strongholds and the opening mines.
    for (const east of [false, true]) {
      const slots = map.filter(
        (v, i) =>
          i % 9 > 4 === east &&
          !["C", "V", "D", "F"].includes(v.kind) &&
          i !== 19 &&
          i !== 25,
      );
      for (let i = slots.length - 1; i > 0; i--) {
        const other = slots[Math.floor(next() * (i + 1))];
        const kind = slots[i].kind;
        slots[i].kind = other.kind;
        other.kind = kind;
      }
    }
    for (let i = 0; i < 36; i++)
      if (!map[i].links.includes(i + 9) && next() < 0.55) road(i, i + 9);
  }
  return map;
}
export function objective(chapter: number) {
  const c = campaign[chapter];
  const targets = {
    V: "Capture two villages",
    R: "Clear three ruins",
    T: "Claim two gem towers",
    H: "Restore three shrines",
    O: "Claim three iron mines",
    D: "Defeat dragons at two lairs",
  };
  return targets[c.aim];
}
